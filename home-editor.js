// The album owns the arrangements. A home edit only changes their ordered IDs.
(() => {
  'use strict';
  const dialog=document.createElement('dialog');
  dialog.id='edit-home';
  dialog.setAttribute('aria-labelledby','home-heading');
  dialog.innerHTML=`
    <div class="dialog-top"><h2 id="home-heading">编辑首页</h2><span id="home-length"></span>
      <button id="home-close" aria-label="关闭"><svg><use href="#close"/></svg></button></div>
    <p id="home-guide"></p>
    <div id="home-slots"></div>
    <div id="home-tools">
      <span id="home-title"></span>
      <button id="home-earlier" aria-label="往前移"><svg><use href="#arrow"/></svg></button>
      <button id="home-later" aria-label="往后移"><svg><use href="#arrow"/></svg></button>
      <button id="home-remove">移出首页</button>
    </div>
    <div id="home-choice">
      <div id="home-tabs"><button data-pool="mine">我的花作</button><button data-pool="cover">封面花作</button></div>
      <div id="home-tray"></div>
    </div>
    <div class="home-footer"><button id="home-reset">恢复默认</button>
      <span id="home-hint" role="status"></span><button id="home-apply">保存并查看首页</button></div>`;
  document.body.append(dialog);
  fleuraLocale.add({
    '编辑首页':'Edit home','选择上方的位置，再从下方换花。第一件会最先展示。':'Choose a spot, then pick a flower below. The first one opens the collection.',
    '首页已满。点一下想替换的花作，原作仍会保留。':'Home is full. Choose a piece to replace. Your original stays in the collection.',
    '往前移':'Move earlier','往后移':'Move later','移出首页':'Remove','封面花作':'Cover collection','恢复默认':'Reset to originals',
    '保存并查看首页':'Save and view home','首页至少保留一件花作。':'Keep at least one piece on home.',
    '在这里添加花作':'Add an arrangement','选择下方的花作加入首页。':'Choose a piece below to add to home.',
    '点选要替换的位置':'Pick a spot to replace','只在这台设备上展示':'Visible on this device only',
    '点亮星标，把花作放到这台设备的首页。最多展示 5 件。':'Star up to five arrangements to display on this device.',
    '从插花室收藏一件花作，就可以在这里选择。':'Save an arrangement in the atelier to find it here.',
    '正在首页展示':'On home','收藏并设为首页':'Save to home'
  });
  const $=id=>dialog.querySelector('#home-'+id);
  let ids=[],at=0,pending='',pool='',dragged=null;
  const works=()=>pool==='mine'?studio.saved:studio.homeChoices;
  const title=w=>studio.displayName(w.data);
  function picture(w){
    const button=document.createElement('button');
    button.type='button';
    const img=new Image();img.alt=title(w);img.loading='lazy';img.draggable=false;
    if(studio.isCustomTitle(w.data))img.dataset.noI18n='';
    img.src=editions.photo(w)||w.thumb;
    const [a,b]=letterPalettes[w.id]||studio.picture(w.data).colors;
    button.style.background='radial-gradient(ellipse at 51% 43%,'+a+','+b+')';
    button.append(img);
    return button;
  }
  const slotFocus=()=>$('slots').children[at]?.focus({preventScroll:true});
  function move(from,to){
    if(from===to||from<0||from>=ids.length||to<0||to>=ids.length||pending)return;
    ids.splice(to,0,ids.splice(from,1)[0]);at=to;
    render();slotFocus();
  }
  function place(id){
    const i=ids.indexOf(id);
    if(i>=0)at=i;
    else if(at>=0)ids[at]=id;
    pending='';render();slotFocus();
  }
  function render(){
    const selected=studio.findHome(ids[at]);
    $('length').textContent=ids.length+' / '+studio.homeLimit;
    $('guide').textContent=pending?'首页已满。点一下想替换的花作，原作仍会保留。':'选择上方的位置，再从下方换花。第一件会最先展示。';
    $('slots').replaceChildren();
    ids.forEach((id,i)=>{
      const w=studio.findHome(id),b=picture(w);
      b.dataset.key=id;b.setAttribute('aria-pressed',String(i===at));
      b.onclick=()=>{at=i;place(pending||id)};
      b.draggable=!pending;
      b.ondragstart=e=>{dragged=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move'};
      b.ondragend=()=>{dragged=null};
      b.ondragover=e=>{if(dragged!=null)e.preventDefault()};
      b.ondrop=e=>{e.preventDefault();if(dragged!=null)move(dragged,i);dragged=null};
      b.onkeydown=e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(i,i+(e.key==='ArrowRight'?1:-1))}
      };
      $('slots').append(b);
    });
    if(ids.length<studio.homeLimit){
      const add=document.createElement('button');add.id='home-add';
      add.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18"/></svg>';
      add.ariaLabel='在这里添加花作';add.setAttribute('aria-pressed',String(!selected));
      add.onclick=()=>{at=ids.length;render();slotFocus()};
      $('slots').append(add);
    }
    $('tools').hidden=!!pending;
    $('earlier').disabled=!selected||at===0;
    $('later').disabled=!selected||at===ids.length-1;
    $('remove').disabled=!selected||ids.length<=1;
    $('title').toggleAttribute('data-no-i18n',!!selected&&studio.isCustomTitle(selected.data));
    $('title').textContent=selected?title(selected):'选择下方的花作加入首页。';
    $('hint').textContent=pending?'点选要替换的位置':'只在这台设备上展示';
    $('apply').disabled=!!pending;
    $('choice').hidden=!!pending;
    if(pending){
      const w=studio.findHome(pending),img=picture(w).firstChild;
      $('hint').prepend(img);
      return;
    }
    for(const b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.pool===pool));
    const tray=$('tray'),scroll=tray.scrollLeft;
    tray.replaceChildren();
    for(const w of works()){
      const b=picture(w),id=studio.homeId(w.id);
      b.dataset.key=id;
      // Existing pieces are selected in the strip, never inserted twice.
      b.setAttribute('aria-pressed',String(ids.includes(id)));
      if(ids.includes(id))b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>');
      b.onclick=()=>place(id);
      tray.append(b);
    }
    if(!tray.childElementCount)tray.textContent='从插花室收藏一件花作，就可以在这里选择。';
    tray.scrollLeft=scroll;
  }
  for(const b of $('tabs').children)b.onclick=()=>{pool=b.dataset.pool;render();$('tray').scrollLeft=0};
  $('earlier').onclick=()=>move(at,at-1);
  $('later').onclick=()=>move(at,at+1);
  $('remove').onclick=()=>{
    if(ids.length<=1||at>=ids.length)return;
    ids.splice(at,1);at=Math.min(at,ids.length-1);render();slotFocus();
  };
  $('reset').onclick=()=>{ids=fleuraCovers.map(w=>w.id);pending='';at=0;render()};
  $('close').onclick=()=>dialog.close();
  $('apply').onclick=()=>{
    if(pending||!studio.setHome(ids)){$('hint').textContent='浏览器空间不足，首页展示未更改';return}
    dialog.close();
    window.dispatchEvent(new Event('fleura-show-home'));
  };
  dialog.onclose=()=>{if(!dialog.open){$('tray').replaceChildren();$('slots').replaceChildren();dragged=null}};
  function open(candidate){
    if(dialog.open)return;
    ids=studio.featured.map(w=>w.id);at=0;pending='';
    pool=studio.saved.length?'mine':'cover';
    if(candidate){
      const id=studio.homeId(candidate);
      if(ids.includes(id))at=ids.indexOf(id);
      else if(ids.length<studio.homeLimit)ids.unshift(id);
      else {pending=id;at=-1}
    }
    render();dialog.showModal();dialog.scrollTop=0;$('tray').scrollLeft=0;
  }
  window.homeEditor={open};
})();
