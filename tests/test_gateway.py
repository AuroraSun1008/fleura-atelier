"""No network or credentials. Test what can reach the trial endpoints and payment boundary."""
from io import BytesIO
from pathlib import Path
import json, sys, os, unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import vision

try:
    import gateway as g
except ModuleNotFoundError as exc:
    if exc.name != 'PIL':
        raise
    g = None

PLAN = dict(title='Blue hour',reason='A sharp fold in the blue veil becomes an iris.',
    main='iris',secondary='white-rose',accent='cornflower',detail='jasmine',leaf='lunaria',
    shape='garden',vase='mist',paper='linen',palette=['#211f72','#fffcf3','#404b71','#c2dae9','#859bba'],
    dyes=dict(main='#211f72',secondary=None,accent=None,detail=None))

class Plans(unittest.TestCase):
    def test_bad_output(self):
        for change in (dict(main='fake'),dict(main='lunaria'),dict(shape='sky'),
                       dict(palette=['pink']*5),dict(title='<div>'),dict(detail='iris'),dict(dyes={})):
            with self.assertRaises(ValueError):
                vision.recipe({**PLAN,**change})

@unittest.skipUnless(g,'Install requirements.txt for gateway checks')
class Trial(unittest.TestCase):
    def setUp(self):
        key=patch.dict(os.environ,{'OPENAI_API_KEY':'mock-no-network'})
        self.addCleanup(key.stop)
        key.start()
        self.origin='https://aurorasun1008.github.io'

    def request(self, data=None, path='/api/inspire', method='POST'):
        raw=json.dumps(data).encode()
        env=dict(PATH_INFO=path,REQUEST_METHOD=method,HTTP_ORIGIN=self.origin,
                 CONTENT_TYPE='application/json',CONTENT_LENGTH=str(len(raw)),REMOTE_ADDR='127.0.0.1')
        env['wsgi.input']=BytesIO(raw)
        result=[]
        data=g.app(env,lambda s,h:result.extend([int(s[:3]),dict(h)]))
        if self.origin not in g.ORIGINS:
            self.assertNotIn('Access-Control-Allow-Origin',result[1])
        return result[0],json.loads(data[0] or b'null')

    def image(self, fmt='JPEG', size=80):
        buf=BytesIO()
        g.Image.new('RGB',(size,size)).save(buf,fmt)
        return (vision.JPEG if fmt=='JPEG' else g.serve.PNG)+g.base64.b64encode(buf.getvalue()).decode()

    @patch('gateway.quota.reserve')
    @patch('gateway.serve.openai_request')
    def test_vision(self,send,reserve):
        data={'image':self.image(),'brief':'Muted silk','language':'en'}
        send.return_value=(200,{'output':[{'type':'message','content':[{'type':'output_text','text':json.dumps(PLAN)}]}]})
        status,answer=self.request(data)
        self.assertEqual(status,200)
        self.assertEqual(answer['main'],'iris')
        self.assertEqual(answer['palette'][1],'#f2e4cc')
        call=send.call_args[0][1]
        self.assertFalse(call['store'])
        self.assertEqual(call['input'][0]['content'][0]['image_url'],data['image'])
        self.assertIn(data['brief'],call['input'][0]['content'][1]['text'])
        reserve.assert_called_once_with('inspire','127.0.0.1')

    @patch('gateway.quota.reserve')
    @patch('gateway.serve.openai_request')
    def test_limits(self,send,reserve):
        self.assertEqual(self.request(method='OPTIONS')[0],204)
        for path in ('/api/import','/.env.local','/serve.py','/api/wrap?x'):
            self.assertEqual(self.request(path=path)[0],404)
        self.origin='https://example.org'
        self.assertEqual(self.request()[0],403)
        self.origin='https://aurorasun1008.github.io'
        for data in ({},{'image':'https://example.org/f.jpg'},{'image':self.image(size=1400)},{'image':self.image(),'brief':'f'*401}):
            self.assertEqual(self.request(data)[0],400)
        reserve.assert_not_called()
        data={'image':self.image('PNG',1536)}
        reserve.return_value=False
        self.assertEqual(self.request(data,'/api/wrap')[1]['code'],'quota')
        reserve.side_effect=g.quota.Unavailable
        self.assertEqual(self.request(data,'/api/wrap')[0],503)
        reserve.side_effect=g.quota.Busy
        self.assertEqual(self.request(data,'/api/wrap')[1]['code'],'busy')
        send.assert_not_called()

if __name__=='__main__':
    unittest.main()
