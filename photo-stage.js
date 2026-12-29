// Front-view botanical photographs. Positions use the same orthographic frame as spatial.js.
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const cache = new Map(), pending = new Set(), updates = new Set();
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function asset(path, refresh, fallback) {
    let entry = cache.get(path);
    if (!entry) {
      const img = new Image();
      entry = { img, waiting: new Set() };
      cache.set(path, entry);
      const done = new Promise(resolve => {
        img.onload = () => { entry.ready = true; resolve(); };
        img.onerror = () => {
          if (fallback && !entry.fallback) {
            entry.fallback = true;
            img.src = fallback;
          } else {
            entry.failed = true;
            resolve();
          }
        };
      });
      pending.add(done);
      done.then(() => {
        pending.delete(done);
        for (const fn of entry.waiting) updates.add(fn);
        entry.waiting.clear();
        queueMicrotask(() => {
          const jobs = [...updates];
          updates.clear();
          for (const fn of jobs) fn();
        });
      });
      img.src = path;
    }
    if (!entry.ready && !entry.failed && typeof refresh === 'function') entry.waiting.add(refresh);
    return entry.ready ? entry : null;
  }
  window.photoReady = async () => {
    while (pending.size) await Promise.all([...pending]);
  };
  function maskFor(photo){
    if(!photo.mask){
      const tile=document.createElement('canvas');tile.width=tile.height=96;
      const ctx=tile.getContext('2d');ctx.drawImage(photo.img,0,0,96,96);
      try{photo.mask=ctx.getImageData(0,0,96,96).data}
      catch{return null}
    }
    return photo.mask;
  }
  function opaque(photo,u,v){
    if(!photo||u<0||v<0||u>=1||v>=1)return false;
    const mask=maskFor(photo);
    return !mask||mask[(Math.floor(u*96)+Math.floor(v*96)*96)*4+3]>40;
  }
  // A sprite's nominal stalk end can land in empty space, especially on
  // curved branches. Find the nearest solid point on the undyed cutout,
  // then apply the same reflection, scale and rotation as the flower.
  function socket(photo, hint) {
    if (!photo) return hint;
    if (photo.socket?.hint === hint) return photo.socket.point;
    const [x,y] = hint;
    const mask = maskFor(photo);
    if (!mask) return hint;
    let best = Infinity, point = hint;
    for (let i=0; i<96*96; i++) {
      const alpha = mask[i*4+3];
      if (alpha<70) continue;
      const u = (i%96+.5)/96-.5, v = (Math.floor(i/96)+.5)/96-.5;
      // Prefer a fully opaque landing within six texels over a faint edge.
      const d = (x-u)**2+(y-v)**2 + ((1-alpha/255)*6/96)**2;
      if (d<best) { point=[u,v]; best=d; }
    }
    photo.socket = {hint,point};
    return point;
  }
  function flowerPhoto(f, refresh) {
    const original = flora3D.items.find(it=>it.id===f.id)?.src || 'assets/heads/'+f.id+'.webp';
    if (!f.sprite || !/^[a-z0-9-]+$/i.test(f.sprite)) return asset(original,refresh);
    const path = window.specimens?.path?.(f) || 'assets/specimens/'+f.sprite+'.webp';
    return asset(path,refresh,original);
  }

  // Vertical positions of the knot and the edges of the foremost fold in each cutout.
  const paper = {
    ...Object.fromEntries(Object.keys(window.petalArt?.ribbons||{}).map(id=>[id,[.615,.225,.47]])),
    ivory: [.597, .24, .48], blush: [.593, .26, .49], kraft: [.58, .26, .47],
    journal: [.60, .27, .48], sage: [.607, .26, .45], noir: [.612, .26, .47],
    lilac: [.58, .27, .48], polka: [.566, .18, .36], periwinkle: [.583, .28, .45],
    'snow-lace': [.53, .24, .435]
  };
  const center = [0,.12], stalkEnds = {
    chamomile:[-.07,.45], mimosa:[-.19,.45], 'lily-valley':[-.38,.39], astilbe:[-.10,.46],
    lunaria:[-.07,.46], amaranth:[.23,-.33], fritillaria:[.03,-.41],
    bougainvillea:[-.025,.405], wisteria:[.015,-.42], magnolia:[.07,.435], lemon:[.07,.43], orange:[0,.43],
    eucalyptus: [-.16,.465], olive: [-.05,.46], fern: [.075,.455], 'gold-fern': [-.1,.46],
    grass: [-.16,.46], 'silver-leaf': [0,.465], pine: [-.03,.45], berries: [-.04,.46],
    'white-mist': [0,.46], 'white-feather': [-.16,.455], gypsophila: [-.05,.46],
    'pink-nerine': [0,.28], 'white-nerine': [0,.28], calla: [-.14,.43], 'purple-calla': [-.075,.42],
    lavender: [0,.455], gladiolus: [0,.45], delphinium: [0,.4], 'white-stock': [0,.45]
  };
  function project(state, refresh) {
    const angle = (state.angle || 0)*rad, elev = (state.elevation ?? 10)*rad;
    const c = Math.cos(angle), s = Math.sin(angle), ct = Math.cos(elev), st = Math.sin(elev);
    const def = window.vessels3D.items.find(v => v.id === state.vase) || window.vessels3D.items[0];
    const v = def.id, wrap = paper[v], baseY = 450 + (368-def.mouthY)*ct;
    const bottom = 450 + 368*ct;
    const poses = (state.stems || []).map(f => {
      const info = window.flora3D.items.find(z => z.id === f.id);
      if (!info) return null;
      const dx = (f.x ?? 450)-450, dy = (f.y ?? 300)-450, dz = f.z || 0;
      const depth = dx*s + dz*c;
      const x = 450 + dx*c - dz*s, y = 450 + dy*ct + depth*st;

      const yaw = (f.yaw || 0)*rad-angle, tilt = (f.tilt || 0)*rad;
      const roll = -(f.roll || 0)*rad;
      const opening = f.id.endsWith('rose') ? f.opening || 0 : 0;
      const span = 2*info.r*(f.size ?? 1)*(info.kind === '枝叶' ? 1.15 : 1.19)*(1 + .072*opening);
      const photo = flowerPhoto(f,refresh);
      const specimen = f.sprite && photo && !photo.fallback;
      const aspect = specimen ? photo.img.naturalWidth / photo.img.naturalHeight : 1;
      const w = span*Math.min(1,aspect)*(.72+.28*Math.abs(Math.cos(yaw)))*(f.flip ? -1 : 1);
      const h = span*Math.min(1,1/aspect)*(.74+.26*Math.abs(Math.cos(tilt-elev)));
      // The proxy may be a full spray. Its specimen can be a single blossom.
      const hint = specimen && !f.sprite.endsWith('-calla') ? center : stalkEnds[f.id] || center;
      const [ax,ay] = socket(photo,hint);
      const endX = x + w*ax*Math.cos(roll)-h*ay*Math.sin(roll);
      const endY = y + w*ax*Math.sin(roll)+h*ay*Math.cos(roll);
      return { f, info, x, y, w, h, endX, endY, roll, z: depth*ct-dy*st, photo };
    }).filter(Boolean).sort((a,b) => a.z-b.z);
    const image = asset(def.src || 'assets/supports/'+v+'.webp',refresh);
    const height = wrap ? (bottom-baseY+21)/(1-wrap[0]) : (bottom-baseY+5)/(1-def.photo[1]);
    const width = wrap ? clamp(poses.reduce((max,p)=>Math.max(max,Math.abs(p.x-450)+Math.abs(p.w)*.4),195)*1.87,432,631) : def.photo[0];
    const top = wrap ? baseY-329 : baseY-def.photo[1]*height;
    function rim(x) {
      if (!wrap) return baseY+Math.max(2,def.rx*.07);
      const u = clamp(Math.abs(x-450)*2/width, 0, 1);
      return top + (baseY-top)/wrap[0]*(wrap[2]-.083 - (wrap[2]-wrap[1]+.055)*u);
    }
    const leaf = poses.some(p=>p.info.kind==='主花') ? asset('assets/heads/eucalyptus.webp',refresh) : null;
    return { poses, def, wrap, top, width, height, bottom, image, baseY, rim, leaf };
  }
  function shadow(ctx, scale, blur, alpha) {
    ctx.shadowBlur = blur*scale;
    ctx.shadowOffsetX = 1.6*scale;
    ctx.shadowOffsetY = 4*scale;
    ctx.shadowColor = 'rgba(44,27,16,'+alpha+')';
  }
  function stem(ctx,p,frame,behind=false) {
    const {f,endX:x,endY:y} = p;
    const {wrap,baseY,def} = frame;
    const slot = clamp(f.slot ?? (x-450)/310,-1,1);
    const side = Math.sin((f.seed || 0)*1.8);
    const end = 450 + slot * (wrap ? 10 : Math.min(def.rx*.57,frame.width*.09));
    const d = baseY-y;
    const thick = (p.info.kind === '主花' ? 5.6 : 3.6)*(f.size || 1);
    ctx.beginPath();
    ctx.moveTo(end,baseY+10);
    ctx.bezierCurveTo(end+(x-end)*.15,baseY-d*.37,x+side*28,y+d*.32,x,y);
    ctx.save();
    ctx.lineCap = 'round';
    for (const [ratio,tint] of [[1,'#3d4527'],[.76,'#667039'],[.37,'#838946']]) {
      ctx.lineWidth = thick*ratio;
      ctx.strokeStyle = tint;
      ctx.stroke();
      ctx.translate(-thick*.12,0);
    }
    ctx.restore();
    if (behind || !frame.leaf || p.info.kind!=='主花' || d<65) return;
    // A single photographed leaf from the eucalyptus cutout, rooted on the cubic above.
    const leaf=frame.leaf.img;
    const unit=leaf.naturalWidth/425;
    const seed=f.seed||0;
    const dir=seed%2>.95 ? 1 : -1;
    for(let i=0;i<(wrap || d>220 ? 2 : 1);i++){
      const t=(wrap ? .49 : .27)+.075*Math.sin(seed)+i*.235,q=1-t;
      const bezier=(a,b,c,d)=>q*q*q*a+3*q*q*t*b+3*q*t*t*c+t*t*t*d;
      const lx=bezier(end,end+(x-end)*.15,x+side*28,x);
      const ly=bezier(baseY+10,baseY-d*.37,y+d*.32,y);
      const l=Math.min(wrap ? 105 : 76,d*.47)*clamp(f.size||1,.75,1.22);
      ctx.save();
      ctx.translate(lx,ly);
      ctx.scale((i ? -dir : dir),1);
      ctx.rotate(-.55-.35*Math.cos(seed+i)-.22*i);
      ctx.scale(l/125,l*.493/111);
      ctx.translate(-187,-352);
      ctx.beginPath();
      ctx.moveTo(183,348);ctx.lineTo(201,306);
      ctx.lineTo(232,276);ctx.lineTo(272,279);ctx.lineTo(306,312);
      ctx.lineTo(312,394);ctx.lineTo(212,393);ctx.lineTo(182,353);
      ctx.closePath();ctx.clip();
      ctx.drawImage(leaf,181*unit,276*unit,131*unit,118*unit,181,276,131,118);
      ctx.restore();
    }
  }
  function head(ctx,p,scale) {
    if (!p.photo) return;
    ctx.save();
    ctx.translate(p.x,p.y);
    ctx.rotate(p.roll);
    if (p.w < 0) ctx.scale(-1,1);
    const w = Math.abs(p.w), h = p.h;
    shadow(ctx,scale,clamp(w*.055,3,12),.29);
    const face=flowerDye.tint(p.photo.img,p.f.dye);
    ctx.drawImage(p.f.art?petalArt.image(face,p.f):face,-w/2,-h/2,w,h);
    if (p.f.crystals && p.f.id.endsWith('lily')) {
      ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
      for (let i=0;i<(p.f.crystals===1 ? 3 : 6);i++) {
        const angle = i*2.4+.3, radius=.245+.065*Math.sin(i*3.8);
        const x=w*radius*Math.cos(angle),y=h*radius*Math.sin(angle),r=w*.018;
        const g=ctx.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r);
        g.addColorStop(0,'#fff');g.addColorStop(.6,'#e9f3fa');g.addColorStop(1,'#817975');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }
  window.paintPhotoStage = (target,state,rerender,solo) => {
    const ctx = target.getContext ? target.getContext('2d') : target;
    const canvas = ctx.canvas, scale = canvas.width/900;
    const frame = project(state,rerender);
    const {poses,wrap,top,width,height,image,bottom,baseY,rim} = frame;
    const left = 450-width/2;
    ctx.save();
    ctx.setTransform(scale,0,0,canvas.height/900,0,0);
    ctx.clearRect(0,0,900,900);
    ctx.imageSmoothingEnabled = true;ctx.imageSmoothingQuality='high';
    if (solo) {
      const p=poses.find(p=>p.f.uid===solo.uid);
      if (p) {
        const zoom=clamp(290/(p.info.r*(p.f.size??1)),1.35,7);
        head(ctx,{...p,x:450,y:450,w:p.w*zoom,h:p.h*zoom},scale);
      }
      ctx.restore();
      return !!p?.photo;
    }
    if (image) {
      if (!wrap) {
        ctx.save();ctx.translate(450,bottom);ctx.scale(width*.67,17);
        const g = ctx.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba(57,35,18,.32)');g.addColorStop(1,'rgba(57,35,18,0)');
        ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
      }
      ctx.save();shadow(ctx,scale,10,.12);
      if (wrap) {
        const img=window.localWrap?.fabric?.(image.img,state)??image.img;
        const knot=Math.round(img.height*wrap[0]);
        ctx.drawImage(img,0,0,img.width,knot,left,top,width,baseY-top+.4);
        ctx.drawImage(img,0,knot,img.width,img.height-knot,left,baseY,width,height*(1-wrap[0]));
      } else ctx.drawImage(flowerDye.vesselImage(image.img,state.vaseDye),left,top,width,height);
      ctx.restore();
    }
    ctx.save();
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,rim(0));
    ctx.lineTo(left,rim(left));ctx.lineTo(450,rim(450));ctx.lineTo(left+width,rim(left+width));
    ctx.lineTo(900,rim(900));ctx.lineTo(900,0);ctx.closePath();ctx.clip();
    for (const p of poses) stem(ctx,p,frame);
    ctx.restore();
    // The front rim is approximate. Continue each stalk behind the actual
    // silhouette so overhanging blooms stay attached outside its bounds.
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    for (const p of poses) stem(ctx,p,frame,true);
    ctx.restore();
    for (const p of poses) head(ctx,p,scale);
    ctx.restore();
    return !!image && poses.every(p=>!!p.photo);
  };
  // Keep a tiny alpha mask per species, so clicks through the gaps select the bloom behind.
  window.hitPhotoStage = (state,x,y) => {
    const {poses}=project(state,null);
    for (const p of poses.reverse()) {

      const dx=x-p.x,dy=y-p.y,c=Math.cos(p.roll),s=Math.sin(p.roll);
      const u=.5+(c*dx+s*dy)/p.w,v=.5+(-s*dx+c*dy)/p.h;
      if(opaque(p.photo,u,v))return p.f.uid;
    }
    return null;
  };
})();
