// The local renderer stays available while the optional AI trial connects.
(() => {
  'use strict';
  fleuraLocale.add({
    'AI 包装':'AI finish','AI 包装后的花作':'AI-finished arrangement',
    'AI 补充说明':'AI directions','选填':'Optional',
    '例如，柔和的左侧日光，保留纸张的折痕':'Soft daylight from the left. Keep the folds in the paper.',
    '查看生成指令':'View generation prompt','画风参考':'Style references',
    '正在读取生成指令…':'Loading prompt…',
    '无法读取生成指令，请收起后再试。':'Couldn’t load the prompt. Close and reopen it to retry.',
    '点击发送后，原作、花材与构图、两张封面参考图和补充说明将通过 Fleura 发送给 OpenAI。生成细节可能有变化。':
      'For an AI finish, Fleura sends your artwork, flower list, layout, two covers and notes to OpenAI. Details may vary.',
    '本机生成不上传内容，也不使用补充说明。':'Local rendering uses no uploads or notes.',
    '发送给 OpenAI 并生成':'Send to OpenAI','重新检测':'Check again',
    '正在检查 AI 试用名额，首次连接可能需要一分钟。':'Checking AI trial access. The first connection can take a minute.',
    '本日或本月的试用名额已用完，可继续在本机生成。':'The daily or monthly trial limit has been reached. You can still render locally.',
    'AI 正忙，请稍后再试。':'AI is busy. Please try again shortly.',
    'AI 包装暂不可用，可继续在本机生成。':'AI finishing is unavailable. You can still render locally.',
    '请检查花作图片和补充说明后再试。':'Check your artwork and notes before trying again.',
    '等待 AI 图片超时，本次请求可能已使用一次试用名额。':'The image timed out. This request may have used one trial.',
    '未收到有效的 AI 图片，可继续在本机生成。':'No usable AI image came back. You can still render locally.',
    'OpenAI 正在生成图片，可能需要几分钟。请保留此页面。':'OpenAI is generating your image. Keep this page open for a few minutes.',
    '关闭后将无法接收图片，本次请求仍可能占用试用名额。':'Closing stops delivery. This request may still count toward the daily limit.'
  });
  fleuraLocale.rule(/^今日 AI 包装试用剩余 (\d+) 次$/, (_,count) =>
    'AI finish · ' + count + (count === '1' ? ' trial left today' : ' trials left today'));
  const dialog = document.createElement('dialog');
  dialog.id = 'finishing';
  dialog.setAttribute('aria-labelledby', 'finish-title');
  dialog.innerHTML = `
    <div class="dialog-top">
      <h2 id="finish-title">包装成片</h2>
      <button id="finish-close" aria-label="关闭包装面板"><svg><use href="#close"/></svg></button>
    </div>
    <div class="finish-layout">
      <div id="finish-source">
        <figure>
          <img id="finish-original" alt="原作">
          <figcaption>原作 <span id="finish-name"></span></figcaption>
        </figure>
        <div class="finish-copy"><p id="finish-guide"></p></div>
        <div id="finish-modes" role="group" aria-label="成片方式">
          <button data-mode="wrap">包成手捧花</button>
          <button data-mode="keep">保留原造型</button>
        </div>
      </div>
      <div id="finish-options">
        ${coverFinish.create()}
        <div class="finish-ai">
          <div class="finish-availability">
            <span id="finish-config" role="status"></span>
            <button id="finish-recheck" hidden>重新检测</button>
          </div>
          <label for="finish-instructions">AI 补充说明 <span>选填</span></label>
          <textarea id="finish-instructions" maxlength="240" rows="2" placeholder="例如，柔和的左侧日光，保留纸张的折痕"></textarea>
          <details id="finish-prompt"><summary>查看生成指令</summary>
            <div><span>画风参考</span><span id="finish-refs"></span></div>
            <small id="finish-model"></small><pre id="finish-text" data-no-i18n tabindex="0"></pre>
          </details>
          <p class="finish-notice" id="finish-consent">点击发送后，原作、花材与构图、两张封面参考图和补充说明将通过 Fleura 发送给 OpenAI。生成细节可能有变化。</p>
          <p class="finish-notice" id="finish-local-hint">本机生成不上传内容，也不使用补充说明。</p>
        </div>
        <div class="finish-controls">
          <button id="finish-local" aria-describedby="finish-local-hint">本机包装</button>
          <button class="finish-primary" id="finish-start" aria-describedby="finish-consent finish-config" disabled>发送给 OpenAI 并生成</button>
        </div>
      </div>
      <div id="finish-pending" role="status" hidden>
        <div class="finish-bloom" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <h3>包装中</h3>
        <p id="finish-progress"></p>
        <p id="finish-billing" class="finish-notice" hidden>关闭后将无法接收图片，本次请求仍可能占用试用名额。</p>
      </div>
      <figure id="finish-output" hidden>
        <img id="finish-result" alt="包装后的花作">
        <figcaption><b id="finish-method"></b><span>生成图像</span></figcaption>
      </figure>
    </div>
    <footer id="finish-actions" hidden>
      <p>收藏后，写一张花束明信片。</p>
      <button id="finish-home"><svg aria-hidden="true"><use href="#star"/></svg><span>收藏并设为首页</span></button>
      <div class="finish-controls">
        <button id="finish-back">调整包装</button>
        <a id="finish-download" download><svg><use href="#download"/></svg>下载花束 PNG</a>
        <button id="finish-view">预览</button>
        <button class="finish-primary" id="finish-save">收藏成片</button>
      </div>
    </footer>
    <p id="finish-message" role="status" aria-live="polite"></p>`;
  document.body.append(dialog);
  const el = key => dialog.querySelector('#finish-' + key);
  const start = el('start'), instructions = el('instructions'), close = el('close');
  const result = el('result'), download = el('download'), save = el('save'), view = el('view');
  let current, lastPhoto;
  const light=coverFinish.install();

  // Keep the full-size PNG in this browser, separate from the small album thumbnail.
  function imageStore(id, image, recipe) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('fleura-finishing', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('photos');
      request.onblocked = request.onerror = () => reject(new Error('无法访问本地图片库'));
      request.onsuccess = () => {
        const db = request.result;
        try {
          const tx = db.transaction('photos', image ? 'readwrite' : 'readonly');
          const photos = tx.objectStore('photos');
          const op = image ? photos.put(image, id) : photos.get(id);
          if (image && recipe) photos.put(recipe, 'recipe:' + id);
          tx.oncomplete = () => resolve(op.result);
          tx.onabort = () => reject(tx.error);
        } catch (error) {
          reject(error);
        } finally {
          db.close();
        }
      };
    });
  }
  const fullImage = async id => lastPhoto?.id === id ? lastPhoto.image : imageStore(id);
  // Older prints have just a PNG. They can still be sent as a compact image.
  async function cardSource(work) {
    const id = work.data.finishId;
    const [image, recipe] = await Promise.all([
      fullImage(id).catch(() => null), imageStore('recipe:' + id).catch(() => null)
    ]);
    return {image: image || work.thumb, recipe};
  }
  async function restore(id, img) {
    const src = img.getAttribute('src');
    try {
      const image = await fullImage(id);
      if (!image || img.dataset.finishId !== id || img.getAttribute('src') !== src) return false;
      img.src = image;
      return true;
    } catch {
      return false; // Keep the gallery thumbnail when local storage is unavailable.
    }
  }

  function materials(data) {
    const counts = new Map(), layout = [], details = [];
    const projection=window.localWrap?.project(data);
    const pct=n=>Math.round(n*100)+'%';
    for (const [i, stem] of data.stems.entries()) {
      if (stem.hidden) continue;
      const name = stem.label || studio.lookup(stem.id)?.name || stem.id;
      counts.set(name, (counts.get(name) || 0) + 1);
      const point=projection?.[i],ref=i+1;
      const center=point?' @'+pct(point.x/1000)+','+pct(point.y/1000)+' r'+pct(point.r/1000)+' z'+Math.round(point.z):'';
      const dye=/^#[\da-f]{6}$/i.test(stem.dye)?' '+stem.dye:'';
      layout.push(ref+' '+name+center+dye);
      const marks=[];
      if(stem.crystals)marks.push(stem.crystals===1?'scattered crystals':'pavé crystals');
      if(stem.art){
        const sprays=new Map();
        for(const [x,y,,,hex] of stem.art.spray || []){
          const p=sprays.get(hex)||[x,y,x,y];
          sprays.set(hex,[Math.min(p[0],x),Math.min(p[1],y),Math.max(p[2],x),Math.max(p[3],y)]);
        }
        for(const [color,zone] of sprays)marks.push('mist '+color+' bounds '+zone.map(pct).join(','));
        for(const [x,y,r,t] of stem.art.jewels || [])marks.push(t+' '+pct(x)+','+pct(y)+' r'+pct(r));
      }
      if(marks.length)details.push(ref+' '+name+dye+' '+marks.join(' / '));
    }
    const flowers = Array.from(counts, ([name, n]) => name + ' × ' + n);
    const plate = window.editions?.marks[data.plate];
    let pieces;
    if (data.finishMap?.fromPhoto) {
      pieces = (data.finishMap.wrap || []).map(([label]) => label);
    } else if (plate && !data.changes) {
      pieces = plate.wrap.map(([label]) => label);
    } else {
      const vessels = window.vessels3D;
      const parts = vessels?.items.some(v => v.id === data.vase) ? vessels.parts(data.vase, data.ribbon) : [];
      pieces = parts.filter(p => !data.layers?.[p.id]?.hidden)
        .map(p => p.name + ' ' + (data.layers?.[p.id]?.color || p.color));
      if (data.vase) pieces.unshift((studio.lookup(data.vase)?.name || data.vase)+(data.vaseDye?' '+data.vaseDye:''));
    }
    return ('花材为' + flowers.join('、') + '。' +
      (pieces.length ? '原花器或包装为' + pieces.join('、') + '。' : '图中未露出包装。') +
      '\nCenters x,y from top left, r radius, larger z nearer. Preserve dyes: '+layout.join('; ').slice(0,details.length?1550:2600)+
      (details.length?'\nDetails on each flower face in its own frontal coordinates: '+details.join('; '):'')).slice(0,3600);
  }

  const failures = {
    quota: '本日或本月的试用名额已用完，可继续在本机生成。',
    busy: 'AI 正忙，请稍后再试。',
    invalid: '请检查花作图片和补充说明后再试。',
    timeout: '等待 AI 图片超时，本次请求可能已使用一次试用名额。',
    unavailable: 'AI 包装暂不可用，可继续在本机生成。',
    image: '未收到有效的 AI 图片，可继续在本机生成。'
  };
  async function api(job, path, body) {
    // Allow for a cold start on GET and a full image edit on POST. Never replay a POST.
    const controller = new AbortController();
    const abort = () => controller.abort();
    job.controller.signal.addEventListener('abort', abort, {once:true});
    const timer = setTimeout(abort, body ? 360000 : 90000);
    try {
      const options = {signal:controller.signal, cache:'no-store'};
      if (body) Object.assign(options, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
      });
      const response = await window.fleuraAI.fetch(path, options);
      const payload = await response.json();
      if (!response.ok || payload.error) throw new Error(payload.code || 'unavailable');
      return payload;
    } catch (error) {
      if (controller.signal.aborted && body) throw new Error('timeout');
      throw error;
    } finally {
      clearTimeout(timer);
      job.controller.signal.removeEventListener('abort', abort);
    }
  }
  const briefFor = job => (job.materials ??= materials(job.data)) + '\n' + instructions.value.trim();
  async function showPrompt() {
    const job = current;
    if (!job || !el('prompt').open) return;
    try {
      if (!job.style) {
        el('text').textContent = fleuraLocale.t('正在读取生成指令…');
        job.style = api(job, '/api/finish-style');
      }
      const preset = await job.style;
      if (current !== job || !el('prompt').open) return;
      const key = light.key;
      el('refs').replaceChildren(...[key,preset.anchors[key]].map(k => {
        const img = new Image();
        img.alt = el('lights').querySelector('[data-light="' + k + '"]').textContent;
        img.src = 'assets/renders/' + k + '.webp';
        return img;
      }));
      el('model').textContent = preset.model + ' · ' + preset.size + ' · PNG';
      el('text').textContent = [preset.prompt,preset.lights[key],preset.modes[job.mode],briefFor(job)].join('\n\n');
    } catch {
      job.style = null;
      if (current !== job || !el('prompt').open) return;
      el('text').textContent = fleuraLocale.t('无法读取生成指令，请收起后再试。');
    }
  }
  el('prompt').ontoggle = showPrompt;
  el('lights').onchange = instructions.oninput = showPrompt;
  function setMode(mode) {
    current.mode = mode;
    showPrompt();
    for (const b of el('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    el('guide').textContent = mode === 'wrap'
      ? '保留花枝的高低和朝向，换上花纸与缎带。已有的包装会保留。'
      : '按当前视角成片，保留花器、花枝位置和配色。';
    el('local').textContent = mode === 'wrap' ? '本机包装' : '本机合成';
  }
  for (const b of el('modes').children) b.onclick = () => setMode(b.dataset.mode);
  function phase(next) {
    dialog.dataset.phase = next;
    const finalOnly = next === 'result';
    el('title').textContent = finalOnly ? el('method').textContent : '生成花作成片';
    el('source').hidden = finalOnly;
    dialog.classList.toggle('final-only', finalOnly);
    el('options').hidden = next !== 'options';
    el('pending').hidden = next !== 'pending';
    el('actions').hidden = el('output').hidden = next !== 'result';
    el('message').textContent = '';
    dialog.scrollTop = 0;
  }
  function unavailable(code) {
    start.disabled = true;
    el('recheck').hidden = false;
    el('config').textContent = Object.hasOwn(failures, code) ? failures[code] : failures.unavailable;
  }
  async function check() {
    const job = current;
    if (!job || job.checking) return;
    job.checking = true;
    start.disabled = true;
    el('recheck').hidden = true;
    el('config').textContent = '正在检查 AI 试用名额，首次连接可能需要一分钟。';
    try {
      const {ready, remaining} = await api(job, '/api/ready');
      if (current !== job) return;
      if (remaining?.wrap === 0) return unavailable('quota');
      if (ready !== true || !Number.isInteger(remaining?.wrap) || remaining.wrap < 1) return unavailable();
      el('config').textContent = '今日 AI 包装试用剩余 ' + remaining.wrap + ' 次';
      start.disabled = false;
    } catch (error) {
      if (current === job) unavailable(error.message === 'timeout' ? 'unavailable' : error.message);
    } finally {
      job.checking = false;
    }
  }
  function open(work, canvas, preview, apply) {
    if (dialog.open) return;
    let source;
    try {
      source = canvas.toDataURL('image/png');
      if (!source.startsWith('data:image/png;base64,')) throw Error();
    } catch {
      studio.message('无法读取画布，请重新打开花作。');
      return;
    }
    current = {data: structuredClone(work.data), source, canvas, printModel: work.printModel, preview, apply, controller:new AbortController()};
    instructions.value = '';
    el('prompt').open = false;
    light.select(work);
    setMode('wrap');
    el('original').src = source;
    const [day,dusk] = cardPaper.papers[cardPaper.themeFor(work.data.paper)];
    el('original').style.background = 'radial-gradient(ellipse at 50% 40%,' + day + ',' + dusk + ')';
    el('name').toggleAttribute('data-no-i18n', studio.isCustomTitle(work.data));
    el('name').textContent = studio.displayName(work.data);
    el('home').disabled = save.disabled = view.disabled = false;
    save.textContent = '收藏成片';
    phase('options');
    dialog.showModal();
    check();
  }
  async function finish(local) {
    if (!current || !dialog.open || dialog.dataset.phase !== 'options' || (!local && start.disabled)) return;
    const job = current;
    el('progress').textContent = local ? '正在本机组合花材和包装…' : 'OpenAI 正在生成图片，可能需要几分钟。请保留此页面。';
    el('billing').hidden = local;
    job.data.finishLight=light.key;
    phase('pending');
    close.focus();
    try {
      const out = {};
      job.recipe = local ? cardLink.recipe(job.data, job.mode) : null;
      const image = local
        ? await localWrap(job.data, job.canvas, out, job.mode, job.printModel)
        : (await api(job, '/api/wrap', {
            image:job.source, mode:job.mode, lighting:job.data.finishLight, brief:briefFor(job)
          })).image;
      if (current !== job) return;
      if (typeof image !== 'string' || !image.startsWith('data:image/png;base64,')) throw Error('image');
      result.src = image;
      await result.decode().catch(() => { throw Error('image'); });
      if (current !== job) return;
      const canvas = document.createElement('canvas');
      const ratio = 320 / Math.max(result.naturalWidth, result.naturalHeight);
      canvas.width = Math.max(1, Math.round(result.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(result.naturalHeight * ratio));
      canvas.getContext('2d').drawImage(result, 0, 0, canvas.width, canvas.height);
      const finishId = crypto.randomUUID();
      const data = {...job.data, finishId, finishMethod: local ? 'browser' : job.mode};
      // AI can move the blooms. Retain editable source stems, not stale cutout coordinates.
      if (local) data.finishMap = out.finishMap;
      else delete data.finishMap;
      // Reopen the original editable vessel and stems even after hand tying.
      if (out.vase) {
        data.editPlate = {vase: data.vase, layers: data.layers, vaseDye: data.vaseDye, ...data.editPlate};
        data.vase = out.vase;
        data.layers = {};
        delete data.vaseDye;
      }
      job.work = {id: 'draft', data, thumb: canvas.toDataURL('image/webp', .8)};
      // Reopening Preview after closing this dialog should show the same PNG.
      // Saving it to My Works is still an explicit choice.
      lastPhoto = {id: finishId, image};
      studio.rememberFinish(job.work);
      job.apply?.(job.work, image);
      try {
        await storeResult(job, image);
      } catch {
        // Keep the download available. Save and Preview can retry storage.
      }
      if (current !== job) return;
      result.alt = local ? '本机包装后的花作' : 'AI 包装后的花作';
      el('method').textContent = local ? el('local').textContent : 'AI 包装';
      const card = await postcard.proof(result, job.data);
      if (current !== job) return;
      el('card')?.remove();
      result.after(card);
      download.href = image;
      download.download = 'Fleura-' + new Date().toISOString().slice(0, 10) + '.png';
      phase('result');
      download.focus({preventScroll:true});
    } catch (error) {
      if (current !== job) return;
      phase('options');
      if (local) el('message').textContent = '本机包装失败，请检查花材图片是否载入。';
      else unavailable(error.message);
      (local ? el('message') : el('config')).scrollIntoView({block:'nearest'});
    }
  }
  start.onclick = () => finish(false);
  el('local').onclick = () => finish(true);
  el('recheck').onclick = check;
  el('back').onclick = () => {
    if (!current || current.writing) return;
    current.saved = current.stored = false;
    current.work = null;
    save.disabled = false;
    save.textContent = '收藏成片';
    phase('options');
    check();
    el('local').focus({preventScroll:true});
  };
  async function storeResult(job, image) {
    if (job.stored) return;
    await imageStore(job.work.data.finishId, image, job.recipe);
    if (job !== current) return;
    job.stored = true;
  }
  async function useResult(preview, feature=false) {
    const job = current;
    if (!job?.work || job.writing) return;
    job.writing = true;
    el('home').disabled = save.disabled = view.disabled = true;
    try {
      if (!preview || lastPhoto?.id !== job.work.data.finishId) await storeResult(job, result.src);
      if (job !== current) return;
      if (preview) {
        dialog.close();
        job.preview([job.work], 0);
      } else {
        const saved = studio.saveWork(job.work, true);
        if (!saved) throw Error();
        job.work = saved;
        job.saved = true;
        save.textContent = '打开明信片';
        if(feature)homeEditor.open(saved.id);
        else postcard.open(saved, {image: result.src, recipe: job.recipe});
      }
    } catch {
      if (current === job) el('message').textContent = '本机无法保存成片，请先下载 PNG，再检查浏览器的存储空间和权限。';
    } finally {
      job.writing = false;
      if (job === current) {
        view.disabled = false;
        el('home').disabled = save.disabled = false;
      }
    }
  }
  el('home').onclick=()=>current?.saved?homeEditor.open(current.work.id):useResult(false,true);
  save.onclick = () => current?.saved ? postcard.open(current.work) : useResult(false);
  view.onclick = () => useResult(true);
  close.onclick = () => dialog.close();
  dialog.onclose = () => {
    if (dialog.open) return;
    current?.controller.abort();
    current = null;
    instructions.value = '';
    el('prompt').open = false;
    el('text').textContent = el('model').textContent = '';
    el('refs').replaceChildren();
    for (const img of [el('original'), result]) img.removeAttribute('src');
    el('card')?.remove();
    download.removeAttribute('href');
  };
  window.finishing = {open, restore, fullImage, cardSource};
})();
