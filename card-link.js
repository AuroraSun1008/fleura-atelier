// GitHub Pages only serves the reader. The fragment carries a botanical print
// recipe and the note, so opening it doesn't require the sender's photo library.
(() => {
  'use strict';
  const maxStems=128, maxBytes=24576, maxPicture=48000;
  const maxFragment=maxPicture+maxBytes*4/3+4;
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
  // A studio scene needs the depth, tilt and camera, not just screen positions.
  // Only plain built-in stems are reconstructed. Use the finished image for
  // imported materials and fitted cover plates.
  function sceneRecipe(data,mode){
    if(data.stems.some(f=>f.crimsonIndex!=null||f.crimsonPart!=null))return null;
    const rows=data.stems.map(f=>[f.id,f.x,f.y,f.z??0,f.size??1,f.yaw??0,f.tilt??0,f.roll??0,
      f.seed??0,f.slot??null,Number(!!f.flip),f.opening||0,f.crystals||0,f.sprite||null,f.dye||null]);
    const layers=Object.entries(data.layers||{}).map(([id,p])=>[id,p.color||null,p.x||0,p.y||0,p.z||0,
      p.yaw||0,p.tilt||0,p.roll||0,p.fold||0,p.scale||100,Number(!!p.hidden)]);
    const packed=['scene',data.finishMap.view,mode,data.vase,data.ribbon||null,data.vaseDye||null,
      data.angle||0,data.elevation||0,rows,layers];
    if(data.finishLight&&data.finishLight!=='cinder')packed.push(data.finishLight);
    unpackScene(packed);
    return packed;
  }
  function unpackScene(packed){
    const [,view,mode,vase,ribbon,glaze,angle,elevation,rows,pieces,finishLight='cinder']=list(packed,packed.length===11?11:10);
    check(['cinder','nocturne','solstice','cherie'].includes(finishLight));
    check(view==='photo'||view==='model');
    check(mode==='keep'||mode==='wrap');
    check(builtIn(vessels3D.items,vase));
    check(Array.isArray(rows)&&rows.length>0&&rows.length<=maxStems);
    const parts=vessels3D.parts(vase);
    check(Array.isArray(pieces)&&pieces.length<=parts.length);
    const layers={};
    for(const piece of pieces){
      const [id,ink,x,y,z,yaw,tilt,roll,fold,scale,hidden]=list(piece,11);
      check(parts.some(p=>p.id===id)&&!Object.hasOwn(layers,id));
      layers[id]={color:color(ink),x:number(x,-500,500),y:number(y,-500,500),z:number(z,-500,500),
        yaw:number(yaw,-720,720),tilt:number(tilt,-720,720),roll:number(roll,-720,720),
        fold:number(fold,-100,100),scale:number(scale,1,300),hidden:!!integer(hidden,0,1)};
    }
    const stems=rows.map((row,i)=>{
      const [id,x,y,z,size,yaw,tilt,roll,seed,slot,flip,opening,crystals,sprite,dye]=list(row,15);
      check(builtIn(flora3D.items,id));
      check(sprite===null||specimens.catalog.some(item=>item.sprite===sprite));
      return {id,uid:'card-'+i,sprite,dye:color(dye),x:number(x,-900,1800),y:number(y,-900,1800),
        z:number(z,-900,900),size:number(size,.05,4),yaw:number(yaw,-720,720),tilt:number(tilt,-180,180),
        roll:number(roll,-720,720),seed:number(seed,-2147483648,4294967295),
        slot:slot===null?undefined:number(slot,-5,5),flip:!!integer(flip,0,1),
        opening:integer(opening,0,3),crystals:integer(crystals,0,2)};
    });
    return {mode,data:{vase,stems,layers,ribbon:color(ribbon),vaseDye:color(glaze),finishMap:{view},finishLight,
      angle:number(angle,0,360),elevation:number(elevation,0,72)}};
  }
  function recipe(data,mode='wrap'){
    try{
      // The compact recipe cannot encode a brush stroke. Share the actual
      // finished image in that case, just as for a custom cutout.
      if(data.stems.some(s=>s.art))return null;
      if(data.finishMap?.view)return sceneRecipe(data,mode);
      if(data.finishMap?.fromPhoto||data.finishLight&&data.finishLight!=='cinder')return null;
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
    if(packed?.[0]==='scene')return unpackScene(packed);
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
  async function preview(src,background=false,limit=maxPicture){
    check(typeof src==='string'&&(background
      ? /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(src)
      : /^data:image\/(?:png|webp|jpeg);base64,/i.test(src)));
    const image=new Image();
    image.src=src;
    await image.decode();
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
    const webp=!background&&canvas.toDataURL('image/webp').startsWith('data:image/webp;');
    const longest=Math.max(image.naturalWidth,image.naturalHeight);
    for(let edge=Math.min(background?640:480,longest);edge>=1;edge=Math.floor(edge*.8)){
      canvas.width=Math.max(1,Math.round(image.naturalWidth*edge/longest));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*edge/longest));
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      // Repaint the paper photo as a plain JPEG, stripping any original metadata.
      const output=background?canvas.toDataURL('image/jpeg',.69)
        :webp?canvas.toDataURL('image/webp',.74):maskedJPEG(canvas,ctx);
      const base64=output.split(',')[1];
      if(base64&&base64.length<=limit)return url64(base64);
    }
    throw new Error('Cannot encode postcard image');
  }
  // Regenerating the URL while typing only needs to encode the new note.
  const cache={};
  function attachment(src,kind='art',limit=maxPicture){
    const cached=cache[kind];
    if(!cached||cached.src!==src||cached.limit!==limit){
      const result=preview(src,kind==='paper',limit);
      cache[kind]={src,limit,result};
      result.catch(()=>{if(cache[kind]?.result===result)delete cache[kind]});
    }
    return cache[kind].result;
  }
  async function picture(encoded,background=false){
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
      if(background)check(view.getUint16(b.length-2)===0xffd9);
      else check(h%2===0);
    }else{
      check(!background&&tag(0)==='RIFF'&&tag(8)==='WEBP');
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
    check(w>0&&h>0);
    if(background)check(w<=640&&h<=640);
    else check(w<=480&&h<=(mime==='jpeg'?960:480));
    const img=new Image();
    img.src='data:image/'+mime+';base64,'+btoa(String.fromCharCode(...b));
    await img.decode();
    check(img.naturalWidth===w&&img.naturalHeight===h);
    if(background||mime==='webp')return img.src;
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

  function fields(to,from,message,theme,zh,tint){
    check(typeof zh==='boolean');
    check(typeof message==='string'&&message.split('\n').length<=5&&!message.includes('\r'));
    const card={to:text(to,24),from:text(from,24),message:text(message,100),theme:integer(theme,0,9),zh};
    if(tint!=null)card.tint=color(tint);
    return card;
  }
  async function create({recipe=null,image,to='',from='',message='',theme=0,zh=false,tint=null,background=null}){
    fields(to,from,message,theme,zh,tint);
    if(recipe!==null)unpack(recipe);
    const payload=[to,from,message,theme,zh,recipe];
    // Keep the six-field format for standard cards. A paper flag lets the
    // reader reject a link cut off just before its final attachment.
    if(tint!==null||background!==null)payload.push(tint,background!==null);
    const json=new TextEncoder().encode(JSON.stringify(payload));
    check(json.length<=maxBytes);
    const zip=!!window.CompressionStream&&!!window.DecompressionStream;
    const data=zip?await transform(json,new CompressionStream('deflate')):json;
    const url=new URL('card.html',location.href);
    // The image slot stays empty for recipes. Reserve room for both pictures
    // and the note within the original fragment limit when sharing two images.
    let hash='1'+(zip?'z':'r')+url64(btoa(String.fromCharCode(...data)));
    if(!recipe)hash+='.'+await attachment(image);
    if(background!==null)hash+=(recipe?'..':'.')+await attachment(background,'paper',recipe?maxPicture-1:30000);
    url.hash=hash;
    check(url.hash.length<=maxFragment);
    return url.href;
  }
  async function read(hash){
    check(typeof hash==='string'&&hash.length<=maxFragment&&/^#1[zr]/.test(hash));
    const parts=hash.slice(3).split('.');
    check(parts.length<=3&&parts[0].length<=maxBytes*4/3);
    let data=bytes(parts[0]);
    if(hash[2]==='z')data=await transform(data,new DecompressionStream('deflate'));
    const raw=new TextDecoder('utf-8',{fatal:true}).decode(data);
    const payload=JSON.parse(raw);
    check(Array.isArray(payload)&&(payload.length===6||payload.length===8));
    const [to,from,message,theme,zh,packed,tint,hasPaper=false]=payload;
    check(typeof hasPaper==='boolean');
    check(parts.length===(hasPaper?3:packed===null?2:1));
    if(packed!==null&&hasPaper)check(parts[1]==='');
    const card=fields(to,from,message,theme,zh,tint);
    if(hasPaper)card.background=await picture(parts[2],true);
    if(packed===null)card.image=await picture(parts[1]);
    else{
      const print=unpack(packed);
      card.image=await localWrap(print.data,null,{},print.mode);
    }
    return card;
  }
  window.cardLink={recipe,create,read};
})();
