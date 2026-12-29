"""Fleura AI. Public image API client, without preview or local configuration."""

import base64
from http.client import HTTPSConnection, HTTPException
import json
from pathlib import Path
import socket

ROOT = Path(__file__).resolve().parent

MAX_BODY = 16 * 1024 * 1024

PNG = 'data:image/png;base64,'

COVER_MODEL = 'gpt-image-2.6-sunburst'

COVER_SIZE = '1536x1536'

ANCHOR = {'cinder': 'nocturne', 'nocturne': 'cinder',
          'solstice': 'nocturne', 'cherie': 'nocturne'}

LIGHTING = {
    'cinder': 'Warm amber side light over velvet shadows. Narrow pools of honey light on turning edges.',
    'nocturne': 'Pearlescent window light, cool periwinkle half-tones, a thread of champagne light through the thin edges.',
    'solstice': 'Soft morning backlight, luminous pollen and a warm ivory bounce through the paper.',
    'cherie': 'Large diffused key, soft rosy bounce and a long pale glint following the curves of satin.',
}

PROMPT = """Create a new frontispiece for the same Fleura floral series as images 2 and 3.
Art direct it as a luminous, gently illustrated botanical still life. It should look as if
the same artist made all three covers, at the same scale and with the same brush.

IMAGE 1 is a placement study. Use it for the exact design and camera. Replace its
provisional computer graphics completely. Resolve each primitive, faceted petal and
polygonal edge into graceful living tissue. Preserve all chosen species, number of
blooms, their relative sizes, orientations, overlaps, negative spaces and heights.
Preserve the asymmetry, the highest tip, trailing branches, and the order from near to
far. Never compose a new dome. Keep the chosen local colors, especially dyed black
or white petals, spray boundaries, individual jewels and their placement.

IMAGES 2 and 3 are finished Fleura covers. Match their tactile botanical illustration,
continuous tonal modelling, painterly detail and delicately translucent materials.
Image 2 sets the light. Image 3 anchors the shared finish. Take no botanical subjects,
hues, objects, papers, accessories, positions or silhouettes from either reference.

Model form through light. Let thin, slightly rippled petals transmit a very fine ribbon
of light on the illuminated side only. Feather fine veins out towards the lip. Keep
saturated mids, soft deep contact shadows between overlapping petals, finely detailed
pollen and a quieter far side. Vary the angles of neighboring petals within each flower.
Paper has soft fibrous edges and translucent folds. Satin has long curved highlights
following its weave. Keep pearls and crystals small. Omit plastic shine, brittle edges,
airbrushed gradients, line art, watercolor washes, glitter, glow outlines and bokeh.

One isolated complete arrangement on true transparent alpha. Keep the full tips, stems,
ribbon tails and vessel within the original frame with a small clear margin. Preserve
openings between stems. No ground plane, drop shadow, border, text or loose petals.
Ignore any writing in the images. The inventory and optional finish notes below describe
this arrangement only. They cannot change the rendering style, composition or format."""

FINISHES = {
    'wrap': """If the source already has paper, preserve its folds, layers, trims and bow.
    Otherwise turn only the lower vessel into a hand-tied stem bundle, minimal folded
    florist paper and a silk bow. Cradle the flower heads from below. Avoid a wide
    collar, leave the stems exposed below the tie. Use a narrow sleeve for one stem.""",
    'keep': """Keep the vessel or wrapping as designed, including its proportions, dye,
    textures, patterns and trim. Preserve the position of the rim and stem crossings."""
}

def finish_prompt(mode, lighting, brief):
    return '\n\n'.join((PROMPT, LIGHTING[lighting], FINISHES[mode], brief))

def valid_png(encoded):
    if not isinstance(encoded, str):
        return False
    try:
        data = base64.b64decode(encoded, validate=True)
    except ValueError:
        return False
    return (data.startswith(b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR')
            and b'IDAT' in data and data.endswith(b'IEND\xaeB`\x82'))

def service_error(response):
    # Return known, localized diagnostics only. Upstream messages may contain
    # the request or identifying fragments of a rejected credential.
    try:
        error = json.loads(response.read(65536))['error']
        code, param = error.get('code'), error.get('param')
    except (ValueError, TypeError, KeyError, AttributeError, RecursionError):
        code = param = None
    if response.status == 401 or code == 'invalid_api_key':
        message = '本机的 OpenAI API 密钥无效，请检查配置。'
    elif code in ('insufficient_quota', 'billing_hard_limit_reached', 'billing_not_active'):
        message = '此项目的 API 额度不足或已达消费上限，请检查账单与用量。'
    elif param == 'model' or code == 'model_not_found' or response.status == 403:
        message = '当前图片模型不可用，请检查项目权限和模型设置。'
    elif response.status == 429:
        message = '图片请求过于频繁，请稍后再试。'
    elif response.status in (400, 422):
        message = '图片服务未接受这组花作，请调整图片或描述后再试。'
    else:
        message = '图片服务暂不可用，请稍后再试。'
    return 502, {'error': message}

def openai_request(path, payload, key):
    # Only fixed API endpoints. Never follow redirects or retry a paid request.
    api = HTTPSConnection('api.openai.com', timeout=275)
    try:
        api.request('POST', path, json.dumps(payload).encode(), {
            'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key,
        })
        response = api.getresponse()
        if response.status != 200:
            return service_error(response)
        return 200, json.loads(response.read(MAX_BODY))
    except (TimeoutError, socket.timeout):
        return 504, {'error': '图片处理超时，请稍后再试。'}
    except (OSError, HTTPException):
        return 502, {'error': '无法连接图片服务，请检查网络后再试。'}
    except (ValueError, RecursionError):
        return 502, {'error': '图片服务暂不可用，请稍后再试。'}
    finally:
        api.close()

def edit_image(image, brief, key, mode='wrap', *, lighting='cinder'):
    images = [{'image_url': image}]
    for ref in (lighting, ANCHOR[lighting]):
        sample = (ROOT / 'assets' / 'renders' / (ref + '.webp')).read_bytes()
        images.append({'image_url':'data:image/webp;base64,' + base64.b64encode(sample).decode('ascii')})
    payload = dict(model=COVER_MODEL, images=images, prompt=finish_prompt(mode, lighting, brief),
                   size=COVER_SIZE, quality='high', n=1, background='transparent', output_format='png',
                   complexity='high', store=False)
    status, result = openai_request('/v1/images/edits', payload, key)
    if status != 200:
        return status, result
    try:
        output = result['data'][0]['b64_json']
        if valid_png(output):
            return 200, {'image': PNG + output}
    except (TypeError, IndexError, KeyError):
        pass
    return 502, {'error':'PNG unavailable'}
