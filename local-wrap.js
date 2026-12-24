// Local finish. Assemble the studio's isolated botanical and wrapping assets
// into a new transparent print, leaving the editable stems and camera intact.
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const valid = value => /^#[a-f\d]{6}$/i.test(value);
  const tint = (image,color) => valid(color) ? window.flowerDye.tint(image,color) : image;
  const ceramicFor=id=>window.vessels3D.items.find(item=>item.id===id&&item.kind==='花器');
  const heights = {moon:332,celadon:395,jade:360,plum:361,bowl:198,goblet:295};
  const knots = {ivory:.597,blush:.593,kraft:.58,journal:.60,sage:.607,noir:.612,
    lilac:.58,polka:.566,periwinkle:.583,'snow-lace':.53};
  const sprigs = /^(eucalyptus|olive|fern|gold-fern|grass|pine|silver-leaf|white-feather|white-mist|berries|gypsophila|gladiolus|lavender|delphinium|white-stock)$/;
  const surface = (w,h=w) => {
    const result=document.createElement('canvas');
    result.width=w; result.height=h;
    return result;
  };

  // The editor exports normalized projected landmarks for the active camera.
  // In the flat editor the original coordinates are already on a 900-unit board.
  function project(data) {
    const a=(data.angle||0)*rad,e=(data.elevation||0)*rad;
    return data.stems.map((f,i)=>{
      const item=window.flora3D.items.find(m=>m.id===f.id);
      if(!item)throw Error('Unknown flower');
      const point=data.finishMap?.blooms?.[i];
      const aligned=point?.[0]===f.id;
      const dx=(f.x??450)-450,dy=(f.y??300)-450,dz=f.z||0;
      const depth=dx*Math.sin(a)+dz*Math.cos(a);
      const x=aligned?point[1]:500+(dx*Math.cos(a)-dz*Math.sin(a))/.9;
      const y=aligned?point[2]:500+(dy*Math.cos(e)+depth*Math.sin(e))/.9;
      const label=f.label||(aligned&&point[4])||item.name;
      const sprite=item.src?null:f.sprite||(aligned&&point[5])||window.specimens?.sprite({id:f.id,label},i);
      const spray=sprigs.test(f.id)&&!sprite;
      const z=depth*Math.cos(e)-dy*Math.sin(e);
      const size=aligned&&point[3]>0?point[3]:item.r*(f.size||1)/.9;
      const r=clamp(size,12,240)*(1+.055*(f.opening||0));
      return {i,f,sprite,label,x,y,z,r,spray,leaf:item.kind==='枝叶',
        roll:-(f.roll||0)*rad, flip:f.flip?-1:1};
    });
  }

  // Start at the artist's projected positions. Compact the empty space around
  // the stems, then separate crowded centers without changing the draw order.
  function gather(points,frame) {
    const flowers=points.filter(p=>!p.spray);
    const core=flowers.length?flowers:points;
    const span=(key)=>{
      const v=core.map(p=>p[key]),lo=Math.min(...v),hi=Math.max(...v);
      return {center:(lo+hi)/2,range:Math.max(1,(hi-lo)/2)};
    };
    const sx=span('x'),sy=span('y'),n=core.length;
    const {rx,ry,cy}=frame;
    const area=core.reduce((total,p)=>total+p.r*p.r,0);
    const mag=Math.sqrt(rx*ry/area)*1.16;
    const unit=Math.sqrt(area/n);
    const crowd=clamp((n-1)/7,0,1);
    for(const p of points){
      const dx=p.x-sx.center,dy=p.y-sy.center;
      const ratio=clamp(p.r/unit,.43,1.75);
      // Even a lone flower needs a little room to show its chosen size.
      const cap=clamp(128+Math.sqrt(p.r)*4.5-28*crowd,108,178);
      p.r=p.spray?clamp(p.r*mag*1.05,72,cap*.88):Math.min(ratio*unit*mag,cap);
      const ux=dx/Math.max(sx.range,.42*sy.range,unit*.48);
      const uy=dy/Math.max(sy.range,.4*sx.range,unit*.48);
      const free=p.spray&&flowers.length;
      p.tx=500+clamp(ux,-1,1)*(rx-p.r*(free?.38:.86))*(free?1:.86);
      p.ty=cy+clamp(uy,-1,1)*(ry-p.r*(free?.58:.82))*(free?1:.88);
      p.x=p.tx; p.y=p.ty;
      p.contact=p.r*(p.spray?.42:.82);
    }
    for(let k=0;k<34;k++){
      for(let i=0;i<points.length;i++){
        const a=points[i];
        for(let j=i+1;j<points.length;j++){
          const b=points[j];
          let dx=b.x-a.x,dy=b.y-a.y;
          if(dx===0&&dy===0){dx=Math.sin(i*3+j);dy=Math.cos(j+i*3)}
          const d=Math.hypot(dx,dy),gap=a.contact+b.contact-d;
          if(gap<=0)continue;
          const pull=gap*.46/d;
          const share=b.r/(a.r+b.r);
          a.x-=dx*pull*share; a.y-=dy*pull*share;
          b.x+=dx*pull*(1-share); b.y+=dy*pull*(1-share);
        }
      }
      for(const p of points){
        p.x+=(p.tx-p.x)*.048; p.y+=(p.ty-p.y)*.048;
        const u=(p.x-500)/(rx-p.r*(p.spray?.36:.76));
        const v=(p.y-cy)/(ry-p.r*(p.spray?.45:.72));
        const scale=Math.max(1,Math.hypot(u,v));
        p.x=500+(p.x-500)/scale;
        p.y=clamp(cy+(p.y-cy)/scale,36+p.r,frame.limit-p.r*.87);
      }
    }
  }

  function support(data,n) {
    const vase=data.vase;
    const def=ceramicFor(vase);
    if(def){
      const h=heights[vase]||Math.min(398,def.mouthY*1.38),y=929-h;
      return {vase,ceramic:true,h,y,cy:y*.51,rx:Math.min(338,211+n*21),
        ry:Math.min(241,y*.39),limit:y+30,mouth:window.vessels3D.items.find(v=>v.id===vase).rx};
    }
    const id=Object.hasOwn(knots,vase)?vase:'ivory';
    const split=id==='ivory'||data.layers?.bow?.hidden;
    const w=clamp(439+n*24,463,666),y=split?83:202;
    return {vase:id,split,w,y,h:split?782:698,cy:split?318:275,rx:w*.49,ry:split?245:210,limit:split?580:497};
  }

  // On the photographic wraps, the satin is part of the original support.
  // Preserve the stem ends and upper paper when changing its color.
  function fabric(img,data,frame) {
    const ribbon=data.layers?.bow?.color||data.ribbon;
    const outer=data.layers?.['paper-1']?.color;
    if(!valid(ribbon)&&!valid(outer))return img;
    const w=img.width,h=img.height,canvas=surface(w,h),c=canvas.getContext('2d',{willReadFrequently:true});
    c.drawImage(img,0,0);
    const original=c.getImageData(0,0,w,h),pixels=original.data;
    const sample=color=>{
      c.clearRect(0,0,w,h);
      c.drawImage(tint(img,color),0,0);
      return c.getImageData(0,0,w,h).data;
    };
    const satin=sample(ribbon),paper=valid(outer)?sample(outer):null;
    const knot=knots[frame.vase];
    for(let i=0;i<pixels.length;i+=4){
      if(!pixels[i+3])continue;
      const y=Math.floor(i/4/w)/h-knot,x=Math.abs((i/4%w)/w-.5);
      const start=clamp((y+.13)/.08,0,1);
      const center=clamp((x-y*.36+.061)/.058,0,1);
      const tails=clamp((x-.095)/.06,0,1);
      const t=start*Math.max(tails,center);
      const sheet=paper ? .65*(1-t)*clamp((.18-y)*8,0,1) : 0;
      for(let j=0;j<3;j++){
        const k=i+j;
        if(sheet)pixels[k]+=(paper[k]-pixels[k])*sheet;
        pixels[k]+=(satin[k]-pixels[k])*t;
      }
    }
    c.putImageData(original,0,0);
    return canvas;
  }

  function render(ctx,frame,points,materials,data,scale){
    const {vase,split,ceramic,h,y}=frame;
    const {holder,front,bow,stalks,greens,diamond}=materials;
    const w=frame.w||holder.width/holder.height*h;
    const left=500-w/2;
    const layers=[];
    const cast=(blur,alpha=.22)=>{
      ctx.shadowColor='rgba(41,25,20,'+alpha+')';
      ctx.shadowOffsetY=scale*blur*.44;
      ctx.shadowOffsetX=scale*blur*.16;
      ctx.shadowBlur=scale*blur;
    };
    const place=(image,x,y,w,h,rot=0,blur=10,alpha=.22)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);
      if(w<0)ctx.scale(-1,1);
      cast(blur,alpha);
      ctx.drawImage(image,-Math.abs(w)/2,-h/2,Math.abs(w),h);
      ctx.restore();
    };
    if(!ceramic) {
      const paper=split?tint(holder,data.layers?.['paper-1']?.color):fabric(holder,data,frame);
      place(paper,500,y+h/2,w,h,0,14,.14);
      layers.push([window.vessels3D.items.find(e=>e.id===vase).name,500,y+h*.48,w*.36]);
    }
    const rim=ceramic?y+ceramicFor(vase).photo[1]*h:y+h*(split?.72:knots[vase]);
    const stems=points.slice().sort((a,b)=>a.z-b.z||a.i-b.i);
    let stemNumber=0;
    const drawStem=(x,y,end,width)=>{
      const dx=end-x,dy=rim-y;
      if(dy<0)return;
      const stalk=stalks[stemNumber++%stalks.length];
      ctx.save();ctx.translate(x,y);ctx.rotate(-Math.atan2(dx,dy));
      ctx.drawImage(stalk,-width/2,0,width,Math.hypot(dx,dy)+4);
      ctx.restore();
    };
    ctx.save();
    if(!ceramic&&!split){
      // Tuck the stems inside the V formed by the two existing paper folds.
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1000,0);ctx.lineTo(1000,y+4);
      ctx.lineTo(500,y+h*(vase==='polka'?.295:.36));ctx.lineTo(0,y+4);
      ctx.closePath();ctx.clip();
    }
    for(const p of stems){
      const end=500+clamp(p.f.slot??(p.x-500)/300,-1,1)*(ceramic?frame.mouth*.48:11)+Math.sin(p.i*2.4)*5;
      const reach=p.spray?.79:.12;
      drawStem(p.x-Math.sin(p.roll)*reach*p.r,p.y+Math.cos(p.roll)*reach*p.r,end,
        clamp(p.r*.086,6.4,11));
    }
    // Narrow sprays tucked behind the crown soften its perimeter. These are
    // actual transparent leaf cutouts, with their ends pointing into the tie.
    const flowers=points.filter(p=>!p.spray);
    if(flowers.length){
      const lower=flowers.reduce((a,b)=>b.y+b.r>a.y+a.r?b:a);
      const count=clamp(Math.ceil(flowers.length*.43),2,7);
      for(let i=0;i<count;i++){
        const dir=i%2?1:-1,t=(i+.5)/count;
        const base=flowers.length===1?lower:flowers.reduce((a,b)=>
          (b.x-a.x)*dir+(b.y-a.y)*(.85-t*1.7)>0?b:a);
        const r=clamp(base.r*.94,66,113);
        const rot=dir*(1.30-1.1*t);
        const x=clamp(base.x+dir*base.r*(.51+.14*Math.sin(i)),24+r,976-r);
        const yy=clamp(base.y+base.r*(.9-t*1.47),35+r,rim-r);
        drawStem(x-Math.sin(rot)*r*.68,yy+Math.cos(rot)*r*.68,500,5.5);
        place(greens[i%greens.length],x,yy,2*r*dir,2*r,rot,6,.18);
      }
      if(split||ceramic){
        for(const side of [-1,1]){
          const length=clamp((rim-lower.y)*1.3,162,292);
          const x=500+side*length*.22,yy=Math.min(rim-length*.51,lower.y+lower.r*.64);
          const rot=side*.59;
          drawStem(x-Math.sin(rot)*length*.36,yy+Math.cos(rot)*length*.36,500,6);
          place(greens[0],x,yy,side*length,length,rot,6,.15);
        }
      }
    }
    ctx.restore();
    if(ceramic){
      place(holder,500,y+h/2,w,h,0,13,.18);
      layers.push([window.vessels3D.items.find(e=>e.id===vase).name,500,y+h*.54,w*.46]);
    }
    for(const p of stems){
      const aspect=p.image.width/p.image.height;
      const width=p.r*2*Math.min(1,aspect)*p.flip;
      const height=p.r*2*Math.min(1,1/aspect);
      place(p.image,p.x,p.y,width,height,p.roll,clamp(p.r*.11,4,17),.32);
      if(p.f.crystals&&diamond) {
        for(let j=0;j<(p.f.crystals===1?3:6);j++){
          const a=p.roll+2.4*j+.3,d=p.r*(.52+.11*Math.sin(j*3.8));
          place(diamond,p.x+d*Math.cos(a),p.y+d*Math.sin(a),p.r*.095,p.r*.095,a,1,.3);
        }
      }
    }
    if(split){
      place(tint(front,data.layers?.['paper-1']?.color),500,y+h/2,w,h,0,7,.16);
      if(!data.layers?.bow?.hidden){
        const b=data.layers?.bow||{},bw=Math.min(309,w*.46*clamp((b.scale||100)/100,.65,1.3));
        const bh=bw*bow.height/bow.width;
        const bx=500+clamp(b.x||0,-90,90),by=y+h*.686+bh*.35-clamp(b.y||0,-15,40);
        place(tint(bow,b.color||data.ribbon),bx,by,bw,bh,-(b.roll||0)*rad,6,.29);
        layers.push(['缎带',bx,by-bh*.35,bw*.41]);
      }
    }else if(!ceramic)layers.push(['缎带',500,rim,w*.23]);
    return layers;
  }

  window.localWrap=async(data,sourceCanvas,out={},mode='wrap')=>{
    if(!data?.stems?.length)throw Error('Add a stem first');
    // A ceramic arrangement may still have hidden paper or ribbon settings
    // from earlier edits. Give its new ivory binding a fresh, visible bow.
    const convert=mode==='wrap'&&!!ceramicFor(data.vase);
    const styling=convert?{...data,vase:'ivory',layers:{}}:data;
    const size=clamp(sourceCanvas?.width||0,1536,2048);
    const canvas=surface(size),ctx=canvas.getContext('2d'),scale=size/1000;
    ctx.scale(scale,scale);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const points=project(data),frame=support(styling,points.length);
    gather(points,frame);
    const cache=new Map();
    const load=path=>{
      if(!cache.has(path)){
        const img=new Image();
        const id=path.split('/')[1];
        img.src=studio.lookup(id)?.src||'assets/'+path+'.webp';
        cache.set(path,img.decode().then(()=>img));
      }
      return cache.get(path);
    };
    const materials={};
    await Promise.all([
      ...points.map(async p=>{
        const base=()=>load('heads/'+p.f.id);
        const image=p.sprite&&/^[a-z0-9-]+$/.test(p.sprite)?
          await load('specimens/'+p.sprite).catch(base):await base();
        p.image=tint(image,p.f.dye);
      }),
      load(frame.split?'bindings/sample-0':'supports/'+frame.vase).then(i=>materials.holder=frame.ceramic?flowerDye.vesselImage(i,data.vaseDye):i),
      frame.split&&load('bindings/sample-0-front').then(i=>materials.front=i),
      frame.split&&load('bindings/sample-0-bow').then(i=>materials.bow=i),
      Promise.all(['stem','stem-green'].map(id=>load('bindings/'+id))).then(i=>materials.stalks=i),
      points.some(p=>p.f.crystals)&&load('bindings/diamond').then(i=>materials.diamond=i),
      Promise.all(['eucalyptus','olive'].map(id=>load('heads/'+id))).then(i=>materials.greens=i)
    ]);
    const wrap=render(ctx,frame,points,materials,styling,scale);
    if(convert)out.vase=frame.vase;
    out.finishMap={fromPhoto:true,models:structuredClone(data.stems),wrap,
      blooms:points.map(p=>[p.f.id,p.x,p.y,p.r,p.label,p.sprite])};
    return canvas.toDataURL('image/png');
  };
})();
