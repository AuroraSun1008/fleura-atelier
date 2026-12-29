// A single continuous turn around the boutique. Positive angles look right.
window.createSpringShop = function createSpringShop(works, compose, save){
  'use strict';
  const shop=document.getElementById('spring-shop');
  const $=selector=>shop.querySelector(selector);
  const room=$('.shop-room'), spots=$('.shop-spots'), note=$('.shop-note');
  const card=$('.glass-card');
  const basket=createPickingBasket(shop);
  const book=$('.shop-book'), spread=$('.shop-spread'), status=$('.shop-status');
  const heading=$('.shop-current'), dial=$('.shop-dial'), marker=$('.shop-needle');
  const prev=$('.shop-prev'), next=$('.shop-next'), slider=$('.shop-range');
  const compact=matchMedia('(max-aspect-ratio: 9/10)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const panorama=createShopPanorama($('.shop-view'));
  const number=i=>String(i).padStart(2,'0');
  const title=w=>studio.displayName(w.data);
  const mod=x=>(x%2880+2880)%2880;
  const wrap=x=>mod(x+1440)-1440;
  const anthology=works.filter(w=>w.id.startsWith('anna-'));
  const imageFor=w=>editions.photo(w)||w.thumb;
  // Paint rear to front. 'foot' is the position of the stems within a plate. Drop lets trailing petals and ribbons drape past the contact point.
  const plinths=[
    {id:1, x:565,y:228,width:105,foot:.565,drop:8},
    {id:14,x:689,y:253,width:112,foot:.52,drop:3},
    {id:7, x:497,y:292,width:95,foot:.505,drop:7},
    {id:33,x:772,y:283,width:99,foot:.525,drop:-3,cup:43},
    {id:6, x:633,y:326,width:103,drop:12}
  ];
  const vases=[
    [237,259,105,93,'蓝绣球','青花瓷瓶与绣球同色。几团花靠在一起，低低地铺开，让出背后的拱窗。'],
    [1280,236,120,167,'白色马蹄莲','把最长的一枝留在中间，花口向两边转。舒展的叶片顺着窗光托住花朵。'],
    [1724,236,140,162,'白玉兰','细长的木枝一高一低，斜向窗边。枝间留出空隙，让光落在白色花瓣上。'],
    [2135,223,149,124,'红芍药与银莲花','用饱满的芍药压低重心，再让几朵深色花心的银莲花探出花面。'],
    [2804,261,103,244,'杏色百合','细颈落地瓶托起长枝。高处留花苞，盛开的百合朝楼梯一侧倾斜。']
  ];
  // Each still life opens with editable cuts, separate from the picking basket.
  const studies=[
    ['cobalt',['hydrangea','hydrangea','hydrangea','hydrangea','hydrangea']],
    ['amphora',['calla','calla','calla','calla','calla']],
    ['ginger',['magnolia','magnolia','magnolia','magnolia']],
    ['rose-urn',['red-peony','red-anemone','red-peony','anemone','red-peony','red-anemone']],
    ['herbarium',Array.from({length:4},()=>({id:'cream-lily',dye:'#f5a678',label:'杏色百合'}))]
  ];
  const views=[
    [720,'春日花台'],[925,'花作图册'],[1255,'临街橱窗'],[1700,'窗边小憩'],
    [2130,'花艺工作台'],[2730,'楼梯与书廊'],[314,'玻璃花房']
  ];
  const door=views[6][0];
  let inside=false,walk=null,shift=0,toShift=0,glassReady=false,loadingGlass=false,autoEnter=false;
  const stops=()=>inside?glasshouse.views:views;
  const aisle=()=>compact.matches?592:720;
  function viewX(i){
    if(inside){
      if(i===0)return aisle();
      if(compact.matches&&i===1)return 941;
      return glasshouse.views[i][0];
    }
    if(compact.matches&&i===0)return 633;
    if(compact.matches&&i===5)return 2780;
    return views[i][0];
  }
  let yaw=720,target=720,zoom=1,toZoom=1,scale=1,active=-1,frame=0,last=0,width,height;
  let drag=null,blockClick=false,reading=false,page=0,turn=null,detail=null;
  let prepared=false,print,focused=null;
  const points=[];
  // Each plinth can hold another anthology print. Choices stay on this device.
  const swapKey='fleura.v1.shopPlinths';
  let swapped={};
  try{swapped=JSON.parse(localStorage.getItem(swapKey))||{}}catch{swapped={}}
  const shownWork=id=>anthology.find(w=>w.id===swapped[id])||anthology.find(w=>w.id==='anna-'+id);
  const plinthSpots=new Map();
  // Centres of the four easel prints in the panorama, matching paintShopDisplay's poster grid.
  const printSlots=[[13,901.9,207.1],[4,949.1,207.1],[34,901.9,256.3],[29,949.1,256.3]];
  const printSpots=new Map();
  function savePlinths(){
    try{
      if(Object.keys(swapped).length)localStorage.setItem(swapKey,JSON.stringify(swapped));
      else localStorage.removeItem(swapKey);
    }catch{}
  }
  function labelPlinths(){
    for(const [id,button] of [...plinthSpots,...printSpots]){
      const work=shownWork(id), name=title(work), tag=button.querySelector('span');
      button.dataset.work=work.id;
      button.setAttribute('aria-label',name);
      tag.querySelector('small').textContent=categories.classify(work).style;
      tag.lastChild.textContent=name;
    }
  }
  function repaintPlinths(){
    labelPlinths();
    return paintShopDisplay(works,plinths,shownWork).then(compose=>{
      print=compose;
      panorama.setImages(print());
      if(shop.open)draw();
    }).catch(error=>console.warn('Fleura panorama',error));
  }
  function label(){
    if(active<0)return;
    const i=(focused??page)+1;
    $('.shop-number').textContent=reading
      ?number(i)+(focused===null&&pages()===2&&i<works.length?' – '+number(i+1):'')+' / '+works.length
      :number(active+1)+' / '+number(stops().length);
    heading.textContent=reading?(i<=anthology.length?'华枝春满':'花册'):stops()[active][1];
    heading.parentElement.setAttribute('aria-label',reading?'回到花店':stops()[active][1]);
  }
  function spot(kind,x,y,w,h,name,action,caption,bed){
    const button=document.createElement('button');
    button.className='shop-spot shop-'+kind;
    button.setAttribute('aria-label',name);
    const tag=document.createElement('span');
    if(caption){
      const small=document.createElement('small');
      small.textContent=caption;tag.append(small);
    }
    tag.append(name);
    button.append(tag);
    button.onclick=action;
    button.hidden=true;
    spots.append(button);
    points.push({x,y,w,h,button,bed,glass:kind==='gate'||kind==='bloom'});
    return button;
  }
  function prepare(){
    if(prepared)return;
    prepared=true;
    spot('portal',315,235,122,245,'走进花房',()=>walkTo(true));
    spot('gate',2150,222,152,266,'回到花店',()=>walkTo(false,true));
    for(const bed of glasshouse.beds){
      const {x,y,w,h,id}=bed;
      const button=spot('bloom',x,y,w,h,'',()=>inspect(bed,button),null,bed);
      button.dataset.flower=id;
      button.setAttribute('data-no-i18n','');
      if(w<90)button.classList.add('distant');
    }
    translatePlants();
    for(const plinth of plinths){
      const {x,y,width:w,id}=plinth, work=shownWork(id), h=id===1?149:id===14?138:id===6?126:119;
      const button=spot('posy',x,y-h/2,w*.86,h,title(work),()=>lookPlinth(plinth,button),categories.classify(work).style);
      button.dataset.work=work.id;
      plinthSpots.set(id,button);
    }
    spot('cover',925,215,116,185,'打开花册',()=>openBook(0),'华枝春满');
    // The four prints sit on top of the easel's cover hotspot, so they take the tap first.
    for(const [id,x,y] of printSlots){
      const work=shownWork(id);
      const button=spot('print',x,y,44,48,title(work),()=>lookPlinth({id,x,y,width:44},button),categories.classify(work).style);
      button.dataset.work=work.id;
      printSpots.set(id,button);
    }
    for(const vase of vases){
      const [x,y,w,h,name]=vase;
      const button=spot('vase',x,y,w,h,name,()=>lookCloser(vase,button));
    }
    paintShopDisplay(works,plinths,shownWork).then(compose=>{
      print=compose;
      panorama.setImages(print());
      status.hidden=true;
      prepareGlass();
      if(shop.open)draw();
    }).catch(error=>{
      prepared=false;
      spots.replaceChildren();points.length=0;
      status.replaceChildren();
      const retry=document.createElement('button');
      retry.textContent='重新载入花店';
      retry.onclick=()=>{status.textContent='花间小店';prepare()};
      status.append(retry);
      console.warn('Fleura panorama',error);
    });
  }
  window.addEventListener('fleura-language',()=>{
    translatePlants();
    if(print)panorama.setImages(print());
    if(shop.open)draw();
  });
  function translatePlants(){
    const key=fleuraLocale.english?'en':'zh';
    for(const {bed,button} of points){
      if(!bed)continue;
      button.setAttribute('aria-label',bed.plant[key]);
      button.firstChild.textContent=bed.plant[key];
    }
    if(detail?.bed)describePlant(detail.bed);
  }
  function describePlant({plant,index}){
    basket.describe(detail.bed.id);
    card.querySelector('b').textContent=number(index);
    card.querySelector('h2').textContent=fleuraLocale.english?plant.en:plant.zh;
    card.querySelector('p').textContent=fleuraLocale.english?plant.text:plant.note;
  }
  function inspect(bed,button){
    if(detail||walk)return;
    detail={bed,button,from:yaw};
    describePlant(bed);
    card.hidden=false;spots.inert=true;
    shop.classList.add('inspecting');
    $('.glass-back').focus({preventScroll:true});
    frameDetail();
  }
  $('.glass-back').onclick=()=>releaseDetail();

  function setRoom(glass){
    inside=glass;
    active=-1;
    shop.classList.toggle('in-glasshouse',inside);
    $('.shop-place span').textContent=inside?'玻璃花房':'花间小店';
    $('.shop-read').hidden=$('.glass-link').hidden=inside;
    $('.glass-exit').hidden=!inside;
    $('.basket-open').hidden=!inside;
    dial.querySelector('span:last-child').textContent=inside?'点触花朵，查看花名':'滑动或拖拽环顾';
    dial.setAttribute('aria-label',inside?'环顾花房':'环顾花店');
  }
  function walkTo(inward,throughGate=false){
    if(inside===inward||walk||reading||!shop.open)return;
    if(!glassReady){
      autoEnter=true;
      if(print&&!loadingGlass)prepareGlass();
      return;
    }
    autoEnter=false;
    releaseDetail(false);
    blockClick=false;drag=null;
    shop.classList.remove('dragging');
    shop.classList.add('walking');
    room.inert=true;
    $('.shop-foot').inert=true;
    shop.focus({preventScroll:true});
    // Face the passage before advancing. Keep the shop door and the
    // glasshouse aisle on the same sight line while crossing the sill.
    // The return arrow retraces the walk. Crossing the rear arch instead
    // carries the visitor forwards into the workroom visible through it.
    const approach=throughGate?glasshouse.views[5][0]:inward?door:aisle();
    const turn=wrap(yaw-approach);
    const lead=Math.min(920,Math.abs(turn)*1.6+Math.abs(zoom-1)*320);
    walk={inward,throughGate,approach,turn,lead,start:performance.now(),initialZoom:zoom,initialShift:shift};
    if(!frame)frame=requestAnimationFrame(move);
  }
  const ease=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
  function cross(ms){
    const {inward,throughGate,approach,turn,lead,start,initialZoom,initialShift}=walk;
    const time=reduced.matches?Infinity:Math.max(0,ms-start);
    const travel=(time-lead)/2200;
    if(travel>=1){
      walk=null;
      setRoom(inward);
      yaw=target=throughGate?viewX(4):inside?viewX(0):door;
      zoom=toZoom=1;shift=toShift=last=0;
      shop.classList.remove('walking');
      room.inert=$('.shop-foot').inert=false;
      draw();
      dial.focus({preventScroll:true});
      return;
    }
    if(travel<0){
      const f=1-ease(time/lead);
      panorama.paint(approach+turn*f,width,height,1+(initialZoom-1)*f,inside,initialShift*f);
    }else{
      const t=inward||throughGate?travel:1-travel;
      const sway=Math.sin(Math.PI*t);
      panorama.paint(throughGate?approach:door,width,height,1,throughGate,0,{
        z:1.8*ease(t),yaw:throughGate?views[4][0]:720+(aisle()-720)*ease((t-.55)/.45),
        x:4*sway*Math.sin(3*Math.PI*t),y:1.8*sway*Math.sin(7*Math.PI*t)
      });
    }
    frame=requestAnimationFrame(move);
  }
  async function prepareGlass(){
    loadingGlass=true;
    try{
      panorama.setGlasshouse(await glasshouse.load());
      glassReady=true;
      $('.glass-link').lastChild.data='花房入口';
      if(autoEnter)walkTo(true);
    }catch(error){
      console.warn('Fleura glasshouse',error);
      $('.glass-link').lastChild.data='重新载入花房';
    }finally{
      loadingGlass=false;
    }
  }
  function noteRoles(...shown){
    for(const role of ['arrange','open','swap','reset'])
      note.querySelector('[data-role='+role+']').hidden=!shown.includes(role);
  }
  function lookCloser(vase,button){
    if(detail)return;
    detail={vase,button,from:yaw};
    note.querySelector('h2').textContent=vase[4];
    note.querySelector('p').textContent=vase[5];
    const [id,flowers]=studies[vases.indexOf(vase)];
    note.querySelector('small').textContent=studio.lookup(id).name;
    noteRoles('arrange');
    note.querySelector('[data-role=arrange]').onclick=()=>basket.arrangeStudy(id,flowers);
    note.hidden=false;spots.inert=true;
    shop.classList.add('inspecting');
    note.querySelector('button:not([hidden])').focus({preventScroll:true});
    frameDetail();
  }
  function lookPlinth(plinth,button){
    if(detail)return;
    const work=shownWork(plinth.id);
    // Framed like a vase: the plinth is a tall object, so it takes the same zoom.
    detail={vase:[plinth.x,plinth.y,plinth.width,260],button,from:yaw};
    note.querySelector('h2').textContent=title(work);
    note.querySelector('p').textContent=categories.classify(work).form;
    note.querySelector('small').textContent=categories.classify(work).style;
    noteRoles('open','swap',...(swapped[plinth.id]?['reset']:[]));
    note.querySelector('[data-role=open]').onclick=()=>showWork(works.indexOf(work));
    note.querySelector('[data-role=swap]').onclick=()=>openSwap(plinth);
    note.querySelector('[data-role=reset]').onclick=()=>{
      delete swapped[plinth.id];savePlinths();
      releaseDetail();repaintPlinths();
    };
    note.hidden=false;spots.inert=true;
    shop.classList.add('inspecting');
    note.querySelector('button:not([hidden])').focus({preventScroll:true});
    frameDetail();
  }
  const swapDialog=document.getElementById('shop-swap');
  swapDialog.querySelector('.swap-close').onclick=()=>swapDialog.close();
  function openSwap(plinth){
    const current=shownWork(plinth.id), grid=swapDialog.querySelector('.swap-grid');
    grid.replaceChildren(...anthology.map(w=>{
      const choice=document.createElement('button');
      choice.type='button';choice.className='swap-choice';
      choice.setAttribute('aria-current',String(w.id===current.id));
      const img=document.createElement('img');
      img.alt='';img.loading='lazy';img.src=editions.photo(w);
      const name=document.createElement('span');name.textContent=title(w);
      choice.append(img,name);
      choice.onclick=()=>chooseWork(plinth,w);
      return choice;
    }));
    swapDialog.showModal();
  }
  function chooseWork(plinth,work){
    if(work.id==='anna-'+plinth.id)delete swapped[plinth.id];
    else swapped[plinth.id]=work.id;
    savePlinths();
    swapDialog.close();
    releaseDetail();
    repaintPlinths();
  }
  function frameDetail(){
    if(detail.bed){
      const {x,y,w,h}=detail.bed;
      const base=panorama.baseScale(width,height);
      const mobile=compact.matches;
      toZoom=Math.max(1.24,Math.min(mobile?1.85:2.1,width*(mobile?1.2:.46)/(w*base),height*.69/(h*base)));
      const size=base*toZoom;
      const offset=mobile?0:width*.144/size;
      const limit=Math.max(0,panorama.halfSpan*size-height*.5);
      const lift=(mobile?-.135:0)*height-panorama.vertical(y)*size/Math.cos(offset*panorama.lens);
      toShift=Math.max(-limit,Math.min(limit,lift));
      rotate(yaw+wrap(x-offset-yaw));
      return;
    }
    toZoom=compact.matches?1.48:detail.vase[3]>200?1.6:2;
    const offset=compact.matches?0:Math.min(103,65*width/height);
    rotate(yaw+wrap(detail.vase[0]-offset-yaw));
  }
  function releaseDetail(restore=true){
    if(!detail)return;
    const {button,from}=detail;
    detail=null;spots.inert=false;note.hidden=card.hidden=true;toShift=0;
    shop.classList.remove('inspecting');
    toZoom=1;
    if(restore){rotate(from);button.focus({preventScroll:true})}
  }
  note.querySelector('.shop-back').onclick=()=>releaseDetail();
  function nearest(at){
    let best=0;
    for(let i=1;i<stops().length;i++)
      if(Math.abs(wrap(viewX(i)-at))<Math.abs(wrap(viewX(best)-at)))best=i;
    return best;
  }
  function draw(){
    if(walk)return;
    const current=nearest(yaw);
    if(active!==current){active=current;label()}
    const angle=(yaw-viewX(0))/8;
    marker.style.transform='rotate('+angle+'deg)';
    dial.setAttribute('aria-valuenow',Math.round(mod(yaw-viewX(0))/8)%360);
    scale=panorama.paint(yaw,width,height,zoom,inside,shift);
    for(const {x,y,w,h,button,glass,bed} of points){
      if(inside!==glass){button.hidden=true;continue}
      const p=panorama.project(x,y,w,h);
      if(bed&&p){
        // Intersect the actual painted bounds with the viewport. Beyond
        // the lens edge, extrapolating the derivative grows without limit.
        const edge=Math.atan(width*.5*panorama.lens/scale)/panorama.lens;
        const dx=wrap(x-yaw);
        const left=Math.max(-edge,dx-w*.5),right=Math.min(edge,dx+w*.5);
        if(right<=left||p.top>=height||p.top+p.height<=0){button.hidden=true;continue}
        const screen=u=>width*.5+Math.tan(u*panorama.lens)*scale/panorama.lens;
        p.left=(screen(left)+screen(right))*.5;
        p.width=screen(right)-screen(left);
        p.height=Math.min(height,p.top+p.height)-Math.max(0,p.top);
        p.top=Math.max(0,p.top);
      }
      button.hidden=!p||p.left<0||p.left>width;
      if(!button.hidden&&bed){
        // Keep the pin on the visible part of a hanging or low flowerbed.
        const pin=Math.max(0,Math.min(p.height,Math.max(.135*height,Math.min(.78*height,p.top+p.height/2))-p.top));
        button.style.setProperty('--pin',pin+'px');
        button.classList.toggle('low',p.top+pin>height*.7);
        button.classList.toggle('edge',p.width<24||p.height<24);
      }
      if(button.hidden)continue;
      button.style.width=p.width+'px';
      button.style.height=p.height+'px';
      button.style.transform='translate3d('+(p.left-p.width/2)+'px,'+p.top+'px,0)';
      const inset=Math.min(width/2,135);
      if(button.matches('.shop-portal,.shop-gate'))button.classList.toggle('near-edge',p.left<inset||p.left>width-inset);
      button.style.setProperty('--shift',Math.max(inset-p.left,Math.min(0,width-inset-p.left))+'px');
    }
  }
  function resize(){
    if(!shop.open)return;
    width=shop.clientWidth;height=shop.clientHeight;
    if(reading){
      if(focused===null)browse(page,false);
      else page=focused-focused%pages();
    }
    if(detail)frameDetail();
    draw();
  }
  function move(ms){
    frame=0;
    if(!shop.open||reading)return;
    if(walk){cross(ms);return}
    const dt=last?Math.min(65,ms-last):16;
    last=ms;
    const smooth=1-Math.exp(-dt/(drag?26:125));
    yaw+=(target-yaw)*smooth;zoom+=(toZoom-zoom)*smooth;shift+=(toShift-shift)*smooth;
    if(Math.abs(toShift-shift)<.1||reduced.matches)shift=toShift;
    if(Math.abs(target-yaw)<.08||reduced.matches)yaw=target;
    if(Math.abs(toZoom-zoom)<.001||reduced.matches)zoom=toZoom;
    draw();
    if(yaw!==target||zoom!==toZoom||shift!==toShift)frame=requestAnimationFrame(move);
    else last=0;
  }
  function rotate(to){
    target=to;
    if(!frame)frame=requestAnimationFrame(move);
  }
  function advance(direction){
    if(reading){browse((focused??page)+direction*(focused===null?pages():1));return}
    releaseDetail(false);
    // Step to the next landmark in the requested direction, even when the
    // visitor stopped between two of them. Wheel and drag never snap.
    const distances=stops().map((_,i)=>mod(direction*(viewX(i)-target)));
    rotate(target+direction*Math.min(...distances.filter(d=>d>1)));
  }
  // Wheel events arrive in bursts, often followed by a long decaying tail.
  // A light flick turns once. Sustained motion can turn again without
  // waiting for the full page animation or queuing turns after release.
  let bookWheel=null;
  function flipByWheel(e){
    if(focused!==null||document.querySelector('dialog[open]:not(#spring-shop)'))return;
    const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
    const x=e.deltaX*unit,y=e.deltaY*unit,now=performance.now();
    if(!x&&!y)return;
    if(e.cancelable)e.preventDefault();
    if(bookWheel&&now-bookWheel.last>150)bookWheel=null;
    // Keep diagonal swipes on one axis until a clear change of direction.
    const dx=Math.abs(x),dy=Math.abs(y);
    const diagonal=Math.max(dx,dy)<2*Math.min(dx,dy);
    const horizontal=bookWheel&&diagonal?bookWheel.horizontal:dx>dy;
    const delta=horizontal?x:y,step=Math.abs(delta),dir=Math.sign(delta);
    if(bookWheel&&(dir!==bookWheel.dir||horizontal!==bookWheel.horizontal)){
      if(step<5)return;
      bookWheel=null;
    }
    // A second swipe can start while the first is still coasting.
    if(bookWheel&&now-bookWheel.turned>100&&step>Math.max(6,bookWheel.step*2))bookWheel=null;
    const swipe=bookWheel??={dir,horizontal,travel:0,peak:0};
    swipe.last=now;
    swipe.step=step;
    const repeat=swipe.turned!==undefined;
    if(repeat&&step<Math.max(3,swipe.peak*.7)){
      swipe.travel=0;
      return;
    }
    swipe.peak=Math.max(swipe.peak,step);
    swipe.travel+=step;
    if(repeat&&now-swipe.turned<135)return;
    if(swipe.travel<(horizontal?28:40)*(repeat?4:1))return;
    swipe.travel=0;
    swipe.turned=now;
    const old=page;
    advance(dir);
    if(turn&&page!==old)turn.querySelector('.shop-turn').style.animationDuration='180ms';
  }
  function pages(){return compact.matches?1:2}
  function leaf(index){
    const w=works[index];
    if(!w){
      const end=$('.shop-end').content.cloneNode(true);
      end.querySelector('button').onclick=()=>browse(0);
      return end;
    }
    const fragment=$('template.shop-print').content.cloneNode(true);
    const button=fragment.querySelector('button'), tags=categories.classify(w);
    button.dataset.work=w.id;
    button.querySelector('small').textContent='Nº  '+number(index+1);
    button.querySelector('img').src=imageFor(w);
    button.querySelector('strong').textContent=title(w);
    button.querySelector('em').textContent=tags.style+' · '+tags.form;
    button.onclick=()=>showWork(index);
    return fragment;
  }
  // A single plate stays in the book. Its original leaf remains the return target.
  function showWork(index,focus=true){
    const work=works[index];
    if(!work)return;
    if(!reading)openBook(index,true);
    clearTurn();
    focused=index;
    page=index-index%pages();
    shop.classList.add('book-focused');
    const entry=document.createElement('article');
    entry.className='shop-detail';
    entry.dataset.work=work.id;
    entry.innerHTML=`
      <div class="shop-page book-art"><img alt="" draggable="false"></div>
      <div class="shop-page book-copy">
        <button class="book-back"><svg><use href="#arrow"/></svg>返回花册</button>
        <div class="book-text">
          <small></small><h2></h2><p></p>
          <button class="book-notes">花材与插法 ↗</button>
        </div>
        <div class="book-actions">
          <button class="book-compose">拆开这束</button>
          <button class="book-save">收藏花作</button>
        </div>
      </div>`;
    const tags=categories.classify(work);
    const {plate,stems}=work.data;
    const parts=editions.marks[plate]
      ?editions.parts(plate).filter(p=>!p.wrap).sort((a,b)=>b.r-a.r)
      :stems;
    const flowers=parts.map(p=>p.label||studio.lookup(p.id)?.name).filter(Boolean);
    const el=selector=>entry.querySelector(selector);
    el('img').src=imageFor(work);
    el('small').textContent=tags.style+' · '+tags.form;
    el('h2').textContent=title(work);
    el('p').textContent=[...new Set(flowers)].slice(0,4).join('、');
    el('.book-back').onclick=returnToSpread;
    el('.book-notes').onclick=()=>categories.notes(work,()=>compose(work));
    el('.book-compose').onclick=()=>compose(work);
    el('.book-save').onclick=()=>{
      if(save(work)){
        el('.book-save').textContent='已收藏';
        if(document.activeElement===el('.book-save'))el('.book-back').focus({preventScroll:true});
        el('.book-save').disabled=true;
      }
    };
    spread.replaceChildren(entry);
    updateBookControls(index,1);
    if(focus)el('.book-back').focus({preventScroll:true});
  }
  function returnToSpread(){
    const index=focused;
    paintPages(index);
    spread.children[index-page].focus({preventScroll:true});
  }
  function browse(index,animate=true){
    const active=document.activeElement;
    if(focused===null)paintPages(index,animate);
    else showWork(index,false);
    // Replacing a leaf or disabling the last arrow must not drop keyboard focus.
    if(!active.isConnected||active.disabled)spread.querySelector('button').focus({preventScroll:true});
  }
  function clearTurn(){
    $('.shop-flyleaf')?.remove();
    turn?.remove();turn=null;
  }
  function paintPages(index,animate=false){
    const per=pages();
    const to=Math.min(works.length-1,Math.max(0,index));
    const dest=to-to%per;
    if(animate&&dest===page)return;
    clearTurn();
    focused=null;
    shop.classList.remove('book-focused');
    const old=page, forward=dest>old;
    page=dest;
    spread.replaceChildren(leaf(page));
    if(per===2)spread.append(leaf(page+1));
    if(animate&&!reduced.matches){
      // Two faces of a moving leaf: old recto stays readable until the fold
      // passes the spine. The new verso lands over the opposite page.
      if(per===2){
        const pair=document.createElement('div'),rest=document.createElement('div'),sheet=document.createElement('div');
        pair.className='shop-turning'+(forward?'':' backward');
        pair.inert=true;
        rest.className='shop-rest';
        rest.append(leaf(old+Number(!forward)));
        sheet.className='shop-turn';
        sheet.append(leaf(old+Number(forward)),leaf(page+Number(!forward)));
        pair.append(rest,sheet);
        $('.shop-binding').append(pair);
        sheet.onanimationend=()=>{pair.remove();if(turn===pair)turn=null};
        turn=pair;
      }else spread.animate([{transform:'translateX('+(forward?6:-6)+'%)',opacity:.25},{transform:'none',opacity:1}],{duration:310,easing:'ease-out'});
    }
    updateBookControls(page,per);
  }
  function updateBookControls(index,per){
    $('.shop-credit').hidden=index>=anthology.length;
    slider.step=per;
    slider.max=works.length;
    slider.value=index+1;
    slider.setAttribute('aria-valuetext',title(works[index]));
    slider.style.setProperty('--read',100*index/(works.length-1)+'%');
    prev.disabled=index===0;next.disabled=index+per>=works.length;
    label();
  }
  function openBook(index,focusWork=false){
    bookWheel=null;
    releaseDetail(false);
    target=yaw;zoom=toZoom=1;
    reading=true;
    room.inert=true;book.hidden=false;shop.classList.add('reading');
    slider.hidden=false;dial.hidden=true;
    $('.shop-read').hidden=true;$('.shop-return').hidden=false;
    if(!focusWork)paintPages(index);
    if(!focusWork&&!reduced.matches){
      const flyleaf=$('.shop-cover-art').content.firstElementChild.cloneNode(true);
      $('.shop-binding').append(flyleaf);
      flyleaf.onanimationend=()=>flyleaf.remove();
    }
    prev.setAttribute('aria-label','上一页');next.setAttribute('aria-label','下一页');
    $('.shop-return').focus({preventScroll:true});
  }
  function shutBook(focus=true){
    clearTurn();
    focused=null;
    shop.classList.remove('book-focused');
    reading=false;
    book.hidden=true;room.inert=false;shop.classList.remove('reading');
    slider.hidden=true;dial.hidden=false;
    $('.shop-read').hidden=false;$('.shop-return').hidden=true;
    prev.disabled=next.disabled=false;
    prev.setAttribute('aria-label','向左转');next.setAttribute('aria-label','向右转');
    label();
    if(focus){draw();dial.focus({preventScroll:true})}
  }
  function dismiss(){
    if(walk){shop.close();return}
    if(focused!==null)returnToSpread();
    else if(reading)shutBook();
    else if(detail)releaseDetail();
    else if(inside)walkTo(false);
    else shop.close();
  }
  $('.shop-close').onclick=dismiss;
  $('.shop-brand').onclick=()=>shop.close();
  $('.shop-caption').onclick=()=>{
    if(reading){shutBook();return}
    if(!inside&&active===6){walkTo(true);return}
    if(inside&&active===5){walkTo(false,true);return}
    if(!inside&&active===1){openBook(0);return}
    releaseDetail(false);
    rotate(yaw+wrap(viewX(active)-yaw));
  };
  $('.glass-link').onclick=()=>walkTo(true);
  $('.glass-exit').onclick=()=>walkTo(false);
  $('.shop-read').onclick=()=>openBook(0);
  $('.shop-return').onclick=()=>shutBook();
  prev.onclick=()=>advance(-1);next.onclick=()=>advance(1);
  slider.oninput=()=>browse(+slider.value-1);
  shop.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  shop.addEventListener('close',()=>{
    if(shop.open)return;
    autoEnter=false;walk=null;
    shop.classList.remove('walking');room.inert=$('.shop-foot').inert=false;
    cancelAnimationFrame(frame);frame=last=0;drag=null;
    shop.classList.remove('dragging');
    if(reading)shutBook(false);
    releaseDetail(false);
  });
  shop.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)dismiss();
      return;
    }
    if(walk)return;
    if(e.key==='ArrowUp'&&!reading&&!detail&&((active===6&&!inside)||(active===5&&inside))){
      e.preventDefault();walkTo(!inside,inside);return;
    }
    if(e.target===slider||e.metaKey||e.ctrlKey||e.altKey)return;
    const dir=({ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1})[e.key];
    if(dir){e.preventDefault();advance(dir);if(!reading)dial.focus({preventScroll:true})}
    if(e.key==='Home'||e.key==='End'){
      e.preventDefault();
      if(reading)browse(e.key==='Home'?0:works.length-1);
      else {releaseDetail(false);rotate(target+wrap(viewX(e.key==='Home'?0:stops().length-1)-target))}
    }
  });
  shop.addEventListener('wheel',e=>{
    if(e.ctrlKey||drag||walk)return;
    if(reading){
      if(!e.defaultPrevented&&!e.metaKey&&!e.altKey)flipByWheel(e);
      return;
    }
    e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    const pixels=delta*(e.deltaMode===1?18:e.deltaMode===2?height:1);
    releaseDetail(false);
    rotate(target+Math.max(-340,Math.min(340,pixels*.86)));
  },{passive:false});
  shop.addEventListener('pointerdown',e=>{
    bookWheel=null;
    blockClick=false;
    if(e.target.closest('.glass-pick-row,.glass-back,.shop-note button,.shop-detail button'))return;
    if(walk||!e.isPrimary||e.button!==0||!e.target.closest('.shop-room,.shop-spread,.shop-dial'))return;
    drag={id:e.pointerId,start:e.clientX,startY:e.clientY,passage:e.target.closest('.shop-portal,.shop-gate'),from:yaw,scale};
  });
  shop.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const delta=e.clientX-drag.start;
    if(!blockClick&&Math.abs(delta)<6&&(!drag.passage||Math.abs(e.clientY-drag.startY)<8))return;
    if(!blockClick){
      shop.setPointerCapture(e.pointerId);shop.classList.add('dragging');
      releaseDetail(false);
    }
    blockClick=true;
    if(!reading)rotate(drag.from-delta/drag.scale);
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    if(drag.passage&&e.type==='pointerup'&&drag.startY-e.clientY>Math.max(46,Math.abs(e.clientX-drag.start))){
      walkTo(!inside,inside);return;
    }
    if(blockClick&&reading&&Math.abs(e.clientX-drag.start)>34)advance(e.clientX<drag.start?1:-1);
    drag=null;shop.classList.remove('dragging');
  }
  shop.addEventListener('pointerup',release);
  shop.addEventListener('pointercancel',release);
  shop.addEventListener('click',e=>{
    if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  window.addEventListener('resize',resize);
  compact.addEventListener('change',resize);
  function visitShop(index=-1,route=''){
    if(reading)shutBook(false);
    releaseDetail(false);
    walk=null;
    room.inert=$('.shop-foot').inert=false;
    shop.classList.remove('walking');
    setRoom(false);
    autoEnter=route==='glasshouse';
    prepare();
    active=-1;
    yaw=target=autoEnter||route==='passage'?door:viewX(0);
    shift=toShift=0;
    zoom=toZoom=1;
    if(!shop.open)shop.showModal();
    resize();
    if(route==='book')openBook(index);
    else if(index>=0)showWork(index);
    else shop.focus({preventScroll:true});
    if(autoEnter)walkTo(true);
  }
  visitShop.showWork=showWork;
  return visitShop;
};
