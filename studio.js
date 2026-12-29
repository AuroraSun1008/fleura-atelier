(() => {
  const $=id=>document.getElementById(id);
  const board=$('board');
  const papers=cardPaper.stocks;
  const colors={'酒红':'#a12b42','裸粉':'#dc928d','奶油':'#ffe9c4','赤陶':'#c06644','鼠尾草':'#74836a','雾蓝':'#8196bb','丝绒黑':'#302833','薄荷':'#97cec1','丁香':'#9a77a4'};
  const icons={
    smaller:['缩小','minus'],larger:['放大','plus'],flip:['镜像','flip'],
    duplicate:['复制','duplicate'],up:['向前','layer'],down:['向后','layer'],remove:['移除花枝','trash']
  };
  const tools=Object.entries(icons).map(([id,[name,icon]])=>
    '<button data-edit="'+id+'" aria-label="'+name+'" class="'+(id==='remove'?'danger':'')+'"><svg class="'+id+'"><use href="#'+icon+'"/></svg></button>').join('');
  const key='fleura.v1.';
  const read=(name,fallback)=>{try{return JSON.parse(localStorage.getItem(key+name))??fallback}catch{return fallback}};
  const persist=(name,value)=>{try{localStorage.setItem(key+name,JSON.stringify(value));return true}catch{return false}};
  let records=read('works',[]);
  const homeLimit=5;
  const initial=read('featured',[]);
  const pins=Array.isArray(initial)?initial:[];
  const coverIds=()=>window.fleuraCovers.map(w=>w.id);
  records.forEach((w,i)=>{w.id??='work-'+w.date+'-'+i});
  // Match the exact arrangement, not its display title. Older AI images have
  // a finishId but no finishMethod. Local renders remain independent works.
  const isAI=w=>!!w?.data?.finishId&&w.data.finishMethod!=='local'&&!w.data.changes;
  function sourceData(data){
    const {finishId,finishMethod,finishMap,finishLight,editPlate,...source}=data;
    return {...source,...editPlate};
  }
  function sourceKey(data){
    // Ignore object key order and rounding noise from reloading a 3D pose.
    const {title,titleSource,tags,paper,...arrangement}=sourceData(data);
    return JSON.stringify(arrangement,(_,value)=>{
      if(typeof value==='number')return +value.toFixed(8);
      if(!value||typeof value!=='object'||Array.isArray(value))return value;
      return Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]]));
    });
  }
  let saved,latest;
  const finished=new Map();
  function refreshWorks(){
    finished.clear();
    // Newest first. Keep separately generated images, even of the same bouquet.
    for(const w of records)if(isAI(w)){
      const k=sourceKey(w.data);
      if(!finished.has(k))finished.set(k,w);
    }
    const replaced=new Map();
    saved=records.filter(w=>{
      if(w.data.finishId)return true;
      const result=finished.get(sourceKey(w.data));
      if(!result)return true;
      replaced.set(w.id,result.id);
      return false;
    });
    // Old raw entries stay intact on disk. Follow their pins to the finished
    // image so previously pinned flowers also have only one display slot.
    pins.splice(0,pins.length,...new Set(pins.map(id=>replaced.get(id)||id)));
  }
  refreshWorks();
  const previewKey=key+'lastFinish';
  try{latest=JSON.parse(sessionStorage.getItem(previewKey))}catch{}
  function rememberFinish(work){
    latest=work;
    try{
      if(work)sessionStorage.setItem(previewKey,JSON.stringify(work));
      else sessionStorage.removeItem(previewKey);
    }catch{}
  }
  function displayWork(w){
    if(!w||w.example||w.data.finishId)return w;
    const k=sourceKey(w.data);
    if(isAI(latest)&&sourceKey(latest.data)===k){
      return saved.find(v=>v.data.finishId===latest.data.finishId)||latest;
    }
    return finished.get(k)||w;
  }
  function previewList(work){
    const first=displayWork(work);
    if(isAI(first))return [first];
    return [first,...saved.filter(w=>w.id!==first.id)];
  }
  const nameField=$('work-name');
  const locale=window.fleuraLocale;
  // Keep the original catalog title in drafts. Only the displayed input value
  // follows the language until the author starts typing their own title.
  let automaticTitle='',titleSource;
  function isCustomTitle(data){
    if(!data?.title)return false;
    if(data.titleSource)return data.titleSource==='user';
    return editions.byId[data.provenance||data.plate]?.data.title!==data.title;
  }
  function loadTitle(data){
    titleSource=data.titleSource;
    automaticTitle=isCustomTitle(data)?'':data.title||'';
    nameField.value=automaticTitle?locale.t(automaticTitle):data.title||'';
  }
  window.addEventListener('fleura-language',()=>{
    if(automaticTitle)nameField.value=locale.t(automaticTitle);
  });
  const tiny=matchMedia('(max-width:900px), (max-aspect-ratio:3/4)');
  const can3D=!!(window.flora3D&&window.vessels3D&&window.THREE&&document.createElement('canvas').getContext('webgl2'));
  const regularDraft=can3D?'draft':'flatDraft';
  const pickedDraft=regularDraft+'.glasshouse';
  const draftKey=()=>provenance==='glasshouse'?pickedDraft:provenance==='shop'?regularDraft+'.shop':regularDraft;
  const flowers=can3D?flora3D.items:window.flowers;
  const vases=can3D?vessels3D.items:window.vases;
  const lookup=id=>[...flowers,...vases].find(f=>f.id===id)||flora3D.items.find(f=>f.id===id)||vessels3D.items.find(f=>f.id===id);
  const specimen=sprite=>sprite&&window.specimens?.catalog?.find(f=>f.sprite===sprite);
  const stemName=s=>s&&(!s.extra&&window.crimsonMap?.heads[s.crimsonIndex]?.name||s.label||specimen(s.sprite)?.name||lookup(s.id)?.name);
  const displayName=data=>data.title||((stemName(data.stems.find(s=>lookup(s.id)?.kind==='主花'))||'自在')+
    (categories.isBouquet(data)?'花束':'瓶花'));
  const picture=data=>papers.find(p=>p.id===data.paper)||papers[0];
  const packageData=()=>({...art.snapshot(),paper:paper.id,title:automaticTitle||nameField.value.trim(),titleSource,tags:{...tags},provenance});
  const finishImage=$('board-finish');
  let boardFinish;
  function showFinish(work,src){
    if(work && wrapPanel.open)wrapPanel.close();
    boardFinish=work;
    $('studio').classList.toggle('has-finish',!!work);
    finishImage.hidden=$('board-finish-tools').hidden=!work;
    if(!work){
      delete finishImage.dataset.finishId;
      finishImage.removeAttribute('src');
      return;
    }
    finishImage.dataset.finishId=work.data.finishId;
    finishImage.src=src||work.thumb;
    if(!src)finishing.restore(work.data.finishId,finishImage);
  }
  function editStems(){
    if(!boardFinish)return;
    showFinish(null);
    art.redraw?.();
  }
  $('edit-stems').onclick=()=>{editStems();board.focus({preventScroll:true})};
  function currentFinish(data){
    const result=boardFinish||displayWork({id:'draft',data});
    if(!isAI(result))return;
    // A title, category or backing paper change doesn't change the flowers.
    const {title,titleSource,tags,paper}=data;
    const updated={...result.data,title,titleSource,tags,paper};
    if(JSON.stringify(updated)===JSON.stringify(result.data))return result;
    return {id:'draft',data:updated,thumb:result.thumb};
  }
  const byId=id=>saved.find(w=>w.id===id);
  const isStarred=id=>pins.includes(homeId(id));
  let active='botanical',paper=papers[0],filter='全部',art,noticeTimer,drag,ignoreNext=false;
  let handlers,viewer,tags={},provenance;
  document.body.classList.toggle('flat-mode',!can3D);
  const examples=[],homeLetters=[];
  {
    const catalog=[...window.floralStudies,...window.extraStudies,...(window.floralLetters||[]),...examples];
    editions.prepare(catalog);
    // A letter is a presentation of an existing editable arrangement. Keep
    // the same id for its album entry, bookmarks and all of its components.
    homeLetters.push(...window.floralLetters.slice(0,6),editions.byId.brilliant,editions.byId['study-2']);
    const opening=[...homeLetters.map(w=>w.id),'sample-6','sample-7','anna-1','anna-3','anna-6','anna-14','autumn','foam','study-6','study-5','study-8','love','study-1','study-3','study-4','study-7','dome','blue-orange','spring','fall-sky'];
    const priority=w=>opening.includes(w.id)?opening.indexOf(w.id):99;
    catalog.sort((a,b)=>priority(a)-priority(b));
    for(const w of catalog){
      w.data.tags=categories.classify(w);
      w.data.provenance=w.id;
    }
    examples.splice(0,examples.length,...catalog.filter(editions.listed));
  }
  function message(text){
    clearTimeout(noticeTimer);
    $('notice').textContent=text;$('notice').classList.add('visible');
    noticeTimer=setTimeout(()=>$('notice').classList.remove('visible'),2300);
  }
  function applyPaper(id){
    paper=picture({paper:id});
    $('studio').style.setProperty('--day',paper.colors[0]);
    $('studio').style.setProperty('--dusk',paper.colors[1]);
  }
  function icon(id,sprite){
    if(can3D&&!sprite&&(id==='red-ranunculus'||id==='red-anemone'))
      return 'assets/crimson/masters/'+id.slice(4)+'.webp';
    if(sprite&&/^[a-z0-9-]+$/i.test(sprite))
      return window.specimens?.path?.({id,sprite})||'assets/specimens/'+sprite+'.webp';
    return lookup(id)?.src||'assets/'+(flowers.some(f=>f.id===id)?'heads':'supports')+'/'+id+'.webp';
  }
  function portrait(id,sprite){
    return '<span class="crop"><img alt="" draggable="false" src="'+icon(id,sprite)+'"></span>';
  }
  function branchThumb(s){
    const thumb=document.createElement('span'),views=window.crimsonHeads;
    thumb.className='thumb';
    if(!views?.indexed(s)&&!views?.branch(s)){
      thumb.innerHTML=portrait(s.id,s.sprite);
      if(s.dye||s.art){
        const img=thumb.querySelector('img');
        img.onload=()=>{
          if(!thumb.isConnected)return;
          const tinted=petalArt.image(flowerDye.tint(img,s.dye),s);
          if(tinted!==img)img.replaceWith(tinted);
        };
      }
      return thumb;
    }
    const tile=document.createElement('canvas');
    tile.width=tile.height=88;tile.className='crop';thumb.append(tile);
    const paint=()=>{
      const img=views.indexed(s)?views.view(s,0,9,paint,true)?.img:views.part(s.crimsonPart,paint)?.layer;
      if(!img)return;
      const ctx=tile.getContext('2d'),scale=tile.width/Math.max(img.width,img.height);
      ctx.translate(tile.width/2,tile.height/2);ctx.scale(s.flip?-scale:scale,scale);
      ctx.drawImage(petalArt.image(views.indexed(s)?img:flowerDye.tint(img,s.dye),s),-img.width/2,-img.height/2);
    };
    paint();return thumb;
  }
  function search(){
    const q=$('find-flower').value.trim().toLowerCase();
    let visible=0;
    for(const el of $('swatches').children){
      el.hidden=active==='botanical'&&!!q&&!el.dataset.search.includes(q);
      if(!el.hidden)visible++;
    }
    $('empty-search').hidden=visible>0;
  }
  $('find-flower').oninput=search;
  $('stem-menu').onchange=e=>{editStems();art.select(e.target.value||null)};
  // Several photographs can share one jointed model. Only the palette key is unique.
  const pickKey=f=>f.sprite?'@'+f.sprite:f.id;
  const choice=key=>key.startsWith('@')?specimen(key.slice(1)):{id:key};
  $('replace-flower').onchange=e=>{
    const f=choice(e.target.value);
    if(f?.id)art.replace(f.id,f.sprite);
    e.target.value='';
  };
  function palette(){
    const variants=(window.specimens?.catalog||[]).map(f=>({...f,kind:lookup(f.id)?.kind}));
    return [...flowers,...variants];
  }
  function swatches(){
    let list=active==='botanical'?palette():active==='papers'?papers:
      vases.filter(v=>!v.kind||v.kind===(active==='wrapping'?'包装':'花器'));
    const filters=$('filters');
    filters.hidden=active!=='botanical';
    const isVase=active==='vases';
    document.querySelector('.material-actions').hidden=active!=='botanical'&&!isVase;
    $('import-material').querySelector('span').textContent=isVase?'上传花器':'上传花材';
    $('petal-color').hidden=$('petal-details').hidden=isVase;
    if(active==='wrapping')list.sort((a,b)=>Number(!!petalArt.ribbons[b.id])-Number(!!petalArt.ribbons[a.id]));
    $('glaze-toggle').hidden=!isVase;
    list=list.slice().sort((a,b)=>Number(!!b.src)-Number(!!a.src));
    $('find-flower').hidden=filters.hidden;
    if(!filters.hidden){
      filters.innerHTML=['全部','新品','主花','配花','枝叶'].map(f=>'<button data-filter="'+f+'" aria-pressed="'+(filter===f)+'">'+f+'</button>').join('');
      if(filter!=='全部')list=list.filter(f=>filter==='新品'?petalArt.arrivals.has(f.id):f.kind===filter);
    }
    $('swatches').dataset.type=active;
    $('swatches').innerHTML=list.map(f=>{
      const {name,id,colors,sprite}=f;
      const img=colors?'<span class="color" style="background:linear-gradient(135deg,'+colors.join(',')+')"></span>':portrait(id,sprite);
      const title='<span class="swatch-name"'+(sprite?' style="white-space:normal"':'')+'>'+name+'</span>';
      return '<button class="swatch" data-pick="'+pickKey(f)+'"><span class="cutout">'+img+'</span>'+title+'</button>';
    }).join('');
    Array.from($('swatches').children).forEach((button,i)=>{
      const name=list[i].name;
      button.title=name;
      button.dataset.search=[name,locale.en(name),button.dataset.pick].join(' ').toLowerCase();
    });
    for(const b of document.querySelectorAll('[data-tab]')) b.classList.toggle('active',b.dataset.tab===active);
    search();
    $('swatches').scrollLeft=$('swatches').scrollTop=0;
    markActive(art.state);
    if(can3D)art.redraw();
  }
  $('ribbons').innerHTML='<span>缎带</span>'+Object.entries(colors).map(([name,col])=>
    '<button style="background:'+col+'" aria-label="'+name+'缎带" title="'+name+'" data-ribbon="'+col+'"></button>').join('');
  function markActive(state){
    colorControls(state);
    const selected=state.stems.find(s=>s.uid===state.selected);
    const key=active==='papers'?paper.id:active==='botanical'?(selected&&pickKey(selected)):state.vase;
    for(const el of $('swatches').children){
      el.classList.toggle('active',el.dataset.pick===key);
    }
    $('ribbons').hidden=!can3D||active!=='wrapping';
    $('layers-button').hidden=active!=='wrapping'||!can3D||!art.isWrap;
    if($('wrap-editor').open){
      if(!art.isWrap||active!=='wrapping')$('wrap-editor').close();else fillLayers();
    }
    for(const el of $('ribbons').querySelectorAll('button'))el.setAttribute('aria-pressed',el.dataset.ribbon===state.ribbon);
  }
  const dyeTools=$('dye-tools'),picker=$('stem-color'),resetDye=$('reset-dye');
  if(!can3D){
    $('stem-tools').before(dyeTools);
    if(vases.some(v=>v.kind==='包装'))document.querySelector('[data-tab=wrapping]').classList.remove('three-only');
  }
  for(const hex of flowerDye.colors){
    const b=document.createElement('button');
    b.dataset.dye=hex;b.style.backgroundColor=hex;b.title=hex;
    b.setAttribute('aria-label',hex);
    b.onclick=()=>art.dye(hex);
    $('dye-swatches').append(b);
  }
  picker.oninput=()=>art.dye(picker.value,false);
  picker.onchange=()=>art.dye(picker.value);
  resetDye.onclick=()=>art.dye(null);
  const glaze=$('glaze-tools'),glazeButton=$('glaze-toggle'),vaseColor=$('vase-color');
  const glazes=['#faf3e4','#bea47f','#9f3d45','#b6cbb7','#36534d','#465f91','#302b32'];
  for(const hex of glazes){
    const b=document.createElement('button');
    b.dataset.glaze=hex;b.style.backgroundColor=hex;b.title=hex;
    b.setAttribute('aria-label',hex);
    b.onclick=()=>art.setVaseDye(hex);
    $('glaze-swatches').append(b);
  }
  let choosingGlaze=true;
  function colorControls(state){
    const def=lookup(state.vase);
    const current=state.vaseDye||def?.color||'#faf3e4';
    const enabled=def?.kind!=='包装';
    glaze.hidden=active!=='vases'||!choosingGlaze||!enabled;
    glazeButton.setAttribute('aria-expanded',String(!glaze.hidden));
    glazeButton.querySelector('i').style.background=enabled?current:'';
    if(!glaze.hidden){
      if(vaseColor.value!==current)vaseColor.value=current;
      vaseColor.parentElement.style.setProperty('--dye',current);
      vaseColor.parentElement.classList.toggle('chosen',!!state.vaseDye&&!glazes.includes(current));
      for(const b of $('glaze-swatches').children)b.setAttribute('aria-pressed',b.dataset.glaze===state.vaseDye);
      $('reset-glaze').disabled=!state.vaseDye;
    }
  }
  glazeButton.onclick=()=>{
    if(art.isWrap)return message('先选择花器');
    choosingGlaze=!choosingGlaze;colorControls(art.state);
  };
  vaseColor.oninput=()=>art.setVaseDye(vaseColor.value,false);
  vaseColor.onchange=()=>art.setVaseDye(vaseColor.value);
  $('reset-glaze').onclick=()=>art.setVaseDye(null);
  $('petal-details').onclick=$('petal-quick').onclick=async()=>{
    const {stems,selected}=art.state;
    const s=stems.find(f=>f.uid===selected)||stems.at(-1);
    if(!s)return message('请先添加一枝花。');
    editStems();
    if(!selected)art.select(s.uid);
    try{
      const src=art.facePreview?.(s)||icon(s.id,s.sprite);
      await petalArt.open(s,stemName(s),src,details=>art.decorate(s.uid,details));
    }catch(e){console.error(e);message('无法打开花朵，请重试。')}
  };
  $('petal-color').onclick=()=>{
    const state=art.state;
    if(!state.stems.length)return message('先选中一枝花，再为它染色。');
    editStems();
    if(!state.selected)art.select(state.stems.at(-1).uid);
    dyeTools.scrollIntoView({block:'nearest'});
    picker.click();
  };
  $('import-material').onclick=()=>{
    const vase=active==='vases';
    personalMaterials.open(vase?'vase':'flower',item=>{
      editStems();
      $('find-flower').value='';filter='全部';
      if(can3D&&!vase)$('replace-flower').add(new Option(item.name,item.id));
      if(vase)choosingGlaze=true;
      swatches();pick(item.id);
      $('swatches').querySelector('[data-pick="'+item.id+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
    });
  };
  function fields(state){
    colorControls(state);
    const s=state.stems.find(s=>s.uid===state.selected);
    dyeTools.hidden=!s;
    if(s){
      const color=s.dye||lookup(s.id)?.color;
      const initial=/^#[\da-f]{6}$/i.test(color)?color.toLowerCase():'#c16171';
      if(picker.value!==initial)picker.value=initial;
      picker.parentElement.style.setProperty('--dye',initial);
      picker.parentElement.classList.toggle('chosen',!!s.dye&&!flowerDye.colors.includes(initial));
      for(const b of $('dye-swatches').children)b.setAttribute('aria-pressed',b.dataset.dye===s.dye);
      resetDye.disabled=!s.dye;
    }
    if(!can3D)return;
    $('inspector').hidden=!s;
    $('solo').setAttribute('aria-pressed',!!state.closeup);
    $('solo').textContent=state.closeup?'整束':'特写';
    $('leave-solo').hidden=!state.closeup;
    $('camera-bar').firstElementChild.textContent=state.closeup?'单枝':'环绕';
    $('studio').classList.toggle('has-selection',!!s);
    if(s)$('focus-name').textContent=stemName(s);
    $('crystal-controls').hidden=!s||!s.id.endsWith('lily');
    if(s)for(const b of document.querySelectorAll('[data-crystals]'))b.setAttribute('aria-pressed',Number(b.dataset.crystals)===s.crystals);
    $('rose-controls').hidden=!s||!/(^|-)rose$/.test(s.id);
    if(s&&!$('rose-controls').hidden){
      for(const b of $('rose-controls').querySelectorAll('[data-bloom]'))b.setAttribute('aria-pressed',Number(b.dataset.bloom)===s.opening);
      $('rose-tip').textContent=['先看外层是否松软，硬紧的花苞先等一等。','从侧面看，外瓣舒展，内圈仍然捧住花心。','边缘微微上翘，留住中间的高度。','花面过平，试着退回两圈，让花心高出外瓣。'][s.opening];
    }
    for(let control of document.querySelectorAll('[data-param]')){
      const prop=control.dataset.param;
      let v=prop==='angle'?state.angle:s?.[prop];
      if(v==null)continue;
      // Numbered views start at the pose in the finished bouquet. The
      // inspector and the individual view both call this orientation zero.
      const origin=({tilt:s?.baseTilt,yaw:s?.baseYaw,roll:s?.baseRoll})[prop]??0;
      control.dataset.origin=origin;
      v-=origin;
      if(prop==='yaw'||prop==='roll')v=(v+360)%360;
      const val=Math.round(v);
      if(control!==document.activeElement||control.value!=360||val!==0)control.value=val;
      control.nextElementSibling.value=val+(prop==='z'?'':prop==='cup'?'%':'°');
    }
  }
  function responsive(){
    const panel=document.querySelector('.branch-panel');
    (tiny.matches?document.querySelector('.workspace'):panel).append($('inspector'));
    (tiny.matches?document.querySelector('.board-actions'):panel).prepend(document.querySelector('.name-field'));
  }
  tiny.addEventListener('change',responsive);responsive();
  function update(state,preview=false){
    if(boardFinish&&sourceKey(packageData())!==sourceKey(boardFinish.data))showFinish(null);
    fields(state);if(preview)return;
    $('look-back').hidden=!can3D||!editions.byId[provenance];
    const {selected,stems,canUndo,canRedo}=state;
    $('quantity').textContent=stems.length;
    $('recipe-open').disabled=!stems.length;
    $('layout-open').disabled=stems.length<2;
    $('layout-open').hidden=stems.some(s=>s.crimsonIndex!=null||s.crimsonPart!=null);
    const fragment=document.createDocumentFragment();
    for(const stem of [...stems].reverse()){
      const el=document.createElement('button');
      el.className='branch'+(stem.uid===selected?' active':'');el.dataset.stem=stem.uid;
      el.append(branchThumb(stem),stemName(stem));
      if(stem.dye){
        const dot=document.createElement('i');
        dot.className='dye-dot';dot.style.backgroundColor=stem.dye;dot.title=stem.dye;
        el.append(dot);
      }
      fragment.append(el);
    }
    $('branches').replaceChildren(fragment);
    const menu=$('stem-menu');
    menu.replaceChildren(new Option('花枝 · '+stems.length,''),
      ...[...stems].reverse().map((s,i)=>new Option((stems.length-i)+' · '+stemName(s),s.uid)));
    menu.value=selected||'';
    const bar=$('stem-tools');
    const mode=selected?'edit':stems.length?'hint':'empty';
    if(bar.dataset.mode!==mode){
      bar.dataset.mode=mode;
      bar.innerHTML=selected?tools:stems.length?
        '<span class="empty">'+(can3D?'拖花朵调整位置，拖空白处转动整束':'拖动花朵调整位置')+'</span>':
        '<span class="empty">选一枝花开始<button data-edit="example">载入示例</button></span>';
    }
    const disabled={undo:!canUndo,redo:!canRedo,clear:!stems.length,
      up:!can3D&&stems.at(-1)?.uid===selected,down:!can3D&&stems[0]?.uid===selected};
    for(const el of document.querySelectorAll('[data-edit]'))el.disabled=!!disabled[el.dataset.edit];
    markActive(state);
    persist(draftKey(),packageData());
  }
  function edit(action){
    const custom={
      smaller:()=>art.scale(1/1.1),larger:()=>art.scale(1.1),up:()=>art.layer(1),down:()=>art.layer(-1),
      photo:()=>{art.togglePhoto();$('orbit').setAttribute('aria-pressed','false')},example:()=>art.load(art.example()),front:()=>art.front(),top:()=>art.view(art.state.angle,64),
      deselect:()=>art.select(null),
      orbit:()=>{
        const next=$('orbit').getAttribute('aria-pressed')!=='true';
        $('orbit').setAttribute('aria-pressed',next);art.orbit(next);
        if(next)message('拖动画布任意位置旋转，再点一次恢复移动');
      }
    };
    if(custom[action])custom[action]();
    else art[action]?.();
  }
  function pick(id,x,y){
    if(active==='botanical'){
      const f=choice(id);if(!f)return;
      art.add(f.id,x,y,f.sprite);fleuraSound.chime('place');
    }
    else if(active==='papers'){applyPaper(id);update(art.state)}
    else {if(active==='vases')choosingGlaze=true;art.setVase(id);colorControls(art.state);if(active==='wrapping')openLayers()}
  }
  nameField.addEventListener('input',()=>{
    automaticTitle='';
    titleSource=nameField.value.trim()?'user':undefined;
    persist(draftKey(),packageData());
  });
  $('studio').addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const d=b.dataset;
    if(d.crystals)art.adjust('crystals',Number(d.crystals),true);
    if(d.bloom)art.adjust('opening',Number(d.bloom),true);
    if(d.tab){if(art.state.closeup)art.solo();ignoreNext=false;active=d.tab;swatches()}
    if(d.filter){filter=d.filter;swatches()}
    if(d.ribbon)art.setRibbon(d.ribbon);
    if(d.pick&&!(ignoreNext&&e.detail))pick(d.pick);
    if(d.stem){editStems();art.select(d.stem)}
    if(d.edit)edit(d.edit);
  });
  for(const event of ['input','change'])$('studio').addEventListener(event,e=>{
    const control=e.target;
    if(control.dataset.param)art.adjust(control.dataset.param,+control.value+(+control.dataset.origin||0),event==='change');
  });
  $('swatches').addEventListener('pointerdown',e=>{
    const target=e.target.closest('[data-pick]');
    if(!target||active!=='botanical'||e.button!==0)return;
    ignoreNext=false;target.setPointerCapture(e.pointerId);
    drag={id:target.dataset.pick,x:e.clientX,y:e.clientY,pointer:e.pointerId};
  });
  function over(x,y){
    const r=board.getBoundingClientRect();
    return x>=r.x&&x<=r.right&&y>=r.y&&y<=r.bottom;
  }
  $('swatches').addEventListener('pointermove',e=>{
    if(drag?.pointer!==e.pointerId)return;
    if(!drag.image&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8){
      const image=drag.image=new Image();
      const f=choice(drag.id);
      image.id='floating';image.src=icon(f.id,f.sprite);
      document.body.append(image);
    }
    if(drag.image){
      drag.image.style.left=e.clientX+'px';drag.image.style.top=e.clientY+'px';
      board.classList.toggle('over',over(e.clientX,e.clientY));
    }
  });
  function release(e){
    if(drag?.pointer!==e.pointerId)return;
    if(drag.image){
      drag.image.remove();board.classList.remove('over');ignoreNext=true;
      if(e.type==='pointerup'&&over(e.clientX,e.clientY))pick(drag.id,e.clientX,e.clientY);
    }
    drag=null;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])$('swatches').addEventListener(event,release);
  document.addEventListener('keydown',e=>{
    if($('studio').hidden||boardFinish||document.querySelector('dialog[open]')||e.target.matches('input'))return;
    const move={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(e.ctrlKey||e.metaKey){
      if(e.key.toLowerCase()!=='z')return;
      edit(e.shiftKey?'redo':'undo');
    }else if(move[e.key])art.move(...move[e.key].map(v=>v*(e.shiftKey?14:4)));
    else if(['Delete','Backspace'].includes(e.key))art.remove();
    else return;
    e.preventDefault();
  });
  function image(size){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');ctx.scale(size/900,size/900);
    const bg=ctx.createRadialGradient(450,350,25,450,365,661);
    bg.addColorStop(0,paper.colors[0]);bg.addColorStop(1,paper.colors[1]);
    ctx.fillStyle=bg;ctx.fillRect(0,0,900,900);art.renderTo(ctx);
    return canvas;
  }
  const starIcon='<svg><use href="#star"/></svg>';
  const homeStudies=inspiration.homeStudies();
  const homeChoices=[...window.fleuraCovers,...homeStudies];
  // Album copies of the unchanged plate and the original cover occupy one slot.
  function homeId(id){
    const work=byId(id),data=work?.data;
    const study=homeStudies.find(w=>w.thumb===work?.thumb);
    if(study)return study.id;
    return data?.plate&&!data.changes&&!data.finishId&&examples.some(e=>e.id===data.plate)?data.plate:id;
  }
  const findHome=id=>byId(id)||examples.find(w=>w.id===id)||homeStudies.find(w=>w.id===id);
  function homeIds(ids){
    const seen=new Set();
    for(const id of ids){
      const key=homeId(id);
      if(findHome(key))seen.add(key);
      if(seen.size===homeLimit)break;
    }
    return seen.size?[...seen]:coverIds();
  }
  // Resolve legacy pins after both the album and built-in works are available.
  pins.splice(0,pins.length,...homeIds(pins));
  function setHome(ids){
    if(ids.length>homeLimit)return false;
    const next=homeIds(ids);
    if(!persist('featured',next)){message('浏览器空间不足，首页展示未更改');return false}
    pins.splice(0,pins.length,...next);
    if($('album').open)populateAlbum();
    window.dispatchEvent(new Event('fleura-home-change'));
    return true;
  }
  function pin(id){
    id=homeId(id);
    if(!findHome(id))return false;
    const i=pins.indexOf(id);
    if(i<0&&pins.length===homeLimit){window.homeEditor.open(id);return false}
    if(i>=0&&pins.length===1){window.homeEditor.open();return false}
    const next=pins.slice();
    if(i===-1)next.unshift(id);else next.splice(i,1);
    if(!setHome(next))return false;
    message(i===-1?'已加入首页精选':'已从首页移除，仍可在原处查看');
    return true;
  }
  async function draft(){
    if(!art?.state.stems.length){message('先插一枝花吧');return}
    const data=packageData();
    const result=currentFinish(data);
    if(result)return result;
    const duplicate=saved.find(w=>!w.data.finishId&&JSON.stringify(w.data)===JSON.stringify(data));
    if(duplicate)return duplicate;
    await art.ready;
    return {id:'draft',data,thumb:image(360).toDataURL('image/webp',.84)};
  }
  function save(w,quiet=false){
    if(!w)return;
    w=displayWork(w);
    if(byId(w.id)){if(!quiet)message('这件花作已收藏');return w}
    const duplicate=saved.find(v=>JSON.stringify(v.data)===JSON.stringify(w.data));
    if(duplicate){if(!quiet)message('这件花作已收藏');return duplicate}
    // A saved draft already owns an album slot and may be pinned. Reuse it
    // on the first AI save, without keeping a second thumbnail for the draft.
    const k=isAI(w)&&sourceKey(w.data);
    const original=k&&(saved.find(v=>v.data.finishId===w.data.finishId)||
      saved.find(v=>!v.data.finishId&&sourceKey(v.data)===k));
    const date=Date.now();
    const work={id:original?.id||'work-'+date,data:w.data,thumb:w.thumb||editions.photo(w)||captureViewer(w),date};
    const next=[work,...records.filter(v=>v!==original)];
    if(!persist('works',next)){message('浏览器存储空间不足，请导出图片');return}
    records=next;refreshWorks();
    if(k&&boardFinish?.data.finishId===work.data.finishId)boardFinish=work;
    if(isAI(work)&&work.data.finishId===latest?.data?.finishId)rememberFinish(null);
    fleuraSound.chime('save');
    if(!quiet)message('已收藏到「我的花作」');
    return work;
  }
  function captureViewer(w){
    const size=360,c=document.createElement('canvas');c.width=c.height=size;
    const ctx=c.getContext('2d');
    const [a,b]=picture(w.data).colors;
    const bg=ctx.createRadialGradient(180,150,0,180,150,260);bg.addColorStop(0,a);bg.addColorStop(1,b);
    ctx.fillStyle=bg;ctx.fillRect(0,0,size,size);
    viewer.display(w.data.angle||0);
    ctx.drawImage($('live-work'),0,0,size,size);
    return c.toDataURL('image/webp',.85);
  }
  let selecting=false;
  const picked=new Set();
  function syncSelection(){
    const select=$('album').querySelector('[data-album=select]');
    select.disabled=!saved.length;
    select.setAttribute('aria-pressed',String(selecting));
    select.textContent=selecting?'完成':'选择';
    $('album').classList.toggle('selecting',selecting);
    $('works-bar').hidden=!selecting;
    $('works-count').textContent=picked.size?'已选 '+picked.size+' 件':'点按花作即可选中';
    $('works-delete').disabled=!picked.size;
  }
  function removePicked(){
    const ids=[...picked].filter(id=>byId(id));
    if(!ids.length)return;
    if(!window.confirm('删除所选的 '+ids.length+' 件花作？删除后无法恢复。'))return;
    const drop=new Set(ids);
    // A finished image hides its raw draft. Remove the draft too, or it would reappear.
    for(const r of records)if(!r.data.finishId){const f=finished.get(sourceKey(r.data));if(f&&drop.has(f.id))drop.add(r.id)}
    const next=records.filter(v=>!drop.has(v.id));
    if(!persist('works',next)){message('浏览器存储异常，删除未完成');return}
    for(const work of records)if(drop.has(work.id)&&work.data.finishId)postcard.forget(work.data.finishId);
    records=next;
    const kept=homeIds(pins.filter(id=>!drop.has(id)));
    persist('featured',kept);
    pins.splice(0,pins.length,...kept);
    refreshWorks();
    picked.clear();selecting=false;
    populateAlbum();
    message('已删除 '+ids.length+' 件花作');
  }
  function populateAlbum(){
    const grid=$('works');grid.replaceChildren();
    $('album').querySelector('[data-album=preview]').disabled=!saved.length;
    $('home-count').textContent=pins.length+' / '+homeLimit;
    $('album').querySelector('[data-album=examples]').hidden=!examples.length;
    for(const w of saved){
      const card=document.createElement('article');card.dataset.key=w.id;
      card.innerHTML='<i class="tick" aria-hidden="true"></i><button data-open="preview"><img alt=""><strong></strong></button><div class="saved-row"><button data-open="edit">继续编辑 ↗</button><button data-open="pin">'+starIcon+'<span></span></button></div>';
      card.classList.toggle('picked',picked.has(w.id));
      card.querySelector('img').src=w.thumb;
      card.querySelector('strong').toggleAttribute('data-no-i18n',isCustomTitle(w.data));
      card.querySelector('strong').textContent=displayName(w.data);
      const star=card.querySelector('[data-open=pin]');
      star.setAttribute('aria-pressed',isStarred(w.id));
      star.querySelector('span').textContent=isStarred(w.id)?'已上首页':'上首页';
      if(w.data.finishId&&!w.data.changes){
        const send=document.createElement('button');
        send.dataset.open='postcard';
        send.textContent='花束明信片 ↗';
        card.append(send);
      }
      grid.append(card);
    }
    if(!saved.length)grid.innerHTML='<div class="blank"><img src="assets/vases/moon.webp" alt=""><p>这里还没有花作。</p><button data-album="new">去插花室  ↗</button></div>';
    syncSelection();
  }
  $('album').addEventListener('close',()=>{selecting=false;picked.clear();populateAlbum()});
  $('album').addEventListener('click',e=>{
    if(e.target===$('album')){
      const r=$('album').getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('album').close();
      return;
    }
    const card=e.target.closest('#works [data-key]');
    if(selecting&&card){
      const id=card.dataset.key;
      picked.has(id)?picked.delete(id):picked.add(id);
      populateAlbum();
      return;
    }
    const b=e.target.closest('button');if(!b)return;
    const action=b.dataset.open||b.dataset.album;
    if(action==='select'){selecting=!selecting;picked.clear();populateAlbum();return}
    if(action==='cancel-select'){selecting=false;picked.clear();populateAlbum();return}
    if(action==='delete-selected'){removePicked();return}
    const w=byId(b.closest('[data-key]')?.dataset.key);
    if(!action)return;
    if(action==='pin'){pin(w.id);return}
    if(action==='manage'){window.homeEditor.open();return}
    if(action==='postcard'){postcard.open(w);return}
    $('album').close();
    if(action==='new'||action==='edit')handlers.edit(w);
    if(action==='preview')handlers.preview([...saved],Math.max(0,saved.indexOf(w)));
    if(action==='examples')handlers.examples();
    if(action==='home')handlers.home();
  });
  const wrapPanel=$('wrap-editor'),select=$('part-choice');
  const params=[['fold','折叠',-100,100],['scale','缩放',45,175],['yaw','环绕',0,360],['tilt','俯仰',-180,180],['roll','自转',0,360],
    ['x','左右',-265,265],['y','高低',-185,270],['z','前后',-265,265]];
  $('part-controls').innerHTML=params.map(([key,name,min,max])=>'<label>'+name+'<input type="range" aria-label="包装'+name+'" data-layer="'+key+'" min="'+min+'" max="'+max+'"><output></output></label>').join('');
  const layerUnit=k=>['fold','scale'].includes(k)?'%':['yaw','roll','tilt'].includes(k)?'°':'';
  function fillLayers(){
    const state=art.state,parts=vessels3D.parts(state.vase,state.ribbon);
    if(select.dataset.for!==state.vase){
      select.dataset.for=state.vase;
      select.replaceChildren(...parts.map(p=>new Option(p.name,p.id)));
    }
    const props=state.layers[select.value]||{};
    for(const input of document.querySelectorAll('[data-layer]')){
      const k=input.dataset.layer;input.value=props[k]??(k==='scale'?100:0);
      input.nextElementSibling.value=input.value+layerUnit(k);
    }
    $('part-color').value=props.color||parts[select.selectedIndex].color;
    $('part-hide').textContent=props.hidden?'显示这片':'隐藏这片';
  }
  function openLayers(){
    if(!can3D||!art.isWrap)return;
    editStems();
    art.select(null);fillLayers();
    if(!wrapPanel.open)wrapPanel.show();art.redraw();
  }
  window.selectWrappingPart=id=>{select.value=id;fillLayers()};
  select.onchange=fillLayers;
  $('layers-button').onclick=openLayers;
  $('finish-wrap').onclick=()=>wrapPanel.close();wrapPanel.addEventListener('close',()=>art?.redraw());
  $('part-reset').onclick=()=>art.part(select.value,'reset');
  $('part-hide').onclick=()=>art.part(select.value,'hidden',!art.state.layers[select.value]?.hidden);
  for(const event of ['input','change'])wrapPanel.addEventListener(event,e=>{
    const k=e.target.dataset.layer;
    if(k){
      e.target.nextElementSibling.value=e.target.value+layerUnit(k);
      art.part(select.value,k,+e.target.value,event==='change');
    }else if(e.target.id==='part-color')art.part(select.value,'color',e.target.value,event==='change');
  });
  $('tag-edit').onclick=()=>categories.edit({...categories.classify({data:packageData()})},v=>{tags=v;update(art.state);message('作品分类已更新')});
  const referenceView=document.createElement('dialog');
  referenceView.id='target-view';
  referenceView.innerHTML='<img alt="成品参考图"><button>回到插花室 ×</button>';
  document.body.append(referenceView);
  $('look-back').onclick=()=>{
    const ref=editions.byId[provenance];if(!ref)return;
    referenceView.querySelector('img').src=editions.photo(ref);
    referenceView.showModal();
  };
  referenceView.onclick=()=>referenceView.close();
  $('layout-open').onclick=()=>{
    if(!art||boardFinish)return;
    const data=art.snapshot();
    openLayoutPicker(data,shape=>{
      if(wrapPanel.open)wrapPanel.close();
      if(art.state.closeup)art.solo();
      if(can3D){art.orbit(false);$('orbit').setAttribute('aria-pressed','false')}
      art.arrange(layoutStems(data,shape));
      fleuraSound.chime('place');
    });
  };
  $('recipe-open').onclick=async()=>{
    if(!art?.state.stems.length)return;
    const button=$('recipe-open');
    button.disabled=true;
    try{
      if(art.state.closeup)art.solo();
      const data=packageData(),finished=currentFinish(data);
      let src;
      if(finished)src=await finishing.fullImage(finished.data.finishId)||finished.thumb;
      else{await art.ready;src=image(1080).toDataURL('image/png')}
      if($('studio').hidden)return;
      stemRecipe.open({data,src,
        title:isCustomTitle(data)?data.title:locale.t(displayName(data)),
        stemName:stem=>locale.t(stemName(stem)),
        vesselName:locale.t(lookup(data.vase)?.name||'')
      });
    }catch(error){console.warn('Stem list',error);message('花材清单暂时无法打开，请重试')}
    finally{button.disabled=!art.state.stems.length}
  };
  window.studio={
    glasshouseDraft:()=>read(pickedDraft,null),
    async photoPreview(work,img){
      const c=document.createElement('canvas'),src=img.src;c.width=c.height=1280;
      paintPhotoStage(c,work.data);await photoReady();
      if(img.src!==src)return;
      paintPhotoStage(c,work.data);img.src=c.toDataURL('image/webp',.94);
    },
    can3D,message,examples,homeLetters,isStarred,displayName,isCustomTitle,picture,lookup,pin,saveWork:save,
    rememberFinish,previewList,isAI,sourceData,
    homeLimit,homeId,homeChoices,findHome,setHome,
    get featured(){return pins.map(findHome).filter(Boolean)},
    get saved(){return [...saved]},
    open(work){
      let data=isAI(work)?sourceData(work.data):work?.data;
      // The basket and the regular Atelier have independent autosaves.
      if(!work&&art&&(provenance==='glasshouse'||provenance==='shop'))data=read(regularDraft,null)||art.example();
      if(!art){
        art=can3D?createSpatial(board,update):createArrangement(board,update);
        data=data||read(regularDraft,null)||art.example();
        if(!can3D){
          document.querySelector('.guidance').hidden=true;
          document.querySelector('.hint').textContent='当前设备使用平面模式，可编辑基础花材与花器。';
        }
      }
      if(data){
        showFinish(null);
        if(!can3D&&data.version===2)data=art.example();
        tags={...data.tags};provenance=data.provenance;
        applyPaper(data.paper);loadTitle(data);
        art.load(data,work?.thumb||editions.photo(work));
      }
      if(can3D){
        const replace=$('replace-flower');
        replace.replaceChildren(replace.options[0],...palette().map(f=>new Option(f.name,pickKey(f))));
        if(art.state.closeup)art.solo();art.orbit(false);$('orbit').setAttribute('aria-pressed','false');
      }
      active='botanical';filter='全部';$('find-flower').value='';swatches();fields(art.state);
      const result=isAI(work)?work:currentFinish(packageData());
      if(result)showFinish(result);
    },
    inspire(){window.inspiration.open($('studio').hidden?undefined:art)},
    applyInspiration(data,only){
      if($('studio').hidden)window.openAtelier();
      if(only){
        art.arrange({...art.snapshot(),photo:false,vase:data.vase,layers:data.layers,ribbon:data.ribbon});
      }else{
        loadTitle({title:data.title||'灵感花束',titleSource:'inspiration'});applyPaper(data.paper);
        tags={style:'视觉系'};provenance=undefined;art.arrange({...data,photo:false});
      }
      active='wrapping';swatches();openLayers();
    },
    show(work){
      if(!can3D)return;
      viewer??=createSpatial($('live-work'),()=>{},true);
      viewer.load(work.data,work.thumb||editions.photo(work));viewer.redraw();
    },
    flowerMap(){return viewer?.flowerMap()},
    spin(angle){viewer?.display(angle)},
    guide(){if(can3D)flowerGuide.open(art)},
    async finish(fn){
      if(!art?.state.stems.length)return message('先插一枝花吧');
      try{
        await art.ready;
        const source=image(1536),data=packageData();
        const view=art.printView||'photo';
        if(!art.spatial)data.elevation=0;
        data.finishMap={...art.landmarks?.(),view};
        finishing.open({data,printModel:art.printModel},source,fn,showFinish);
      }catch{message('无法读取画布，请通过本地预览打开花作')}
    },
    async preview(fn){
      try{
        const w=await draft();if(!w)return;
        fn(previewList(w),0);
      }catch(e){console.error(e);message('无法读取花作，请使用本地预览链接')}
    },
    async save(){
      try{return save(await draft())}
      catch(e){console.error(e);message('请用本地预览链接打开，再收藏花作')}
    },
    async export(){
      try{
        const result=currentFinish(packageData());
        if(!result)await art.ready;
        const link=document.createElement('a');
        const src=result?await finishing.fullImage(result.data.finishId):image(2160).toDataURL('image/png');
        if(!src)throw Error();
        link.href=src;
        link.download='Fleura-'+new Date().toISOString().slice(0,10)+'.png';link.click();
        fleuraSound.chime('save');
      }catch{message('请通过本地预览链接打开，再导出图片')}
    },
    album(options){handlers=options;populateAlbum();$('album').showModal()}
  };
})();
