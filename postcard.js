// Compose in a modal. The standalone reader loads only the finished picture and note.
(() => {
  'use strict';
  const reader=document.body.classList.contains('card-reader');
  const lang=window.fleuraLocale;
  lang.add({
    '收藏后，写一张花束明信片。':'Save your flowers to write a postcard.',
    '花束明信片 ↗':'Send a postcard ↗','打开明信片':'Open postcard',
    '花束明信片':'A floral postcard','已存入我的花作':'Saved to My Flowers',
    '关闭明信片':'Close postcard','花束插画':'Floral illustration',
    '收件人':'Recipient','署名':'From','写下祝福':'Write a message',
    '纸张颜色':'Paper color','松绿':'Pine','酒红':'Burgundy','桃粉':'Blush','鼠尾草绿':'Sage',
    '自选颜色':'Custom color','上传背景':'Add photo','更换背景':'Replace photo',
    '背景图会随链接分享。若链接过长，请发送图片。':'Your photo is included in the link. If the link is too long, send the PNG.',
    '请选择不超过 12 MB 的 JPG、PNG 或 WebP 图片。':'Choose a JPG, PNG or WebP image up to 12 MB.',
    '正在处理背景图…':'Preparing your photo…','本机空间不足，请保存图片。':'Storage is full. Save a PNG to keep this card.',
    '下载花束 PNG':'Bouquet PNG',
    '保存图片':'Save PNG','复制链接':'Copy link','分享':'Share','分享链接':'Postcard link',
    '做一张明信片':'Create your own','正在打开明信片…':'Opening your postcard…',
    '这张明信片未能打开。请检查链接是否完整。':'This postcard could not open. Check that the link is complete.',
    '为你送来一束花':'Flowers for you',
    '可直接在卡片上写字。收到链接的人能看到花作和留言。':'Write directly on the card. Anyone with the link can see your flowers and note.',
    '链接已复制，发给想送花的人吧。':'Link copied. Send it to someone special.',
    '请复制下方的链接。':'Select and copy the link below.',
    '链接较长，若聊天应用截断链接，请发送图片。':'Some apps shorten long links. You can send the PNG instead.',
    '链接生成失败，仍可保存图片。':'Could not make a link. You can still save the PNG.',
    '暂时无法保存图片，请稍后重试。':'The image could not be saved. Try again.',
    '未能打开成片，请重试。':'Could not open the image. Please try again.'
  });
  const dialog=document.createElement('dialog');
  dialog.id='postcard';
  dialog.setAttribute('aria-labelledby','card-title');
  dialog.innerHTML=`
    <div class="card-desk"><div class="card-shell">
      <header class="card-head">
        <h2 id="card-title">花束明信片</h2>
        <span id="card-saved" class="card-saved"><svg viewBox="0 0 24 24"><path d="m4 13 5 5L20 6"/></svg>已存入我的花作</span>
        <button id="card-close" aria-label="关闭明信片"><svg viewBox="0 0 24 24"><path d="m5 5 14 14m0-14L5 19"/></svg></button>
        <button id="card-language" data-language data-no-i18n></button>
      </header>
      <div class="card-sheet" hidden>
        <canvas id="card-paper" aria-hidden="true"></canvas>
        <img id="card-art" alt="花束插画" draggable="false">
        <input id="card-to" aria-label="收件人" placeholder="收件人" autocomplete="off" maxlength="24">
        <textarea id="card-message" aria-label="写下祝福" placeholder="写下祝福" maxlength="100"></textarea>
        <input id="card-from" aria-label="署名" placeholder="署名" autocomplete="off" maxlength="24">
      </div>
      <footer class="card-tools">
        <div id="card-background-tools">
          <div class="card-papers" role="group" aria-label="纸张颜色"></div>
          <label id="card-picker" title="自选颜色"><input type="color" id="card-tint" aria-label="自选颜色" value="#d8b48d"><span>自选颜色</span></label>
          <button id="card-upload"><svg viewBox="0 0 24 24"><path d="M19 12v8H3V4h10m5-3v8m-4-4h8M3 17l6-7 5 6 2-2 3 3"/></svg><span>上传背景</span></button>
          <input type="file" accept="image/jpeg,image/png,image/webp" id="card-background" hidden>
        </div>
        <button id="card-download"><svg viewBox="0 0 24 24"><path d="M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6"/></svg>保存图片</button>
        <button id="card-copy"><svg viewBox="0 0 24 24"><path d="m9 15 6-6m-4-2 2.8-2.8a4.3 4.3 0 0 1 6 6L17 13M7 11l-2.8 2.8a4.3 4.3 0 0 0 6 6L13 17"/></svg>复制链接</button>
        <button id="card-share" class="card-primary"><svg viewBox="0 0 24 24"><path d="M21 3 9 15m12-12-7 18-5-6-6-5Z"/></svg>分享</button>
        <a id="card-make" class="card-primary" href="./#atelier">做一张明信片 <svg viewBox="0 0 24 24"><path d="M2 12h19m-7-7 7 7-7 7"/></svg></a>
      </footer>
      <input id="card-url" aria-label="分享链接" readonly hidden>
      <p id="card-feedback" role="status" aria-live="polite"></p>
    </div></div>`;
  document.body.append(dialog);
  const el=id=>dialog.querySelector('#card-'+id);
  const sheet=dialog.querySelector('.card-sheet'),papers=dialog.querySelector('.card-papers');
  const art=el('art'),paper=el('paper'),copy=el('copy'),share=el('share'),download=el('download');
  const fields=['to','message','from'];
  const note='可直接在卡片上写字。收到链接的人能看到花作和留言。';
  const photoNote='背景图会随链接分享。若链接过长，请发送图片。';
  const fileError='请选择不超过 12 MB 的 JPG、PNG 或 WebP 图片。';
  const longLink='链接较长，若聊天应用截断链接，请发送图片。';
  const savedKey=id=>'fleura.postcard.'+id;
  let current,version=0,upload=0,url='',layout;
  const assets=['assets/heads/red-anemone.webp','assets/grain.png'].map(src=>{
    const img=new Image();img.dataset.path=src;return img;
  });
  async function ready(){
    await Promise.all([
      ...assets.map(img=>{if(!img.src)img.src=img.dataset.path;return img.decode().catch(()=>{})}),
      document.fonts.load('italic 500 32px Cormorant'),document.fonts.load('500 15px DM'),document.fonts.load('500 22px Cormorant')
    ]);
  }
  const feedback=text=>{el('feedback').textContent=text};
  const mobile=matchMedia('(max-width:720px)');
  function arrange(node,box){
    const [x,y,w,h]=box;
    Object.assign(node.style,{left:100*x/layout.w+'%',top:100*y/layout.h+'%',
      width:100*w/layout.w+'%',height:100*h/layout.h+'%'});
  }
  const font=(size,zh)=>(zh?'normal':'italic')+' 500 '+size+'px Cormorant,"Songti SC",STSong,"Noto Serif CJK SC",Georgia,serif';
  function lines(ctx,value,width){
    const rows=[];
    for(const block of value.split('\n')){
      let row='';
      for(const part of block.match(/[a-zA-Z0-9’'-]+|./gu)||[]){
        if(row&&ctx.measureText(row+part).width>width){rows.push(row.trimEnd());row=''}
        if(!row&&part===' ')continue;
        if(ctx.measureText(part).width<=width)row+=part;
        else for(const char of part){
          if(ctx.measureText(row+char).width>width){rows.push(row);row=''}
          row+=char;
        }
      }
      rows.push(row);
    }
    return rows;
  }
  function typeset(id,proof){
    const field=proof?null:el(id), value=proof?proof.note[id]:field.value;
    const [x,y,w,h]=(proof?.layout||layout)[id],ctx=proof?.ctx||paper.getContext('2d');
    const caption=id!=='message',zh=(proof?.zh??current.zh)||/\p{Script=Han}/u.test(value);
    const scale=proof?1:sheet.getBoundingClientRect().width/layout.w;
    let size=caption?(zh?25:31):(zh?28:36),rows,lh;
    do{
      ctx.font=font(size,zh);
      rows=caption?[value]:lines(ctx,value,w-5);
      lh=size*(zh&&rows.length<5?1.55:1.3);
      if(caption?ctx.measureText(value).width<=w-4:lh*rows.length<=h-3){
        if(proof)break;
        field.style.font=font(size*scale,zh);
        field.style.lineHeight=(caption?h:lh)*scale+'px';
        // Native text wrapping can differ from canvas, especially in WebKit.
        if(caption?field.scrollWidth<=field.clientWidth:field.scrollHeight<=field.clientHeight+1)break;
      }
      size-=.5;
    }while(size>=10);
    return {x,y,rows,lh:caption?h:lh,size,zh};
  }
  function draw(){
    if(!current||sheet.hidden)return;
    layout=cardPaper.layout(mobile.matches);
    cardPaper.paper(paper,layout,current.theme,current.zh,...assets,current);
    arrange(art,layout.art);
    for(const id of fields){arrange(el(id),layout[id]);typeset(id)}
    [...papers.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!current.tint&&!current.photo&&i===current.theme)));
    el('picker').classList.toggle('chosen',!!current.tint);
    el('picker').style.setProperty('--tint',current.tint||'transparent');
    el('tint').value=current.tint||cardPaper.papers[current.theme][1];
    el('upload').classList.toggle('chosen',!!current.photo);
    el('upload').querySelector('span').textContent=current.photo?'更换背景':'上传背景';
  }
  const resize=new ResizeObserver(()=>{
    if(current&&!sheet.hidden)for(const id of fields)typeset(id);
  });
  resize.observe(sheet);mobile.addEventListener('change',draw);
  function print(c,img,page,proof){
    const [x,y,w,h]=page.art;
    const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
    c.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);
    c.fillStyle='#422e28';
    for(const id of fields){
      const {x,y,rows,lh,size,zh}=typeset(id,proof);
      c.font=font(size,zh);
      rows.forEach((s,i)=>c.fillText(s,x,y+lh*(i+.5)+size*.32));
    }
  }
  // A finished bouquet gets the same stationery as the editable postcard.
  async function proof(img,data){
    await ready();
    const canvas=document.createElement('canvas'),zh=!lang.english;
    const page=cardPaper.layout(mobile.matches);
    canvas.id='finish-card';
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',zh?'花束明信片':'A floral postcard');
    const theme=cardPaper.themeFor(data.paper);
    cardPaper.paper(canvas,page,theme,zh,...assets);
    const ctx=canvas.getContext('2d');
    print(ctx,img,page,{layout:page,ctx,zh,note:defaults(zh)});
    return canvas;
  }
  function savePicture(){
    try{
      const canvas=document.createElement('canvas');
      canvas.width=paper.width;canvas.height=paper.height;
      const c=canvas.getContext('2d');
      c.drawImage(paper,0,0);c.scale(2,2);
      print(c,art,layout);
      const a=document.createElement('a');
      a.download='Fleura-postcard.png';a.href=canvas.toDataURL('image/png');a.click();
    }catch{feedback('暂时无法保存图片，请稍后重试。')}
  }
  function details(){
    return {to:el('to').value,from:el('from').value,message:el('message').value,theme:current.theme,zh:current.zh,tint:current.tint,background:current.background};
  }
  async function makeLink(save=false){
    const job=++version;
    el('url').hidden=true;url='';copy.disabled=share.disabled=true;
    const data=details();
    let full=false;
    if(save)try{localStorage.setItem(savedKey(current.id),JSON.stringify(data))}catch{full=true}
    try{
      const link=await cardLink.create({...data,image:current.image,recipe:current.recipe});
      if(job!==version)return;
      url=link;copy.disabled=share.disabled=false;
      feedback(full?'本机空间不足，请保存图片。':data.background?photoNote:url.length>2048?longLink:note);
    }catch{if(job===version)feedback('链接生成失败，仍可保存图片。')}
  }
  function manual(){
    const input=el('url');
    input.hidden=false;input.value=url;input.focus();input.select();
    feedback('请复制下方的链接。');
  }
  copy.onclick=async()=>{
    const link=url;
    try{
      await navigator.clipboard.writeText(link);
      if(link===url)feedback('链接已复制，发给想送花的人吧。');
    }catch{if(link===url)manual()}
  };
  share.onclick=async()=>{
    try{await navigator.share({title:'Fleura',url})}
    catch(err){if(err.name!=='AbortError')manual()}
  };
  download.onclick=savePicture;
  ['松绿','酒红','桃粉','鼠尾草绿',...cardPaper.stocks.map(p=>p.name)].forEach((label,i)=>{
    const b=document.createElement('button');
    b.setAttribute('aria-label',label);b.title=label;
    b.style.setProperty('--swatch',cardPaper.papers[i][i<4?0:1]);
    b.onclick=()=>changePaper({theme:i});
    papers.append(b);
  });
  function changePaper(options){
    if(!current||reader)return;
    upload++;
    Object.assign(current,{tint:undefined,background:undefined,photo:null},options);
    draw();makeLink(true);
  }
  el('tint').oninput=event=>changePaper({tint:event.target.value});
  el('upload').onclick=()=>el('background').click();
  async function decode(src){
    const img=new Image();img.src=src;await img.decode();return img;
  }
  el('background').onchange=async event=>{
    const file=event.target.files[0];
    event.target.value='';
    if(!file||!current||reader)return;
    const token=++upload;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){
      feedback(fileError);return;
    }
    const src=URL.createObjectURL(file);
    try{
      feedback('正在处理背景图…');
      const img=await decode(src);
      if(token!==upload)return;
      // Only the downsampled pixels are retained for the card.
      const scale=Math.min(1,1100/Math.max(img.naturalWidth,img.naturalHeight));
      const c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(img.naturalWidth*scale));
      c.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=c.getContext('2d');
      ctx.fillStyle='#fcf5e7';ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(img,0,0,c.width,c.height);
      const background=c.toDataURL('image/jpeg',.84),photo=await decode(background);
      if(token===upload)changePaper({background,photo});
    }catch{if(token===upload)feedback(fileError)}
    finally{URL.revokeObjectURL(src)}
  };
  for(const id of fields){
    const field=el(id);
    field.readOnly=reader;
    if(reader)field.removeAttribute('placeholder');
    else field.addEventListener('focus',()=>{
      if(current&&field.value===defaults(current.zh)[id])field.select();
    });
    field.addEventListener('input',()=>{
      if(reader||!current)return;
      // Four hard returns still leave room to wrap a long greeting.
      if(id==='message'&&field.value.split('\n').length>5){
        const parts=field.value.split('\n');
        field.value=parts.slice(0,4).join('\n')+'\n'+parts.slice(4).join(' ');
      }
      typeset(id);makeLink(true);
    });
  }
  function defaults(zh){
    return zh?{to:'你',from:'我',message:'看到这些花，就想起了你。'}:
      {to:'You',from:'Me',message:'I saw these flowers and thought of you.'};
  }
  // A public example for the link preview, never substituted for a broken link.
  async function sample(){
    const flowers=['gypsophila','silver-leaf','silver-leaf','eucalyptus','pink-rose','peony',
      'lily','peony','lily','gypsophila','pink-rose','peony','pink-rose','gypsophila','lily','pink-rose'];
    const stems=flowers.map((id,i)=>{
      const radius=Math.sqrt(1-i/flowers.length);
      return {id,x:450+230*Math.sin(i*2.4)*radius,y:300+165*Math.cos(i*2.4)*radius,z:i*4};
    });
    const zh=!lang.english;
    return {...defaults(zh),zh,theme:0,image:await localWrap({stems,vase:'moon'},null,{},'keep')};
  }
  el('saved').hidden=el('close').hidden=el('background-tools').hidden=reader;
  el('language').hidden=el('make').hidden=!reader;
  share.hidden=reader||!navigator.share;
  copy.classList.toggle('card-primary',share.hidden);
  if(reader)el('title').textContent='为你送来一束花';
  function reset(){
    version++;upload++;current=null;url='';
    sheet.hidden=download.hidden=copy.hidden=share.hidden=el('url').hidden=true;
    art.removeAttribute('src');el('url').value='';
    for(const id of fields)el(id).value='';
  }
  async function open(work,source){
    reset();
    const token=version;
    feedback('正在打开明信片…');
    if(!dialog.open)dialog.showModal();
    try{
      const id=work?.data?.finishId;
      let data;
      if(reader)data=location.hash==='#sample'?await sample():await cardLink.read(location.hash);
      else{
        let draft;
        try{draft=JSON.parse(localStorage.getItem(savedKey(id)))}catch{}
        const zh=!lang.english;
        data={theme:cardPaper.themeFor(work.data.paper),zh,...defaults(zh),...draft,...(source||await finishing.cardSource(work))};
      }
      if(token!==version)return;
      art.src=data.image;
      const background=data.background?.startsWith('data:image/jpeg;base64,')?decode(data.background):null;
      const [photo]=await Promise.all([background,art.decode(),ready()]);
      if(token!==version)return;
      current={...data,id,photo};
      for(const id of fields){
        el(id).value=data[id]??'';
        el(id).dir='auto';
      }
      sheet.hidden=download.hidden=false;
      draw();
      if(!reader){
        copy.hidden=false;share.hidden=!navigator.share;
        makeLink();
      }else feedback('');
      dialog.scrollTop=0;
    }catch{
      if(token===version)feedback(reader?'这张明信片未能打开。请检查链接是否完整。':'未能打开成片，请重试。');
    }
  }
  el('close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{if(!dialog.open)reset()});
  dialog.addEventListener('cancel',e=>{if(reader)e.preventDefault()});
  if(reader){
    lang.refresh();
    window.addEventListener('hashchange',()=>open());
    open();
  }else window.postcard={open,proof,forget(id){try{localStorage.removeItem(savedKey(id))}catch{}}};
})();
