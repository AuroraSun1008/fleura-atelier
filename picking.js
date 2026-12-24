// A cutting picked in the glasshouse remains an editable stem in the Atelier.
(() => {
  'use strict';
  const locale=window.fleuraLocale;
  locale.add({
    '打开花篮':'Open the basket','采花篮':'Basket','我的花篮':'My basket','花型':'Shape',
    '采一枝':'Pick a stem','可替代花材':'Try instead','花材清单':'Stem list',
    '调整花型':'Arrange stems','选择花型':'Choose a shape','圆拱':'Rounded','高低层叠':'Tiered','自然舒展':'Meadow',
    '去插花':'Arrange in Atelier','继续采花':'Keep picking','减少一枝':'Remove one stem','增加一枝':'Add one stem',
    '继续上次的花房作品':'Resume glasshouse draft','花房作品单独保存，不影响插花台原有的草稿。':'Your regular Atelier draft stays separate.',
    '先点一丛花，再采一枝放进花篮。':'Tap a flower in the glasshouse to pick your first stem.',
    '选一种花型，花材和染色都会保留。可以随时撤销。':'Keep your stems and colors. You can undo the new arrangement.',
    '花材清单暂时无法打开，请重试':'Could not open the stem list. Please try again.',
  });
  const shapes={round:'圆拱',tiers:'高低层叠',meadow:'自然舒展'};
  const closeIcon='<svg viewBox="0 0 24 24"><path d="M4 4l16 16M4 20 20 4"/></svg>';
  const word=(en,zh)=>locale.english?en:zh;
  function panel(id,title){
    const dialog=document.createElement('dialog');
    dialog.id=id;
    dialog.className='picking-panel';
    dialog.setAttribute('aria-labelledby',id+'-heading');
    dialog.innerHTML='<header><h2 id="'+id+'-heading">'+title+'</h2><button class="pick-close" aria-label="关闭">'+closeIcon+'</button></header>';
    dialog.querySelector('.pick-close').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog&&!dialog.matches(':hover'))dialog.close()});
    document.body.append(dialog);
    return dialog;
  }
  // Show the actual stems in all three silhouettes before committing any edit.
  function previews(container,data,select,current){
    const options=[];
    for(const [id,name] of Object.entries(shapes)){
      const btn=document.createElement('button');
      btn.dataset.shape=id;
      if(current)btn.setAttribute('aria-pressed',id===current);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=384;
      const result=layoutStems(data,id);
      function render(){
        if(!canvas.isConnected)return;
        if(window.flora3D&&window.vessels3D&&window.paintPhotoStage){
          paintPhotoStage(canvas,result,render);
        }else{
          const c=canvas.getContext('2d');
          c.setTransform(384/900,0,0,384/900,0,0);
          for(const stem of result.stems){
            c.beginPath();c.moveTo(450,770);c.lineTo(stem.x,stem.y);
            c.strokeStyle='#547756';c.lineWidth=6;c.stroke();
            c.beginPath();c.arc(stem.x,stem.y,62*stem.size,0,Math.PI*2);
            c.fillStyle=stem.dye||'#bc6559';c.fill();
          }
        }
      }
      btn.append(canvas,name);
      btn.onclick=()=>{
        if(current)for(const button of options)button.setAttribute('aria-pressed',button===btn);
        select(id);
      };
      options.push(btn);
      container.append(btn);
      render();
    }
  }
  window.openLayoutPicker=(data,apply)=>{
    const dialog=panel('shape-picker','调整花型');
    dialog.insertAdjacentHTML('beforeend','<p>选一种花型，花材和染色都会保留。可以随时撤销。</p><div class="pick-previews"></div>');
    dialog.onclose=()=>dialog.remove();
    previews(dialog.querySelector('.pick-previews'),data,id=>{dialog.close();apply(id)});
    dialog.showModal();
  };

  window.createPickingBasket=shop=>{
    const open=shop.querySelector('.basket-open');
    const add=shop.querySelector('.glass-pick');
    const byName=id=>glasshouseFlora[id][word('en','zh')];
    // The room uses 'lily' for the white cultivar, while the palette's
    // unqualified lily is pink. All other cuts have their own catalog ID.
    const cut=id=>({id:id==='lily'?'cream-lily':id});
    const available=id=>Object.hasOwn(glasshouseFlora,id)&&
      (studio.can3D?flora3D.items:window.flowers).some(f=>f.id===cut(id).id);
    const storeKey='fleura.basket.'+(studio.can3D?'spatial':'flat');
    const counts=new Map();
    let shape='round',chosen,source;
    try{
      const saved=JSON.parse(localStorage.getItem(storeKey));
      if(saved&&Object.hasOwn(shapes,saved.shape))shape=saved.shape;
      for(const [id,n] of saved?.cuts||[]){
        if(available(id)&&Number.isSafeInteger(n)&&n>0&&n<=99)counts.set(id,n);
      }
    }catch{}
    const total=()=>[...counts.values()].reduce((a,b)=>a+b,0);
    function badge(){
      open.querySelector('b').textContent=total();
      if(!chosen)return;
      const n=counts.get(chosen)||0;
      shop.querySelector('.picked-count').textContent=n?word(n+' in basket','已采 '+n+' 枝'):'';
      add.disabled=n>=99;
    }
    function saveBasket(){
      try{localStorage.setItem(storeKey,JSON.stringify({shape,cuts:[...counts]}))}catch{}
    }
    function change(id,delta){
      const n=(counts.get(id)||0)+delta;
      if(n>99)return;
      if(n>0)counts.set(id,n);
      else counts.delete(id);
      saveBasket();
      badge();
    }
    function describe(id){
      source=id;
      chosen=available(id)?id:null;
      add.querySelector('span').textContent='采一枝';
      add.hidden=!chosen;
      badge();
    }
    add.onclick=()=>{
      if(!chosen||!available(chosen))return;
      change(chosen,1);
      fleuraSound.chime('place');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        open.querySelector('b').animate([{transform:'scale(1)'},{transform:'scale(1.36)'},{transform:'scale(1)'}],{duration:360});
    };
    const dialog=panel('cut-basket','我的花篮');
    dialog.insertAdjacentHTML('beforeend',
      '<div class="pick-lines"></div><p class="pick-empty">先点一丛花，再采一枝放进花篮。</p>'+
      '<div class="pick-compose"><h3>选择花型</h3><div class="pick-previews"></div>'+
      '<p>花房作品单独保存，不影响插花台原有的草稿。</p></div>'+
      '<footer><button class="pick-more">继续采花</button><button class="pick-arrange">去插花<svg><use href="#arrow"/></svg></button></footer>'+
      '<button class="pick-resume">继续上次的花房作品</button>');
    const $=s=>dialog.querySelector(s);
    const lines=$('.pick-lines'),choices=$('.pick-previews');
    function draft(){
      const stems=[...counts].flatMap(([id,n])=>Array.from({length:n},()=>({...cut(id)})));
      return {version:studio.can3D?2:1,stems,photo:true,angle:0,elevation:10,vase:'moon',paper:'linen',provenance:'glasshouse'};
    }
    function redraw(){
      const n=total();
      $('.pick-empty').hidden=!!n;
      $('.pick-arrange').hidden=!n;
      $('.pick-compose').hidden=!n;
      $('.pick-resume').hidden=!studio.glasshouseDraft()?.stems?.length;
      const scroll=lines.scrollTop;
      const focus=document.activeElement;
      lines.replaceChildren();
      for(const [id,count] of counts){
        const row=document.createElement('div');
        row.dataset.cut=id;
        const thumb=glasshouseFlora[id].image||'assets/heads/'+cut(id).id+'.webp';
        row.innerHTML='<img alt=""><span></span><button aria-label="减少一枝">−</button><output></output><button aria-label="增加一枝">+</button>';
        row.querySelector('img').src=thumb;
        row.querySelector('span').textContent=byName(id);
        row.querySelector('output').value=count;
        row.querySelectorAll('button').forEach((btn,i)=>{
          btn.disabled=i===1&&count>=99;
          btn.dataset.step=i?1:-1;
          btn.onclick=()=>{change(id,i?1:-1);redraw()};
        });
        lines.append(row);
      }
      lines.scrollTop=scroll;
      if(focus?.dataset?.step){
        const row=focus.parentElement.dataset.cut;
        (lines.querySelector('[data-cut="'+row+'"] button[data-step="'+focus.dataset.step+'"]')||$('.pick-more')).focus({preventScroll:true});
      }
      choices.replaceChildren();
      if(n)previews(choices,draft(),id=>{
        shape=id;
        saveBasket();
      },shape);
    }
    function arrange(data){
      if(!data?.stems?.length)return;
      dialog.close();
      shop.close();
      window.openAtelier({id:'draft',data});
    }
    open.onclick=()=>{redraw();dialog.showModal()};
    $('.pick-more').onclick=()=>{dialog.close();if(source&&!shop.querySelector('.glass-card').hidden)shop.querySelector('.glass-back').click()};
    $('.pick-arrange').onclick=()=>arrange(layoutStems(draft(),shape));
    $('.pick-resume').onclick=()=>arrange(studio.glasshouseDraft());
    shop.addEventListener('close',()=>{if(dialog.open)dialog.close()});
    badge();
    function arrangeStudy(vase,ids){
      const data={...draft(),vase,stems:ids.map(t=>typeof t==='string'?{id:t}:t),provenance:'shop'};
      arrange(layoutStems(data,'meadow'));
    }
    return {describe,arrangeStudy};
  };
})();
