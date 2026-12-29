"""Only the public trial endpoints. Never expose the local file server or import route."""
from io import BytesIO
from http import HTTPStatus
from ipaddress import ip_address
import base64
import json
import os
import threading

from PIL import Image

import quota
import serve
import vision

ORIGINS = {'https://aurorasun1008.github.io', 'https://aurorasunportfolio.com', 'https://www.aurorasunportfolio.com'}
ROUTES = {'/api/ready': 'GET', '/api/finish-style': 'GET', '/api/inspire': 'POST', '/api/wrap': 'POST'}
SLOTS = {kind: threading.BoundedSemaphore(1) for kind in ('inspire', 'wrap')}
MESSAGES = {
    'quota': '试用额度已用完，请稍后再试。', 'busy': 'AI 正忙，请稍后再试。',
    'invalid': '请检查图片和文字说明。', 'unavailable':'AI 服务暂不可用。',
    'timeout': '处理超时，请稍后重试。'
}


def error(status, code):
    return status, {'code':code, 'error':MESSAGES[code]}


def visitor(env):
    # Use the edge-provided peer, never the first, client-controlled XFF field.
    peer = env.get('HTTP_CF_CONNECTING_IP') or env.get('HTTP_X_FORWARDED_FOR','').split(',')[-1]
    try:
        return str(ip_address(peer.strip()))
    except ValueError:
        return env.get('REMOTE_ADDR') or '127.0.0.1'


def acceptable(kind, body):
    if not isinstance(body,dict):
        return False
    if kind == 'inspire':
        if not vision.valid(body):
            return False
        prefix, fmt = vision.JPEG, 'JPEG'
    else:
        if (not isinstance(body.get('image'),str) or not body['image'].startswith(serve.PNG)
                or not isinstance(body.get('brief',''),str) or len(body.get('brief','')) > 4000
                or body.get('mode','wrap') not in tuple(serve.FINISHES)
                or body.get('lighting','cinder') not in tuple(serve.LIGHTING)):
            return False
        prefix, fmt = serve.PNG, 'PNG'
    try:
        raw = base64.b64decode(body['image'][len(prefix):],validate=True)
        with Image.open(BytesIO(raw), formats=(fmt,)) as photo:
            if kind == 'wrap' and photo.size != (1536,1536):
                return False
            if kind == 'inspire' and (min(photo.size)<8 or max(photo.size)>1280):
                return False
            photo.verify()
    except (ValueError, OSError, SyntaxError, Image.DecompressionBombError):
        return False
    return True


def dispatch(env):
    path, method = env['PATH_INFO'], env['REQUEST_METHOD']
    if path == '/healthz' and method == 'GET':
        return 200, {'ok': True}
    if path not in ROUTES:
        return error(404, 'invalid')
    if env.get('HTTP_ORIGIN') not in ORIGINS:
        return error(403, 'invalid')
    if method == 'OPTIONS':
        return 204, None
    if method != ROUTES[path]:
        return error(405, 'invalid')
    if path == '/api/finish-style':
        return 200, dict(model=serve.COVER_MODEL, size=serve.COVER_SIZE, anchors=serve.ANCHOR,
                         prompt=serve.PROMPT, lights=serve.LIGHTING, modes=serve.FINISHES)
    ip = visitor(env)
    key = os.environ.get('OPENAI_API_KEY','').strip()
    if path == '/api/ready':
        return 200, {'ready':bool(key), 'remaining':quota.remaining(ip)}
    if not key:
        return error(503, 'unavailable')
    kind = path.split('/')[-1]
    if env.get('CONTENT_TYPE','').partition(';')[0].strip().lower()!='application/json':
        return error(415,'invalid')
    limit = 3600000 if kind == 'inspire' else serve.MAX_BODY
    length = env.get('CONTENT_LENGTH','')
    if not length.isdecimal() or len(length)>9 or not 0 < int(length) <= limit:
        return error(413,'invalid')
    lock = SLOTS[kind]
    if not lock.acquire(blocking=False):
        return error(429,'busy')
    try:
        try:
            data = json.loads(env['wsgi.input'].read(int(length)).decode('utf8'))
        except (ValueError, RecursionError):
            return error(400,'invalid')
        if not acceptable(kind,data):
            return error(400,'invalid')
        if not quota.reserve(kind,ip):
            return error(429,'quota')
        if kind=='inspire':
            status, result = vision.analyze(data, key, serve.openai_request)
        else:
            status, result = serve.edit_image(data['image'],data.get('brief',''),key,
                data.get('mode','wrap'),lighting=data.get('lighting','cinder'))
        if status==200:
            return status, result
        return error(status, {400:'invalid',422:'invalid',504:'timeout'}.get(status,'unavailable'))
    finally:
        lock.release()


def app(env, start_response):
    headers = [('Vary','Origin'), ('Cache-Control','no-store'), ('Content-Type','application/json; charset=utf-8'),
               ('X-Content-Type-Options','nosniff')]
    origin = env.get('HTTP_ORIGIN')
    if origin in ORIGINS:
        headers += [('Access-Control-Allow-Origin',origin), ('Access-Control-Allow-Headers','Content-Type'),
                    ('Access-Control-Allow-Methods','GET, POST, OPTIONS'), ('Access-Control-Max-Age','600')]
    try:
        status,result = dispatch(env)
    except quota.Busy:
        status,result = error(429,'busy')
    except quota.Unavailable:
        status,result = error(503,'unavailable')
    except Exception as exc:
        # No request data, upstream payloads, identifiers or credentials in logs.
        print('Fleura request failed', type(exc).__name__, flush=True)
        status,result = error(500,'unavailable')
    data = b'' if result is None else json.dumps(result, ensure_ascii=False).encode()
    if status!=204:
        headers.append(('Content-Length',str(len(data))))
    start_response(f'{status} {HTTPStatus(status).phrase}',headers)
    return [data]
