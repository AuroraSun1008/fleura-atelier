"""Shared, prepaid trial limits. Never refund an ambiguous upstream request."""
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from hashlib import sha256
from ipaddress import ip_address
import os
import time
from urllib.parse import urlsplit


class Unavailable(Exception):
    """The shared quota store could not confirm this operation."""


class Busy(Exception):
    """This endpoint is cooling down, independent of the other endpoint."""


# All keys share one Redis slot. The non-expiring marker is the last debit time,
# so losing a current day/month hash also fails closed. Only the deployment
# window may initialize a blank store. Redis TIME decides the actual cutoffs.
_PREFIX = 'fleura:{trial}:'
_SCRIPT = """
if redis.replicate_commands then redis.replicate_commands() end
local now = tonumber(redis.call('TIME')[1])
local kind, ip = ARGV[1], ARGV[2]
local deadline, day, month, nextMonth = tonumber(ARGV[3]), tonumber(ARGV[4]), tonumber(ARGV[5]), tonumber(ARGV[6])
if now < day or now >= day + 86400 then error('stale quota window') end

local last = redis.call('GET', KEYS[1])
if not last then
    if now >= deadline then error('quota not initialized') end
    redis.call('SET', KEYS[1], '0')
    last = 0
end
last = tonumber(last)
if not last or last < 0 or last > now
    or (last >= day and redis.call('EXISTS', KEYS[2]) == 0)
    or (last >= month and redis.call('EXISTS', KEYS[3]) == 0)
then error('missing quota state') end

local function left(key, field, cap)
    local used = tonumber(redis.call('HGET', key, field) or '0')
    if not used or used < 0 or used > cap or used % 1 ~= 0 then error('bad quota counter') end
    return cap - used
end
local function available(name, daily, monthly, personal)
    return math.min(left(KEYS[2], name, daily), left(KEYS[3], name, monthly),
                    left(KEYS[2], name .. ':' .. ip, personal))
end
local inspire = available('inspire', 20, 150, 5)
local wrap = available('wrap', 3, 12, 1)
if kind == '' then return {inspire, wrap} end
if redis.call('EXISTS', KEYS[4]) == 1 then return -1 end
if (kind == 'inspire' and inspire or wrap) == 0 then return 0 end

redis.call('HINCRBY', KEYS[2], kind, 1)
redis.call('HINCRBY', KEYS[2], kind .. ':' .. ip, 1)
redis.call('HINCRBY', KEYS[3], kind, 1)
redis.call('EXPIREAT', KEYS[2], day + 86400)
redis.call('EXPIREAT', KEYS[3], nextMonth)
redis.call('SET', KEYS[1], now)
redis.call('SETEX', KEYS[4], 5, '1')
return 1
"""


@lru_cache(maxsize=1)
def _client(url):
    from redis import Redis
    from redis.backoff import NoBackoff
    from redis.retry import Retry

    # A lost EVAL response may mean a completed debit. Never retry it.
    return Redis.from_url(url, socket_connect_timeout=2, socket_timeout=2,
                          retry=Retry(NoBackoff(), 0), retry_on_timeout=False)


def _request(kind, ip):
    try:
        url = os.environ.get('REDIS_URL', '').strip()
        parsed = urlsplit(url)
        if parsed.scheme not in ('redis', 'rediss') or not parsed.hostname or parsed.query:
            raise Unavailable
        now = datetime.fromtimestamp(time.time(), timezone.utc)
        day = now.replace(hour=0, minute=0, second=0, microsecond=0)
        month = day.replace(day=1)
        end = (month + timedelta(days=32)).replace(day=1)
        address = ip_address(ip)
        address = getattr(address, 'ipv4_mapped', None) or address
        digest = sha256(day.date().isoformat().encode() + address.packed).hexdigest()
        deadline = os.environ.get('QUOTA_INIT_UNTIL', '')
        deadline = int(deadline) if deadline.isdecimal() and len(deadline) <= 10 else 0
        return _client(url).eval(
            _SCRIPT, 4, _PREFIX + 'marker', _PREFIX + day.strftime('day:%Y%m%d'),
            _PREFIX + month.strftime('month:%Y%m'),
            _PREFIX + 'busy:' + kind, kind, digest, deadline,
            int(day.timestamp()), int(month.timestamp()), int(end.timestamp()))
    except Exception:
        # Driver/URL errors may contain credentials or identifying information.
        raise Unavailable from None


def remaining(ip):
    values = _request('', ip)
    if (type(values) is not list or len(values) != 2 or
            any(type(n) is not int or not 0 <= n <= cap for n, cap in zip(values, (5, 1)))):
        raise Unavailable
    return {'inspire': values[0], 'wrap': values[1]}


def reserve(kind, ip):
    if kind not in ('inspire', 'wrap'):
        raise Unavailable
    status = _request(kind, ip)
    if type(status) is not int or status not in (-1, 0, 1):
        raise Unavailable
    if status == -1:
        raise Busy
    return status == 1
