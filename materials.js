// Personal cutouts live in IndexedDB. A draft only needs the permanent item ID.
(() => {
  'use strict';
  const locale=window.fleuraLocale;
  locale.add({
    '三角梅':'Bougainvillea','紫藤':'Wisteria','水仙':'Daffodil','柠檬枝':'Lemon branch','橘子枝':'Mandarin branch',
    '花园玫瑰':'Garden rose','粉绣球':'Pink hydrangea','红芍药':'Red peony',
    '青花圆罐':'Blue and white jar','象牙双耳瓶':'Ivory amphora','青花观音瓶':'Blue and white baluster',
    '蔷薇双耳壶':'Rose urn','花枝落地瓶':'Botanical floor vase','珍珠圆瓶':'Pearl vase',
    '金锦流苏瓶':'Gold brocade vase','黄铜花钵':'Brass pot','用这组花和花器插花':'Arrange these flowers',
    '花器颜色':'Vase color','自选花器颜色':'Custom vase color','先选择花器':'Choose a vase first',
    '上传花材':'Import flower','上传花器':'Import vase','花朵颜色':'Flower color',
    '先选中一枝花，再为它染色。':'Select a stem to change its color.',
    '没有识别到花材，请换一张主体清晰的图片。':'No flower or foliage detected. Try a clearer photo.',
    '没有识别到花器，请换一张主体清晰的图片。':'No vase detected. Try a clearer photo.',
    '请选择一张不超过 20 MB 的 透明 PNG 或 WebP 图片。':'Choose a transparent PNG or WebP up to 20 MB.',
    '无法读取图片，请换一张试试。':'Could not read the image. Try another file.',
    '未得到透明主体，请换一张背景更简单的图片。':'Could not isolate the subject. Try a plainer background.',
    '请使用本地服务打开插花室，并检查网络。':'Open the Atelier through the local server and check your connection.',
    '浏览器无法保存素材，请检查可用空间和网站存储权限。':'Check available space and site storage permissions, then try again.',
  });
  const kinds={main:'主花',filler:'配花',foliage:'枝叶',vase:'花器'};
  const word=(en,zh)=>locale.english?en:zh;
  const validName=value=>typeof value==='string'&&/^[\p{L}\p{M}\p{N} '’·（）()\-]{1,48}$/u.test(value.trim());
  const fail=message=>{throw Error(message)};
  const decode=async src=>{
    const image=new Image();
    image.src=src;
    try{await image.decode()}catch{fail('无法读取图片，请换一张试试。')}
    return image;
  };
  function canvas(w,h){
    const c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
    return c;
  }
  // Crop only the transparent border. Preserve every visible petal and handle.
  function prepare(image,kind){
    const w=image.naturalWidth,h=image.naturalHeight;
    const ctx=canvas(w,h).getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,w,h).data;
    let x0=w,y0=h,x1=-1,y1=-1,clear=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const a=pixels[(y*w+x)*4+3];
      if(a<14){clear++;continue}
      if(a<48)continue;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
    const width=x1-x0+1,height=y1-y0+1;
    if(clear<w*h*.04||Math.min(width,height)<12)fail('未得到透明主体，请换一张背景更简单的图片。');
    const scale=Math.min(1,640/Math.max(width,height)),sw=width*scale,sh=height*scale;
    const side=Math.max(sw,sh)*1.08;
    const c=kind==='vase'?canvas(sw,sh):canvas(side,side);
    c.getContext('2d').drawImage(image,x0,y0,width,height,(c.width-sw)/2,(c.height-sh)/2,sw,sh);
    return c.toDataURL('image/webp',.94);
  }
  function storage(record){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('fleura.personal',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('materials',{keyPath:'id'});
      req.onerror=req.onblocked=()=>reject();
      req.onsuccess=()=>{
        const db=req.result;
        const tx=db.transaction('materials',record?'readwrite':'readonly');
        const store=tx.objectStore('materials');
        const op=record?store.put(record):store.getAll();
        tx.oncomplete=()=>{db.close();resolve(op.result)};
        tx.onabort=()=>{db.close();reject()};
      };
    });
  }
  async function material(record){
    const {id,src,name,zh,role,color}=record;
    if(!/^custom-[a-f0-9-]{36}$/.test(id)||!/^data:image\/(webp|png);base64,[a-z0-9+/=]+$/i.test(src)||
       !Object.hasOwn(kinds,role)||!validName(name)||!validName(zh)||!/^#[a-f\d]{6}$/i.test(color))
      fail('无法读取图片，请换一张试试。');
    const image=await decode(src);
    const item={id,src,name:zh,english:name,color,kind:kinds[role]};
    Object.defineProperty(item,'image',{value:image});
    if(role==='vase'){
      const aspect=image.naturalWidth/image.naturalHeight;
      const h=Math.min(305,340/aspect,260/Math.sqrt(aspect)),w=h*aspect;
      const rim=Math.min(.14,.035*aspect);
      const c=canvas(128,128).getContext('2d');
      c.drawImage(image,0,0,128,128);
      const row=c.getImageData(0,Math.round(rim*128),128,1).data;
      let start=64,end=64;
      for(let i=0;i<128;i++)if(row[4*i+3]>80){start=Math.min(start,i);end=Math.max(end,i)}
      Object.assign(item,{mouthY:h*(1-rim),rx:Math.max(12,(end-start)/256*w*.88),photo:[w,rim]});
    }else item.r={main:81,filler:61,foliage:92}[role];
    return item;
  }
  function register(item){
    const list=item.kind==='花器'?vessels3D.items:flora3D.items;
    if(list.some(f=>f.id===item.id))return;
    if(item.name!==item.english)locale.add({[item.name]:item.english});
    list.push(item);
    window.registerFlatAsset?.(item);
  }
  const ready=storage().then(async records=>{
    const items=await Promise.allSettled(records.sort((a,b)=>a.time-b.time).map(material));
    for(const item of items)if(item.status==='fulfilled')register(item.value);
  }).catch(()=>{}); // Browsers with storage disabled can still use the built-in library.

  function open(kind,apply){
    const vase=kind==='vase';
    const dialog=document.createElement('dialog');
    dialog.id='material-import';
    dialog.dataset.noI18n='';
    dialog.setAttribute('aria-labelledby','import-title');
    const $=selector=>dialog.querySelector(selector);
    dialog.innerHTML=`
      <header><h2 id="import-title"></h2><button class="import-close" aria-label="${word('Close','关闭')}"><svg><use href="#close"/></svg></button></header>
      <p class="import-intro"></p>
      <label class="import-file">
        <input type="file" accept="image/png,image/webp" aria-label="${word('Choose image','选择图片')}">
        <img hidden alt="">
        <span><svg><use href="#download"/></svg><b></b></span>
      </label>
      <div class="import-fields" hidden>
        <label>${word('Name','名称')}<input id="import-name" maxlength="48" autocomplete="off"></label>
        <label ${vase?'hidden':''}>${word('Use as','类别')}<select id="import-role">
          <option value="main">${word('Focal flower','主花')}</option>
          <option value="filler">${word('Filler','配花')}</option>
          <option value="foliage">${word('Foliage','枝叶')}</option></select></label>
      </div>
      <p class="import-info"></p><p class="import-status" role="status"></p>
      <footer><button type="button" class="import-go" disabled></button></footer>`;
    const file=$('input[type=file]'),pic=$('img'),go=$('.import-go'),status=$('.import-status'),
      name=$('#import-name'),role=$('#import-role'),fields=$('.import-fields');
    let input,result;
    $('h2').textContent=vase?word('Import a vase','上传花器'):word('Import a flower','上传花材');
    $('.import-intro').textContent=vase?
      word('Choose one upright vase with its rim and base in view.','选择一张正面花器照片，保留完整瓶口和底部。'):
      word('Choose a single bloom or sprig with a transparent background.','选一朵花或一枝花材，请使用透明背景。');
    function reset(){
      result=input=null;
      pic.hidden=fields.hidden=true;
      status.textContent='';
      go.textContent=word('Continue','下一步');
      go.disabled=true;
      $('.import-file b').textContent=word('Choose image','选择图片');
      $('.import-info').textContent=word('Transparent PNG or WebP · Up to 20 MB','透明 PNG 或 WebP · 不超过 20 MB');
    }
    function error(e){
      const msg=locale.t(e?.message||'');
      status.textContent=msg&&!(/[\u4e00-\u9fff]/.test(msg)&&locale.english)?msg:
        word('Could not process this image. Please try again.','图片处理失败，请重试。');
    }
    function busy(on){
      file.disabled=go.disabled=on;
      fields.inert=on;
      dialog.setAttribute('aria-busy',on);
    }
    file.onchange=async()=>{
      const f=file.files[0];
      if(!f)return;
      reset();busy(true);
      const url=URL.createObjectURL(f);
      try{
        if(!['image/png','image/webp'].includes(f.type)||f.size>20*1024**2)
          fail('请选择一张不超过 20 MB 的 透明 PNG 或 WebP 图片。');
        const img=await decode(url);
        const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
        const c=canvas(img.naturalWidth*scale,img.naturalHeight*scale);
        c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        // Canvas normalization drops EXIF before transmission.
        const small=canvas(80,80).getContext('2d');
        small.drawImage(c,0,0,80,80);
        const alpha=small.getImageData(0,0,80,80).data;
        let empty=0,solid=0;
        for(let i=3;i<alpha.length;i+=4){if(alpha[i]<14)empty++;if(alpha[i]>60)solid++}
        if(solid<30||Math.min(c.width,c.height)<24)fail('无法读取图片，请换一张试试。');
        if(empty<=320)fail(word('Choose a PNG or WebP with the background removed.','请选择已去除背景的 PNG 或 WebP 图片。'));
        input=c.toDataURL('image/png');
        pic.src=input;pic.hidden=false;
        $('.import-file b').textContent=word('Change image','更换图片');
        $('.import-info').textContent=word('Your image stays in this browser.','图片仅保存在当前浏览器。');
      }catch(e){error(e)}
      finally{URL.revokeObjectURL(url);file.value='';busy(false);go.disabled=!input}
    };
    async function prepareItem(){
      busy(true);
      status.textContent='';
      try{
        const data={color:'#bf896e',role:vase?'vase':'main',name:vase?'My vase':'My flower',zh:vase?'我的花器':'我的花材'};
        const src=prepare(await decode(input),kind);
        result={id:'custom-'+crypto.randomUUID(),src,role:data.role,name:data.name,zh:data.zh,color:data.color,time:Date.now()};
        pic.src=src;
        name.value=word(result.name,result.zh);
        if(!vase)role.value=result.role;
        fields.hidden=false;
        $('.import-info').textContent=word('Check the cutout and name. This item is saved in this browser.','请确认主体和名称。添加后，素材会保存在当前浏览器中。');
        status.textContent='';
        go.textContent=word('Add to Atelier','添加到插花室');
      }catch(e){
        error(e);
      }finally{busy(false)}
    }
    go.onclick=async()=>{
      if(!result)return prepareItem();
      const label=name.value.trim();
      if(!validName(label)){
        status.textContent=word('Use letters, numbers, spaces or hyphens for the name.','名称请使用文字、数字、空格或短横线。');
        name.focus();return;
      }
      busy(true);
      try{
        const record={...result,role:vase?'vase':role.value};
        if(label!==word(record.name,record.zh))record.name=record.zh=label;
        const item=await material(record);
        await storage(record);
        register(item);
        if(dialog.open){dialog.close();apply(item)}
      }catch{error(Error('浏览器无法保存素材，请检查可用空间和网站存储权限。'))}
      finally{busy(false)}
    };
    $('.import-close').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    reset();document.body.append(dialog);dialog.showModal();
  }
  window.personalMaterials={ready,open};
})();
