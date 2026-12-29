// Use registered flower masks and local relief to light folds without lighting
// the paper. The archived scarlet letter uses its 3D heads instead.
(() => {
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  function surface(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  }
  async function relief(id,image){
    const marks=editions.marks[id],mask=new Image();
    mask.src=id==='sample-0'?'assets/crimson/ownership.png':marks.mask||'assets/masks/'+id+'.png';
    await Promise.all([mask.decode(),image.decode()]);
    const w=image.naturalWidth,h=image.naturalHeight,g=surface(w,h);
    g.imageSmoothingEnabled=false;
    g.drawImage(mask,0,0,w,h);
    const labels=g.getImageData(0,0,w,h).data;
    g.clearRect(0,0,w,h);
    g.drawImage(image,0,0);
    const rgba=g.getImageData(0,0,w,h).data;
    const height=new Float32Array(w*h);
    for(let i=0;i<height.length;i++){
      const j=i*4;
      height[i]=(.27*rgba[j]+.58*rgba[j+1]+.15*rgba[j+2])/255;
    }
    const left=g.createImageData(w,h),right=g.createImageData(w,h);
    // Fine petal texture already carries highlights on the new covers.
    // Use softer grazing light here to avoid turning that texture into glitter.
    const gain=marks.lightGain??1;
    const wide=5*w;
    for(let i=wide;i<height.length-wide;i++){
      const j=i*4,part=labels[j];
      if(!part||part>marks.blooms.length||!rgba[j+3])continue;
      const l=height[i];
      const dx=(height[i+2]-height[i-2])+.52*(height[i+5]-height[i-5]);
      const dy=(height[i+2*w]-height[i-2*w])+.52*(height[i+wide]-height[i-wide]);
      const ridge=Math.max(0,4*l-height[i+5]-height[i-5]-height[i+wide]-height[i-wide]);
      const thin=clamp((l-.36)*1.9)*clamp(.93*ridge+.7*Math.hypot(dx,dy));
      for(let side=-1;side<=1;side+=2){
        const pixels=side===1?right.data:left.data;
        const facing=clamp(.58+1.16*(dy-side*dx));
        const rim=gain*thin*(.31+.69*facing);
        const occlusion=gain*clamp((.84-l)*2.7)*(.12+.21*(1-facing));
        pixels[j]=rgba[j]*(1-occlusion)+rim*124;
        pixels[j+1]=rgba[j+1]*(1-occlusion)+rim*108;
        pixels[j+2]=rgba[j+2]*(1-occlusion)+rim*92;
        pixels[j+3]=rgba[j+3];
      }
    }
    return [left,right].map(pixels=>{
      const ctx=surface(w,h);ctx.putImageData(pixels,0,0);return ctx.canvas;
    });
  }

  window.createBouquetLight=()=>{
    const flowers=document.getElementById('flowers');
    const layer=document.createElement('span'),cache=new Map();
    layer.id='bouquet-light';layer.setAttribute('aria-hidden','true');
    document.getElementById('bunch').append(layer);
    let active,amount=.3;
    function prepare(id,image){
      if(!cache.has(id)){
        const render=id==='sample-0'&&studio.can3D
          ?crimsonViews.litCrown()
          :relief(id,image);
        // An unavailable context or mask must leave the original plate intact.
        cache.set(id,render.catch(()=>null));
      }
      return cache.get(id);
    }
    async function show(id){
      active=id;
      layer.style.scale=layer.style.opacity='';
      layer.replaceChildren();
      if(!cache.has(id))return;
      const pair=await cache.get(id);
      if(id!==active||!pair)return;
      layer.replaceChildren(...pair);
      pair[1].style.opacity=amount;
    }
    function light(x){
      if(active==='study-2'||active==='cherie'){
        layer.style.scale=flowers.style.scale;
        layer.style.opacity=flowers.style.opacity;
      }
      const value=Math.round(clamp(.34+x)*100)/100;
      if(value===amount)return;
      amount=value;
      if(layer.childElementCount===2)layer.lastChild.style.opacity=value;
    }
    return {prepare,show,light};
  };
})();
