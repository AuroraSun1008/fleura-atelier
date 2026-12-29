// Local marks live on a single flower face, in units of its front-view square.
// All renderers receive the same immutable strokes and individual jewel positions.
(() => {
  'use strict';
  const arrivals = new Set(["king-protea","anthurium","fritillaria","scabiosa-black","cornflower","chamomile","mimosa","lily-valley","astilbe","eryngium","lunaria","amaranth"]);
  const ribbons = {plisse:'#bd6646',mist:'#9295c6',picnic:'#39492e',ballet:'#dc888f',
    denim:'#ffe9c4',celestial:'#dda54d',lace:'#f6e3c9',sunset:'#633422'};
  const gems = {pearl:'珍珠',diamond:'水钻',star:'金星'};
  const inks = {'覆盆子':'#bf2151','杏橘':'#f6824c','金黄':'#f3c452','薄荷绿':'#72cca4',
    '钴蓝':'#3155ec','薰衣草':'#9763d9','雪白':'#fffdf6','墨黑':'#201d2c'};
  window.fleuraLocale?.add({
    '帝王花':'King protea','红掌':'Anthurium','棋盘贝母':'Snake’s head fritillary','黑松虫草':'Black scabiosa',
    '矢车菊':'Cornflower','洋甘菊':'Chamomile','金合欢':'Mimosa','铃兰':'Lily of the valley',
    '落新妇':'Astilbe','蓝刺芹':'Sea holly','银扇草':'Lunaria','垂穗苋':'Love-lies-bleeding',
    '酒红折扇':'Bordeaux pleats','珍珠雾纱':'Pearl mist','鼠尾草格纹':'Sage gingham','芭蕾纱':'Ballet tulle',
    '靛蓝花布':'Indigo calico','星夜烫金':'Gilded night','象牙蕾丝':'Ivory lace','杏橘绢纸':'Apricot silk',
    '流苏':'Tassels','珠链':'Pearl strands','星坠':'Star charm','花扣':'Floral clasp','取消':'Cancel','新品':'New','喷色与贴饰':'Petal details','喷色':'Spray','贴饰':'Jewels','珍珠':'Pearl','水钻':'Crystal','金星':'Gold star',
    '雾幅':'Width','浓度':'Opacity','饰品大小':'Size','覆盆子':'Raspberry','杏橘':'Apricot','金黄':'Gold','薄荷绿':'Mint green',
    '钴蓝':'Cobalt','薰衣草':'Lavender','雪白':'Snow','墨黑':'Ink','自选喷色':'Custom spray color',
    '拖动喷色，重复涂抹可加深颜色。':'Drag to spray. Layer strokes for a deeper color.',
    '点花瓣贴上饰品，再点一次取下。':'Tap a petal to place a jewel. Tap it again to remove.',
    '清除装饰':'Clear details','应用到这枝花':'Apply to stem','请先添加一枝花。':'Add a stem first.',
    '无法打开花朵，请重试。':'Could not load this flower. Please try again.',
    '这枝花的装饰已满，可撤销后再试。':'This stem is full. Undo a stroke or remove a jewel.',
    '撤销上一步':'Undo last change','重做上一步':'Redo last change','装饰花瓣':'Decorate petals'
  });
  const blank=()=>({spray:[],jewels:[]});
  const unit=x=>Number.isFinite(x)&&x>=0&&x<=1;
  function clean(input){
    if(!input)return;
    const art=blank();
    for(const key of ['spray','jewels']){
      if(!Array.isArray(input[key]))continue;
      for(const p of input[key].slice(0,key==='spray'?1400:48)){
        if(!Array.isArray(p)||!unit(p[0])||!unit(p[1])||!unit(p[2])||!p[2]||p[2]>.35)continue;
        if(key==='spray'?unit(p[3])&&/^#[\da-f]{6}$/i.test(p[4]):Object.hasOwn(gems,p[3]))
          art[key].push(p.slice(0,key==='spray'?5:4));
      }
    }
    if(art.spray.length||art.jewels.length)return art;
  }
  function canvas(size,h=size){
    const c=document.createElement('canvas');c.width=size;c.height=h;return c;
  }
  function mist(ctx,[x,y,r,alpha,color]){
    let seed=(x*31337+y*104729)*100|0;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,color);gradient.addColorStop(.53,color+'94');gradient.addColorStop(1,color+'00');
    ctx.globalAlpha=alpha;ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);
    ctx.fillStyle=color;ctx.globalAlpha=Math.min(.58,alpha*1.45);
    for(let i=0;i<190;i++){
      const a=rand()*Math.PI*2,d=rand(),size=.006+rand()*.017;
      ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d,size,size);
    }
    ctx.restore();
  }
  function jewel(ctx,[x,y,r,type]){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    const points=(n,outer,inner=outer)=>Array.from({length:n},(_,i)=>{
      const a=(i/n-.25)*Math.PI*2,radius=i%2?inner:outer;
      return [Math.cos(a)*radius,Math.sin(a)*radius];
    });
    function shape(points,fill){
      ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    }
    const shade=ctx.createRadialGradient(.1,.23,.64,.1,.23,1.34);
    shade.addColorStop(0,'#20081caa');shade.addColorStop(1,'#32192400');
    ctx.fillStyle=shade;ctx.fillRect(-1.4,-1.3,3,3);
    if(type==='pearl'){
      const glow=ctx.createRadialGradient(-.36,-.43,.06,-.15,-.19,1.18);
      ['#fff','#fffcf0','#eee1dc','#b99896','#fff5dc'].forEach((c,i)=>glow.addColorStop([0,.23,.58,.86,1][i],c));
      shape(points(48,.99),glow);ctx.translate(-.32,-.43);shape(points(16,.17),'#fff');
    }else{
      const star=type==='star',rim=points(10,1,star?.44:1),center=points(10,.5);
      const tones=star?['#fff4b5','#a86419','#ffcf54','#d18a20','#fff8d0']:['#fcfdff','#808da9','#bfe4fa','#fff','#55628a'];
      rim.forEach((p,i)=>shape([[0,0],p,rim[(i+1)%10]],tones[i%5]));
      if(!star)shape(center,'#f6fcffce');
      ctx.translate(-.39,-.61);shape(points(8,.64,.09),'#fff');
    }
    ctx.restore();
  }
  function layer(size,strokes){
    const c=canvas(size),ctx=c.getContext('2d');ctx.scale(size,size);
    for(const p of strokes)mist(ctx,p);
    return c;
  }
  function compose(base,spray,art,out){
    const w=out.width,h=out.height,ctx=out.getContext('2d');
    ctx.clearRect(0,0,w,h);ctx.drawImage(base,0,0,w,h);
    ctx.save();ctx.globalCompositeOperation='source-atop';
    ctx.globalAlpha=.88;ctx.drawImage(spray,0,0,w,h);
    // Bring the fine petal veins back through overlapping paint.
    ctx.globalAlpha=.095;ctx.drawImage(base,0,0,w,h);
    ctx.restore();ctx.save();ctx.scale(w,h);
    for(const stone of art.jewels)jewel(ctx,stone);
    ctx.restore();return out;
  }
  const cache=new WeakMap();
  function image(base,stem){
    if(!stem?.art||!base)return base;
    let versions=cache.get(base);
    if(!versions)cache.set(base,versions=new WeakMap());
    if(!versions.has(stem.art)){
      const w=base.naturalWidth||base.width,h=base.naturalHeight||base.height;
      versions.set(stem.art,compose(base,layer(512,stem.art.spray),stem.art,canvas(w,h)));
    }
    return versions.get(stem.art);
  }

  // The editor and raycaster share an orthographic crop in blossom-local space.
  function crop(head){
    const T=THREE,box=new T.Box3().setFromObject(head,true);
    const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    const span=Math.max(size.x,size.y)*1.06;
    return {center,span,top:box.max.z+span};
  }

  function decorate(head,stem){
    const art=stem.art;
    if(!art)return;
    const T=THREE,{center,span,top}=crop(head);
    if(!span)return;
    const cleanup=[];
    if(art.spray.length){
      const paint=new T.CanvasTexture(layer(512,art.spray));
      paint.colorSpace=T.SRGBColorSpace;
      cleanup.push(()=>paint.dispose());
      head.traverse(mesh=>{
        if(!mesh.isMesh||Array.isArray(mesh.material))return;
        const source=mesh.material,mat=source.clone(),local=mesh.matrixWorld.clone();
        // Do not write to cached cultivar geometry or replace its dye shader.
        mat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-mist';
        mat.onBeforeCompile=(shader,renderer)=>{
          source.onBeforeCompile(shader,renderer);
          shader.uniforms.inkLayer={value:paint};
          shader.uniforms.faceCrop={value:new T.Vector3(center.x,center.y,span)};
          shader.uniforms.toHead={value:local};
          shader.vertexShader='uniform vec3 faceCrop; uniform mat4 toHead; varying vec2 inkUV;\n'+
            shader.vertexShader.replace('#include <project_vertex>',`
              inkUV = ((toHead*vec4(transformed,1.)).xy-faceCrop.xy)/faceCrop.z+.5;
              #include <project_vertex>`);
          shader.fragmentShader='uniform sampler2D inkLayer; varying vec2 inkUV;\n'+
            shader.fragmentShader.replace('#include <alphatest_fragment>',`
              #include <alphatest_fragment>
              vec4 ink=texture2D(inkLayer,inkUV);
              float relief=dot(diffuseColor.rgb,vec3(.24,.62,.14));
              diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb*(.62+.55*relief),.94*ink.a);`);
        };
        mesh.material=mat;
        cleanup.push(()=>{mesh.material=source;mat.dispose()});
      });
    }
    const ray=new T.Raycaster(),stones=new T.Group(),dir=new T.Vector3(0,0,-1);
    for(const [u,v,size,kind] of art.jewels){
      const x=center.x+(u-.5)*span,y=center.y+(.5-v)*span,r=span*size;
      // Image silhouettes can differ slightly from the model. Snap to a
      // nearby petal at a gap, never suspend the ornament in front of it.
      let point;
      for(let i=0;i<42&&!point;i++){
        const a=i*2.4,d=i*span*.005;
        ray.set(new T.Vector3(x+d*Math.cos(a),y+d*Math.sin(a),top),dir);
        point=ray.intersectObject(head,true)[0]?.point;
      }
      if(!point)continue;
      let geo,mat;
      if(kind==='star'){
        const shape=new T.Shape();
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5,b=i%2?.45:1;
          shape[i?'lineTo':'moveTo'](b*Math.sin(a),b*Math.cos(a));
        }
        shape.closePath();
        geo=new T.ExtrudeGeometry(shape,{depth:.09,bevelThickness:.08,bevelSize:.05,bevelSegments:2});
        mat=new T.MeshPhongMaterial({color:0xffbb42,specular:0xfff3c7,shininess:32});
      }else if(kind==='diamond'){
        geo=new T.IcosahedronGeometry(1,0);
        const tones=[0xfffeff,0x5888b2,0xedf8ff,0xaab9d9,0x434e81],rgb=[];
        for(let i=0;i<20;i++){
          const c=new T.Color(tones[(i*7)%5]);for(let j=0;j<3;j++)rgb.push(c.r,c.g,c.b);
        }
        geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
        mat=new T.MeshPhongMaterial({vertexColors:true,flatShading:true,specular:0xc1dbff,shininess:44});
      }else{
        geo=new T.SphereGeometry(1,24,16);
        mat=new T.MeshPhongMaterial({color:0xcbb3a3,specular:0xffffff,shininess:42});
      }
      const mesh=new T.Mesh(geo,mat);
      mesh.scale.setScalar(r);mesh.position.copy(point);mesh.position.z+=r*(kind==='star'?.56:.85);
      mesh.castShadow=mesh.receiveShadow=true;mesh.userData.flower=stem.uid;stones.add(mesh);
      cleanup.push(()=>{geo.dispose();mat.dispose()});
    }
    head.add(stones);
    return ()=>{head.remove(stones);cleanup.forEach(f=>f())};
  }

  async function open(stem,name,src,apply){
    const dialog=document.createElement('dialog');
    dialog.id='petal-art';dialog.setAttribute('aria-labelledby','petal-art-title');
    dialog.innerHTML=`
      <header><h2 id="petal-art-title">喷色与贴饰</h2><span class="petal-name"></span>
        <button data-op="close" aria-label="关闭"><svg><use href="#close"/></svg></button></header>
      <div class="petal-body">
        <div class="petal-view">
          <div class="petal-sheet"><canvas width="800" height="800" aria-label="装饰花瓣"></canvas><i hidden></i></div>
        </div>
        <div class="petal-controls">
          <div class="petal-tabs"><button data-mode="spray" aria-pressed="true">喷色</button><button data-mode="jewels" aria-pressed="false">贴饰</button></div>
          <div class="petal-inks"></div>
          <div class="petal-gems" hidden></div>
          <label><span>雾幅</span><input type="range" min="4" max="30" value="15" data-slider="width"></label>
          <label><span>浓度</span><input type="range" min="5" max="100" value="55" data-slider="flow"></label>
          <label hidden><span>饰品大小</span><input type="range" min="12" max="75" value="35" data-slider="size"></label>
          <p role="status"></p>
          <div class="petal-history">
            <button data-op="undo" aria-label="撤销上一步"><svg><use href="#undo"/></svg></button>
            <button data-op="redo" aria-label="重做上一步"><svg><use href="#undo"/></svg></button>
            <button data-op="clear">清除装饰</button>
          </div>
        </div>
      </div>
      <footer><button data-op="cancel">取消</button><button data-op="apply">应用到这枝花</button></footer>`;
    const $=selector=>dialog.querySelector(selector),op=id=>$('[data-op="'+id+'"]');
    const view=$('canvas'),cursor=$('.petal-sheet i'),note=$('p'),undo=[],redo=[];
    const controls=Object.fromEntries([...dialog.querySelectorAll('input')].map(el=>[el.dataset.slider,el]));
    const base=canvas(800),ctx=base.getContext('2d',{willReadFrequently:true});
    if(typeof src==='string'){
      const img=new Image();img.src=src;await img.decode();
      ctx.drawImage(flowerDye.tint(img,stem.dye),0,0,800,800);
    }else ctx.drawImage(src,0,0,800,800);
    const pixels=ctx.getImageData(0,0,800,800).data;
    let art=clean(stem.art)||blank(),paint=layer(800,art.spray),mode='spray',color=Object.values(inks)[0],gem='pearl';
    let gesture;
    $('.petal-name').textContent=name;
    function selected(group,button){
      for(const el of group.children)el.setAttribute('aria-pressed',el===button);
    }
    for(const [label,hex] of Object.entries(inks)){
      const b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);
      b.style.background=hex;b.setAttribute('aria-pressed',color===hex);
      b.onclick=()=>{color=hex;selected(b.parentNode,b)};
      $('.petal-inks').append(b);
    }
    const choice=document.createElement('label');
    choice.innerHTML='<input aria-label="自选喷色" type="color" value="#bf2151">';
    choice.firstChild.oninput=e=>{color=e.target.value;choice.style.background=color;selected(choice.parentNode,choice)};
    $('.petal-inks').append(choice);
    for(const [kind,label] of Object.entries(gems)){
      const b=document.createElement('button'),sample=canvas(96),c=sample.getContext('2d');
      c.scale(96,96);jewel(c,[.5,.5,.36,kind]);b.append(sample,document.createTextNode(label));
      b.setAttribute('aria-pressed',kind===gem);b.dataset.gem=kind;
      b.onclick=()=>{gem=kind;selected(b.parentNode,b)};
      $('.petal-gems').append(b);
    }
    const radius=()=>mode==='spray'?controls.width.value/100:controls.size.value/1000;
    function selectTool(next){
      mode=next;selected($('.petal-tabs'),$('[data-mode="'+mode+'"]'));
      const spray=mode==='spray';$('.petal-gems').hidden=spray;$('.petal-inks').hidden=!spray;
      controls.size.parentNode.hidden=spray;controls.flow.parentNode.hidden=controls.width.parentNode.hidden=!spray;
      note.textContent=spray?'拖动喷色，重复涂抹可加深颜色。':'点花瓣贴上饰品，再点一次取下。';
    }
    for(const b of $('.petal-tabs').children)b.onclick=()=>selectTool(b.dataset.mode);
    function draw(rebuild=false){
      if(rebuild)paint=layer(800,art.spray);
      compose(base,paint,art,view);
      op('undo').disabled=!undo.length;op('redo').disabled=!redo.length;
      op('clear').disabled=!art.jewels.length&&!art.spray.length;
    }
    function checkpoint(){
      // Marks are immutable. Only copy the two arrays, once per gesture.
      undo.push({spray:art.spray.slice(),jewels:art.jewels.slice()});
      if(undo.length>60)undo.shift();redo.length=0;
    }
    function rewind(from,to){
      if(gesture||!from.length)return;
      to.push(art);art=from.pop();draw(true);selectTool(mode);
    }
    op('undo').onclick=()=>rewind(undo,redo);op('redo').onclick=()=>rewind(redo,undo);
    op('clear').onclick=()=>{checkpoint();art=blank();draw(true);selectTool(mode)};
    const pos=e=>{
      const rect=view.getBoundingClientRect();
      return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height];
    };
    const onFace=(x,y)=>unit(x)&&unit(y)&&pixels[(Math.min(799,y*800|0)*800+Math.min(799,x*800|0))*4+3]>55;
    const round=x=>Math.round(x*1000)/1000;
    function mark(x,y){
      const r=radius(),spray=mode==='spray';
      const at=spray?-1:art.jewels.findIndex(([u,v,r])=>Math.hypot(x-u,y-v)<=r*1.15);
      if(at<0&&!onFace(x,y))return;
      if(at<0&&art[mode].length>=(spray?1400:48)){
        note.textContent='这枝花的装饰已满，可撤销后再试。';return;
      }
      if(!gesture.used){checkpoint();gesture.used=true}
      if(spray){
        const p=[round(x),round(y),r,round(controls.flow.value*.005),color];
        art.spray.push(p);mist(paint.getContext('2d'),p);
      }else if(at<0)art.jewels.push([round(x),round(y),r,gem]);
      else art.jewels.splice(at,1);
    }
    view.onpointerdown=e=>{
      if(gesture||e.button!==0)return;
      const [x,y]=pos(e);gesture={id:e.pointerId,x,y};view.setPointerCapture(e.pointerId);mark(x,y);draw();
    };
    view.onpointermove=e=>{
      const [x,y]=pos(e);cursor.hidden=e.pointerType==='touch'||!unit(x)||!unit(y);
      Object.assign(cursor.style,{left:x*100+'%',top:y*100+'%',width:radius()*200+'%'});
      if(gesture?.id!==e.pointerId||mode!=='spray')return;
      const dx=x-gesture.x,dy=y-gesture.y,n=Math.min(140,Math.floor(Math.hypot(dx,dy)/(.22*radius())));
      if(!n)return;
      for(let i=1;i<=n;i++)mark(gesture.x+dx*i/n,gesture.y+dy*i/n);
      gesture.x=x;gesture.y=y;draw();
    };
    view.onpointerleave=()=>cursor.hidden=true;
    view.onlostpointercapture=()=>gesture=null;
    dialog.onkeydown=e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault();op(e.shiftKey?'redo':'undo').click();
      }
    };
    op('cancel').onclick=op('close').onclick=()=>dialog.close();
    op('apply').onclick=()=>{dialog.close();apply(clean(art))};
    dialog.onclose=()=>dialog.remove();
    selectTool(mode);draw();document.body.append(dialog);dialog.showModal();
  }
  window.petalArt={open,clean,image,crop,decorate,arrivals,ribbons};
})();
