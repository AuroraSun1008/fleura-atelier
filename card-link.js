// GitHub Pages only serves the reader. The fragment carries a botanical print
// recipe and the note, so opening it doesn't require the sender's photo library.
(() => {
  'use strict';
  const maxStems=128, maxBytes=24576, maxPicture=48000;
  function check(ok){if(!ok)throw new Error('Invalid Fleura postcard')}
  function list(value,n){
    check(Array.isArray(value)&&value.length===n);
    return value;
  }
  function number(value,lo,hi){
    check(Number.isFinite(value)&&value>=lo&&value<=hi);
    return value;
  }
  function integer(value,lo,hi){
    check(Number.isInteger(value));
    return number(value,lo,hi);
  }
  function text(value,n){
    check(typeof value==='string'&&value.length<=n);
    return value;
  }
  function color(value){
    check(value===null||typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value));
    return value;
  }
  const builtIn=(items,id)=>items.some(item=>item.id===id&&!item.src&&!id.startsWith('custom-'));
  const centi=n=>Math.round(n*100);

  // Only public assets and fields that affect the final print go in the link.
  // Capture the original camera projection before the renderer gathers stems.
  function recipe(data,mode='wrap'){
    try{
      const bow=data.layers?.bow||{};
      const rows=localWrap.project(data).map(({f,x,y,z,rawSize,sprite})=>[
        f.id,centi(x),centi(y),centi(z),centi(rawSize),centi(f.roll||0),
        f.slot==null?null:Math.round(f.slot*1000),Number(!!f.flip),f.opening||0,f.crystals||0,
        sprite||null,f.dye||null
      ]);
      const packed=[data.vase,mode,data.ribbon||null,data.vaseDye||null,data.layers?.['paper-1']?.color||null,
        [Number(!!bow.hidden),bow.color||null,bow.scale||100,bow.x||0,bow.y||0,bow.roll||0],rows];
      unpack(packed);
      return packed;
    }catch{
      // Personal flowers and vases have no public asset. Share the finished
      // image alone, never the imported file, local identifier or draft.
      return null;
    }
  }
  function unpack(packed){
    const [vase,mode,ribbon,glaze,paper,bow,rows]=list(packed,7);
    check(mode==='wrap'||mode==='keep');
    check(builtIn(vessels3D.items,vase));
    const [hidden,ink,scale,x,y,roll]=list(bow,6);
    const part={hidden:!!integer(hidden,0,1),color:color(ink),
      scale:number(scale,1,300),x:number(x,-500,500),y:number(y,-500,500),roll:number(roll,-720,720)};
    check(Array.isArray(rows)&&rows.length>0&&rows.length<=maxStems);
    const blooms=[];
    const stems=rows.map(row=>{
      const [id,x,y,z,size,angle,slot,flip,opening,crystals,sprite,dye]=list(row,12);
      check(builtIn(flora3D.items,id));
      check(sprite===null||specimens.catalog.some(item=>item.sprite===sprite));
      blooms.push([id,integer(x,-300000,300000)/100,integer(y,-300000,300000)/100,integer(size,1,100000)/100]);
      // A neutral label prevents the catalogue's name from inferring a
      // different specimen when this stem intentionally has no sprite.
      return {id,label:id,sprite,dye:color(dye),z:integer(z,-300000,300000)/100,roll:integer(angle,-72000,72000)/100,
        slot:slot===null?null:integer(slot,-5000,5000)/1000,flip:!!integer(flip,0,1),
        opening:integer(opening,0,3),crystals:integer(crystals,0,2)};
    });
    return {mode,data:{vase,ribbon:color(ribbon),vaseDye:color(glaze),stems,finishMap:{blooms},
      layers:{bow:part,'paper-1':{color:color(paper)}}}};
  }

  const url64=base64=>base64.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  function bytes(encoded){
    check(/^[\w-]+$/.test(encoded));
    const raw=atob(encoded.replaceAll('-','+').replaceAll('_','/'));
    return Uint8Array.from(raw,c=>c.charCodeAt(0));
  }
  async function transform(input,stream){
    // Bound inflated data even when the supplied fragment is very short.
    const reader=new Blob([input]).stream().pipeThrough(stream).getReader();
    const output=new Uint8Array(maxBytes);
    let count=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)return output.subarray(0,count);
      if(count+value.length>maxBytes){await reader.cancel();check(false)}
      output.set(value,count);
      count+=value.length;
    }
  }

  // Older saves, AI images and imported flowers have no replayable recipe.
  // Downsample just the artwork, retaining transparent edges on the postcard.
  // Safari can read WebP but cannot always encode it. For that case, store
  // colour over a greyscale alpha mask in one JPEG to preserve fine details
  // at a useful resolution without filling the URL with an enormous PNG.
  function maskedJPEG(canvas,ctx){
    const {width,height}=canvas;
    const art=ctx.getImageData(0,0,width,height),mask=ctx.createImageData(width,height);
    const c=art.data,m=mask.data;
    for(let i=0;i<c.length;i+=4){
      m[i]=m[i+1]=m[i+2]=c[i+3];
      if(!c[i+3])c[i]=c[i+1]=c[i+2]=144;
      m[i+3]=c[i+3]=255;
    }
    canvas.height=height*2;
    ctx.putImageData(art,0,0);
    ctx.putImageData(mask,0,height);
    return canvas.toDataURL('image/jpeg',.72);
  }
  async function preview(src){
    check(typeof src==='string'&&/^data:image\/(?:png|webp|jpeg);base64,/i.test(src));
    const image=new Image();
    image.src=src;
    await image.decode();
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    const webp=canvas.toDataURL('image/webp').startsWith('data:image/webp;');
    const longest=Math.max(image.naturalWidth,image.naturalHeight);
    for(let edge=Math.min(480,longest);edge>=1;edge=Math.floor(edge*.8)){
      canvas.width=Math.max(1,Math.round(image.naturalWidth*edge/longest));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*edge/longest));
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const base64=(webp?canvas.toDataURL('image/webp',.74):maskedJPEG(canvas,ctx)).split(',')[1];
      if(base64&&base64.length<=maxPicture)return url64(base64);
    }
    throw new Error('Cannot encode postcard image');
  }
  // Regenerating the URL while typing only needs to encode the new note.
  let cached;
  function attachment(src){
    if(!cached||cached.src!==src){
      const result=preview(src);
      cached={src,result};
      result.catch(()=>{if(cached?.result===result)cached=null});
    }
    return cached.result;
  }
  async function picture(encoded){
    check(typeof encoded==='string'&&encoded.length<=maxPicture);
    const b=bytes(encoded);
    check(b.length>=25);
    const view=new DataView(b.buffer);
    const tag=offset=>String.fromCharCode(...b.subarray(offset,offset+4));
    // Check dimensions before asking the browser to decode untrusted pixels.
    let w,h,mime;
    if(view.getUint16(0)===0xffd8){
      mime='jpeg';
      let offset=2;
      while(![0xffc0,0xffc1,0xffc2].includes(view.getUint16(offset))){
        check(b[offset]===0xff&&b[offset+1]!==0xda);
        offset+=2+view.getUint16(offset+2);
      }
      w=view.getUint16(offset+7);h=view.getUint16(offset+5);
      check(h%2===0);
    }else{
      check(tag(0)==='RIFF'&&tag(8)==='WEBP');
      mime='webp';
      if(tag(12)==='VP8X'){
        check(!(b[20]&2)); // No animation.
        w=(view.getUint32(24,true)&0xffffff)+1;
        h=(view.getUint32(27,true)&0xffffff)+1;
      }else if(tag(12)==='VP8 '){
        w=view.getUint16(26,true)&0x3fff;
        h=view.getUint16(28,true)&0x3fff;
      }else{
        check(tag(12)==='VP8L');
        const dims=view.getUint32(21,true);
        w=(dims&0x3fff)+1;h=((dims>>>14)&0x3fff)+1;
      }
    }
    check(w>0&&w<=480&&h>0&&h<=(mime==='jpeg'?960:480));
    const img=new Image();
    img.src='data:image/'+mime+';base64,'+btoa(String.fromCharCode(...b));
    await img.decode();
    check(img.naturalWidth===w&&img.naturalHeight===h);
    if(mime==='webp')return img.src;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h/2;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(img,0,0);
    const art=ctx.getImageData(0,0,w,h/2);
    ctx.drawImage(img,0,-h/2);
    const mask=ctx.getImageData(0,0,w,h/2).data;
    for(let i=0;i<mask.length;i+=4){
      art.data[i+3]=mask[i]<12?0:mask[i]>243?255:mask[i];
    }
    ctx.putImageData(art,0,0);
    return canvas.toDataURL('image/png');
  }

  function fields(to,from,message,theme,zh){
    check(typeof zh==='boolean');
    check(typeof message==='string'&&message.split('\n').length<=5&&!message.includes('\r'));
    return {to:text(to,24),from:text(from,24),message:text(message,100),theme:integer(theme,0,3),zh};
  }
  async function create({recipe=null,image,to='',from='',message='',theme=0,zh=false}){
    fields(to,from,message,theme,zh);
    if(recipe!==null)unpack(recipe);
    const json=new TextEncoder().encode(JSON.stringify([to,from,message,theme,zh,recipe]));
    check(json.length<=maxBytes);
    const zip=!!window.CompressionStream&&!!window.DecompressionStream;
    const data=zip?await transform(json,new CompressionStream('deflate')):json;
    const url=new URL('card.html',location.href);
    url.hash='1'+(zip?'z':'r')+url64(btoa(String.fromCharCode(...data)))+(recipe?'':'.'+await attachment(image));
    return url.href;
  }
  async function read(hash){
    check(typeof hash==='string'&&hash.length<=maxPicture+maxBytes*4/3+4&&/^#1[zr]/.test(hash));
    const parts=hash.slice(3).split('.');
    check(parts.length<=2&&parts[0].length<=maxBytes*4/3);
    let data=bytes(parts[0]);
    if(hash[2]==='z')data=await transform(data,new DecompressionStream('deflate'));
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(data);
    const [to,from,message,theme,zh,packed]=list(JSON.parse(raw),6);
    const card=fields(to,from,message,theme,zh);
    if(packed===null)card.image=await picture(parts[1]);
    else{
      check(parts.length===1);
      const print=unpack(packed);
      card.image=await localWrap(print.data,null,{},print.mode);
    }
    return card;
  }
  window.cardLink={recipe,create,read};
})();
