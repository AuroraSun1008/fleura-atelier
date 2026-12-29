// Public site: compose flowers and wrapping entirely in this browser.
(() => {
  'use strict';
  const dialog = document.createElement('dialog');
  dialog.id = 'finishing';
  dialog.setAttribute('aria-labelledby', 'finish-title');
  dialog.innerHTML = `
    <div class="dialog-top">
      <h2 id="finish-title">包装成片</h2>
      <button id="finish-close" aria-label="关闭包装面板"><svg><use href="#close"/></svg></button>
    </div>
    <div class="finish-layout">
      <figure id="finish-source">
        <img id="finish-original" alt="原作">
        <figcaption>原作 <span id="finish-name"></span></figcaption>
      </figure>
      <div id="finish-options">
        <div class="finish-copy">
          <h3>生成花作成片</h3>
          <p id="finish-guide"></p>
        </div>
        <div id="finish-modes" role="group" aria-label="成片方式">
          <button data-mode="wrap">包成手捧花</button>
          <button data-mode="keep">保留原造型</button>
        </div>
        ${coverFinish.create()}
        <p class="finish-notice">图片在当前浏览器中处理，可下载为透明 PNG。</p>
        <div class="finish-controls">
          <button class="finish-primary" id="finish-local">开始包装</button>
        </div>
      </div>
      <div id="finish-pending" role="status" hidden>
        <div class="finish-bloom" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <h3>包装中</h3>
        <p id="finish-progress"></p>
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
  const close = el('close');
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
  const fullImage = id => lastPhoto?.id === id ? lastPhoto.image : imageStore(id);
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

  function setMode(mode) {
    current.mode = mode;
    for (const b of el('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === mode);
    el('guide').textContent = mode === 'wrap'
      ? '保留花枝的高低和朝向，换上花纸与缎带。已有的包装会保留。'
      : '按当前视角成片，保留花器、花枝位置和配色。';
    el('local').textContent = mode === 'wrap' ? '开始包装' : '生成成片';
  }
  for (const b of el('modes').children) b.onclick = () => setMode(b.dataset.mode);
  function phase(next) {
    dialog.dataset.phase = next;
    const finalOnly = next === 'result';
    el('source').hidden = finalOnly;
    dialog.classList.toggle('final-only', finalOnly);
    el('options').hidden = next !== 'options';
    el('pending').hidden = next !== 'pending';
    el('actions').hidden = el('output').hidden = next !== 'result';
    el('message').textContent = '';
    dialog.scrollTop = 0;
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
    current = {data: structuredClone(work.data), source, canvas, printModel: work.printModel, preview, apply};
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
  }
  async function finish() {
    if (!current || dialog.dataset.phase !== 'options') return;
    const job = current;
    el('progress').textContent = '正在本机组合花材和包装…';
    job.data.finishLight=light.key;
    phase('pending');
    close.focus();
    const error = '本机包装失败，请检查花材图片是否载入。';
    try {
      const out = {};
      job.recipe = cardLink.recipe(job.data, job.mode);
      const image = await localWrap(job.data, job.canvas, out, job.mode, job.printModel);
      if (current !== job) return;
      if (!image?.startsWith('data:image/png;base64,')) throw Error();
      result.src = image;
      await result.decode();
      if (current !== job) return;
      const canvas = document.createElement('canvas');
      const ratio = 320 / Math.max(result.naturalWidth, result.naturalHeight);
      canvas.width = Math.max(1, Math.round(result.naturalWidth * ratio));
      canvas.height = Math.max(1, Math.round(result.naturalHeight * ratio));
      canvas.getContext('2d').drawImage(result, 0, 0, canvas.width, canvas.height);
      const finishId = crypto.randomUUID();
      const data = {...job.data, finishId, finishMethod: 'browser', finishMap: out.finishMap};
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
      el('method').textContent = job.mode === 'wrap' ? '本机包装' : '本机合成';
      const card = await postcard.proof(result, job.data);
      if (current !== job) return;
      el('card')?.remove();
      result.after(card);
      download.href = image;
      download.download = 'Fleura-' + new Date().toISOString().slice(0, 10) + '.png';
      phase('result');
      download.focus({preventScroll:true});
    } catch {
      if (current !== job) return;
      phase('options');
      el('message').textContent = error;
      el('message').scrollIntoView({block:'nearest'});
    }
  }
  el('local').onclick = finish;
  el('back').onclick = () => {
    if (!current || current.writing) return;
    current.saved = current.stored = false;
    current.work = null;
    save.disabled = false;
    save.textContent = '收藏成片';
    phase('options');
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
    current = null;
    for (const img of [el('original'), result]) img.removeAttribute('src');
    el('card')?.remove();
    download.removeAttribute('href');
  };
  window.finishing = {open, restore, fullImage, cardSource};
})();
