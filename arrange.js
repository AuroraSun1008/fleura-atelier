(() => {
  'use strict';

  const W = 900, FLOOR = 818, CENTER = W / 2;
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const random = (n) => n * (2 * Math.random() - 1);
  const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
  const flowers = new Map(window.flowers.map(f => [f.id, f]));
  const vases = new Map(window.vases.map(v => [v.id, v]));
  const heights = { moon: 230, bowl: 145, celadon: 272 };
  const radii = {
    poppy: 73, peony: 90, cosmos: 55, calla: 67, tulip: 52,
    ranunculus: 63, gypsophila: 91, eucalyptus: 78, delphinium: 72, grass: 90,
  };

  // The photographic front view uses Canvas 2D. It can share the complete
  // catalog with the spatial editor even when WebGL isn't available.
  const photos = !!(window.flora3D && window.vessels3D && window.paintPhotoStage && window.hitPhotoStage);
  window.registerFlatAsset = item => {
    if (!photos) return;
    const isVase = item.kind === '花器' || item.kind === '包装';
    const list = isVase ? window.vases : window.flowers;
    const map = isVase ? vases : flowers;
    const index = list.findIndex(entry => entry.id === item.id);
    if (index === -1) list.push(item);
    else list[index] = item;
    map.set(item.id, item);
    if (!isVase) radii[item.id] = item.r;
  };
  if (photos) {
    window.flora3D.items.forEach(window.registerFlatAsset);
    window.vessels3D.items.forEach(window.registerFlatAsset);
  }

  // The upper portion is rigid. Below the last leaves, vary only stem length.
  const joints = {
    poppy: 432, peony: 535, cosmos: 521, calla: 410, tulip: 515,
    ranunculus: 492, gypsophila: 510, eucalyptus: 540, delphinium: 557, grass: 486,
  };
  const reach = { eucalyptus: 1.3, delphinium: 1.45, grass: 1.2, calla: 1.25, tulip: 1.22 };
  const radius = s => radii[s.id] * s.size;
  const isDye = hex => typeof hex === 'string' && /^#[\da-f]{6}$/i.test(hex);
  const sprites = new Map();
  let loading;

  function preload() {
    if (loading) return loading;
    const load = async (directory, item) => {
      const image = new Image();
      image.src = 'assets/' + directory + '/' + item.id + '.webp';
      await image.decode();
      const sprite = { image };
      if (directory === 'botanical') {
        // Coarse alpha masks let a pointer select the visible stem behind a gap.
        const mask = document.createElement('canvas');
        mask.width = Math.ceil(item.w / 4);
        mask.height = Math.ceil(item.h / 4);
        const ctx = mask.getContext('2d');
        ctx.drawImage(image, 0, 0, mask.width, mask.height);
        try {
          sprite.mask = ctx.getImageData(0, 0, mask.width, mask.height);
        } catch { /* A file:// preview can still use bloom hit testing. */ }
      }
      sprites.set(item.id, sprite);
    };
    loading = Promise.all([
      ...window.vases.map(v => load('vases', v)),
      ...window.flowers.map(f => load('botanical', f)),
    ]);
    return loading;
  }

  function vessel(id) {
    const v = vases.get(id);
    if (photos) return { id, y: FLOOR - v.mouthY };
    const height = heights[id], ratio = height / v.h, width = v.w * ratio;
    const left = CENTER - width / 2, top = FLOOR - height;
    return {
      id, width, height, left, top,
      x: left + v.x * ratio, y: top + v.y * ratio, rx: v.rx * ratio, ry: v.ry * ratio,
    };
  }

  function shadow(ctx, v) {
    function spot(x, y, a, b, opacity) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(a, b);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      grad.addColorStop(0, 'rgba(61,43,24,' + opacity + ')');
      grad.addColorStop(1, 'rgba(77,54,30,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    const contact = v.width * (v.id === 'celadon' ? .35 : .28);
    spot(CENTER + 63, FLOOR - 10, v.width * 1.09, 40, .13);
    spot(CENTER + 22, FLOOR - 1, contact * 2.1, 18, .19);
    spot(CENTER, FLOOR - 3, contact * 1.19, 10, .44);
  }

  // Keep the stem end just inside the front lip as the flower moves.
  function geometry(s, v, sway = 0, spring = 1) {
    const f = flowers.get(s.id);
    const slot = .71 * s.slot;
    const bx = v.x + v.rx * slot, by = v.y + v.ry * Math.sqrt(1 - slot * slot) + 8;
    const x = bx + (s.x - bx) * spring + sway * (by - s.y);
    const y = by + (s.y - by) * spring + sway * (s.x - bx);
    const scale = radius(s) / f.r * spring;
    const sign = s.flip ? -1 : 1;
    const offset = (f.bx - f.x) * scale * sign;
    const length = Math.sqrt(Math.max(1, (bx - x) ** 2 + (by - y) ** 2 - offset ** 2));
    const angle = Math.atan2(by - y, bx - x) - Math.atan2(length, offset);
    const split = Math.min(joints[s.id], f.y + Math.floor(.84 * length / scale));
    const joint = (split - f.y) * scale;
    const stretch = (length - joint) / (f.by - split);
    return { x, y, scale, sign, angle, split, joint, stretch };
  }

  function drawStem(ctx, s, g, opacity) {
    const f = flowers.get(s.id), image = sprites.get(s.id)?.image;
    if (!image) return;
    const { x, y, scale, sign, angle, split, joint, stretch } = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(sign, 1);
    ctx.globalAlpha *= opacity;
    const left = -f.x * scale, w = f.w * scale;
    // Slight overlap prevents a light seam between rotated image sections.
    ctx.drawImage(image, 0, split, f.w, f.h - split,
      left, joint, w, (f.h - split) * stretch);
    const bloom = s.dye && window.flowerDye ? flowerDye.tint(image, s.dye) : image;
    ctx.drawImage(bloom, 0, 0, f.w, split + 2,
      left, -f.y * scale, w, (split + 2) * scale);
    ctx.restore();
  }

  function example() {
    const stems = [
      ['grass', 343, 179, 1.01, -.7, true],
      ['gypsophila', 569, 311, .96, .39, true],
      ['eucalyptus', 693, 374, .93, .74],
      ['cosmos', 285, 297, .87, -.26, true],
      ['poppy', 438, 224, 1.04, -.06],
      ['eucalyptus', 256, 430, .89, -.48, true],
      ['poppy', 568, 410, .84, .41],
      ['peony', 398, 389, .99, -.11],
    ].map(([id, x, y, size, slot, flip = false]) => ({ uid: uid(), id, x, y, size, slot, flip }));
    return { vase: 'moon', stems };
  }

  window.createArrangement = function createArrangement(canvas, onChange = () => {}) {
    const ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let v = vessel('moon'), vaseDye, stems = [], selected = null;
    let dyeStart = null;
    let drag = null, entering = null, visible = true, frame = 0, lastFrame = 0, dirty = true;
    const past = [], future = [];
    const snapshot = () => ({ vase: v.id, ...(vaseDye ? { vaseDye } : {}), stems: stems.map(s => ({ ...s })) });
    const front = () => ({ vase: v.id, vaseDye, stems, elevation: 0 });
    const selection = () => stems.find(s => s.uid === selected);
    const state = () => ({ ...snapshot(), selected, canUndo: !!past.length, canRedo: !!future.length });
    const checkpoint = () => ({ ...snapshot(), selected });

    function paintLegacy(target, time, editing) {
      const source = sprites.get(v.id)?.image;
      const image = source && vaseDye ? window.flowerDye.vesselImage(source, vaseDye) : source;
      const drawVase = () => image && target.drawImage(image, v.left, v.top, v.width, v.height);
      const animate = editing && !reduced.matches;
      target.save();
      shadow(target, v);
      drawVase();
      let focus;
      for (const s of stems) {
        let sway = 0, spring = 1, opacity = 1;
        if (animate && s.uid !== selected) {
          const phase = time * .001 + 5 * s.slot;
          sway = .0038 * Math.sin(phase * .95) + .002 * Math.sin(phase * 1.67);
        }
        if (animate && entering?.uid === s.uid) {
          const t = Math.max(0, time - entering.start) / 1000;
          if (t >= .72) entering = null;
          else {
            opacity = clamp(t * 7, 0, 1);
            spring = 1 - .25 * Math.cos(11 * t) * Math.exp(-6 * t);
            sway += .06 * Math.sin(12 * t) * Math.exp(-5 * t);
          }
        }
        const g = geometry(s, v, sway, spring);
        drawStem(target, s, g, opacity);
        if (editing && s.uid === selected) focus = { ...g, r: radius(s) * spring, opacity };
      }
      if (stems.length) {
        // Only the front half of the rim and the body occlude the stems.
        target.save();
        target.beginPath();
        target.ellipse(v.x, v.y, v.rx, v.ry, 0, 0, Math.PI);
        target.lineTo(v.left, v.y);
        target.lineTo(v.left, FLOOR);
        target.lineTo(v.left + v.width, FLOOR);
        target.lineTo(v.left + v.width, v.y);
        target.closePath();
        target.clip();
        drawVase();
        target.restore();
      }
      target.restore();
      return focus;
    }
    function paint(target, time, editing) {
      let focus;
      if (photos) {
        window.paintPhotoStage(target, front(), repaint);
        if (editing && selected) {
          const stem = selection();
          if (stem) focus = { x: stem.x, y: stem.y, r: radius(stem) * 1.19, opacity: 1 };
        }
      } else focus = paintLegacy(target, time, editing);
      if (focus) {
        target.save();
        target.globalAlpha *= focus.opacity;
        target.beginPath();
        target.arc(focus.x, focus.y, focus.r + 9, 0, Math.PI * 2);
        target.strokeStyle = 'rgba(255,252,242,.68)';
        target.lineWidth = 3;
        target.stroke();
        target.strokeStyle = 'rgba(103,33,25,.65)';
        target.lineWidth = 1.25;
        target.stroke();
        target.restore();
      }
    }

    function queue() {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function repaint() {
      dirty = true;
      queue();
    }
    function tick(time) {
      frame = 0;
      if (!visible || document.hidden) return;
      if (dirty || entering || time - lastFrame > 32) {
        const ratio = canvas.width / W;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, W, W);
        paint(ctx, time, true);
        lastFrame = time;
        dirty = false;
      }
      if (!photos && !reduced.matches && (entering || stems.length > (selected ? 1 : 0))) queue();
    }
    function resize() {
      const width = clamp(Math.round(canvas.clientWidth * devicePixelRatio), W, W * 2);
      if (canvas.width !== width || canvas.height !== width) canvas.width = canvas.height = width;
      repaint();
    }

    function constrain(s) {
      s.size = clamp(s.size, .45, 1.8);
      const r = radius(s);
      const margin = r * (photos ? 1.19 : reach[s.id] || 1.08) + 6;
      s.x = clamp(s.x, margin, W - margin);
      s.y = clamp(s.y, margin, v.y - r * 1.12 - 6);
    }
    function change() {
      if (entering && !stems.some(s => s.uid === entering.uid)) entering = null;
      repaint();
      onChange(state());
    }
    function commit(before) {
      past.push(before);
      if (past.length > 80) past.shift();
      future.length = 0;
      change();
    }
    function restore(data) {
      drag = entering = dyeStart = null;
      v = vessel(vases.has(data?.vase) ? data.vase : 'moon');
      vaseDye = isDye(data?.vaseDye) ? data.vaseDye : undefined;
      const seen = new Set();
      stems = [];
      for (const row of Array.isArray(data?.stems) ? data.stems : []) {
        if (!flowers.has(row?.id)) continue;
        const item = {
          id: row.id, uid: row.uid && !seen.has(row.uid) ? row.uid : uid(),
          size: Number.isFinite(row.size) ? row.size : 1, flip: !!row.flip,
          slot: Number.isFinite(row.slot) ? clamp(row.slot, -1, 1) : 0,
          x: Number.isFinite(row.x) ? row.x : CENTER,
          y: Number.isFinite(row.y) ? row.y : v.y - 320,
        };
        if (photos && row.sprite) item.sprite = row.sprite;
        if (isDye(row.dye)) item.dye = row.dye;
        const art=window.petalArt?.clean(row.art);
        if (art) item.art=art;
        constrain(item);
        stems.push(item);
        seen.add(item.uid);
      }
      selected = seen.has(data?.selected) ? data.selected : null;
      change();
    }
    function edit(action) {
      const s = selection();
      if (!s) return;
      const before = checkpoint();
      if (action(s) === false) return;
      constrain(s);
      commit(before);
    }
    function select(id) {
      const next = stems.some(s => s.uid === id) ? id : null;
      if (selected === next) return;
      selected = next;
      change();
    }

    function local(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) * W / (rect.width || W),
        y: (clientY - rect.top) * W / (rect.height || W),
      };
    }
    function hit(x, y) {
      let near = null;
      if (photos) {
        const id = window.hitPhotoStage(front(), x, y);
        if (id) return stems.find(s => s.uid === id);
        return stems.findLast(s => Math.hypot(x - s.x, y - s.y) <= radius(s) + 12);
      }
      for (let i = stems.length - 1; i >= 0; i--) {
        const s = stems[i], f = flowers.get(s.id), g = geometry(s, v);
        const dx = x - g.x, dy = y - g.y;
        const mask = sprites.get(s.id)?.mask;
        if (mask && y < v.y + v.ry) {
          const a = Math.sin(g.angle), b = Math.cos(g.angle);
          const u = f.x + g.sign * (dx * b + dy * a) / g.scale;
          const h = -dx * a + dy * b;
          const p = h < g.joint ? f.y + h / g.scale : g.split + (h - g.joint) / g.stretch;
          if (u >= 0 && u < f.w && p >= 0 && p < f.h) {
            const index = Math.floor(p / f.h * mask.height) * mask.width + Math.floor(u / f.w * mask.width);
            if (mask.data[4 * index + 3] > 50) return s;
          }
        }
        if (!near && Math.hypot(dx, dy) <= radius(s) + 12) near = s;
      }
      return near;
    }
    function down(e) {
      if (drag || e.button !== 0) return;
      const point = local(e.clientX, e.clientY);
      const s = hit(point.x, point.y);
      if (!s) return select(null);
      e.preventDefault();
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
      entering = null;
      drag = { s, id: e.pointerId, point, before: checkpoint(), x: s.x, y: s.y, moved: false };
      canvas.style.cursor = 'grabbing';
      select(s.uid);
      repaint();
    }
    function movePointer(e) {
      const p = local(e.clientX, e.clientY);
      if (!drag) {
        canvas.style.cursor = hit(p.x, p.y) ? 'grab' : '';
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = p.x - drag.point.x, dy = p.y - drag.point.y;
      if (!drag.moved && Math.hypot(dx, dy) < 3) return;
      drag.moved = true;
      drag.s.x = drag.x + dx;
      drag.s.y = drag.y + dy;
      constrain(drag.s);
      repaint();
    }
    function up(e) {
      if (e.pointerId !== drag?.id) return;
      const { before, moved } = drag;
      drag = null;
      canvas.style.cursor = '';
      if (e.type === 'pointercancel') restore(before);
      else if (moved) commit(before);
    }
    function insert(s) {
      const before = checkpoint();
      constrain(s);
      stems.push(s);
      selected = s.uid;
      entering = photos || reduced.matches ? null : { uid: s.uid, start: performance.now() };
      commit(before);
      return selected;
    }
    // Prefer open spaces, while keeping the first few flowers near the center.
    function placement(id) {
      let best, score = -Infinity;
      for (let i = 0; i < 28; i++) {
        const x = CENTER + random(stems.length ? 260 : 44);
        const y = v.y - 307 + random(stems.length ? 154 : 34);
        const spacing = Math.min(220, ...stems.map(s => Math.hypot(x - s.x, y - s.y) - radius(s)));
        const value = Math.min(spacing, radii[id] + 32) - Math.hypot(x - CENTER, y - v.y + 324) * .22;
        if (value > score) { score = value; best = { x, y }; }
      }
      return best;
    }

    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', movePointer);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    document.addEventListener('visibilitychange', repaint);
    reduced.addEventListener('change', repaint);
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) repaint();
    }).observe(canvas);
    resize();
    const ready = !photos && preload().then(repaint);

    return {
      snapshot, example, select,
      get ready() {
        if (!photos) return ready;
        // Start loading even if an export is requested before the next paint.
        paint(ctx, performance.now(), true);
        return window.photoReady();
      },
      get state() { return state(); },
      renderTo(target) {
        if (!photos) return paint(target, 0, false);
        // The stage clears its own canvas. Composite over the chosen paper.
        const layer = document.createElement('canvas');
        layer.width = layer.height = target.canvas.width;
        window.paintPhotoStage(layer, front());
        target.drawImage(layer, 0, 0, W, W);
      },
      decorate(uid, art) {
        const s=selection();
        if (s?.uid!==uid) return;
        const before=checkpoint();
        if (art) s.art=art; else delete s.art;
        commit(before);
      },
      dye(hex, final = true) {
        const s = selection();
        if (!s || (hex !== null && !isDye(hex))) return;
        dyeStart ??= checkpoint();
        if (hex) s.dye = hex;
        else delete s.dye;
        if (!final) { repaint(); onChange(state(), true); return; }
        const before = dyeStart;
        dyeStart = null;
        if (before.stems.find(item => item.uid === s.uid)?.dye !== s.dye) commit(before);
        else change();
      },
      add(id, clientX, clientY, sprite) {
        if (!flowers.has(id)) return;
        const { x, y } = Number.isFinite(clientX) && Number.isFinite(clientY)
          ? local(clientX, clientY) : placement(id);
        return insert({
          uid: uid(), id, x, y, ...(photos && sprite ? { sprite } : {}), size: 1 + random(.08),
          slot: clamp((x - CENTER) / 390 + random(.26), -1, 1), flip: Math.random() < .5,
        });
      },
      duplicate() {
        const s = selection();
        if (!s) return;
        const dx = radius(s) * 1.35;
        return insert({ ...s, uid: uid(), x: s.x + (s.x > CENTER ? -dx : dx),
          y: s.y + (s.y < 320 ? 42 : -42), slot: -s.slot, flip: !s.flip });
      },
      replace(id, sprite) {
        if (!flowers.has(id)) return;
        edit(s => {
          s.id = id;
          if (photos && sprite) s.sprite = sprite;
          else delete s.sprite;
        });
      },
      setVaseDye(hex, final = true) {
        if (hex !== null && !isDye(hex)) return;
        dyeStart ??= checkpoint();
        vaseDye = hex || undefined;
        if (!final) { repaint(); onChange(state(), true); return; }
        const before = dyeStart;
        dyeStart = null;
        if (before.vaseDye !== vaseDye) commit(before);
        else change();
      },
      setVase(id) {
        if (!vases.has(id) || v.id === id) return;
        const before = checkpoint(), oldY = v.y;
        v = vessel(id);
        vaseDye = dyeStart = null;
        for (const s of stems) {
          s.y += v.y - oldY;
          constrain(s);
        }
        commit(before);
      },
      undo() { if (past.length) { future.push(checkpoint()); restore(past.pop()); } },
      redo() { if (future.length) { past.push(checkpoint()); restore(future.pop()); } },
      arrange(data) {
        const before = checkpoint();
        restore(data);
        commit(before);
      },
      load(data) { past.length = future.length = 0; restore(data); },
      remove() { edit(s => { stems.splice(stems.indexOf(s), 1); selected = null; }); },
      clear() {
        if (!stems.length) return;
        const before = checkpoint();
        stems = [];
        entering = selected = null;
        commit(before);
      },
      scale(factor) { if (Number.isFinite(factor) && factor > 0) edit(s => { s.size *= factor; }); },
      flip() { edit(s => { s.flip = !s.flip; }); },
      move(dx, dy) { if (Number.isFinite(dx) && Number.isFinite(dy)) edit(s => { s.x += dx; s.y += dy; }); },
      layer(direction = 1) {
        edit(s => {
          const i = stems.indexOf(s), j = i + Math.sign(direction);
          if (!stems[j] || i === j) return false;
          [stems[i], stems[j]] = [stems[j], stems[i]];
        });
      },
    };
  };
})();
