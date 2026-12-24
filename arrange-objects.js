// A flower has a full, independently generated shape. Fitted illustrations
// also have a visible face per piece. There is no static image behind the stack.
(() => {
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
 const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
 const load=async path=>{const im=new Image();im.src=path;await im.decode();return im};
 function setPixels(t,c,left,top){
   t.layer=c;t.left=Math.round(left);t.top=Math.round(top);
   t.alpha=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 }
 function stamp(t,img,w,h,x,y){
   const c=canvas(w,h);
   c.getContext('2d').drawImage(img,0,0,w,h);setPixels(t,c,x,y);
 }
 // A separate product is used even when petals of the exemplar overlap.
 function fitBloom(t,img,id,w,h){
   const leaf=flora3D.items.find(f=>f.id===t.id)?.kind==='枝叶';
   const dense=/^anna-(3|5|7|13|18|20|22|24|25|27|29|32|34|36)$/.test(id);
   let k=leaf?1.2:dense?1.57:1.36;
   if(id==='study-2')k=t.id==='silver-leaf'?1.08:t.id==='white-ranunculus'?1.99:1.6;
   if(id==='anna-6')k=/多头玫瑰/.test(t.label)?2.64+.29*Math.sin(7*t.i):1.36;
   if(id==='study-2'&&t.i===0)k=2.15;
   if(id==='brilliant')k=1.35;
   if(id==='love')k=1.88;
   if(id==='autumn'||id==='study-8'||id==='study-6')k=1.64;
   if(t.sprite==='pink-cymbidium')k=1.25;
   if(t.sprite==='plume')k=1.42;
   if(t.sprite==='ruscus'&&dense)k=t.y>540?1.26:1.63;
   if(t.sprite==='blush-pompon')k=1.36;
   if(t.sprite==='protea')k=1.16;
   if(t.sprite==='pink-anthurium')k=1.03;
   if(t.sprite==='gold-oncidium')k=1.02;
   if(t.sprite==='striped-phalaenopsis')k=1.14;
   const margin=Math.min(t.cx,w-t.cx,t.cy,h-t.cy);
   k=Math.min(k,Math.max(0.84,margin/t.radius*1.03));
   const edge=2*t.radius*k;
   const ar=img.width/img.height;
   const width=Math.min(edge,edge*ar),height=Math.min(edge,edge/ar);
   const upright=/掌|花烛|穗|藤|枝|叶|花苞|马蹄莲|剑兰|帝王花/.test(t.label);
   const azimuth=clamp((t.x-500)/500,-1,1);
   let turn=azimuth*(leaf?.72:upright?.38:.17)+Math.sin(19.6*t.i)*.26;
   if(t.sprite==='striped-phalaenopsis')turn=.26*Math.sin(t.i*3);
   if(t.sprite==='pink-anthurium'&&t.x>620)turn=1.1;
   if(t.sprite==='protea')turn=0;
   if(t.sprite==='smilax')turn=[-.55,.31,-.58,-.08][t.i]||0;
   if(t.sprite==='ruscus'&&t.y>520){
     turn=Math.atan2((t.x-500)*w,(725-t.y)*h);
   }
   const side=Math.max(4,Math.ceil(Math.hypot(width,height))+2);
   const c=canvas(side,side),ctx=c.getContext('2d');
   ctx.imageSmoothingQuality='high';ctx.translate(side/2,side/2);ctx.rotate(turn);
   if(t.i%3===1)ctx.scale(-1,1);
   // The contact shadow stays under each head as the bouquet is rearranged.
   const depth=leaf?.035:.055,shadow=side*depth;
   ctx.shadowColor=leaf?'#362c1920':'#340f1d48';ctx.shadowBlur=shadow;
   ctx.shadowOffsetY=shadow*.54;ctx.shadowOffsetX=shadow*.23;
   ctx.drawImage(img,-width/2,-height/2,width,height);
   ctx.shadowColor='#fff0cf99';ctx.shadowBlur=1.2;
   ctx.shadowOffsetY=-1.2;ctx.shadowOffsetX=-.7;
   ctx.drawImage(img,-width/2,-height/2,width,height);
   setPixels(t,c,t.cx-side/2,t.cy-side/2);
   t.z=leaf?-10:t.i;
   if(t.sprite==='protea')t.z=36;
   if(t.sprite==='bud-blush'||t.sprite==='spray-blush')t.z=-2+t.i*.01;
   if(t.sprite==='plume'||t.sprite==='ruscus')t.z=-14;
   if(t.sprite==='pink-anthurium'&&t.y<200)t.z=4;
   if(t.id==='silver-leaf')t.z=18;
 }
 function clippedPart(t,img,owner){
   const w=img.width,h=img.height;
   let x0=w,y0=h,x1=-1,y1=-1;
   for(let i=0;i<owner.length;i++)if(owner[i]===t.i+1){
     const x=i%w,y=Math.floor(i/w);x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)
   }
   if(x1<x0){setPixels(t,canvas(1,1),t.cx,t.cy);return}
   const c=canvas(x1-x0+1,y1-y0+1),ctx=c.getContext('2d'),dest=ctx.createImageData(c.width,c.height);
   const src=new Uint32Array(img.data.buffer),dst=new Uint32Array(dest.data.buffer);
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const p=y*w+x;if(owner[p]===t.i+1)dst[(y-y0)*c.width+x-x0]=src[p];
   }
   ctx.putImageData(dest,0,0);setPixels(t,c,x0,y0)
 }
 // For fitted pieces, each pixel of the illustration belongs to
 // exactly one piece. Once separated, a bloom also needs its obscured side.
 function fitFaces(src,parts,mask,id){
   const w=src.width,h=src.height,c=canvas(w,h).getContext('2d');
   // Legacy render masks are smaller than the finished illustration.
   // Values are part IDs, so interpolation would invent neighbouring pieces.
   c.imageSmoothingEnabled=false;
   c.drawImage(mask,0,0,w,h);
   const rgba=c.getImageData(0,0,w,h).data,owner=new Uint8Array(w*h);
   const img=src.getContext('2d').getImageData(0,0,w,h);
   for(let p=0;p<owner.length;p++){
     owner[p]=rgba[p*4];
     // Attribute the antialiasing fringe, which falls below the mask threshold.
     if(!owner[p]&&img.data[p*4+3]){
       const x=p%w,y=Math.floor(p/w);
       let nearest=Infinity;
       for(const t of parts){
         const d=(x-t.cx)**2+(y-t.cy)**2;
         if(d<nearest){nearest=d;owner[p]=t.i+1}
       }
     }
   }
   if(id==='brilliant'){
     // The original mask assigned a fold of the left wrapping paper to
     // lily 03. Correct its boundary in the coordinates of the 726×1003 plate
     // so the fold stays put when the flower is removed or dyed.
     const fold=new Path2D('M0 390 H230 L243 422 Q238 424 239 436 L220 437 Q219 454 232 459 Q230 469 247 480 L249 488 Q242 489 240 515 Q254 496 264 507 L272 521 L287 540 V554 L264 568 Q286 599 316 598 L339 595 L345 608 L351 634 H420 V700 H0 Z');
     for(let p=0;p<owner.length;p++){
       if(owner[p]===3&&c.isPointInPath(fold,(p%w+.5)*726/w,(Math.floor(p/w)+.5)*1003/h))owner[p]=9;
     }
   }
   for(const t of parts){
     const face=t.wrap?t:(t.face={i:t.i});
     clippedPart(face,img,owner);
   }
 }
 // The outer blade of the lily bouquet is visible all the way to its tip.
 // Reuse its curve for the two obscured blades instead of the pampas atlas.
 async function completeBrilliant(blooms,get,pack,w,h){
   const blades=blooms.filter(t=>t.id==='grass'),curve=blades[0].face.layer;
   for(const [i,t] of blades.entries()){
     const height=h*[.375,.222,.263][i],width=height*curve.width/curve.height;
     const side=Math.ceil(Math.hypot(width,height)),c=canvas(side,side),ctx=c.getContext('2d');
     ctx.translate(side/2,side/2);ctx.rotate([.12,-.17,.43][i]);
     if(i===1)ctx.scale(-1,1);
     ctx.drawImage(curve,-width/2,-height/2,width,height);
     setPixels(t,c,t.cx-side/2,t.cy-side/2);
     t.complete=c;t.z=-10;
   }
   // Rhinestones sit on the full petals, so they follow each flower when
   // removed, rotated or exported. The assembled faces have their own gems.
   const gem=await pack('diamond');
   const positions=[[.19,.24],[.34,.14],[.685,.16],[.84,.29],[.875,.61],[.7,.785],[.48,.85],[.25,.77],[.16,.58],[.39,.35],[.68,.455]];
   for(const t of blooms.filter(t=>t.id==='double-lily')){
     const flower=await get(specimens.path(t)),c=canvas(flower.width,flower.height),ctx=c.getContext('2d');
     ctx.drawImage(flower,0,0);
     for(const [i,[u,v]] of positions.entries()){
       if((i+t.i)%4===0)continue;
       const size=c.width*(i%2?.035:.029);
       ctx.drawImage(gem,u*c.width-size/2,v*c.height-size/2,size,size);
     }
     t.complete=c;
     fitBloom(t,c,'brilliant',w,h);
   }
 }
 // Older arrangements use material regions only for their packaging.
 function materials(src,parts,mask,empty,id){
   const w=src.width,h=src.height,c=canvas(w,h),ctx=c.getContext('2d',{willReadFrequently:true});
   const wrap=parts.filter(p=>p.wrap),n=parts.length-wrap.length;
   if(!wrap.length)return;
   const owner=new Uint16Array(w*h);
   if(mask){
     ctx.imageSmoothingEnabled=false;ctx.drawImage(mask,0,0,w,h);
     const data=ctx.getImageData(0,0,w,h).data;
     for(let p=0;p<owner.length;p++)if(data[4*p]>n)owner[p]=data[4*p];
   }
   ctx.clearRect(0,0,w,h);ctx.imageSmoothingEnabled=true;ctx.drawImage(empty||src,0,0,w,h);
   const img=ctx.getImageData(0,0,w,h);
   if(empty||!mask){
     const pick=empty?wrap:parts;
     for(let p=0;p<w*h;p++){
       if(!img.data[4*p+3]||owner[p])continue;
       const x=p%w,y=p/w|0;
       let best=Infinity;
       for(const t of pick){
         const d=((x-t.cx)**2+(y-t.cy)**2)/(t.radius**1.45);
         if(d<best){best=d;owner[p]=t.i+1}
       }
     }
   }
   // Fine cut stems were missed by the paper masks. Route the lower
   // silhouette of the generated artwork to the nearest actual tie or tail.
   const base=({'sample-1':.59,'sample-2':.65,'sample-3':.67,'sample-4':.64,'sample-5':.68,
     'anna-7':.73,'anna-18':.736,'anna-27':.75,'anna-32':.714,'anna-34':.76})[id];
   if(base){
     const foot=wrap.find(t=>/束脚|花脚/.test(t.label))||wrap[0];
     for(let p=Math.floor(h*base)*w;p<owner.length;p++){
       if(img.data[4*p+3]<5||owner[p])continue;
       const x=p%w;
       const target=x>w*.37&&x<w*.63?foot:
         wrap.filter(t=>/飘带|缎带/.test(t.label)).sort((a,b)=>Math.abs(a.cx-x)-Math.abs(b.cx-x))[0]||foot;
       owner[p]=target.i+1;
     }
   }
   for(const t of wrap)clippedPart(t,img,owner);
 }
 // Each stem follows its own bloom to the binding point. Use the actual
 // generated stalk texture and a pivot at the base so it stays tied on drag.
 const anchors={
   'anna-1':[.52,.61],'anna-2':[.49,.62],'anna-3':[.62,.71],
   'anna-5':[.496,.725],'anna-6':[.46,.48],'anna-7':[.45,.71],
   'anna-13':[.58,.715],'anna-14':[.53,.67],'anna-18':[.48,.66],
   'anna-22':[.57,.71],'anna-24':[.53,.66],'anna-27':[.44,.71],
   'anna-29':[.48,.73],'anna-32':[.485,.676],'anna-34':[.542,.71],
   'anna-36':[.502,.778],autumn:[.5,.60],love:[.49,.61]
 };
 function stalks(blooms,images,w,h,id){
   if(!id||id==='study-2'||id.startsWith('sample-'))return [];
   const [x,y]=anchors[id]||[.50,.56];
   return blooms.filter(t=>t.y<y*1000+50||t.sprite==='striped-phalaenopsis').map(t=>{
     const pink=t.sprite==='pink-anthurium',thin=/小花|小菊|碎花|小玫瑰|细花|花苞/.test(t.label);
     return {...t,z:-112,stalk:images[pink?1:t.i%3?0:2],endX:w*(x+.013*Math.sin(t.i)),endY:h*y,
       thickness:w*(pink?.013:thin?.0055:.0085)};
   });
 }
 function paintStalk(ctx,t,change){
   const dx=t.cx+(change.dx||0)-t.endX,dy=t.cy+(change.dy||0)-t.endY;
   const len=Math.hypot(dx,dy),width=t.thickness*(change.scale||100)/100;
   ctx.save();ctx.translate(t.endX,t.endY);ctx.rotate(Math.atan2(-dx,dy));
   ctx.drawImage(t.stalk,-width*.5,-1,width,len+2);ctx.restore();
 }
 window.paintStalk=paintStalk;
 async function assemble(img,parts,model,id){
   if(id==='sample-0'){
     await crimsonViews.ready();
     return crimsonViews.assemble(parts,img);
   }
   const ratio=model.fitted?1:1050/Math.max(img.width,img.height),w=Math.round(img.width*ratio),h=Math.round(img.height*ratio);
   const src=canvas(w,h);src.getContext('2d').drawImage(img,0,0,w,h);
   const cache=new Map(),get=path=>{
     if(!cache.has(path))cache.set(path,load(path));
     return cache.get(path);
   };
   const pack=name=>get('assets/bindings/'+name+'.webp');
   for(const t of parts){
     t.cx=t.x*w/1000;t.cy=t.y*h/1000;t.radius=Math.max(5,t.r*w/1000);
     t.z=/水钻|珍珠|钻饰|别针|卡片|花卡/.test(t.label)?500:-100+t.i*.001;
   }
   const blooms=parts.filter(p=>!p.wrap),wrap=parts.filter(p=>p.wrap);
   const fitFlowers=()=>Promise.all(blooms.map(async t=>fitBloom(t,await get(specimens.path(t)),id,w,h)));
   // The lily study has its own blade and gem assets. Only fall back to
   // the general atlas for it if the mask could not be decoded.
   const flowers=id==='brilliant'?null:fitFlowers();
   if(id==='autumn'){
     const vase=await pack('autumn'),height=h*.39,width=height*vase.width/vase.height;
     stamp(wrap[0],vase,width,height,w*.51-width*.5,h*.59);
   }else if(id==='anna-1'||id==='anna-2'){
     const box=await pack('anna-1'),bw=.331*w,bh=box.height/box.width*bw;
     const c=canvas(w,h);
     c.getContext('2d').drawImage(box,w*(id==='anna-1'?.406:.382),h*.93-bh,bw,bh);
     materials(src,parts,null,c);
   }else{
     const mask=model.mask|| (id?'assets/masks/'+id+'.png':null);
     const m=mask?await get(mask).catch(()=>null):null;
     if(model.fitted&&m){
       fitFaces(src,parts,m,id);
       await (flowers||completeBrilliant(blooms,get,pack,w,h));
       // Ties and stems are already present in the cutouts. No extra underlay.
       return {src,w,h,stack:[...parts].sort((a,b)=>a.z-b.z),fitted:true};
     }
     materials(src,parts,m,id==='study-2'?await pack(id):null,id);
   }
   const [,stemImages]=await Promise.all([flowers||fitFlowers(),Promise.all(['stem','stem-pink','stem-green'].map(pack))]);
   const stack=[...parts,...stalks(blooms,stemImages,w,h,id)];
   for(const t of wrap){
     if(id==='anna-6'&&/象牙色蝴蝶结|横向白缎带/.test(t.label))t.z=360;
     if(/珍珠|饰珠|水钻/.test(t.label)){
       const side=clamp(1.42*t.radius,7,.023*w);
       stamp(t,await pack(/水钻/.test(t.label)?'diamond':'pearl'),side,side,t.cx-side/2,t.cy-side/2);
       t.z=500;
     }else if(t.label==='手绑蝴蝶结与花脚'){
       const im=await pack('handle'),bh=(h-t.cy)*1.33,bw=bh*im.width/im.height;
       stamp(t,im,bw,bh,t.cx-bw*.52,h*.99-bh);t.z=-84;
     }
   }
   // Full sheets continue beneath the apertures in the individual paper folds.
   if(id==='anna-6'||id==='study-8'||id==='study-6'||id==='love'||id==='brilliant'){
     const lining={...wrap[0],z:-118},cloth=await pack('ivory-wrap');
     const height=id==='anna-6'?.71:id==='love'?.68:.67;
     const bw=id==='anna-6'||id==='love'?.82:.73;
     const backing=canvas(w*bw,h*height);
     const c=backing.getContext('2d');
     if(id==='study-8'||id==='brilliant')c.filter='brightness(.23) saturate(.15)';
     if(id==='study-6')c.filter='brightness(.64) hue-rotate(245deg)';
     if(id==='love')c.filter='brightness(.67) saturate(2)';
     c.drawImage(cloth,0,0,cloth.width,.69*cloth.height,0,0,w*bw,h*height);
     setPixels(lining,backing,w*(1-bw)/2,h*(id==='anna-6'?.094:.075));stack.push(lining);
   }
   stack.sort((a,b)=>a.z-b.z);
   return {src,w,h,stack,fitted:false};
 }
 window.assembleFlowers=assemble;
})();
