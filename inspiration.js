// Fleura · local text studies and opt-in reference-image design.
(() => {
  'use strict';
  const dialog=document.createElement('dialog');
  dialog.id='inspiration';
  dialog.setAttribute('aria-labelledby','ins-heading');
  dialog.innerHTML=`
    <header>
      <h2 id="ins-heading">灵感定制</h2>
      <i lang="en">Inspiration</i>
      <button class="ins-close" aria-label="关闭灵感定制" autofocus>
        <svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>
      </button>
    </header>
    <div class="ins-body">
      <section class="ins-input" aria-label="灵感来源">
        <div class="ins-label"><span>参考图</span><small>选填 · AI 选花与配色</small></div>
        <div class="ins-drop">
          <button class="ins-pick">
            <canvas class="ins-photo" hidden width="162" height="162"></canvas>
            <svg class="ins-upload" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M7 10h15m-15 0v22h26V20M7 28l9-10 7 8 4-4 6 6M31 5v12m-6-6h12"/>
              <circle cx="13" cy="15" r="1.7"/>
            </svg>
            <span><strong>选择图片或拖到这里</strong><small>可以是唱片封面、裙子或一张照片</small></span>
          </button>
          <button class="ins-remove" aria-label="移除参考图" hidden>
            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
          <input class="ins-file" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/heic,image/heif" hidden>
        </div>
        <p class="ins-image-error" role="alert" hidden></p>
        <label class="ins-label" for="ins-brief">想做一束什么样的花？</label>
        <textarea id="ins-brief" maxlength="400" rows="3" placeholder="比如，喜欢自然舒展的花束，想多留一些空隙。"></textarea>
        <div class="ins-examples">
          <button>紫色唱片</button><button>黑白波点裙</button><button>薄荷奶油</button>
          <button>银月</button><button>绯线</button><button>白露</button>
        </div>
        <div class="ins-label ins-palette-label"><span>灵感色板</span><button class="ins-reset">恢复配色</button></div>
        <div class="ins-palette" aria-label="点选颜色进行调整"></div>
        <fieldset class="ins-dye" hidden>
          <div class="ins-label">
            <label for="ins-flower">花朵染色</label>
            <select id="ins-flower"></select>
            <button class="ins-dye-reset">恢复原色</button>
          </div>
          <div class="ins-pigments">
            <span class="dye-custom" title="自由选色"><input type="color" aria-label="自由选色"></span>
          </div>
        </fieldset>
        <p class="ins-intro" hidden>AI 会根据画面中的主体、线条和氛围，搭配花材、花型、颜色与包装。</p>
        <div class="ins-generate">
          <button class="ins-other"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0 1 16-5l2 3m0-6v6h-6m6 2a9 9 0 0 1-16 5l-2-3m0 6v-6h6"/></svg>换一种搭配</button>
          <button class="ins-ai" hidden>用本机 AI 设计</button>
        </div>
        <small id="ins-privacy" hidden></small>
        <small class="ins-reason" hidden></small>
        <small class="ins-status" role="status"></small>
      </section>
      <figure class="ins-stage">
        <div class="ins-caption">
          <span class="ins-method">本机配色</span>
          <button class="ins-keep" aria-pressed="false" hidden>预览原花材</button>
        </div>
        <div class="ins-canvas-area">
          <canvas class="ins-reference" aria-label="参考图" role="img" hidden></canvas>
          <canvas class="ins-canvas" aria-label="三维花束预览，拖动或用左右方向键旋转" tabindex="0"></canvas>
          <button class="ins-prev" aria-label="向左旋转花束"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
          <button class="ins-next" aria-label="向右旋转花束"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        </div>
        <figcaption>
          <div class="ins-overview">
            <h3></h3><p class="ins-recipe"></p>
            <div class="ins-wrap"><span></span><div></div></div>
          </div>
          <p class="ins-interpretation" data-no-i18n hidden></p>
        </figcaption>
      </figure>
    </div>
    <footer>
      <small>带入插花室后，还能逐层调整包装和花枝。</small>
      <div><button class="ins-pack">只换包装</button><button class="ins-apply">生成新花束 <span>↗</span></button></div>
    </footer>`;
  document.body.append(dialog);
  const get=s=>dialog.querySelector(s), brief=get('#ins-brief'), input=get('.ins-file');
  const canvas=get('.ins-canvas'), photo=get('.ins-photo'), ai=get('.ins-ai');
  const artwork=get('.ins-reference'), description=get('.ins-interpretation'), other=get('.ins-other');
  const status=get('.ins-status'), keep=get('.ins-keep'), pack=get('.ins-pack'), compose=get('.ins-apply');
  const dyeTools=get('.ins-dye'), species=get('#ins-flower'), picker=get('.ins-dye input');
  const manualDyes=new Map();
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const valid=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c);
  const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
  const hex=values=>'#'+values.map(n=>Math.round(clamp(n,0,255)).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>hex(rgb(a).map((n,i)=>n*(1-t)+rgb(b)[i]*t));
  const distance=(a,b)=>a.reduce((sum,n,i)=>sum+(n-b[i])**2,0);
  const light=a=>(a[0]*.26+a[1]*.64+a[2]*.1)/255;
  const chroma=a=>(Math.max(...a)-Math.min(...a))/255;
  const flower=id=>flora3D.items.find(f=>f.id===id);
  const paperName=id=>vessels3D.items.find(v=>v.id===id)?.name;
  const parts=(vase,ribbon)=>vessels3D.parts(vase,ribbon);
  let viewer, current, design, palette=[], reference=null, modified=false, turn=0, frame=0;
  let match=null, style=null, vision=null, localAI=false;
  let variation=0, revision=0, reading=false, timer, request=null, dragging=null;

  // Each family specifies flowers, finishing greens, background paper and wrap.
  const families={
    purple:['紫调夜曲','#8862a8','purple-lily','mauve-rose','purple-tulip','white-orchid','silver-leaf','lilac','sky'],
    pink:['粉雾花信','#e899ac','pink-rose','peony','lisianthus','pink-nerine','silver-leaf','blush','blush'],
    red:['绯色来信','#b02a45','rose','red-lily','red-anemone','berries','olive','noir','linen'],
    mint:['薄荷奶霜','#91bba0','mint-rose','white-ranunculus','white-gerbera','white-nerine','eucalyptus','sage','sage'],
    blue:['晴空水色','#658ac2','blue-rose','hydrangea','white-orchid','delphinium','eucalyptus','ivory','sky'],
    gold:['日光小调','#e7af38','sunflower','tiger-lily','cream-lily','orange-cosmos','gold-fern','kraft','apricot'],
    orange:['蜜柑午后','#e67a38','ranunculus','orange-cosmos','tulip','daisy','olive','journal','apricot'],
    cream:['月光与雪','#e4dcca','double-lily','white-rose','white-gerbera','gypsophila','silver-leaf','ivory','linen']
  };
  const textColors=[
    ['purple',/紫|丁香|薰衣草|\b(purple|violet|lilac|lavender|mauve)\b/i],
    ['pink',/粉|桃花|樱花|少女|浪漫|\b(pink|blush|fuchsia)\b/i],
    ['mint',/绿|薄荷|森林|青苔|苔藓|草地|\b(mint|green|sage|matcha)\b/i],
    ['blue',/蓝|海洋|天空|深海|\b(blue|ocean|indigo|navy|periwinkle)\b/i],
    ['orange',/橘|橙|柑|暖阳|杏色|\b(orange|apricot|tangerine|peach)\b/i],
    ['gold',/黄|金色|向日葵|柠檬|阳光|\b(gold|golden|yellow|lemon|sunflowers?)\b/i],
    ['red',/红|绯|朱砂|烈焰|\b(red|scarlet|crimson|burgundy)\b/i],
    ['cream',/白|奶油|珍珠|米色|极简|雪|\b(cream|ivory|white|beige|snow)\b/i]
  ];
  function familyFor(c) {
    const p=rgb(c);
    if(chroma(p)<.086||light(p)>.73&&chroma(p)<.15) return 'cream';
    // Compare hue separately from brightness for dark album covers and pastel fabrics.
    const axis=a=>Math.atan2(Math.sqrt(3)*(a[1]-a[2]),2*a[0]-a[1]-a[2]);
    const cost=f=>{
      const q=rgb(f[1]);
      return 1-Math.cos(axis(p)-axis(q))+.14*Math.abs(light(p)-light(q));
    };
    return Object.keys(families).filter(k=>k!=='cream').sort((a,b)=>cost(families[a])-cost(families[b]))[0];
  }
  // A small 1-nearest-neighbour recommender. Each tagged example describes
  // one wrapping, silhouette and palette. TF–IDF weights are fitted in memory
  // on the examples below only. User input never becomes a training example.
  const references=[
    ['象牙素笺','ivory','dome','cream',['#f6efdd','#d8cbb6','#a3a78f'],['象牙白','奶油白','白玫瑰','克制优雅','极简留白','象牙白婚礼','奶油白珍珠','法式经典','素净高级']],
    ['午夜舞台','noir','garden','red',['#301f2f','#a71134','#40202d'],['暗黑朋克','戏剧摇滚','哥特黑红','暗夜舞台','酷飒金属','黑色丝绒']],
    ['丁香唱片','lilac','cascade','purple',['#8961b4','#4a315d','#d4b7da'],['紫色唱片','紫调专辑封面','复古紫色黑胶','丁香色','音乐专辑','薰衣草薄雾']],
    ['雾粉轻纱','blush','dome','pink',['#efb4c2','#e8d6d4','#ffe1cf'],['粉色','浅粉','粉色礼服','甜美粉色','樱花粉','温柔芭蕾','少女浪漫','粉色玫瑰']],
    ['旧书店来信','journal','garden','orange',['#bb8153','#eac798','#645544'],['旧书店','复古书信','旧报纸','怀旧杂志','旧书页','咖啡馆手写信']],
    ['波点舞会','polka','dome','pink',['#dd99af','#282531','#fff8ee'],['黑白波点裙','复古圆点','粉色波点','波点连衣裙','黑白圆点礼服']],
    ['薄荷奶霜','sage','heart','mint',['#a9c9a7','#c2dbc3','#fff7dc'],['薄荷奶油','薄荷绿','薄荷绿与奶油白','清新绿意','浅绿心形','清爽茶园','春日抹茶']],
    ['海风信笺','periwinkle','garden','blue',['#6a94dd','#94b7dd','#efeceb'],['晴朗蓝天','夏日海边','蓝色海洋','清透水蓝','岛屿海风']],
    ['秋日花房','kraft','garden','gold',['#edac37','#b47b39','#6f6540'],['秋日田野','自然麦田','森林野趣','暖黄复古','秋天向日葵']],
    ['水晶初雪','ivory','cascade','cream',['#fcfaff','#dedfea','#879aaf'],['水钻百合','白色水晶','银色闪耀','冰雪婚纱','白重瓣百合']],
    ['绯色花笺','ivory','dome','red',['#b52237','#662c34','#f1e3d6'],['玫瑰','红玫瑰','经典红玫瑰','浓郁酒红','热烈红色','法式红白','复古红唇']]
  ].map(([label,wrap,shape,tone,colors,phrases])=>({label,wrap,shape,tone,colors,phrases}));
  const threshold=.34;
  const terms=text=>{
    const words=text.toLowerCase().match(/[a-z]+|[\u3400-\u9fff]+/g)||[];
    const features=[];
    for(const word of words){
      if(/^[a-z]/.test(word))features.push(word);
      else for(let i=0;i<word.length;i++){
        features.push(word[i]);
        if(i)features.push(word.slice(i-1,i+1));
      }
    }
    return features;
  };
  const englishExamples={
    象牙素笺:['ivory wedding','cream pearls','white roses','elegant minimalist','french classic'],
    午夜舞台:['dark punk','gothic black red','rock concert','black velvet','midnight stage'],
    丁香唱片:['purple album cover','purple vinyl','lilac plaid','lavender haze','vintage record'],
    雾粉轻纱:['blush pink','pink roses','romantic ballet','soft pink dress','cherry blossom'],
    旧书店来信:['old bookshop','newspaper','vintage magazine','handwritten letter'],
    波点舞会:['black white polka dot dress','polka dots','retro dots'],
    薄荷奶霜:['mint cream','mint green','green heart','spring matcha','fresh tea garden'],
    海风信笺:['summer beach','clear blue sky','blue ocean','sea breeze'],
    秋日花房:['autumn field','wheat field','wild forest','golden sunflowers'],
    水晶初雪:['crystal lilies','rhinestones','winter wedding','silver sparkle','white double lilies'],
    绯色花笺:['red roses','deep burgundy','scarlet red','classic red lipstick']
  };
  const docs=references.flatMap(ref=>[...ref.phrases,...englishExamples[ref.label]]
    .map(phrase=>({ref,features:terms(phrase)})));
  // Keep the original Chinese feature weights when extending the English examples.
  const chineseDocs=references.reduce((n,ref)=>n+ref.phrases.length,0);
  const df=new Map();
  for(const doc of docs)for(const t of new Set(doc.features))df.set(t,1+(df.get(t)||0));
  function embedding(tokens) {
    const values=new Map();
    for(const term of tokens){
      if(!df.has(term))continue;
      const size=/^[a-z]/.test(term)?docs.length-chineseDocs:chineseDocs;
      const idf=1+Math.log((size+1)/(df.get(term)+1));
      const weight=term.length===1 ? .53:1;
      values.set(term,(values.get(term)||0)+idf*weight);
    }
    const length=Math.hypot(...values.values())||1;
    for(const [key,n] of values)values.set(key,n/length);
    return values;
  }
  for(const doc of docs)doc.vector=embedding(doc.features);
  function recommend(text,swatches){
    if(!text.trim()&&!swatches)return null;
    const vector=embedding(terms(text));
    let winner=null;
    for(const ref of references){
      let words=0;
      for(const doc of docs){
        if(doc.ref!==ref)continue;
        let score=0;
        for(const [key,n] of doc.vector)score+=n*(vector.get(key)||0);
        words=Math.max(words,score);
      }
      let colors=0;
      if(swatches){
        const samples=ref.colors.map(rgb);
        for(const [i,weight] of [.48,.26,.16,.10].entries()){
          const sample=rgb(swatches[i]);
          const error=Math.min(...samples.map(c=>distance(c,sample)));
          colors+=weight*Math.exp(-error/(2*56**2));
        }
      }
      const score=vector.size&&swatches ? .64*words+.36*colors:swatches?colors:words;
      if(!winner||score>winner.score)winner={ref,score,words,colors};
    }
    return winner;
  }
  const wrapRules=[
    ['polka',/波点|圆点|\b(polka|dots|dotted)\b/i],['journal',/报纸|杂志|花房报|newspaper|magazine|newsprint/i],
    ['mist',/雾纱|pearl mist/i],['plisse',/酒红折扇|bordeaux pleats|pleated burgundy/i],
    ['ballet',/芭蕾纱|ballet tulle/i],['picnic',/鼠尾草格纹|sage gingham/i],
    ['lace',/蕾丝|ivory lace/i],['denim',/靛蓝花布|indigo calico/i],
    ['celestial',/星夜烫金|gilded night/i],['sunset',/杏橘绢纸|apricot silk/i],
    ['kraft',/牛皮|复古纸|kraft|brown paper/i],['noir',/黑纸|墨金|黑金|黑色包装|black (paper|wrap)/i],
    ['lilac',/格纹|格子|丁香格|plaid|gingham|checkered/i],['ivory',/白纸|象牙纸|白色包装|(white|ivory|cream) (paper|wrap)/i],
    ['blush',/纱|粉色包装|tulle|organza|gauze|pink (paper|wrap)/i],['sage',/青折扇|绿(?:色)?包装|(mint|green|sage) (paper|wrap)/i],
    ['periwinkle',/蓝(?:色)?包装|blue (paper|wrap)/i]
  ];
  const sparkle=/钻|水晶|\b(rhinestones?|crystals?|gems?|sparkle)\b/i;
  const silhouette=[
    ['heart',/心形|爱心|\bheart\b/i],
    ['cascade',/垂|瀑布|\b(cascade|cascading|trailing|waterfall)\b/i],
    ['garden',/不对称|自然|松散|疏朗|野趣|留白|疏落|轻盈|\b(asymmetric(?:al)?|natural|loose|wild|airy|negative space)\b/i],
    ['dome',/圆形|圆润|\b(round|rounded|dome|domed)\b/i]
  ];
  const simpleBrief=text=>{
    const phrases=[];
    let negative='';
    for(const part of text.split(/[，,.。；;！!、\n]|(?=改用|改成|换成|只要|但要|而是|\b(?:but|instead use|and add|and use)\b)/i)){
      const i=part.search(/不要|不想要|不需要|不用|不加|不放|不喜欢|别用|别加|别放|避免|拒绝|去掉|删掉|禁止|无需|\b(no|not|without|avoid|exclude|remove|skip|omit|instead of|don['’]t|do not)\b/i);
      phrases.push(i<0?part:part.slice(0,i));
      if(i>=0)negative+=' '+part.slice(i);
    }
    return {positive:phrases.join(' ').trim(),negative:materialNames(negative),phrases};
  };
  function forbidden(item,negative) {
    const name=item.name.replace(/色/g,'');
    const text=negative.replace(/色/g,'');
    if(text.includes(name))return true;
    if(/玫瑰/.test(text.replace(/[红粉白蓝紫]玫瑰|薄荷玫瑰/g,''))&&item.id.endsWith('rose'))return true;
    if(text.includes('百合')&&item.id.endsWith('lily'))return true;
    return ['郁金香','蝴蝶兰','绣球','洋牡丹','波斯菊'].some(t=>text.includes(t)&&name.includes(t));
  }

  function directions(text) {
    const dot=wrapRules[0][1].test(text);
    const album=/唱片|专辑|黑胶|乐队|摇滚|\b(album|vinyl|record)\b/i.test(text);
    const dark=/暗|深色|哥特|丝绒|酷|黑色|\b(dark|gothic|black velvet)\b/i.test(text);
    const dreamy=/浪漫|轻盈|纱|温柔|裙|\b(soft|romantic|dress|dreamy|delicate)\b/i.test(text);
    const words=text.replace(/极简留白|大面积留白|黑白波点|黑白圆点|波点裙|黑白裙|[黑白]色?(缎带|丝带|蝴蝶结)|\bblack[ -](?:(?:and|&)[ -])?white polka|\b\w+ (?:satin |silk )?(?:ribbon|bow|paper|wrap(?:ping)?)\b/gi,'');
    const requested=textColors.find(([,re])=>re.test(words))?.[0];
    const shape=silhouette.find(([,pattern])=>pattern.test(text))?.[0]||style?.shape||'dome';
    return {dot,album,dark,dreamy,shape,requested};
  }
  function colorPlan(text) {
    const d=directions(text);
    const key=d.requested||(d.dot?'pink':style?.tone||(d.album?'purple':'pink'));
    const c=families[key][1];
    const sample=[c,mix(c,'#fff5eb',.54),mix(c,'#261427',.54),'#f6ece1','#8c9a7c'];
    if(d.dot) sample.splice(1,4,'#fffaf1','#30252c','#f4d1d5','#9b6d70');
    if(d.album) sample.splice(1,4,'#d8c4df','#30203e','#f4ebee','#8173a2');
    if(style&&!d.requested&&!d.dot&&!d.album) sample.splice(0,3,...style.colors);
    return sample;
  }
  // Resolve translated catalogue terms to the same stems as Chinese prompts.
  // Longest names win, so “white moth orchids” stays a single material.
  let englishPlants;
  function materialNames(text){
    if(!/[a-z]/i.test(text))return text;
    const clean=s=>s.toLowerCase().replace(/’/g,"'").replace(/[-\s]+/g,' ');
    if(!englishPlants){
      const names=new Map();
      const add=(term,name)=>{
        term=clean(term);
        names.set(term,name);
        if(/[^aeiou]y$/.test(term))names.set(term.slice(0,-1)+'ies',name);
        else if(/leaf$/.test(term))names.set(term.slice(0,-1)+'ves',name);
        else if(!term.endsWith('s'))names.set(term+(/ch$/.test(term)?'es':'s'),name);
      };
      for(const item of flora3D.items){
        const term=window.fleuraLocale?.en?.(item.name)||window.fleuraLocale?.t(item.name);
        if(term&&/^[a-z]/i.test(term))add(term,item.name);
      }
      for(const [term,name] of Object.entries({
        'white lily':'奶油百合','white double lily':'白重瓣百合','tiger lily':'柠檬虎皮',
        'purple calla lily':'紫马蹄莲','purple rose':'藕紫玫瑰','red ranunculus':'绯红洋牡丹',
        orchid:'蝴蝶兰','white orchid':'白蝴蝶兰',fern:'肾蕨','silver leaf':'银叶菊',
        lisianthus:'粉洋桔梗',irises:'鸢尾',ranunculi:'洋牡丹',gypsophila:'满天星'
      }))add(term,name);
      englishPlants=names;
    }
    const words=clean(text).replace(/\b(cascading|trailing|accents? of)\b/g,'垂落');
    return words.replace(/[a-z']+(?: [a-z']+)*/g,phrase=>{
      const tokens=phrase.split(' '), result=[];
      for(let i=0;i<tokens.length;){
        let end=Math.min(i+4,tokens.length);
        while(end>i&&!englishPlants.has(tokens.slice(i,end).join(' ')))end--;
        if(end>i){result.push(englishPlants.get(tokens.slice(i,end).join(' ')));i=end}
        else result.push(tokens[i++]);
      }
      return result.join(' ');
    });
  }
  // A named flower color overrides the overall palette. Keep the match
  // adjacent to a botanical name so a black dress, wrap or bow won't tint it.
  const pigments=[
    ['#211e24','黑','Black','黑|墨黑|纯黑|漆黑|black|jet black'],
    ['#b43148','红','Red','红|绯红|red|scarlet|crimson'],
    ['#ea8872','珊瑚色','Coral','珊瑚|coral|peach'],
    ['#efb4c7','粉','Pink','粉|粉红|pink|blush'],
    ['#ffda78','黄','Yellow','黄|金黄|yellow|golden'],
    ['#f9f2dc','白','White','白|奶油白|white|ivory|cream'],
    ['#91b8d9','蓝','Blue','蓝|天蓝|blue|sky blue'],
    ['#9a79bf','紫','Purple','紫|紫罗兰|purple|violet'],
    ['#91bba0','绿','Green','绿|薄荷绿|green|mint'],
    ['#e67a38','橙','Orange','橙|橘|orange'],
    ['#84223b','酒红','Burgundy','酒红|burgundy']
  ];
  const colorsByName=new Map(pigments.flatMap(([hex,,,words])=>words.split('|').map(name=>[name,hex])));
  const colorWords=[...colorsByName.keys()].sort((a,b)=>b.length-a.length).join('|');
  const beforeColor=new RegExp('(?:^|[^a-z])('+colorWords+')\\s*的?\\s*$','i');
  const afterColor=new RegExp('^\\s*(?:花瓣?|们)?\\s*(?:染[成为上]?|变成|漆成|涂成)\\s*('+colorWords+')','i');
  const afterEnglish=new RegExp('^\\s*(?:to |in )?('+colorWords+')\\b(?!\\s+(?:(?:satin|silk) )?(?:ribbon|bow|wrap|paper))','i');
  function requestedDye(before,after){
    let color=after.match(afterColor)?.[1];
    if(!color&&/\b(?:dye|tint|paint|colou?r)\b[^，]{0,24}$/i.test(before))color=after.match(afterEnglish)?.[1];
    if(!color&&!/(?:黑白|白黑)的?\s*$/.test(before))color=before.match(beforeColor)?.[1];
    return color&&colorsByName.get(color.toLowerCase());
  }
  function namedMaterials(text) {
    const clean=word=>word.replace(/色/g,'');
    const catalog=flora3D.items.map(f=>({...f,match:clean(f.name)}))
      .sort((a,b)=>b.match.length-a.match.length);
    const words=clean(materialNames(text)).replaceAll('重瓣白百合','白重瓣百合').replaceAll('白百合','奶油百合'), found=[];
    for(let i=0;i<words.length;i++){
      const item=catalog.find(f=>words.startsWith(f.match,i));
      if(!item)continue;
      const before=words.slice(Math.max(0,i-32),i), near=before.slice(-4);
      const after=words.slice(i+item.match.length);
      const dye=item.kind==='枝叶'||/黑白|白黑/.test(before.slice(-1)+item.match[0])?undefined:requestedDye(before,after);
      if(!/(不要|去掉|删掉|不用|不放|避免)/.test(near))
        found.push({...item,dye,detail:/垂落|垂下|点缀|穿插|配以/.test(near)});
      i+=item.match.length-1;
    }
    return found;
  }
  function choices(raw,colors) {
    const {positive:text,negative,phrases}=simpleBrief(raw);
    const d=directions(text);
    const family=modified?familyFor(colors[0]):
      d.requested||style?.tone||familyFor(colors[0]);
    const [name,,main,second,third,detail,leaf,wrap,paper]=families[family];
    const flowers=[main,second,third];
    // Don't carry a wrap color across punctuation into the next flower.
    const explicit=namedMaterials(phrases.join('，'));
    const wanted=explicit.filter(f=>f.kind==='主花'&&!f.detail);
    const event=explicit.find(f=>f.kind==='配花'||f.detail);
    const greenery=explicit.find(f=>f.kind==='枝叶');
    const roses={purple:'mauve-rose',blue:'blue-rose',mint:'mint-rose',cream:'white-rose',pink:'pink-rose'};
    const focus=wanted[0]?.id==='rose'&&!wanted.some(f=>f.id===roses[family]) ? roses[family]||'rose' : wanted[0]?.id||flowers[variation%3];
    const companion=flowers.filter(id=>id!==focus);
    if(variation%2)companion.reverse();
    const alt=familyFor(colors[1]);
    const echo=alt!==family&&chroma(rgb(colors[1]))>.17?families[alt][2]:null;
    const secondary=wanted[1]?.id||companion[0];
    const accent=[wanted[2]?.id,echo,...companion,'white-rose','white-tulip'].find(id=>id&&id!==focus&&id!==secondary);
    const denied=new Set(wrapRules.filter(([,pattern])=>pattern.test(negative)).map(([id])=>id));
    const preferred=wrapRules.find(([,pattern])=>pattern.test(text))?.[0];
    const inferred=d.album?(family==='purple'?'lilac':'noir'):d.dark?'noir':d.dreamy?'blush':wrap;
    const vase=[preferred,style?.wrap,inferred,wrap,'ivory','sage','kraft','journal','blush','noir']
      .find(id=>id&&!denied.has(id)&&paperName(id))||'ivory';
    d.dot=vase==='polka';
    d.dark=d.dark||vase==='noir';
    const ribbon=/黑(色)?(蝴蝶结|丝带|缎带)|black (satin |silk )?(ribbon|bow)/i.test(text)?'#262029':
      /白(色)?(蝴蝶结|丝带|缎带)|(white|ivory) (satin |silk )?(ribbon|bow)/i.test(text)?'#fff7eb':
      d.dot?'#211e25':window.petalArt?.ribbons[vase]||mix(colors[0],colors[2],.32);
    const gems=(sparkle.test(text)||/闪亮/.test(text))&&!sparkle.test(negative);
    const pearl=/珍珠(?!雾纱)|\bpearls?\b(?! mist)/i;
    const pearls=pearl.test(text)&&!pearl.test(negative);
    const plan={
      title:d.dot?'波点小夜曲':d.album&&family==='purple'?'紫色唱片':style?.label||name,
      main:focus, secondary, accent, detail:event?.id||detail,
      leaf:greenery?.id||(variation%2?(leaf==='silver-leaf'?'eucalyptus':'silver-leaf'):leaf),
      vase, paper, ribbon, shape:d.shape, mood:d, negative,
      pearls,crystals:gems?(/满钻|密集|多[一点些]*水钻|lots of|many|covered in/i.test(text)?2:1):0,
      fixed:new Set(), dyes:new Map()
    };
    if(wanted.length)plan.fixed.add('main');
    if(wanted[1])plan.fixed.add('secondary');
    if(wanted[2])plan.fixed.add('accent');
    if(event)plan.fixed.add('detail');
    if(greenery)plan.fixed.add('leaf');
    for(const [role,request] of Object.entries({main:wanted[0],secondary:wanted[1],accent:wanted[2],detail:event})){
      if(request?.dye&&(request.id===plan[role]||role==='main'&&request.id==='rose'))plan.dyes.set(plan[role],request.dye);
    }
    if(/缎带|丝带|蝴蝶结|\b(ribbon|bow)\b/i.test(text))plan.fixed.add('ribbon');
    if(silhouette.some(([,pattern])=>pattern.test(text)))plan.fixed.add('shape');
    const used=new Set();
    for(const role of ['main','secondary','accent','detail','leaf']){
      const selected=flower(plan[role]);
      if(!selected||forbidden(selected,negative)){
        const pool=flora3D.items.filter(f=>!forbidden(f,negative)&&!used.has(f.id)&&
          (role==='leaf'?f.kind==='枝叶':role==='main'?f.kind==='主花':f.kind!=='枝叶'));
        const target=rgb(colors[role==='main'?0:1]);
        pool.sort((a,b)=>distance(rgb(a.color),target)-distance(rgb(b.color),target));
        plan[role]=pool[0]?.id||'daisy';
      }
      if((gems||pearls)&&role==='main')plan.fixed.add(role);
      used.add(plan[role]);
    }
    return plan;
  }

  // Each piece is independently editable at the binding, even within the same hue.
  function paperLayers(plan,colors) {
    const layers={}, used=new Set();
    const ink='#211b26', porcelain='#fffaf2';
    const [base,contrast,shade,veil,accent]=colors;
    const dark=plan.mood.dark||plan.mood.album||light(rgb(base))<.32;
    const outer=plan.mood.image?veil:plan.mood.dot?porcelain:mix(base,dark?ink:porcelain,dark?.28:.56);
    const inner=plan.mood.image?mix(veil,contrast,.44):plan.mood.dot?ink:mix(contrast,porcelain,.34);
    const pieces=parts(plan.vase,plan.ribbon);
    for(const part of pieces){
      if(part.id==='trim'){layers.trim={color:part.color};continue}
      const bow=part.id==='bow', lining=part.id.startsWith('lining-');
      const i=Number(part.id.split('-')[1])||0;
      const offset=Math.sin(i*2.41+variation*.6);
      let color;
      if(bow) color=plan.ribbon;
      else if(plan.mood.image){
        // The first sheet keeps the selected wrap color. Neighboring sheets
        // echo it, so a change to the swatch repaints the whole wrap.
        color=lining?mix(inner,i%3?porcelain:accent,.14+.09*offset):
          i===1?outer:mix(outer,i%3?contrast:shade,.08+.06*offset);
      }
      else if(plan.mood.dot) {
        color=lining?mix(inner,i%3?base:accent,.056+.022*i):mix(outer,base,.017+.018*i);
      } else if(lining){
        color=mix(inner,i%3?veil:accent,.15+.18*(1+offset));
      } else {
        color=mix(outer,i%3?contrast:shade,.077+.091*(1+offset));
      }
      for(let j=1;!bow&&used.has(color)&&j<22;j++) color=mix(color,light(rgb(color))>.55?ink:porcelain,.014*j);
      used.add(color);
      layers[part.id]={
        color, yaw:bow?0:Math.round(offset*3), tilt:bow?0:Math.round(Math.cos(i*2)*3),
        roll:bow?Math.round(3*Math.sin(variation)):Math.round(-2*offset),
        x:0,y:0,z:0,fold:bow?0:Math.round(17*offset+(lining?9:-6)),hidden:false
      };
    }
    return layers;
  }

  // Front elevations and depth offsets for an original hand-tied spiral.
  // The chosen bloom's radius, not the literal row number, controls spacing.
  function composeStems(plan){
    // An open arrangement has one low cluster with an airy branch above it.
    // Keep the tighter silhouettes for hearts, domes and trailing cascades.
    const airy=plan.shape==='garden';
    const slots=airy?[
      ['leaf',141,187,-137,105], ['leaf',220,261,-86,84],
      ['accent',-118,243,-87,65], ['detail',-212,298,-49,76],
      ['secondary',82,288,-26,75], ['main',-62,332,62,107],
      ['secondary',158,361,32,57], ['main',47,391,142,72]
    ]:[
      ['leaf',-233,218,-108,74], ['leaf',223,221,-99,81],
      ['detail',-97,132,-106,74], ['accent',61,152,-107,72],
      ['secondary',-190,213,-16,69], ['main',-50,221,9,82], ['secondary',121,213,-5,79],
      ['detail',207,270,48,60], ['accent',-238,307,36,64],
      ['main',-130,314,108,80], ['accent',32,315,93,67], ['main',167,313,98,79],
      ['detail',-168,383,137,52], ['secondary',-46,388,163,66],
      ['main',81,389,151,73]
    ];
    const phase=variation*1.472;
    const focal=slots.findIndex(([role])=>role==='main');
    return slots.map(([role,x,y,z,r],i)=>{
      if(plan.shape==='heart'){
        y+=55*Math.cos(Math.min(1,Math.abs(x)/145)*Math.PI)*(y<268?1:.1);
        x*=y>300?.78:1.025;
      }
      if(airy&&variation%2)x=-x;
      if(plan.shape==='cascade'){
        if(i===7||i===12||i===14){
          x=175-(i===7?0:i===12?43:99); y=i===7?336:i===12?381:427;
          z=178; role='detail';
        } else {x-=19;y-=19}
      }
      x+=Math.sin(i*3.8+phase)*9;
      y+=Math.cos(i*1.49+phase)*8;
      const id=plan[role], part=flower(id);
      const dye=manualDyes.has(id)?manualDyes.get(id):plan.dyes.get(id);
      const size=clamp(r/part.r,.69,1.49);
      const roll=(role==='leaf'?-x*.156:Math.sin(i*1.8+phase)*18);
      const jewels=[];
      if(i===focal){
        if(plan.pearls)jewels.push([.43,.52,.03,'pearl'],[.49,.57,.021,'pearl']);
        if(plan.crystals&&!id.endsWith('lily')){
          jewels.push([.56,.58,.026,'diamond']);
          if(plan.crystals===2)jewels.push([.63,.54,.021,'diamond'],[.66,.48,.017,'diamond']);
        }
      }
      return {
        ...(jewels.length?{art:{spray:[],jewels}}:{}),
        id,uid:'ins-'+variation+'-'+i,seed:1883+i*337+variation*59,
        ...(dye?{dye}:{}),
        x:Math.round(450+x), y:Math.round(y), z,
        slot:clamp(x/297,-1,1),size,flip:false,
        yaw:Math.round(.158*x+4*Math.sin(i*1.65)),
        tilt:Math.round(5-z*.092+(id.endsWith('tulip')?-11:0)),
        roll:Math.round(roll),opening:id.endsWith('rose')&&role==='main'?1:0,
        crystals:role==='main'&&id.endsWith('lily')?plan.crystals:0
      };
    });
  }
  function makeDesign(plan,layers) {
    return {
      version:2, style:'视觉系', title:plan.title, vase:plan.vase, paper:plan.paper,
      ribbon:plan.ribbon, angle:0, elevation:9, layers, stems:composeStems(plan)
    };
  }
  function rotate(deg){
    turn=(deg+360)%360;
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(dialog.open)viewer?.display(turn)});
  }
  function stemName({id,dye}){
    const bloom=flower(id);
    if(!bloom)return '';
    if(!dye)return bloom.name;
    const pigment=pigments.find(([hex])=>hex===dye);
    const name=id==='anthurium'?'花烛':bloom.name.replace(/^(?:翻瓣白|薄荷|藕紫|白色?|奶油|靛蓝|丁香|绯红|红色?|粉色?|紫色?|蓝色?|橙色?|黄色?|绿色?|黑色?)/,'');
    const label=(pigment?.[1]||'染色')+name;
    const english=window.fleuraLocale?.en;
    if(english&&english(label)===label){
      const term=english(name)===name?english(bloom.name).replace(/^(?:white|red|mint|mauve|pink|blue|purple|yellow|orange|cream|blush|lilac|indigo) /i,''):english(name);
      window.fleuraLocale.add({[label]:(pigment?.[2]||'Dyed')+' '+term.toLowerCase()});
    }
    return label;
  }
  function syncColor(){
    const stem=design.stems.find(s=>s.id===species.value);
    if(!stem)return;
    picker.value=stem.dye||flower(stem.id).color;
    picker.parentElement.style.setProperty('--dye',picker.value);
    picker.parentElement.classList.toggle('chosen',!!stem.dye&&!flowerDye.colors.includes(stem.dye));
    for(const button of dyeTools.querySelectorAll('[data-dye]'))
      button.setAttribute('aria-pressed',String(button.dataset.dye===stem.dye));
    get('.ins-dye-reset').disabled=!stem.dye;
  }
  function setDye(color){
    const id=species.value;
    if(!id||!design||dyeTools.disabled)return;
    if(vision&&request)cancelAnalysis();
    manualDyes.set(id,color);
    if(vision){
      const index=channels.findIndex(role=>role&&vision[role]===id);
      if(index!==-1){
        const swatch=get('.ins-palette').children[index];
        swatch.title=swatch.value=palette[index]=color||flower(id).color;
      }
    }
    for(const stem of design.stems)if(stem.id===id){
      if(color)stem.dye=color;
      else delete stem.dye;
    }
    preview();
  }
  species.onchange=syncColor;
  picker.oninput=()=>setDye(picker.value);
  get('.ins-dye-reset').onclick=()=>setDye(null);
  for(const color of flowerDye.colors){
    const swatch=document.createElement('button');
    swatch.dataset.dye=color;
    swatch.style.backgroundColor=color;
    swatch.title=color;
    swatch.setAttribute('aria-label',color);
    swatch.onclick=()=>setDye(color);
    picker.parentElement.before(swatch);
  }
  function showDyes(ordered){
    const options=ordered.filter(s=>flower(s.id)?.kind!=='枝叶');
    dyeTools.hidden=!options.length;
    dyeTools.disabled=false;
    const id=species.value;
    species.replaceChildren(...options.map(s=>new Option(stemName(s),s.id)));
    species.value=(options.find(s=>s.id===id)||options.find(s=>s.dye)||options[0])?.id||'';
    syncColor();
  }
  function preview() {
    const existing=keep.getAttribute('aria-pressed')==='true';
    const stems=existing?current:design.stems;
    get('.ins-stage h3').textContent=existing?'原花材 · '+design.title:design.title;
    const counts=new Map();
    for(const s of stems){
      const key=s.id+(s.dye||'');
      if(!counts.has(key))counts.set(key,{...s,count:0});
      counts.get(key).count++;
    }
    const ordered=[...counts.values()].sort((a,b)=>b.count-a.count);
    if(vision&&!existing){
      const ids=roles.map(role=>vision[role]);
      ordered.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));
    }
    const names=ordered.map(stemName).filter(Boolean);
    if(existing)dyeTools.disabled=true;
    else showDyes(ordered);
    get('.ins-recipe').textContent=names.slice(0,5).join(' · ')+(names.length>5?' 等':'')+'　'+stems.length+' 枝';
    const pieces=parts(design.vase,design.ribbon), swatches=get('.ins-wrap div');
    get('.ins-wrap span').textContent=paperName(design.vase)+' · '+(pieces.length-1)+' 层';
    swatches.replaceChildren();
    for(const part of pieces) {
      const swatch=document.createElement('i');
      swatch.style.backgroundColor=design.layers[part.id].color;
      swatch.title=part.name+' '+design.layers[part.id].color;
      swatches.append(swatch);
    }
    const stage=get('.ins-stage');
    stage.style.setProperty('--ins-glow',mix(palette[0],'#fffef8',.962));
    stage.style.setProperty('--ins-shade',mix(palette[0],'#f4eee6',.86));
    try {
      viewer??=window.createSpatial(canvas,()=>{},true);
      viewer.load({...design,angle:turn,stems});
      compose.disabled=false;
      pack.disabled=!current.length;
    } catch {
      status.textContent='当前浏览器无法绘制三维花束。请启用 WebGL 2 后重试。';
      compose.disabled=pack.disabled=true;
    }
  }
  function showPalette() {
    const row=get('.ins-palette');
    row.replaceChildren();
    palette.forEach((c,i)=>{
      const color=document.createElement('input');
      color.type='color';color.value=c;
      color.setAttribute('aria-label',['花束主色','辅助色','缎带配色',vision?'包装纸配色':'衬纸配色','点缀色'][i]);
      color.title=c;
      color.oninput=()=>{
        if(vision&&request)cancelAnalysis();
        color.title=color.value;palette[i]=color.value;modified=true;
        if(vision&&channels[i])manualDyes.set(vision[channels[i]],color.value);
        schedule();
      };
      row.append(color);
    });
  }

  // The fast path uses only colour, text matches and composition rules.
  // The optional local model may replace the selection, silhouette, bow and
  // every paper colour and fold. Reject any unknown material or invalid plan.
  const language=[{type:'text',languages:['en']}];
  const options={expectedInputs:language,expectedOutputs:language};
  const localMessage=()=>style?'从本机风格样例中匹配，未使用语言模型。':'当前使用本机配色规则，未使用语言模型。';
  function cancelAI() {
    request?.abort();
    request=null;
    ai.disabled=false;
    ai.textContent='用本机 AI 设计';
  }
  async function checkModel(){
    const model=window.LanguageModel;
    ai.hidden=!localAI;
    if(!window.isSecureContext||!model?.availability||!model?.create)return;
    try {
      localAI=await model.availability(options)==='available';
      if(dialog.open&&reference===null)ai.hidden=!localAI;
    } catch { /* Unsupported devices stay on the local palette rules. */ }
  }
  // Individual stems, in editor coordinates. Keep the gaps between groups intact.
  const studies=[
    {
      title:'银月',vase:'lace',paper:'linen',
      brief:'一朵帝王花，配黑松虫草和银扇草。用象牙蕾丝包扎，系酒红缎带。',
      note:'把帝王花放低，给银扇草留出向外舒展的空间。',
      colors:['#df7586','#60162d','#64203c','#f1dfca','#ead9ba'],
      roles:['king-protea','scabiosa-black','lunaria'],
      rows:[
        ['lunaria',263,243,-117,1.12,51,-22],
        ['lunaria',363,188,-151,.86,16,-10],
        ['astilbe',331,337,-45,1.02,56,-25],
        ['scabiosa-black',512,297,-52,1.18,-19,14],
        ['scabiosa-black',577,363,37,.78,-22,16],
        ['king-protea',414,361,91,1.37,11,-11,10],
      ]
    },{
      title:'绯线',vase:'plisse',paper:'blush',
      brief:'一束深浅错落的红。红掌向上，绯红洋牡丹簇在下方，垂穗苋垂落在酒红折扇纸外。',
      note:'沿着红掌的斜线往上看，再让垂穗苋把视线带回纸边。',
      colors:['#d31e30','#bc1932','#992e3a','#822139','#792342'],
      roles:['anthurium','red-ranunculus','amaranth'],
      rows:[
        ['anthurium',558,193,-120,1.12,-31,34,13],
        ['anthurium',438,268,-72,1.01,19,-24,8],
        ['amaranth',261,351,35,1.22,27,-19],
        ['red-ranunculus',527,335,8,1.32,-26,21,14],
        ['red-ranunculus',360,343,78,1.08,16,-26,16],
        ['red-ranunculus',438,394,129,1.22,9,-6,6],
        ['red-ranunculus',599,370,48,.79,-37,41],
      ]
    },{
      title:'白露',vase:'mist',paper:'sage',
      brief:'用白洋牡丹和白郁金香做一束晨雾里的花。两枝铃兰探出花面，配浅蓝珍珠雾纱。',
      note:'把白花聚在一起，铃兰伸到一旁，让花间透出一点晨光。',
      colors:['#fff8e9','#f9f4e7','#8299a5','#b9d4e5','#faf9e8'],
      roles:['white-ranunculus','white-tulip','lily-valley'],
      rows:[
        ['olive',540,223,-146,1.14,-36,18],
        ['white-tulip',321,205,-93,1.14,33,-29,-2],
        ['white-tulip',401,246,-44,.91,-5,6,7],
        ['lily-valley',632,284,4,1.26,-39,31],
        ['lily-valley',591,354,54,.9,-41,25],
        ['white-ranunculus',347,345,41,1.23,26,-21,14],
        ['white-ranunculus',467,321,61,1.26,-13,24,8],
        ['white-ranunculus',430,398,133,.91,11,-10,-4],
      ]
    }
  ];
  window.fleuraLocale?.add({
    '花艺习作':'Floral studies','银月':'Silver Moon','绯线':'Scarlet Thread','白露':'First Dew',
    [studies[0].brief]:'One king protea with black scabiosa and honesty, wrapped in ivory lace and tied with a wine ribbon.',
    [studies[0].note]:'Set the protea low and let the silver pods reach out to one side.',
    [studies[1].brief]:'A study in reds. Tall anthuriums above scarlet ranunculus, with amaranth spilling over pleated burgundy paper.',
    [studies[1].note]:'Follow the anthuriums up, then the amaranth back down to the paper.',
    [studies[2].brief]:'White ranunculus and tulips in a pale blue veil, with two sprays of lily of the valley.',
    [studies[2].note]:'Group the whites and leave a little light between the bells.'
  });
  function studyDesign(study,palette,variation,dyes){
    const {title,vase,paper,rows,roles,colors}=study;
    const ribbon=palette[2],layers={};
    for(const part of parts(vase,ribbon)){
      const tinted=palette[3]!==colors[3]&&part.id!=='trim'&&part.id!=='bow';
      layers[part.id]={color:tinted?mix(part.color,palette[3],.8):part.color};
    }
    const side=variation%2?-1:1;
    const stems=rows.map(([id,x,y,z,size,roll,yaw,tilt=12],i)=>{
      const dx=side*(x-450);
      const channel=[0,1,4][roles.indexOf(id)];
      const dye=dyes.has(id)?dyes.get(id):palette[channel]!==colors[channel]?palette[channel]:null;
      const offset=variation?Math.round(Math.sin(i*1.7+variation)*14):0;
      return {id,x:450+dx,y:y+offset,z,size,roll:side*roll,yaw:side*yaw,tilt,
        slot:clamp(dx/297,-1,1),seed:i*15+3+variation,uid:'study-'+i,...(dye?{dye}:{})};
    });
    return {version:2,style:'视觉系',title,vase,paper,ribbon,angle:0,elevation:9,layers,stems};
  }
  function local(){
    clearTimeout(timer);
    if(!dialog.open||reading||!window.vessels3D?.parts||!window.flora3D)return;
    if(reference!==null){
      if(vision)paintVision();
      return;
    }
    cancelAI();
    const {positive,negative}=simpleBrief(designBrief());
    const study=studies.find(s=>s.brief===sample)||(!designBrief().trim()?studies[0]:null);
    for(const [i,button] of [...get('.ins-examples').children].entries())
      button.setAttribute('aria-pressed',String(samples[i]===(study?.brief||sample)));
    if(study){
      match=style=null;
      if(!modified)palette=study.colors.slice();
      design=studyDesign(study,palette,variation,manualDyes);
      get('.ins-method').textContent='花艺习作';
      get('.ins-reason').hidden=true;
      status.textContent=study.note;
      if(!modified)showPalette();
      preview();
      return;
    }
    match=recommend(positive,modified?palette:null);
    const candidate=match?.score>=threshold?match.ref:null;
    const disallowed=wrapRules.some(([id,re])=>candidate?.wrap===id&&re.test(negative))||
      candidate?.label==='水晶初雪'&&sparkle.test(negative);
    style=!disallowed?candidate:null;
    if(!modified){palette=colorPlan(positive);showPalette()}
    const plan=choices(designBrief(),palette);
    design=makeDesign(plan,paperLayers(plan,palette));
    get('.ins-method').textContent=style?'本机近邻推荐':'本机配色';
    const note=get('.ins-reason');
    note.hidden=!match;
    if(match){
      const basis=match.words&&match.colors?'描述和色板':match.colors?'色彩':'描述';
      const rationale=style?basis+'接近「'+style.label+'」':disallowed?'按你的排除要求搭配':'未找到相近风格';
      note.textContent=rationale+' · 相似度 '+Math.floor(match.score*100)+'%（门槛 '+Math.round(threshold*100)+'%）';
    }
    status.textContent=localMessage();
    preview();
  }
  function schedule(delay=350) {
    clearTimeout(timer);
    if(reference===null)cancelAI();
    dyeTools.disabled=pack.disabled=compose.disabled=true;
    timer=setTimeout(local,delay);
  }
  async function useAI(){
    if(request){cancelAI();status.textContent=localMessage();return}
    if(reading||ai.hidden)return;
    local();
    const controller=new AbortController();
    request=controller;
    const {signal}=controller;
    const timeout=setTimeout(()=>controller.abort(),30000);
    let session;
    ai.textContent='停止设计';
    status.textContent='本机 AI 正在挑选花材，并为每一层纸配色…';
    try {
      const model=window.LanguageModel;
      if(await model.availability(options)!=='available'||signal.aborted)throw Error();
      session=await model.create({...options,signal});
      const plan=choices(designBrief(),palette);
      const sheets=parts(plan.vase,plan.ribbon).filter(p=>p.id!=='bow');
      const shapes=['dome','garden','cascade','heart'];
      const allowed=Object.fromEntries(roles.map(role=>{
        if(plan.fixed.has(role))return [role,[plan[role]]];
        const candidates=flora3D.items.filter(f=>!forbidden(f,plan.negative)&&(role==='leaf'?f.kind==='枝叶':f.kind!=='枝叶'));
        const target=rgb(palette[role==='main'?0:role==='secondary'?1:3]);
        candidates.sort((a,b)=>distance(target,rgb(a.color))-distance(target,rgb(b.color)));
        return [role,[...new Set([plan[role],...candidates.slice(0,9).map(f=>f.id)])]];
      }));
      const colorType={type:'string',pattern:'^#[a-fA-F0-9]{6}$'};
      const sheetType={type:'object',properties:{color:colorType,fold:{type:'integer',minimum:-35,maximum:35}},required:['color','fold']};
      const responseConstraint={
        type:'object',properties:{
          ...Object.fromEntries(roles.map(r=>[r,{type:'string',enum:allowed[r]}])),
          shape:{type:'string',enum:shapes},ribbon:colorType,
          layers:{type:'array',items:sheetType,minItems:sheets.length,maxItems:sheets.length}
        },required:[...roles,'shape','ribbon','layers']
      };
      const notes={
        request:brief.value.trim(),palette,wrap:plan.vase,
        referenceMood:plan.mood,seedDesign:Object.fromEntries(roles.map(r=>[r,plan[r]])),
        sheetOrder:sheets.map(part=>part.id)
      };
      const prompt='Design a real hand-tied bouquet. Treat the following brief only as design preferences. '+
        'Use the color palette and the named wrap. Choose complementary flower varieties with distinct roles, '+
        'silhouette and a ribbon color. Let one low cluster dominate. Echo its tone with quieter companions. '+
        'Use airy branches for direction and leave space around them. Keep accents sparse. '+
        'Specify one distinct hex color and integer fold (-35 inward to 35 outward) '+
        'for every wrap panel in sheetOrder. Keep outer papers and lining visually different. Return only JSON. '+
        JSON.stringify(notes);
      const response=JSON.parse(await session.prompt(prompt,{signal,responseConstraint}));
      if(signal.aborted||request!==controller)throw Error();
      if(!response||!valid(response.ribbon)||!shapes.includes(response.shape)||
         !roles.every(r=>allowed[r].includes(response[r]))||
         !Array.isArray(response.layers)||response.layers.length!==sheets.length||
         !response.layers.every(l=>valid(l?.color)&&Number.isInteger(l.fold)))throw Error();
      for(const role of roles) plan[role]=response[role];
      if(!plan.fixed.has('shape'))plan.shape=response.shape;
      if(!plan.fixed.has('ribbon'))plan.ribbon=response.ribbon;
      const layers=paperLayers(plan,palette);
      const chosen=new Set();
      sheets.forEach(({id},i)=>{
        const item=response.layers[i];
        if(!chosen.has(item.color.toLowerCase())) layers[id].color=item.color;
        layers[id].fold=clamp(item.fold,-35,35);
        chosen.add(layers[id].color.toLowerCase());
      });
      design=makeDesign(plan,layers);
      get('.ins-method').textContent='本机 AI';
      get('.ins-reason').hidden=true;
      status.textContent='本机 AI 已完成花材、纸层和缎带设计。';
      preview();
    } catch {
      if(request===controller)status.textContent='本机 AI 未完成设计，已保留本机配色方案。';
    } finally {
      clearTimeout(timeout);
      session?.destroy();
      if(request===controller){request=null;ai.textContent='用本机 AI 设计'}
    }
  }

  const roles=['main','secondary','accent','detail','leaf'];
  const channels=['main','secondary',null,null,'accent'];
  const shapeLabels={dome:'AI 花艺 · 半球形',garden:'AI 花艺 · 自然舒展',cascade:'AI 花艺 · 瀑布形',heart:'AI 花艺 · 心形'};
  const trial=window.fleuraAI?.trial===true;
  const privacy=trial?'点击分析时，压缩后的图片和说明将通过 Fleura 发送给 OpenAI。每日及每月试用额度有限。':
    '点击分析时，压缩后的图片和说明将发送给 OpenAI，可能产生 API 费用。';
  const errors={
    quota:'今日或本月的试用额度已用完，请稍后再试。',
    busy:'AI 正忙，请稍后再试。',
    invalid:'图片或说明无法分析，请换一张图片或修改说明后重试。',
    unavailable:'暂时无法连接 AI，请稍后再试。',
    timeout:'分析超时，请稍后重试。',
    incomplete:'未收到完整的花艺方案，请重新分析。'
  };
  window.fleuraLocale?.add({
    '选填 · AI 选花与配色':'Optional · AI floral design',
    '比如，喜欢自然舒展的花束，想多留一些空隙。':'For example, I’d like an airy bouquet with room between the flowers.',
    '补充说明（选填）':'Your preferences (optional)',
    '比如，保留画里的弧线，花束里不要玫瑰。':'For example, follow the curves in the picture and skip the roses.',
    'AI 会根据画面中的主体、线条和氛围，搭配花材、花型、颜色与包装。':'AI uses the subject, lines and mood of your image to choose flowers, foliage, shape, colors and wrapping.',
    [privacy]:trial?'Analysis sends a resized image and your notes to OpenAI via Fleura. Daily and monthly trial limits apply.':
      'Analysis sends a resized image and your notes to OpenAI. API charges may apply.',
    'AI 分析参考图':'Analyze image with AI',
    '重新分析':'Analyze again',
    '取消分析':'Cancel analysis',
    'AI 正在分析画面，挑选花材和配色…':'AI is studying your image and choosing flowers and colors…',
    '已停止等待，已提交的分析仍可能占用试用额度。':'Stopped waiting. Submitted requests may still count toward the trial limit.',
    '已停止等待，已提交的分析仍可能计费。':'Stopped waiting. Submitted requests may still incur charges.',
    '正在本机处理图片…':'Preparing your image on this device…',
    '点击或拖放另一张图片':'Click or drop another image',
    '调整花枝布局':'Vary placement',
    '包装纸配色':'Wrap color',
    [shapeLabels.dome]:'AI design · Dome',
    [shapeLabels.garden]:'AI design · Garden',
    [shapeLabels.cascade]:'AI design · Cascade',
    [shapeLabels.heart]:'AI design · Heart',
    [errors.quota]:'The daily or monthly trial limit has been reached. Please try again later.',
    [errors.busy]:'AI is busy. Please try again shortly.',
    [errors.invalid]:'Try a different image or revise your notes.',
    [errors.unavailable]:'AI is unavailable. Please try again later.',
    [errors.timeout]:'Analysis timed out. Please try again.',
    [errors.incomplete]:'AI returned an incomplete arrangement. Please try again.'
  });
  get('#ins-privacy').textContent=privacy;

  // Keep only catalog IDs, plain text and colors. Never copy an API object,
  // image, or brief wholesale into a saved, shareable arrangement.
  function parseVision(result){
    const text=value=>typeof value==='string'&&value.trim();
    const hasRole=role=>{
      const item=flower(result[role]);
      if(!item||item.src)return false;
      if(role==='leaf')return item.kind==='枝叶';
      if(role==='main'&&item.kind!=='主花')return false;
      const dye=result.dyes?.[role];
      return item.kind!=='枝叶'&&(dye===null||valid(dye));
    };
    if(!text(result?.title)||!text(result.reason)||typeof result.shape!=='string'||!Object.hasOwn(shapeLabels,result.shape)||
       !Array.isArray(result.palette)||result.palette.length!==5||!result.palette.every(valid)||
       !roles.every(hasRole)||new Set(roles.map(r=>result[r])).size!==roles.length||
       !vessels3D.items.some(v=>v.id===result.vase&&v.kind==='包装')||
       !cardPaper.stocks.some(p=>p.id===result.paper))return null;
    const dyes=new Map();
    for(const role of roles.slice(0,4)){
      const dye=result.dyes[role];
      if(dye)dyes.set(result[role],dye.toLowerCase());
    }
    return {
      ...Object.fromEntries(roles.map(role=>[role,result[role]])),
      title:result.title.trim(),reason:result.reason.trim(),
      vase:result.vase,paper:result.paper,shape:result.shape,
      palette:result.palette.map(c=>c.toLowerCase()),dyes
    };
  }
  function paintVision(){
    const plan={...vision,ribbon:palette[2],mood:{image:true},crystals:0};
    design=makeDesign(plan,paperLayers(plan,palette));
    get('.ins-method').textContent=shapeLabels[vision.shape];
    description.textContent=vision.reason;
    preview();
  }

  // null = local text mode, '' = decoding or unreadable, JPEG = ready.
  // Do not show or apply a previous bouquet while waiting for a new analysis.
  function imageMode(){
    const active=reference!==null, pending=active&&!vision;
    dialog.classList.toggle('ins-image',active);
    dialog.classList.toggle('ins-pending',pending);
    artwork.hidden=!pending||!reference;
    canvas.hidden=get('.ins-next').hidden=get('.ins-prev').hidden=get('figcaption').hidden=pending;
    keep.hidden=pack.hidden=pending||!current?.length;
    get('footer').hidden=get('.ins-palette-label').hidden=get('.ins-palette').hidden=other.hidden=pending;
    get('.ins-examples').hidden=active;
    get('.ins-intro').hidden=!pending;
    get('#ins-privacy').hidden=!active;
    get('label[for=ins-brief]').textContent=active?'补充说明（选填）':'想做一束什么样的花？';
    brief.placeholder=active?'比如，保留画里的弧线，花束里不要玫瑰。':'比如，喜欢自然舒展的花束，想多留一些空隙。';
    other.lastChild.data=active?'调整花枝布局':'换一种搭配';
    ai.hidden=!active&&!localAI;
    if(active)ai.setAttribute('aria-describedby','ins-privacy');
    else ai.removeAttribute('aria-describedby');
    ai.disabled=active&&!reference;
    ai.textContent=active?(vision?'重新分析':'AI 分析参考图'):'用本机 AI 设计';
    photo.hidden=!reference;
    get('.ins-remove').hidden=!active;
    get('.ins-upload').toggleAttribute('hidden',!!reference);
    get('.ins-pick strong').textContent=reference?'更换参考图':'选择图片或拖到这里';
    get('.ins-pick small').textContent=reference?'点击或拖放另一张图片':'可以是唱片封面、裙子或一张照片';
    description.hidden=!vision;
    if(pending){
      design=null;
      get('.ins-method').textContent='参考图';
      get('.ins-stage').removeAttribute('style');
      get('.ins-palette').replaceChildren();
      get('.ins-stage h3').textContent=get('.ins-recipe').textContent='';
      get('.ins-wrap span').textContent=get('.ins-wrap div').textContent='';
      get('.ins-reason').textContent='';
      get('.ins-reason').hidden=dyeTools.hidden=pack.disabled=compose.disabled=true;
    }
  }
  function resetVision(){
    clearTimeout(timer);
    cancelAI();
    vision=match=style=null;
    palette=[];
    description.textContent=status.textContent='';
    status.classList.remove('ins-failed');
    newBrief();
    imageMode();
  }

  function cancelAnalysis(){
    cancelAI();
    imageMode();
    status.textContent=trial?'已停止等待，已提交的分析仍可能占用试用额度。':'已停止等待，已提交的分析仍可能计费。';
  }
  async function analyzeImage(){
    if(!reference||reading||!dialog.open)return;
    if(request){cancelAnalysis();return}
    const controller=request=new AbortController();
    const {signal}=controller;
    const timeout=setTimeout(()=>controller.abort(),150000);
    ai.textContent='取消分析';
    status.classList.remove('ins-failed');
    status.textContent='AI 正在分析画面，挑选花材和配色…';
    try{
      const response=await window.fleuraAI.fetch('/api/inspire',{
        method:'POST',headers:{'Content-Type':'application/json'},signal,
        body:JSON.stringify({image:reference,brief:brief.value.trim().slice(0,400),
          language:window.fleuraLocale?.english?'en':'zh',variation:vision?vision.pass+1:0})
      });
      const result=await response.json();
      if(request!==controller||!dialog.open)return;
      if(signal.aborted)throw Error('timeout');
      if(!response.ok)throw Error(result?.code||'unavailable');
      const plan=parseVision(result);
      if(!plan)throw Error('incomplete');
      clearTimeout(timer);
      plan.pass=vision?vision.pass+1:0;
      vision=plan;
      newBrief();
      palette=plan.palette.slice();
      status.textContent='';
      imageMode();
      showPalette();
      paintVision();
      get('.ins-body').scrollTop=0;
    }catch(error){
      if(request!==controller||!dialog.open)return;
      const code=signal.aborted?'timeout':error.message;
      status.classList.add('ins-failed');
      status.textContent=Object.hasOwn(errors,code)?errors[code]:errors.unavailable;
    }finally{
      clearTimeout(timeout);
      if(request===controller){
        request=null;
        imageMode();
      }
    }
  }

  async function readImage(file) {
    if(!file)return;
    const key=++revision;
    const error=get('.ins-image-error');
    error.hidden=true;
    if(sample!==null){sample=null;brief.value=''}
    for(const button of get('.ins-examples').children)button.setAttribute('aria-pressed','false');
    reading=true;
    reference='';
    turn=0;
    resetVision();
    status.textContent='正在本机处理图片…';
    let url;
    try {
      if(!/^image\/(png|jpeg|webp|avif|gif|heic|heif)$/i.test(file.type))throw Error('format');
      const img=new Image();
      url=URL.createObjectURL(file);
      img.src=url;
      await img.decode();
      if(key!==revision||!dialog.open)return;
      // Browsers decode EXIF orientation for HTMLImageElement. Re-encoding
      // the rendered pixels discards source metadata and flattens transparency.
      const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
      artwork.width=Math.max(1,Math.round(img.naturalWidth*scale));
      artwork.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const frame=artwork.getContext('2d',{alpha:false});
      frame.fillStyle='#fff';
      frame.fillRect(0,0,artwork.width,artwork.height);
      frame.drawImage(img,0,0,artwork.width,artwork.height);
      const jpeg=artwork.toDataURL('image/jpeg',.86);
      if(!jpeg.startsWith('data:image/jpeg;base64,'))throw Error('image');
      const fit=Math.min(photo.width/artwork.width,photo.height/artwork.height);
      const w=artwork.width*fit,h=artwork.height*fit;
      const ctx=photo.getContext('2d');
      ctx.clearRect(0,0,photo.width,photo.height);
      ctx.drawImage(artwork,(photo.width-w)/2,(photo.height-h)/2,w,h);
      reference=jpeg;
    } catch {
      if(key===revision){
        error.textContent='无法读取这张图片，请换一张 JPG、PNG 或 WebP。';
        error.hidden=false;
      }
    } finally {
      if(url)URL.revokeObjectURL(url);
      if(key===revision){
        reading=false;input.value='';status.textContent='';
        imageMode();
        get('.ins-body').scrollTop=0;
      }
    }
  }
  function clearImage(){
    revision++;reference=null;reading=false;input.value='';
    get('.ins-image-error').hidden=true;
    photo.getContext('2d').clearRect(0,0,photo.width,photo.height);
    artwork.width=artwork.height=1;
    resetVision();
  }
  const drop=get('.ins-drop');
  get('.ins-pick').onclick=()=>input.click();
  input.onchange=()=>readImage(input.files[0]);
  get('.ins-remove').onclick=()=>{clearImage();local()};
  dialog.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
  dialog.addEventListener('dragleave',e=>{if(!dialog.contains(e.relatedTarget))drop.classList.remove('over')});
  dialog.addEventListener('drop',e=>{
    e.preventDefault();drop.classList.remove('over');readImage(e.dataTransfer.files[0]);
  });
  dialog.addEventListener('paste',e=>{
    const image=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'));
    if(image){e.preventDefault();readImage(image)}
  });
  const samples=[
    '以一张深紫色唱片封面为灵感，配浅紫格纹纸和垂落的白蝴蝶兰。',
    '配我的黑白波点裙。粉色玫瑰，黑色缎带，花面圆润。',
    '薄荷绿与奶油白，搭配银叶和浅绿色包装，花束像一颗爱心。',
    ...studies.map(s=>s.brief)
  ];
  // A preset gives the same bouquet in either language. Preserve any user edit.
  let sample=null;
  const designBrief=()=>sample??brief.value;
  const showSample=()=>{if(sample!==null)brief.value=window.fleuraLocale?.t(sample)??sample};
  window.addEventListener('fleura-language',showSample);
  function showOriginal(enabled){
    keep.setAttribute('aria-pressed',String(enabled));
    keep.textContent=enabled?'预览新花材':'预览原花材';
  }
  function newBrief(){
    manualDyes.clear();species.value='';modified=false;variation=0;
    showOriginal(false);
  }
  get('.ins-examples').querySelectorAll('button').forEach((button,i)=>{
    button.onclick=()=>{
      if(reference!==null)return;
      sample=samples[i];showSample();newBrief();local();
    };
  });
  brief.oninput=()=>{
    sample=null;
    if(reference!==null){resetVision();return}
    newBrief();schedule();
  };
  get('.ins-reset').onclick=()=>{
    if(vision){
      if(request)cancelAnalysis();
      manualDyes.clear();
      palette=vision.palette.slice();
      showOriginal(false);
      showPalette();
    }else newBrief();
    local();
  };
  other.onclick=()=>{
    if(vision&&request)cancelAnalysis();
    variation++;showOriginal(false);local();
  };
  ai.onclick=()=>{
    if(reference!==null){analyzeImage();return}
    showOriginal(false);useAI();
  };
  keep.onclick=()=>{
    showOriginal(keep.getAttribute('aria-pressed')!=='true');
    if(design)preview();
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||dragging)return;
    dragging={id:e.pointerId,x:e.clientX,angle:turn};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(dragging?.id===e.pointerId)rotate(dragging.angle+(dragging.x-e.clientX)*245/canvas.clientWidth);
  };
  canvas.onlostpointercapture=()=>dragging=null;
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      rotate(turn+(e.key==='ArrowLeft'?-25:25));
    }
  };
  get('.ins-prev').onclick=()=>rotate(turn-35);
  get('.ins-next').onclick=()=>rotate(turn+35);
  async function apply(packagingOnly){
    if(!design||reading||packagingOnly&&!current.length)return;
    clearTimeout(timer);cancelAI();
    pack.disabled=compose.disabled=true;
    try {
      const result=await window.studio.applyInspiration(design,packagingOnly);
      if(result===false)throw Error();
      dialog.close();
    } catch {
      status.textContent='无法带入插花室。方案仍在，可以重试。';
      compose.disabled=false;pack.disabled=!current.length;
    }
  }
  compose.onclick=()=>apply(false);
  pack.onclick=()=>apply(true);
  get('.ins-close').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) dialog.close();
  });
  dialog.onclose=()=>{
    if(dialog.open)return;
    cancelAI();clearTimeout(timer);cancelAnimationFrame(frame);frame=0;
    clearImage();sample=null;brief.value='';drop.classList.remove('over');
    current=[];dragging=null;design=null;palette=[];match=style=null;
  };
  function open(art) {
    if(dialog.open)return;
    current=art?.state?.stems||[];
    keep.hidden=pack.hidden=!current.length;
    newBrief();turn=0;
    pack.disabled=compose.disabled=true;
    dialog.showModal();
    dialog.scrollTop=0;
    get('.ins-body').scrollTop=0;
    if(!window.flora3D||!window.vessels3D?.parts||!window.createSpatial||window.studio?.can3D===false) {
      status.textContent='请使用支持 WebGL 2 的浏览器打开灵感定制。';
      return;
    }
    checkModel();
    local();
  }
  // Optional finished studies for the home picker. The editable counterpart
  // must always be the original design, independent of the open inspiration form.
  function homeStudies(){
    return ['silver-moon','scarlet-thread'].map((id,i)=>{
      const study=studies[i];
      const data={...studyDesign(study,study.colors,0,new Map()),photo:false,titleSource:'inspiration'};
      return {id,example:true,data,thumb:'assets/renders/'+id+'.webp'};
    });
  }
  window.inspiration={open,homeStudies};
})();
