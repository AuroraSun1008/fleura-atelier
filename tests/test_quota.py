"""No external services. Install redis>=5.2,<7 and fakeredis[lua] for Lua tests."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import os
from pathlib import Path
import sys
from unittest import TestCase, main, skipUnless
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import quota

try:
    import fakeredis
    import lupa
except ImportError:
    fakeredis = None

IP = '192.0.2.41'
URL = 'redis://trial.invalid:6379'


class FailureTests(TestCase):
    def test_unconfigured_offline_or_ambiguous(self):
        with patch.dict(os.environ, REDIS_URL=''), patch.object(quota, '_client') as factory:
            with self.assertRaises(quota.Unavailable):
                quota.remaining(IP)
            factory.assert_not_called()
            os.environ['REDIS_URL'] = URL
            evaluate = factory.return_value.eval
            evaluate.side_effect = TimeoutError
            with self.assertRaises(quota.Unavailable):
                quota.reserve('inspire', IP)
            evaluate.assert_called_once()
            evaluate.side_effect = None
            for result in (None, True, -2, 2, b'1', [1]):
                evaluate.return_value = result
                with self.assertRaises(quota.Unavailable):
                    quota.reserve('wrap', IP)
            for result in (None, [2], [1, -1], [6, 0], [1, 2], [True, 1], [0, b'0']):
                evaluate.return_value = result
                with self.assertRaises(quota.Unavailable):
                    quota.remaining(IP)


@skipUnless(fakeredis, 'Install fakeredis[lua] for the in-memory Redis integration tests')
class LuaTests(TestCase):
    def setUp(self):
        self.now = int(datetime(2028, 2, 1, tzinfo=timezone.utc).timestamp())
        self.server = fakeredis.FakeServer(version=(6, 2))
        self.db = fakeredis.FakeRedis(server=self.server)
        for p in (patch.dict(os.environ, REDIS_URL=URL, QUOTA_INIT_UNTIL=str(self.now + 30)),
                  patch('time.time', side_effect=lambda: self.now),
                  patch.object(quota, '_client', return_value=self.db)):
            p.start()
            self.addCleanup(p.stop)

    def test_bootstrap_and_loss(self):
        del os.environ['QUOTA_INIT_UNTIL']
        with self.assertRaises(quota.Unavailable):
            quota.remaining(IP)
        os.environ['QUOTA_INIT_UNTIL'] = str(self.now)
        with self.assertRaises(quota.Unavailable):
            quota.reserve('wrap', IP)
        os.environ['QUOTA_INIT_UNTIL'] = str(self.now + 1)
        self.assertEqual(quota.remaining(IP), {'inspire': 5, 'wrap': 1})
        self.now += 60
        self.assertTrue(quota.reserve('wrap', IP))
        # A new web worker uses the same ledger after the bootstrap window.
        with patch.object(quota, '_client', return_value=fakeredis.FakeRedis(server=self.server)):
            self.assertEqual(quota.remaining(IP)['wrap'], 0)
        self.db.delete(quota._PREFIX + 'month:202802')
        with self.assertRaises(quota.Unavailable):
            quota.remaining(IP)
        self.db.flushall()
        with self.assertRaises(quota.Unavailable):
            quota.reserve('inspire', IP)
        self.assertEqual(self.db.dbsize(), 0)

    def test_atomic_endpoint_cooldown_and_privacy(self):
        def try_reserve(i):
            try:
                return quota.reserve('inspire', IP)
            except quota.Busy:
                return 'busy'
        with ThreadPoolExecutor(max_workers=8) as workers:
            results = list(workers.map(try_reserve, range(12)))
        self.assertEqual(results.count(True), 1)
        self.assertEqual(results.count('busy'), 11)
        self.assertTrue(quota.reserve('wrap', IP))
        self.now += 4
        with self.assertRaises(quota.Busy):
            quota.reserve('wrap', '192.0.2.100')
        self.now += 2
        self.assertFalse(quota.reserve('wrap', '::ffff:192.0.2.41'))
        self.assertEqual(quota.remaining(IP), {'inspire': 4, 'wrap': 0})
        self.assertEqual(quota.remaining('192.0.2.42'), {'inspire': 5, 'wrap': 1})
        self.assertNotIn(IP.encode(), b''.join(self.db.keys('*')))
        self.assertNotIn(IP.encode(), b''.join(self.db.hkeys(quota._PREFIX + 'day:20280201')))
        self.assertEqual(self.db.ttl(quota._PREFIX + 'day:20280201'), 86400 - 6)
        self.assertEqual(self.db.ttl(quota._PREFIX + 'month:202802'), 29 * 86400 - 6)
        self.assertEqual(self.db.ttl(quota._PREFIX + 'marker'), -1)

    def test_daily_monthly_and_ip_limits(self):
        start = self.now
        for day in range(8):
            self.now = start + day * 86400
            for kind, daily, monthly, personal in [('wrap', 3, 12, 1), ('inspire', 20, 150, 5)]:
                count = min(daily, max(0, monthly - daily * day))
                for n in range(count):
                    ip = '192.0.2.' + str(n // personal + 1)
                    self.assertTrue(quota.reserve(kind, ip), (day, kind, n))
                    self.now += 6
                    if (n + 1) % personal == 0:
                        self.assertFalse(quota.reserve(kind, ip))
                self.assertFalse(quota.reserve(kind, IP))
                self.assertEqual(quota.remaining(IP)[kind], 0)
        self.now = start + 29 * 86400 - 1
        self.assertEqual(quota.remaining(IP), {'inspire': 0, 'wrap': 0})
        self.now += 1
        self.assertEqual(quota.remaining(IP), {'inspire': 5, 'wrap': 1})


if __name__ == '__main__':
    main()
