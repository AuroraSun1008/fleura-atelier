// Form and design are independent facets. Size refers to the composition, not the viewport.
(() => {
  const $=id=>document.getElementById(id);
  const fields={
    form:['形式','桌面插花','手捧花束'],
    style:['风格','新中式','梦幻浪漫','视觉系','经典优雅','自然花园'],
    size:['规模','小型','中型','大型'],
    tone:['色调','浅色','深色','明艳'],
    shape:['轮廓','圆形','半球形','心形','自然式','不对称式','垂坠式']
  };
  const popup=document.createElement('dialog');
  popup.id='facets';popup.classList.add('folio');
  popup.innerHTML='<div class="dialog-top"><h2></h2><button aria-label="关闭"><svg><use href="#close"/></svg></button></div><section></section><footer><button>重置</button><button></button></footer>';
  document.body.append(popup);
  const note=document.createElement('dialog');
  note.className='folio';note.id='reference';
  note.innerHTML='<div class="dialog-top"><h2></h2><button aria-label="关闭"><svg><use href="#close"/></svg></button></div><div class="ref-tags"></div><h3>如何辨认</h3><p></p><h3>练习花材</h3><p></p><h3>动手试试</h3><p></p><footer><a target="_blank" rel="noopener noreferrer"></a><button>拆开这束 ↗</button></footer>';
  document.body.append(note);
  for(const d of [popup,note]){
    d.querySelector('.dialog-top button').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.x||e.clientY<r.y||e.clientX>r.right||e.clientY>r.bottom)d.close()}});
  }
  const names=s=>s.map(f=>window.flora3D.items.find(i=>i.id===f.id)).filter(Boolean);
  const isBouquet=d=>d.finishMethod==='wrap'||vessels3D.items.some(i=>i.id===d.vase&&i.kind==='包装');
  const supportName=d=>d.finishMethod==='wrap'?'花纸与缎带':studio.lookup(d.vase)?.name;
  function classify(w){
    const d=w.data;
    const form=isBouquet(d)?'手捧花束':'桌面插花';
    const list=names(d.stems);
    const n=list.length,mean=list.reduce((sum,f)=>{
      const [r,g,b]=f.color.slice(1).match(/../g).map(s=>parseInt(s,16));
      return sum+.3*r+.59*g+.11*b;
    },0)/(n||1);
    return {style:w.style||(form==='桌面插花'?'自然花园':'经典优雅'),size:w.size||(n<=6?'小型':n<17?'中型':'大型'),
      tone:w.tone||(mean>190?'浅色':mean<133?'深色':'明艳'),shape:w.shape||'自然式',...d.tags,form};
  }
  function panel(selection,apply,pool=null){
    let next={...selection};
    const section=popup.querySelector('section'),submit=popup.querySelector('footer button:last-child');
    popup.querySelector('h2').textContent=pool?'筛选花作':'作品分类';
    function paint(){
      section.replaceChildren();
      for(const [key,[title,...values]] of Object.entries(fields)){
        if(!pool&&key==='form')continue;
        const row=document.createElement('div'),label=document.createElement('strong');
        label.textContent=title;row.append(label);
        for(const v of pool?['全部',...values]:values){
          const b=document.createElement('button');b.textContent=v;
          b.setAttribute('aria-pressed',v===(next[key]||'全部'));
          b.onclick=()=>{if(v==='全部')delete next[key];else next[key]=v;paint()};
          row.append(b);
        }
        section.append(row);
      }
      const count=pool&&filter(pool,next).length;
      submit.disabled=pool&&count===0;
      submit.textContent=!pool?'保存分类':count?'查看 '+count+' 件花作':'暂无匹配，试试减少条件';
    }
    popup.querySelector('footer button').onclick=()=>{next=pool?{}:{...selection};paint()};
    submit.onclick=()=>{popup.close();apply(next)};
    paint();popup.showModal();
  }
  function filter(list,choice){
    return list.filter(w=>{const tags=classify(w);return Object.keys(choice).every(k=>choice[k]===tags[k])});
  }
  function notes(w,compose,letter=null){
    const study=studio.examples.find(e=>e.id===w.data.provenance)||w;
    const s=classify(w),n=names(w.data.stems),p=note.querySelectorAll('p');
    note.querySelector('h2').textContent=studio.displayName(w.data);
    const tags=note.querySelector('.ref-tags');
    if(letter)tags.replaceChildren(...letter.map(text=>{
      const line=document.createElement('span');line.textContent=text;return line;
    }));
    else tags.textContent=[s.form,s.style,s.size,s.tone,s.shape].join('  ·  ');
    note.querySelector('h3').hidden=p[0].hidden=!study.observed;
    p[0].textContent=study.observed||'';
    note.querySelector('.reference-views')?.remove();
    if(study.id==='anna-1'){
      const views=document.createElement('div');views.className='reference-views';
      for(const [id,title] of [['anna-1','正面'],['anna-2','同一花匣 · 侧面']]){
        const b=document.createElement('button'),img=new Image();
        img.src=editions.marks[id].url;img.alt='锦匣垂兰';
        b.append(img,title);b.setAttribute('aria-pressed','false');
        b.onclick=()=>{
          const zoom=b.classList.toggle('enlarged');
          b.setAttribute('aria-pressed',zoom);
          for(const other of views.children)if(other!==b)other.hidden=zoom;
        };
        views.append(b);
      }
      p[0].after(views);
    }
    const plate=editions.marks[w.data.plate];
    if(plate){
      const rows=editions.parts(w.data.plate).filter(t=>!w.data.changes?.[t.i]?.hidden);
      const count=keys=>[...new Set(keys)].map(k=>k+' × '+keys.filter(x=>x===k).length).join('，');
      p[1].textContent=count(rows.filter(t=>!t.wrap).map(t=>t.label))+'。'+(plate.wrap.length?'包材与配饰有'+rows.filter(t=>t.wrap).map(t=>t.label).join('、')+'。':'')+'按可见花型辨认，部分品种待确认。';
    } else p[1].textContent=[...new Set(n)].map(f=>f.name+' × '+n.filter(g=>f===g).length).join('，')+'。搭配'+supportName(w.data)+'。';
    p[2].textContent=study.lesson||'选中一枝主花，试着改变它的朝向，再环绕花束观察不同角度的间距。';
    const a=note.querySelector('a');a.hidden=!study.source;
    if(study.source){a.textContent=study.author+' ↗';a.href=study.source}
    note.querySelector('footer button').onclick=()=>{note.close();compose()};
    note.showModal();note.scrollTop=0;
  }
  function nav(query,pool,apply){
    const bar=$('genres');bar.replaceChildren();
    const option=(title,q)=>{
      const b=document.createElement('button');b.textContent=title;
      b.setAttribute('aria-pressed',JSON.stringify(query)===JSON.stringify(q));
      b.onclick=()=>apply(q);bar.append(b);
    };
    option('精选',null);option('全部',{});
    for(const f of ['form','style'])for(const label of fields[f].slice(1))option(label,{[f]:label});
    const b=document.createElement('button');b.className='browse';
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 7h6m5 0h7M3 17h11m5 0h2"/><circle cx="11" cy="7" r="2.4"/><circle cx="16" cy="17" r="2.4"/></svg>筛选';
    if(query&&Object.keys(query).length)b.append(' · '+Object.keys(query).length);
    b.onclick=()=>panel(query||{},apply,pool);bar.append(b);
  }
  window.categories={classify,filter,nav,notes,isBouquet,supportName,edit:panel};
})();
