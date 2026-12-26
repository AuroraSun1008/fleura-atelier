// Dye the individual cutout, keeping its transparency and the original
// contrast between overlapping petals. The shared source always stays intact.
(() => {
  'use strict';
  const colors = Object.freeze(['#b43148','#ea8872','#efb4c7','#ffda78','#f9f2dc','#91b8d9','#9a79bf','#211e24']);
  const cache = new WeakMap();
  const light = (r,g,b) => Math.round((11*Math.max(r,g,b)+2*r+6*g+b)/20);
  const green = (r,g,b) => g>b+7 && (g>r+3 || (g<160 && g>.91*r && b<g*.58));
  const gold = (r,g,b) => r>=g && r-b>100 && g-b>45 && g>.5*r;

  function recolor(data,hex,vessel,rose) {
    const hist = new Uint32Array(256);
    let count=0, greens=0, golds=0;
    for(let i=0;i<data.length;i+=4) {
      if(data[i+3]<100)continue;
      const r=data[i],g=data[i+1],b=data[i+2];
      hist[light(r,g,b)]++;
      if(green(r,g,b))greens++;
      if(gold(r,g,b))golds++;
      count++;
    }
    if(!count)return;
    function quantile(p) {
      let sum=0;
      for(let i=0;i<256;i++)if((sum+=hist[i])>=p*count)return i;
    }
    // Map the median to the chosen dye. Normalizing each side separately
    // keeps subtle shadows visible even on a nearly white flower.
    const mid=quantile(.54);
    const low=Math.max(24,mid-quantile(.06)), high=Math.max(12,quantile(.97)-mid);
    const rgb=[1,3,5].map(start=>parseInt(hex.slice(start,start+2),16));
    const ramp=new Uint8ClampedArray(256*3);
    for(let k=0;k<256;k++){
      const shade=Math.max(0,1-.39*Math.max(0,mid-k)/low);
      const gleam=Math.min(.84,.37*Math.max(0,k-mid)/high);
      for(let c=0;c<3;c++)ramp[k*3+c]=rgb[c]*shade+(255-rgb[c])*gleam;
    }
    // Protect the incidental green stems and gold stamens of a blossom.
    // A whole sprig of foliage or a yellow flower is itself dyeable.
    const keepStem=!vessel&&greens<count*.32, keepPollen=!vessel&&!rose&&golds<count*.15;
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue;
      const r=data[i],g=data[i+1],b=data[i+2],k=light(r,g,b);
      if(keepStem&&green(r,g,b)||keepPollen&&gold(r,g,b))continue;
      // Dark centers, contact shadows and pale glints retain their depth.
      const chroma=Math.max(r,g,b)-Math.min(r,g,b);
      // A saturated red shadow can be as dark as a black anemone center.
      const amount=vessel ? .93 : Math.max(0,Math.min(.97,Math.max((k-22)/52,(chroma-8)/44)));
      for(let c=0;c<3;c++)data[i+c]+=amount*(ramp[k*3+c]-data[i+c]);
    }
  }

  function tint(image,hex,vessel=false) {
    if(!image || typeof hex!=='string' || !/^#[a-f0-9]{6}$/i.test(hex))return image;
    const width=image.naturalWidth??image.width, height=image.naturalHeight??image.height;
    if(!width||!height)return image;
    const source=image.currentSrc||image.src;
    let variants=cache.get(image);
    if(!variants || variants.source!==source || variants.width!==width || variants.height!==height){
      variants={source,width,height,images:new Map()};
      cache.set(image,variants);
    }
    hex=hex.toLowerCase();
    const memo=variants.images;
    const key=vessel?'vase'+hex:hex;
    if(memo.has(key))return memo.get(key);
    const canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,width,height);
    const pixels=ctx.getImageData(0,0,width,height);
    // The warm spiral in a rose is folded petals, not exposed pollen.
    const rose=/(?:^|[-/])rose\.webp(?:[?#]|$)/i.test(source);
    recolor(pixels.data,hex,vessel,rose);
    ctx.putImageData(pixels,0,0);
    // Bound the variants retained while a color picker is being dragged.
    // Closing a plate releases all of its cutouts and their cached variants.
    if(memo.size>=8)memo.delete(memo.keys().next().value);
    memo.set(key,canvas);
    return canvas;
  }
  // Tint the glaze after both texture and vertex colors, before lighting.
  // Keep the relief, painted motifs and specular highlights on the original model.
  function glaze(group,hex,base) {
    if(group.userData.glaze===hex)return;
    group.userData.glaze=hex;
    group.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const mat=mesh.material;
      let pigment=mat.userData.glazeUniform;
      if(!pigment){
        pigment=mat.userData.glazeUniform=new THREE.Vector4();
        const clay=new THREE.Color(base);
        const tone=Math.max(.045,.3*clay.r+.54*clay.g+.16*clay.b);
        mat.customProgramCacheKey=()=> 'fleura-glaze';
        mat.onBeforeCompile=shader=>{
          shader.uniforms.glaze={value:pigment};
          shader.uniforms.clayTone={value:tone};
          shader.fragmentShader='uniform vec4 glaze; uniform float clayTone;\n'+
            shader.fragmentShader.replace('#include <color_fragment>',`
              #include <color_fragment>
              float value=dot(diffuseColor.rgb,vec3(.30,.54,.16));
              float lightness=pow(clamp(value/clayTone,0.,1.),.74);
              vec3 dyed=glaze.rgb*lightness;
              dyed=mix(dyed,vec3(1.),clamp((value-clayTone)*.22,0.,.25));
              diffuseColor.rgb=mix(diffuseColor.rgb,dyed,glaze.a);
            `);
        };
        mat.needsUpdate=true;
      }
      const c=new THREE.Color(hex||'#ffffff');
      pigment.set(c.r,c.g,c.b,hex ? .93 : 0);
    });
  }
  window.flowerDye={colors,tint,glaze,vesselImage:(img,hex)=>tint(img,hex,true)};
})();
