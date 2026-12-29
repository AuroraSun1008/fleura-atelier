(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const body=document.body,paperFade=$('paper-fade');
  const scenes=[
    ['The confession','SAY IT|BEFORE THE|petals fall.','把没说出口的喜欢，交给花。','Scarlet ranunculus · red anemone · smilax vine','First dates, quiet crushes','I kept the reddest ones for you.','Ranunculus','#492f32','#ad4650','#fbf4ec','#fffbf3','#f2ded8','#71383e11','绯红洋牡丹'],
    ['The apology','SOFTER|THAN|words.','有些话，轻一点说。','Café au lait dahlia, blush rose','Second chances, tender truces','Can we start again, slowly?','Dahlia','#392323','#986362','#dec8c3','#fff8ef','#dfc7bf','#622b243a','粉色大丽花'],
    ['The thank you','A LITTLE|MORE|sunshine.','谢谢你，把平凡的日子照亮。','Iceland poppy, golden craspedia','Kindness on ordinary days','You made a small day golden.','Poppy','#1e3047','#95601d','#c2d0e1','#f1f6fe','#c1cfe2','#283c693f','橙黄虞美人'],
    ['The goodnight','SLEEP|WELL,|my dear.','隔着时差，也想对你说晚安。','Blue hydrangea, delphinium','Long distances, late nights','The moon is yours till morning.','Hydrangea','#f4f5ff','#bcc8ff','#0b0e32','#383d78','#080a28','#0009','月蓝绣球'],
    ['The new chapter','HERE’S|TO WHAT|comes next.','愿你走进一段晴朗的时光。','White anemone, olive branch','New homes, fresh starts','Look at you, in your own light.','Anemone','#242a21','#687452','#d6ddce','#fffef6','#d5d9ca','#39432a42','白色银莲花'],
    ['The birthday','A YEAR|IN FULL|colour.','祝你新的一岁，自由盛放。','Sweet pea, scabiosa, jasmine','Birthdays, small triumphs','Another year of being you.','Sweet Pea','#3e1524','#a93457','#e9c1cc','#fff2ea','#e6baca','#67273b47','绚彩香豌豆'],
    ['The muse','IN THE|PALE|moonlight.','把月光，一颗颗缀在百合上。','Double white lilies, crystal drops, arching grass','A night at the ballet','You caught the light.','Lilium','#292632','#754261','#ddd9df','#f1eef0','#b9b4c5','#50364633','月光来信'],
    ['The secret','MY|HEART,|unfolded.','轻触薄荷色缎带，拆开我的心事。','Mint roses, white ranunculus, gerbera, dusty miller','A secret between two','I tied the knot a little loose.','Sweetheart','#fff9ed','#b6e6d2','#234942','#42685d','#142b27','#0004','薄荷心事'],
    ['','','','','','','','#281d19','#976e44','#f2ede6','#fffdfa','#ede5dc','#46372d30']
  ];
  const finale=scenes.length-1;
  const {homeLetters}=studio;
  const letterIndex=new Map(homeLetters.map((w,i)=>[w.id,i]));
  // Cover slots are independent of the original eight scene and #letter-N IDs.
  const covers=window.fleuraCovers;
  const accents={cinder:'#ffad8b',nocturne:'#445c93',solstice:'#895520',cherie:'#ffb4c3'};
  const stories={
    cinder:    ['余烬之舞','ONE|LAST|waltz.','夜深了，裙摆上还留着一点火光。','Scarlet poppies · calla lilies · red berries','A night of dancing','I missed a step when you smiled.'],
    nocturne:  ['蓝色时刻','STAY|UNTIL|blue hour.','天还没黑，月亮先到了。','Blue irises · ivory tulips · delphinium','A long walk home','Let’s take the long way home.'],
    solstice:  ['夏至来信','THE|LONGEST|day.','把一年里最长的白昼折进信封。','Daffodils · apricot tulips · daisies','A summer reunion','There’s still sun on the kitchen table.'],
    cherie:    ['莓果心事','WITH|LOVE,|Chérie.','轻轻解开缎带，花里藏着一颗心。','Peonies · sweet peas · star jasmine','A love letter','You always keep the ribbon.']
  };
  covers.forEach((w,slot)=>letterIndex.set(w.id,[0,1,4,7][slot]));
  const story=(id,i)=>stories[id]||scenes[i];
  const springWorks=studio.examples.filter(w=>w.id.startsWith('anna-')).sort((a,b)=>+a.id.slice(5)- +b.id.slice(5));
  const springNumber=id=>fmt(springWorks.findIndex(w=>w.id===editions.canonical(id)));
  const sat=x=>Math.min(1,Math.max(0,x));
  const ease=x=>(x=sat(x),x*x*(3-2*x));
  const fmt=i=>String(i+1).padStart(2,'0');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const wind=createWind($('wind'));
  const sound=window.fleuraSound;
  const parcel=window.createUnravel($('gift'));
  const hand={x:innerWidth/2,y:innerHeight/2};
  const pointer={x:0,y:0};
  const elements=[$('headline'),$('verse'),$('details'),document.querySelector('.eyebrow'),document.querySelector('.letter-actions'),$('study-info')];
  const bookWorks=[...springWorks,...studio.examples.filter(w=>!w.id.startsWith('anna-'))];
  let deck=null,position=0,mode='collection',spinning=false,spinAngle=0,renderTime=0;
  const onDeck=()=>deck?.[position];
  const custom=()=>onDeck()?.data?onDeck():null;
  const currentKey=()=>custom()?.id||homeLetters[index]?.id;
  const labels=[...$('details').querySelectorAll('dt')];
  const notes=labels.map(el=>el.textContent);
  const star=document.querySelector('.pin');
  const uneditedPlate=w=>!w?.data?.changes&&!w?.data?.finishId?w?.data?.plate:null;
  function themeFor(entry){
    const key=typeof entry==='string'?entry:uneditedPlate(entry)||entry.id;
    if(letterIndex.has(key))return letterIndex.get(key);
    if(typeof entry==='string')return 0;
    const s=entry.data.stems.find(f=>studio.lookup(f.id)?.kind==='主花')||entry.data.stems[0];
    const groups=[
      ['poppy','rose','red-lily'],['peony','tulip','carnation','pink-nerine'],['sunflower','ranunculus','chrysanthemum','cream-lily','tiger-lily'],
      ['hydrangea','delphinium','iris','lavender'],['cosmos','daisy','anemone','calla','gypsophila','olive','eucalyptus','grass','fern']
    ];
    const id=groups.findIndex(row=>row.includes(s?.id));
    return id===-1?5:id;
  }
  function bookmarks(){
    const id=currentKey(),on=studio.isStarred(id);
    $('browse-all').hidden=!deck?.length||screen!=='letter';
    star.setAttribute('aria-pressed',on);star.title=on?'从首页移除':'设为首页展示';star.ariaLabel=star.title;
    star.querySelector('span').textContent=on?'已上首页':'上首页';
    $('home-link').hidden=mode==='home';
    const w=custom();
    $('work-actions').hidden=!w||screen!=='letter';
    const saveButton=$('work-actions').querySelector('[data-action=keep]');
    saveButton.hidden=!w||(!w.example&&w.id!=='draft');
    const spinButton=$('work-actions').querySelector('[data-action=spin]');
    spinButton.hidden=!studio.can3D||studio.isAI(w);
    spinButton.setAttribute('aria-pressed',spinning);
    spinButton.querySelector('span').textContent=spinning?'返回成品':w?.data?.finishId?'原作 360°':'360° 结构';
    for(const button of $('work-actions').querySelectorAll('button'))button.title=button.querySelector('span').textContent;
    document.querySelector('.compose span').textContent=w?(w.example?'拆开这束':'继续编辑'):studio.can3D?'拆开这束':'自由插花';
  }
  let wheel=null,glide=null;
  function steps(){
    wheel=null;
    const count=deck?.length||finale;
    $('ticks').replaceChildren();
    for(let n=0;n<count;n++){
      const entry=deck?.[n];
      const tick=document.createElement('button');
      if(entry?.data&&studio.isCustomTitle(entry.data))tick.dataset.noI18n='';
      tick.ariaLabel=fmt(n)+' · '+(entry?.data?studio.displayName(entry.data):scenes[entry?themeFor(entry):n][13]);
      tick.dataset.jump=n;$('ticks').append(tick);
    }
    $('steps').hidden=count<2;
    $('ticks').classList.toggle('many',count>finale);
    body.dataset.deck=mode;
  }
  function prepareHome(){
    deck=studio.featured;
    position=0;mode='home';steps();
  }
  function present(){
    spinning=false;spinAngle=custom()?.data.angle||0;renderTime=0;
    load(deck?themeFor(onDeck()):0);
    wake();
  }
  function home(){
    stopReel();animation=intro=null;wind.clear();prepareHome();present();
  }
  function viewWorks(list,at=0){
    if(!list.length)return;
    stopReel();animation=intro=null;wind.clear();
    $('spring-shop').close();
    deck=[...list];position=at;mode='preview';steps();present();
  }
  function keep(){
    const entry=custom();
    if(!entry||(!entry.example&&entry.id!=='draft'))return entry;
    const w=studio.saveWork(entry);
    if(w&&deck){deck[position]=w;bookmarks()}
    return w;
  }
  function togglePin(){
    if(custom()?.id==='draft'&&!keep())return;
    studio.pin(currentKey());
  }
  let index=0,screen='loading',intro=null,now=0,last=0,animation=null,shakeTime=-20;
  let film=null,letterStart=-5,ending=-10,cut=false,boardRect,rafId;
  const bouquetLight=createBouquetLight();
  const filmCuts=[6.20,8.28,10.40,14.00];
  for(const [slot,entry] of covers.entries()){
    const image=new Image(); image.src=editions.photo(entry);
    bouquetLight.prepare(entry.id,image);
    image.alt=entry.data.title;image.draggable=false;
    const button=document.createElement('button');
    button.dataset.jump=slot;button.title=image.alt;button.append(image);
    $('lineup').append(button);
  }
  function setScreen(value){
    screen=body.dataset.screen=value;
    paperFade.hidden=true;
    $('work-actions').hidden=value!=='letter'||!custom();
    for(const id of ['gallery','film-tools','mast','steps','work-actions'])$(id).inert=!!film||['opening','studio'].includes(value);
    $('opening').inert=value!=='opening';
    $('letter').inert=value!=='letter';
    $('finale').inert=value!=='finale';
    $('studio').hidden=value!=='studio';
    $('browse-all').hidden=value!=='letter'||!deck?.length;
    if(value!=='studio')$('wrap-editor').close();
    boardRect=null;
    if(value==='studio')body.classList.remove('pointer');
  }
  function focusArt(on){
    stopReel();body.classList.toggle('art-only',on);
    $('art-view').setAttribute('aria-pressed',on);
    $('art-view').title=$('art-view').querySelector('span').textContent=on?'返回首页':'只看花束';
    boardRect=null;
  }
  function appearance(i,current){
    const key=uneditedPlate(current)||current?.id||'';
    const work=letterIndex.has(key)?null:current;
    const palette=letterPalettes[key||homeLetters[i]?.id];
    const [ink,accent,base,middle,outer,shadow]=scenes[i].slice(7);
    if(palette||work){
      const [mid,edge,dark]=palette||studio.picture(current.data).colors;
      return {key,work,edge,
        background:'radial-gradient(ellipse at 53% 46%,'+mid+', '+edge+' 94%)',
        ink:dark?'#fff7ec':work?'#392e28':ink,
        accent:accents[key]||(dark?(work?'#e3cfba':i===0?'#f09a86':accent):work?'#914a46':accent),
        shadow:dark?'#0004':'#52311c2b'};
    }
    return {key,work,edge:base,ink,accent,shadow,
      background:'radial-gradient(ellipse at 54% 44%,'+middle+' 0%,'+base+' 64%,'+outer+' 100%)'};
  }
  function load(i){
    glide=null;
    if(body.classList.contains('art-only'))focusArt(false);
    index=i;body.classList.remove('crimson','inspecting','original','frontispiece','has-art','heart');
    const current=custom(),data=current?.data;
    wind.setBouquet?.(i,data?.stems);
    const {key,work,ink,accent,shadow,background,edge}=appearance(i,current);
    const [theme,title,verse,flowers,occasion,note]=story(key,i);
    const alt=stories[key]?theme:scenes[i][13];
    body.dataset.cover=key;
    body.classList.toggle('hand-tied',!!stories[key]);
    body.dataset.scene=i;
    body.style.setProperty('--ink',ink);
    body.style.setProperty('--accent',accent);
    body.style.setProperty('--shadow',shadow);
    $('backdrop').style.background=background;
    $('light').style.opacity=i===3&&!work ? .95 : 0;
    document.querySelector('meta[name="theme-color"]').content=edge;
    setScreen(i===finale?'finale':'letter');
    if(i===finale){
      $('browse-all').hidden=true;
      body.classList.remove('custom');
      ending=now;
      animateEnd(0);
      return;
    }
    const photo=editions.photo(current);
    body.classList.toggle('frontispiece',!!current&&!work);
    body.classList.toggle('has-art',!!photo);
    body.classList.toggle('original',!!work&&!!editions.byId[key]?.original);
    body.classList.toggle('crimson',key==='sample-0'||(!current&&i===0));
    const tied=key==='study-2'||key==='cherie';
    body.classList.toggle('heart',tied);
    $('gift').hidden=!tied;
    parcel.reset();
    $('bunch').ariaLabel=tied?'解开蝴蝶结':'轻摇花束';
    spinning=false;spinAngle=data?.angle||0;
    body.classList.toggle('custom',!!work);
    $('flowers').hidden=!!work&&!photo&&studio.can3D;$('live-work').hidden=!!photo||!work||!studio.can3D;
    $('flowers').src=photo||work?.thumb||editions.photo(homeLetters[i]);
    if(!work&&key==='sample-0')bouquetLight.prepare(key,$('flowers'));
    bouquetLight.show(work?null:key);
    $('flowers').dataset.finishId=data?.finishId||'';
    if(data?.finishId&&!data.changes)finishing.restore(data.finishId,$('flowers'));
    $('flowers').toggleAttribute('data-no-i18n',!!work&&!!studio.isCustomTitle(data));
    $('flowers').alt=work?studio.displayName(data):alt;
    if(work){
      if(!photo)studio.show(work);else if(work.data.photo&&!work.data.finishId&&!work.data.changes&&!work.example)studio.photoPreview(work,$('flowers'));
    }
    const pos=deck?position:i;
    $('theme').textContent=work?(work.example?'Studio study':mode==='home'?'Home selection':'My arrangement'):theme;
    const name=work?studio.displayName(data):'';
    const headline=work&&data.finishId&&!data.title?name.replace(/(花束|瓶花)$/,''):name;
    const lines=work?[headline,categories.isBouquet(data)?'Bouquet.':'In bloom.']:title.split('|');
    const cover=!!current&&!work&&!film;
    if(cover)$('headline').textContent=theme;
    else $('headline').replaceChildren(...lines.map((s,j)=>{
      const line=document.createElement('span');
      if(j===lines.length-1){const em=document.createElement('em');em.textContent=s;line.append(em)}
      else line.textContent=s;
      if(work&&!j&&studio.isCustomTitle(data))line.dataset.noI18n='';
      return line;
    }));
    const infoHost=cover?document.querySelector('.letter-actions'):$('details');
    if($('study-info').parentElement!==infoHost)infoHost.append($('study-info'));
    $('study-info').hidden=!current;
    $('verse').textContent=work?(work.example?'灵感示例 · 可带入插花室':deck.length===1?'首页精选 · 环绕欣赏花作':'左右滑动，欣赏下一件花作。'):verse;
    if(work&&studio.can3D){
      const tags=categories.classify(work);
      $('verse').textContent=[tags.form,tags.style,tags.size,tags.tone].join(' · ');
    }
    labels.forEach((el,n)=>el.textContent=work?['Botanicals','Finishing','Composition'][n]:notes[n]);
    const species=[...new Set(data?.stems.map(s=>studio.lookup(s.id)?.name)||[])];
    $('ingredients').textContent=work?species.slice(0,6).join('、')+(species.length>6?' 等':''):flowers;
    $('for').textContent=work?categories.supportName(data):occasion;
    $('greeting').textContent=work?(data.stems.length+' 枝 · '+(studio.can3D?categories.classify(work).shape:species.length+' 种花材')):'“'+note+'”';
    if(work&&editions.byId[key]?.original){
      $('theme').textContent=key.startsWith('anna-')?'A spring anthology':'From the atelier';
      $('verse').textContent=(key.startsWith('anna-')?'华枝春满　'+springNumber(key)+' / '+springWorks.length:'灵感花作')+'　·　'+categories.classify(work).style;
      const prominent=editions.parts(key).filter(p=>!p.wrap).sort((a,b)=>b.r-a.r);
      const materials=new Set();
      for(const p of prominent){
        if(studio.lookup(p.id)?.kind==='枝叶')continue;
        materials.add(/斑唇粉兰/.test(p.label)?'粉色大花蕙兰':p.label);
      }
      $('ingredients').textContent=[...materials].slice(0,5).join('、');
      $('for').textContent=editions.names(work).slice(0,3).join('、')||'手绑';
      $('greeting').textContent=categories.classify(work).shape+' · '+data.stems.length+' 处花材';
    }
    [...$('ticks').children].forEach((b,n)=>{
      b.setAttribute('aria-current',String(n===pos));
      b.hidden=!!deck&&deck.length>finale&&Math.abs(n-Math.max(3,Math.min(pos,deck.length-4)))>3;
    });
    bookmarks();
    letterStart=animation||film?now:now-1;shakeTime=-20;
  }
  function stopReel(){
    if(!film)return;
    film=null;
    $('reel').hidden=true;
    body.classList.remove('reel-playing');
  }
  function opening(){
    deck=[...covers];mode='collection';position=0;steps();
    spinning=false;
    film={start:now,step:0,shaken:false};
    $('reel').hidden=false;
    body.classList.add('reel-playing');
    setScreen('opening');
    animation=null;intro=now;cut=false;
    $('backdrop').style.background='';$('light').style.opacity='0';
    $('opening').style.opacity='1';
    document.querySelector('meta[name="theme-color"]').content='#f7f3ea';
    wind.clear();
    wake();
  }
  // The film is a fixed four-shot introduction. All exits go to the user's shelf.
  function firstLetter(){home()}
  function arrive(transition){
    if(transition.to===finale){deck=null;position=0}
    else if(transition.slot!=null)position=transition.slot;
    load(transition.to);
  }
  function navigate(to,dir=1,automatic=false,slot=null){
    if(screen==='studio')return;
    if(!automatic)stopReel();
    // Keep the petal release for individual clicks, keys and swipes.
    glide=null;
    if(animation&&!automatic&&now-animation.start<.73)return;
    if(to===index&&(slot==null||slot===position)&&screen!=='opening'){animation=null;return}

    intro=null;
    if(reduce.matches&&!film){animation=null;arrive({slot,to});wake();return}
    const next=deck?.[slot];
    const poster=editions.photo(next)||next?.thumb;
    if(poster){const preload=new Image();preload.src=poster}
    paperFade.style.background=appearance(to,next).background;
    animation={start:now,from:index,to,dir,slot,done:false,petals:wind.transition(to,next?.data?.stems)};
    sound.chime('enter');
    wake();
  }
  function step(dir){
    if(film){firstLetter();return}
    if(deck){
      if(deck.length===1)return;
      const next=((animation?.slot??position)+dir+deck.length)%deck.length;
      navigate(themeFor(deck[next]),dir,false,next);return;
    }
    if(screen==='finale'){
      deck=[...covers];mode='collection';steps();
      const n=dir>0?0:deck.length-1;
      navigate(themeFor(deck[n]),dir,false,n);
    }
  }
  // Fast browsing keeps the bouquet whole. A new target can interrupt a
  // slow petal transition without carrying its mask onto the next work.
  function skim(slot,dir){
    if(slot===position&&!animation)return;
    const background=$('backdrop').style.background;
    intro=animation=null;
    wind.clear();
    arrive({slot,to:themeFor(deck[slot])});
    if(!reduce.matches){
      paperFade.style.background=background;
      glide={start:now,dir};
    }
    wake();
  }
  function shake(){
    if(screen!=='letter'||now-shakeTime<.48)return;
    shakeTime=now;sound.chime('place');
    if(reduce.matches&&!film)return;
    const r=$('specimen').getBoundingClientRect();
    wind.shake(now,r.x+r.width*.5,r.y+r.height*.31,index,film ? .29 : .9);
    wake();
  }
  function fadePart(node,x,dy=15){
    node.style.opacity=x;
    node.style.transform='translateY('+((1-x)*dy)+'px)';
    node.style.filter=x>=.998?'none':'blur('+((1-x)*6)+'px)';
  }
  function animateEnd(t){
    const progress=ease((t-1.49)/.53);
    fadePart($('conclusion'),ease(t/.55)*(1-progress),-22);
    const ready=ease((t-1.81)/.57);
    fadePart($('invitation'),ready);
    $('invitation').inert=ready<.6;
    [...$('lineup').children].forEach((b,i)=>{
      const f=ease((t-.05-i*.09)/.78), offset=i-(covers.length-1)/2;
      b.style.opacity=f;
      b.style.transform='translateY('+(100*(1-f))+'%) rotate('+(offset*(10-8*f))+'deg)';
    });
  }
  function animateLetter(age,exit,tension){
    if(!$('gift').hidden)parcel.render(now,reduce.matches&&!film);
    const shape=animation&&!animation.done&&animation.petals?.shape;
    if(!shape&&spinning&&custom()&&now-renderTime>=1/32){
      spinAngle=(spinAngle+Math.min(.1,now-renderTime)*26)%360;renderTime=now;studio.spin(spinAngle);
    }
    const incoming=ease(age/(animation?.done ? .5 : .69));
    const direction=animation?.dir??1;
    const breathe=reduce.matches&&!film?0:Math.sin(now*1.58);
    const hit=reduce.matches&&!film?10:now-shakeTime;
    const jolt=Math.sin(hit*22)*Math.exp(-hit*3.65);
    bouquetLight.light(.61*pointer.x+.14*pointer.y+.095*breathe+.19*jolt);
    const tip=5.5*jolt+pointer.x*2+breathe*.88;
    const bunch=$('bunch');
    const drift=glide?glide.dir*glide.amount*Math.min(52,innerWidth*.06):0;
    if(shape){
      // The edge of the wipe trails the layer of petals by a few frames.
      // The whole outline moves with the same velocity as the released petals.
      const time=now-animation.start;
      const start=direction>0?shape.right:1-shape.left;
      const span=shape.right-shape.left;
      const cut=100*(start-span*(time-.093)/.089);
      bunch.style.translate=wind.travel(time,direction)+'px 0';
      bunch.style.opacity=time>.22?0:1;
      bunch.style.maskImage='linear-gradient('+(direction>0?90:270)+'deg,#000 '+(cut-7)+'%,transparent '+(cut+7)+'%)';
    }else{
      bunch.style.translate=drift?drift+'px 0':'';
      bunch.style.opacity=incoming*(1-exit);
      bunch.style.transform='translate3d('+(pointer.x*8+direction*(1-incoming)*76)+'px,'+((1-incoming)*5+breathe*.65+pointer.y*1.5)+'%,0) perspective(1200px) rotateY('+(direction*(exit*79-(1-incoming)*39)+pointer.x*5)+'deg) rotate('+tip+'deg) scale('+(1-.16*exit-.1*(1-incoming)+.035*jolt)+')';
      const dissolve=Math.max(exit,1-incoming);
      if(dissolve>.01){
        const cutAt=(1-dissolve)*132;
        bunch.style.maskImage='linear-gradient('+((exit?1:-1)*direction>0?90:270)+'deg,#000 '+(cutAt-27)+'%,transparent '+cutAt+'%)';
      } else bunch.style.maskImage='';
    }
    for(const [i,node] of elements.entries()){
      const a=ease((age-.02-[.13,.22,.2,0,.31,.25][i])/.47)*(1-exit);
      node.style.opacity=a;
      node.style.translate=(direction*(a-1)*22)+'px 0px';
      node.style.filter=a>.998?'none':'blur('+((1-a)*7)+'px)';
    }
    const rect=boardRect??(boardRect=$('specimen').getBoundingClientRect());
    if(!body.classList.contains('hand-tied')&&!body.classList.contains('art-only')&&(!custom()||body.classList.contains('frontispiece')||body.classList.contains('original'))){
      // Clear both strands before the wipe reaches the binding. Reveal them
      // only once the incoming flowers have passed through the mask.
      const silk=shape?1-ease((now-animation.start-.04)/.13):ease((incoming-.25)/.75)*(1-exit);
      drawSilk(now,index,silk,tension,pointer.y,drift?{x:rect.x+drift,y:rect.y,width:rect.width,height:rect.height}:rect);
    }
  }
  function setRibbon(open){
    parcel.set(open,now,!!film);
    if(reduce.matches&&!film)parcel.render(now,true);
    $('bunch').ariaLabel=open?'重新系好':'解开蝴蝶结';
    if($('cursor').classList.contains('shake'))$('cursor').firstElementChild.textContent=open?'系好':'解开';
    const key=body.dataset.cover;
    const message=key==='cherie'?'这颗心，刚好藏得下你。':'原来，喜欢是薄荷色的。';
    $('verse').textContent=open?message:story(key,index)[2];
  }
  function playTimeline(){
    const p=now-film.start;
    if(p>3.98&&!film.shaken){film.shaken=true;shake()}
    if(p>=filmCuts[2]+.94&&!film.opened&&body.classList.contains('heart')){
      film.opened=true;setRibbon(true);
    }
    if(p>=filmCuts[film.step]){
      const slot=++film.step;
      if(slot<covers.length)navigate(themeFor(covers[slot]),1,true,slot);
      else navigate(finale,1,true);
    }
    if(p>=filmCuts.at(-1)+4.26)firstLetter();
  }
  function draw(){
    const still=reduce.matches&&!film;
    if(glide){
      glide.amount=still?0:1-ease((now-glide.start)/.105);
      paperFade.hidden=false;
      paperFade.style.opacity=.6*glide.amount;
      if(!glide.amount)glide=null;
    }
    if(!animation&&!glide)paperFade.hidden=true;
    if(film)playTimeline();
    let age=intro===null?null:now-intro;
    if(age!==null){
      const opacity=ease((age-1.16)/.52)*(1-ease((age-2.18)/.46));
      $('opening').querySelector('.signature').style.opacity=opacity;
      $('opening').querySelector('.signature').style.filter='blur('+((1-opacity)*9)+'px)';
      if(age>3.03&&!cut){cut=true;present();sound.chime('enter')}
      if(age>4.28)intro=age=null;
    }
    const slide=animation?{...animation,t:now-animation.start}:null;
    let exit=0,tension=0;
    if(slide){
      const dur=slide.petals.shape ? .36 : .44;
      const blend=ease((slide.t-dur+.15)/.30);
      if(slide.t>=dur&&!animation.done){
        paperFade.style.background=$('backdrop').style.background;
        animation.done=true;arrive(animation);
      }
      // Cross-fade both papers under the airborne petals. Switch the text
      // and the live model only at the midpoint, while the ink is hidden.
      paperFade.hidden=blend<=0||blend>=1;
      paperFade.style.opacity=animation.done?1-blend:blend;
      if(!animation.done)exit=ease(slide.t/(dur*.82));
      tension=Math.sin(Math.PI*sat(slide.t/.88));
      if(slide.t>1.97)animation=null;
    }
    pointer.x+=((hand.x/innerWidth-.5)*2-pointer.x)*.056;
    pointer.y+=((hand.y/innerHeight-.5)*2-pointer.y)*.056;
    if(still)pointer.x=pointer.y=0;
    if(screen==='letter')animateLetter(still?10:now-letterStart,exit,tension);
    else if(screen==='finale'){
      animateEnd(still?10:now-ending);
      $('finale').style.opacity=1-exit;
      drawSilk(now,finale,ease((now-ending)*1.4)*(1-exit),tension,0);
    }
    const curtain=screen==='finale'&&!still&&!slide?now-ending-1.16:-1;
    const suspended=screen==='letter'&&body.classList.contains('crimson');
    wind.draw(now,{intro:age,slide,curtain,index,suspended,still,ambient:still||screen==='opening'?0:1,hand});
  }
  function frame(ms){
    rafId=null;
    if(document.hidden||$('spring-shop').open||screen==='studio'||$('album').open||$('unfold').open)return;
    const delta=last?Math.min(.12,(ms-last)/1000):0;
    last=ms;now+=delta;
    if(wheel?.pending)advanceWheel();
    draw();
    if(!reduce.matches||film||spinning)wake();
  }
  function wake(){if(rafId==null)rafId=requestAnimationFrame(frame)}
  function atelier(data){
    stopReel();intro=animation=null;
    $('spring-shop').close();
    spinning=false;setScreen('studio');
    window.studio.open(data);
    sound.chime('enter');
  }
  const visitShop=createSpringShop(bookWorks,compose,work=>!!studio.saveWork(work,true));
  $('spring-shop').addEventListener('close',()=>{last=0;wake()});
  document.querySelector('.book-index').onclick=()=>grid({});
  // The homepage index navigates only the current letters. The flower book
  // owns the full library, including its filters and selected spread.
  function grid(filters=null){
    const inBook=filters!==null;
    const works=inBook?categories.filter(bookWorks,filters):deck;
    if(!works?.length)return;
    $('catalog-title').textContent=inBook?'花册':mode==='home'?'首页花信':'目录';
    const list=$('catalog-list');list.replaceChildren();
    for(const [i,w] of works.entries()){
      if(!w?.data)continue;
      const card=document.createElement('button');
      if(!inBook)card.setAttribute('aria-current',i===position);
      const label=document.createElement('strong'),tags=document.createElement('span');
      const img=new Image();img.loading='lazy';img.alt='';
      const [day,dusk]=letterPalettes[w.id]||studio.picture(w.data).colors;
      img.style.background='radial-gradient(ellipse at 52% 42%,'+day+','+dusk+')';
      img.src=editions.photo(w)||w.thumb;
      if(studio.isCustomTitle(w.data))label.dataset.noI18n='';
      label.textContent=studio.displayName(w.data);
      const info=categories.classify(w);
      tags.textContent=(w.example?info.style:'我的花作')+' · '+info.form;
      card.append(img,label,tags);list.append(card);
      card.onclick=()=>{
        $('catalog').close();
        if(inBook)visitShop.showWork(bookWorks.indexOf(w));
        else navigate(themeFor(w),i<position?-1:1,false,i);
      };
    }
    $('manage-catalog').hidden=inBook||mode!=='home';
    $('catalog-filter').hidden=!inBook;
    if(inBook)$('catalog-filter').onclick=()=>categories.edit(filters,q=>{
      $('catalog').close();grid(q);
    },bookWorks);
    $('catalog').showModal();$('catalog').scrollTop=0;
    $('catalog').querySelector('button[aria-current=true]')?.scrollIntoView({block:'nearest'});
  }
  $('catalog').querySelector('.dialog-top button').onclick=()=>$('catalog').close();
  $('catalog').addEventListener('click',e=>{if(e.target===$('catalog')){
    const r=e.target.getBoundingClientRect();
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)e.target.close()
  }});
  function compose(w,flower){
    if(studio.isAI(w)){
      if(!w.data.editPlate)return atelier(w);
      w={id:'draft',data:studio.sourceData(w.data)};
    }
    if(w?.data?.plate==='sample-0'&&!studio.can3D){
      studio.message('逐瓣模型需要 WebGL 2。当前浏览器可查看静态成品。');return;
    }
    if(w?.data?.plate||w?.data?.finishMap){decompose.open(w,atelier,viewWorks,flower);return}
    atelier(w);
  }
  window.openAtelier=atelier;
  const actions={
    enter:firstLetter, grid, focus:()=>{
      const on=!body.classList.contains('art-only');
      focusArt(on);
      if(!on&&spinning)actions.spin();
      if(!on&&location.hash==='#crimson-view')history.replaceState({},'',location.pathname+location.search);
      wake();
    },shake:()=>{
      if(body.classList.contains('heart')&&!spinning){
        if(film)film.opened=true;
        setRibbon(!$('gift').classList.contains('untied'));
        sound.chime('place');wind.clear();wake();
      }else shake();
    },
    spring:()=>visitShop(),
    finish:()=>studio.finish(viewWorks),
    prev:()=>step(-1),next:()=>step(1),
    home, pin:togglePin, keep, preview:()=>studio.preview(viewWorks),guide:()=>studio.guide(),
    spin:()=>{
      if(studio.isAI(custom()))return;
      spinning=!spinning;
      if(editions.photo(custom())){
        boardRect=null;
        if(spinning)studio.show(custom());
        $('flowers').hidden=spinning;$('live-work').hidden=!spinning;
        $('gift').hidden=spinning||!body.classList.contains('heart');
        body.classList.toggle('inspecting',spinning);
      }
      renderTime=now;bookmarks();wake();
    },
    compose:()=>compose(custom()||homeLetters?.[index]),
    inspire:()=>studio.inspire(),
    notes:()=>{
      const entry=story(body.dataset.cover,index);
      categories.notes(custom(),()=>compose(custom()),
        body.classList.contains('frontispiece')?[entry[3],'“'+entry[5]+'”']:null);
    },
    atelier:()=>atelier(),back:home,
    save:()=>studio.save(),export:()=>studio.export(),
    album:()=>{stopReel();studio.album({edit:compose,preview:viewWorks,home,examples:()=>visitShop(0,'book')})},
    close:()=>$('album').close(),
    audio:async()=>{
      const on=await sound.toggle();
      $('sound').setAttribute('aria-pressed',on);
      $('sound').ariaLabel=$('sound').title=on?'关闭音乐':'开启音乐';
    }
  };
  $('unfold').addEventListener('close',()=>{last=0;wake()});
  function syncHome(){
    if(mode==='home'&&screen==='letter'){
      const active=studio.featured;
      if(deck?.length!==active.length||active.some((w,i)=>deck[i]!==w))home();
    }
    bookmarks();wake();
  }
  window.addEventListener('fleura-home-change',syncHome);
  window.addEventListener('fleura-show-home',()=>{
    for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
    history.replaceState(history.state,'',location.pathname+location.search);
    home();
  });
  $('album').addEventListener('close',()=>{last=0;syncHome()});
  $('manage-catalog').onclick=()=>window.homeEditor.open();
  let ignoreClick=0;
  document.addEventListener('click',ev=>{
    if(!loaded||ev.detail&&performance.now()<ignoreClick)return;
    wheel=null;
    const b=ev.target.closest('button');
    if(!b||b.disabled)return;
    if(b.dataset.jump!=null){
      const n=+b.dataset.jump;
      if(screen==='finale')viewWorks(covers,n);
      else if(deck)navigate(themeFor(deck[n]),n<position?-1:1,false,n);
      else navigate(n,n<index?-1:1);
    }
    else if(b.dataset.action)actions[b.dataset.action]?.();
  });
  document.addEventListener('keydown',e=>{
    wheel=null;
    if(!loaded||document.querySelector('dialog[open]')||e.target.matches('input')||e.metaKey||e.altKey||e.ctrlKey)return;
    if(screen==='studio'){if(e.key==='Escape'){if(!$('leave-solo').hidden)$('leave-solo').click();else actions.back()}return}
    if(e.target.closest('button')&&['Enter',' '].includes(e.key))return;
    if(film){
      if(['Escape',' ','Enter','ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();firstLetter();
      }
      return;
    }
    if(e.key==='Escape'){if(body.classList.contains('art-only'))actions.focus();else stopReel();return}
    if(e.key==='ArrowRight'||e.key==='ArrowDown')step(1);
    if(e.key==='ArrowLeft'||e.key==='ArrowUp')step(-1);
    if(e.key===' '){e.preventDefault();actions.shake()}
  });
  let start=null;
  document.addEventListener('pointerdown',e=>{
    if(screen==='studio'||document.querySelector('dialog[open]')||e.target.closest('#genres')){start=null;return}
    wheel=null;
    ignoreClick=0;
    start={x:e.clientX,y:e.clientY,id:e.pointerId};
    if(e.target.closest('#ticks')&&deck&&!film){
      // Freeze hit areas while the active dash grows under the pointer.
      start.ticks=[...$('ticks').children].filter(t=>!t.hidden).map(t=>{
        const rect=t.getBoundingClientRect();
        return {x:rect.x+rect.width/2,slot:+t.dataset.jump};
      });
    }
  });
  function swipe(e){
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(start.ticks){
      if(!start.sent){
        if(Math.abs(dx)<4)return;
        start.sent=true;
        if(e.type==='pointermove')$('ticks').setPointerCapture(e.pointerId);
      }
      const closest=start.ticks.reduce((a,b)=>Math.abs(e.clientX-a.x)<Math.abs(e.clientX-b.x)?a:b);
      skim(closest.slot,Math.sign(closest.slot-position));
      return;
    }
    if(start.sent)return;
    if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy)*1.15){
      start.sent=true;
      step(dx<0?1:-1);
    }
  }
  document.addEventListener('pointerup',e=>{
    swipe(e);
    if(start?.sent)ignoreClick=performance.now()+340;
    start=null;
  });
  document.addEventListener('pointercancel',()=>{start=null});
  document.addEventListener('pointermove',e=>{
    swipe(e);
    if(screen==='studio'||e.pointerType==='touch')return;
    body.classList.add('pointer');
    const c=$('cursor');
    hand.x=e.clientX;hand.y=e.clientY;
    c.style.transform='translate3d('+hand.x+'px,'+hand.y+'px,0)';
    const b=e.target.closest('button');
    c.className=b===$('bunch')?'shake':b?'over':'';
    c.firstElementChild.textContent=b===$('bunch')?(body.classList.contains('heart')?($('gift').classList.contains('untied')?'系好':'解开'):'SHAKE'):'';
  });
  document.documentElement.addEventListener('pointerleave',()=>body.classList.remove('pointer'));
  // A fast flick may arrive as many tiny wheel events or one large one.
  // Show intermediate letters, with a short bounded catch-up for a big delta.
  function advanceWheel(){
    if(screen!=='letter'||document.querySelector('dialog[open]')){wheel=null;return}
    if(!reduce.matches&&now<wheel.due)return;
    const {target,dir}=wheel;
    const remaining=(dir*(target-position)+deck.length)%deck.length;
    const stride=reduce.matches?remaining:Math.ceil(remaining/7);
    skim((position+dir*stride+deck.length)%deck.length,dir);
    wheel.pending=position!==target;
    wheel.due=now+.042;
  }
  document.addEventListener('wheel',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||start?.ticks||
       !['letter','finale','opening'].includes(screen)||(!film&&deck?.length===1)||
       document.querySelector('dialog[open]')||e.target.closest?.('#genres,input,textarea,select,[contenteditable]')){
      wheel=null;
      return;
    }
    if(e.deltaX&&e.cancelable)e.preventDefault();
    const stamp=performance.now();
    const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
    // A gesture belongs to the area where it began. Its momentum must
    // never turn a petal transition into a scrub (or the other way round).
    const rail=screen==='letter'&&!film&&!!deck&&!!e.target.closest?.('#steps');
    if(!wheel||stamp-wheel.last>180)wheel={rail,x:0,y:0};
    wheel.last=stamp;
    if(wheel.sent||wheel.rail!==rail)return;
    if(!rail){
      wheel.x+=e.deltaX*unit;
      wheel.y+=e.deltaY*unit;
      const horizontal=Math.abs(wheel.x)>Math.abs(wheel.y);
      const distance=horizontal?wheel.x:wheel.y;
      if(Math.abs(distance)<(horizontal?36:48))return;
      step(Math.sign(distance));
      // Entering the first letter rebuilds the ticks and clears wheel.
      wheel={rail,sent:true,last:stamp};
      return;
    }
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY);
    const delta=(horizontal?e.deltaX:e.deltaY)*unit;
    if(!delta)return;
    const dir=Math.sign(delta);
    if(!wheel.dir||(dir!==wheel.dir&&Math.abs(delta)>4)){
      wheel={rail,last:stamp,dir,base:animation?.slot??position,travel:0,count:0,due:0};
    }
    if(dir!==wheel.dir||(wheel.count&&Math.abs(delta)<3))return;
    wheel.travel+=Math.abs(delta);
    const first=horizontal?32:44;
    if(wheel.travel<first)return;
    // A flick stops at the end of the row. A fresh gesture can wrap around.
    const span=(dir>0?deck.length-1-wheel.base:wheel.base)||deck.length-1;
    const count=Math.min(span,1+Math.floor((wheel.travel-first)/(horizontal?82:100)));
    if(count<=wheel.count)return;
    wheel.count=count;
    wheel.target=(wheel.base+dir*count+deck.length)%deck.length;
    wheel.pending=true;
    wake();
  },{passive:false});
  document.addEventListener('visibilitychange',()=>{last=0;wake()});
  addEventListener('resize',()=>{boardRect=null;hand.x=innerWidth/2;hand.y=innerHeight/2;pointer.x=pointer.y=0;wake()});
  reduce.addEventListener('change',()=>{if(reduce.matches){if(film)firstLetter();animation=intro=null;wind.clear()}wake()});
  $('study-info').hidden=true;
  function openCollection(){
    $('spring-shop').close();
    if(location.hash==='#atelier'||location.hash==='#inspiration'){
      for(const d of document.querySelectorAll('dialog[open]'))d.close();
      if(screen==='loading'||film)firstLetter();
      atelier();
      if(location.hash==='#inspiration')studio.inspire();
      return true;
    }
    const studies=studio.homeChoices.slice(covers.length);
    const study=studies.findIndex(w=>location.hash==='#'+w.id);
    if(study>=0){
      for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();
      viewWorks(studies,study);return true;
    }
    const letter=/^#letter-(\d+)$/.exec(location.hash);
    const slot=letter?Number(letter[1])-1:-1;
    const archive=slot<homeLetters.length,at=archive?slot:slot-homeLetters.length;
    const collection=archive?homeLetters:covers;
    if(collection[at]){
      for(const d of document.querySelectorAll('dialog[open]'))d.close();
      viewWorks(collection,at);return true;
    }
    const flower=({'#crimson-ranunculus':15,'#crimson-anemone':19})[location.hash];
    if(location.hash==='#crimson-home'||location.hash==='#crimson'||location.hash==='#crimson-view'||flower!=null){
      const red=homeLetters[0];
      home();
      if(custom()?.id!=='sample-0')viewWorks(homeLetters);
      for(const d of document.querySelectorAll('dialog[open]'))d.close();
      if(location.hash==='#crimson-view')focusArt(true);
      else if(location.hash!=='#crimson-home')compose(red,flower);
      return true;
    }
    if(['#glasshouse','#passage','#book'].includes(location.hash)){
      // Remember explicit glasshouse visits so reloading a shared link stays there.
      if(location.hash==='#glasshouse'&&history.state===null)history.replaceState({fleura:'glasshouse'},'');
      for(const d of document.querySelectorAll('dialog[open]'))d.close();
      if(screen==='loading'||film)firstLetter();
      visitShop(location.hash==='#book'?0:-1,location.hash.slice(1));
      return true;
    }
    const route=/^#spring(?:-(\d{1,2}))?$/.exec(location.hash);
    if(!route)return false;
    for(const d of document.querySelectorAll('dialog[open]'))d.close();
    if(screen==='loading'||film)firstLetter();
    const photo=Number(route[1]);
    visitShop(photo>0&&photo<=bookWorks.length?photo-1:-1);
    return true;
  }
  fleuraLocale.refresh();
  let loaded=false;
  Promise.all([crimsonModel.ready,personalMaterials.ready]).then(()=>{
    loaded=true;
    // The previous release rewrote the homepage to #glasshouse with null state.
    // Restore that entry once when an already-open tab refreshes.
    if(location.hash==='#glasshouse'&&history.state===null&&performance.getEntriesByType('navigation')[0]?.type==='reload'){
      history.replaceState(null,'',location.pathname+location.search);
    }
    if(!openCollection()){
      if(reduce.matches)firstLetter();
      else opening();
    }
  }).catch(error=>{
    console.error(error);
    setScreen('opening');
    $('reel').hidden=false;
    const retry=document.createElement('span');
    retry.className='retry';
    $('enter').ariaLabel=retry.textContent='重新载入花模';
    $('enter').replaceChildren(retry);
    $('enter').addEventListener('click',e=>{e.stopPropagation();location.reload()},{once:true});
  });
  addEventListener('hashchange',()=>{if(loaded&&!openCollection()&&!location.hash)home()});
})();
