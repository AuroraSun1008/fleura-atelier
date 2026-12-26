// The crimson edition uses live 3D geometry. The other plates use artwork cutouts.
(() => {
 const dialog=document.createElement('dialog');
 dialog.id='unfold';
 dialog.innerHTML=`
 <header><button class="uf-close">← 返回</button><div><small>FLEURA　/　ÉTUDE</small><strong></strong></div><section><button class="language" data-language data-no-i18n></button><button class="uf-save">收藏</button><button class="uf-preview">预览</button><button class="uf-ai">包装成片</button><button class="uf-3d three-only">进入 360° 插花室 ↗</button></section></header>
 <div class="uf-grid">
 <aside class="uf-left"><nav><button class="uf-flowers"></button><button class="uf-papers"></button></nav><div class="uf-list"></div></aside>
 <section class="uf-center">
 <nav><button class="uf-mode">跟着插</button><button class="uf-dots" aria-pressed="false">逐朵拆开</button><button class="uf-original" aria-pressed="false">对照成品</button><button class="uf-stems" aria-pressed="false" hidden>看花茎</button><button class="uf-map" aria-pressed="false" hidden>花位图</button><button class="uf-undo">撤销</button><button class="uf-reset">复原</button></nav>
 <div class="uf-space"><div class="uf-shot"><canvas tabindex="0" aria-label="选中并拖动完整的花朵或包装"></canvas><i></i><div class="uf-points" hidden></div><b class="uf-cut" hidden></b></div><span role="status">正在摆放单花…</span></div>
 <div class="uf-hint" aria-live="polite"></div>
 </section>
 <aside class="uf-side"><section class="uf-learn" hidden><small></small><p></p><button>放入这一朵</button></section>
 <section class="uf-card"><small></small><h2></h2><canvas></canvas><p></p></section>
 <div class="uf-controls">
 <div class="uf-dye" hidden>
 <div><label>花朵染色 <input type="color" aria-label="自由选色" title="自由选色"></label><button class="uf-natural">恢复原色</button></div>
 <div class="uf-palette"></div>
 </div>
 </div>
 <nav class="uf-edit"><button class="uf-remove">取下</button><button class="uf-home">放回原位</button></nav>
 <nav class="uf-refine"><button class="uf-single" aria-pressed="false">单独看</button><button class="uf-whole" aria-pressed="false" hidden>看整枝</button><button class="uf-download">保存单朵 PNG ↓</button></nav>
 <p class="uf-note"></p><a target="_blank" rel="noopener noreferrer"></a></aside>
 </div>`;
 document.body.append(dialog);
 const el=sel=>dialog.querySelector(sel),on=(sel,fn)=>el(sel).onclick=fn;
 const board=el('.uf-shot canvas'),ctx=board.getContext('2d',{willReadFrequently:true}),focus=el('.uf-shot i');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let full=false,bare=false,az=0,up=0;
 let single=false, spread=0, tween=0;
 let work,model,items,index,group,changes,history,plate,preview,atelier,practice,order,step,grab,showDots=false,original=false,epoch=0,active=false;
 const sliders=[['scale','大小',40,175,100,'%'],['yaw','环绕',0,360,0,'°'],['tilt','俯仰',-75,75,0,'°'],['rotate','旋转',0,360,0,'°'],['cup','收拢',0,100,0,'%'],['bend','弯折',-60,60,0,'°'],['fold','折叠',-80,80,0,'°']];
 for(const [key,label,min,max,v] of sliders){
   el('.uf-controls').insertAdjacentHTML('beforeend','<label>'+label+'<input aria-label="'+label+'" type="range" data-key="'+key+'" min="'+min+'" max="'+max+'" value="'+v+'"><output></output></label>');
 }
 const controls=[...dialog.querySelectorAll('input[data-key]')];
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const changed=()=>changes[index]??={};
 const take=()=>{history.push(structuredClone(changes));if(history.length>70)history.shift()};
 const dot=()=>items[index];
 const turned=(t,v,size=384)=>crimsonViews.frame(t.head.n,v.yaw||0,v.tilt||0,-(v.rotate||0),size,v.cup,v.dye);
 const dye=el('.uf-dye'),picker=dye.querySelector('input'),resetColor=el('.uf-natural');
 const names=['绯红色','珊瑚橙','蔷薇粉','蜜黄色','象牙白','雾蓝色','紫藤色','丝绒黑'];
 fleuraLocale.add({'绯红色':'Scarlet','珊瑚橙':'Coral','蔷薇粉':'Rose pink','蜜黄色':'Honey','象牙白':'Ivory','雾蓝色':'Mist blue','紫藤色':'Wisteria','丝绒黑':'Velvet black'});
 const swatches=flowerDye.colors.map((hex,i)=>{
   const b=document.createElement('button');
   b.dataset.dye=hex;b.style.setProperty('--petal',hex);
   b.title=names[i];b.setAttribute('aria-label',names[i]);
   b.onclick=()=>applyDye(hex);
   el('.uf-palette').append(b);
   return b;
 });
 let picking=null;
 function showDye(t,v){
   dye.hidden=!!t.wrap;
   if(t.wrap)return;
   picker.value=v.dye||studio.lookup(t.id)?.color||flowerDye.colors[0];
   resetColor.disabled=!v.dye;
   for(const b of swatches)b.setAttribute('aria-pressed',v.dye===b.dataset.dye);
 }
 function applyDye(hex,continuous=false){
   if(!active||practice||original||dot().wrap||changes[index]?.dye===hex)return;
   if(!continuous||picking!==index)take();
   picking=continuous?index:null;
   if(hex)changed().dye=hex;
   else {
     delete changed().dye;
     if(!Object.keys(changes[index]).length)delete changes[index];
   }
   select(index);
 }
 picker.oninput=()=>applyDye(picker.value,true);
 picker.onchange=()=>{applyDye(picker.value);picking=null};
 picker.onblur=()=>{picking=null};
 resetColor.onclick=()=>applyDye();
 function detailView(){
   const t=dot(),v=changes[t.i]||{},c=el('.uf-card canvas');
   c.width=c.height=340;
   const g=c.getContext('2d'),r=Math.max(t.layer.width,t.layer.height);
   if(t.head)g.drawImage(turned(t,v),0,0,340,340);
   else{g.translate(170,170);g.scale(316/r,316/r);g.drawImage(flowerDye.tint(t.layer,v.dye),-t.layer.width/2,-t.layer.height/2)}
 }
 const seated=v=>!v||(!v.dx&&!v.dy&&!v.rotate&&!v.fold&&!v.hidden&&(v.scale??100)===100);
 function paintPart(c,t,v={}){
   if(t.head){
     c.drawImage(turned(t,v,306),t.left+(v.dx||0),t.top+(v.dy||0),t.layer.width,t.layer.height);return;
   }
   if(t.stalk){paintStalk(c,t,v);return}
   if(t.face&&seated(v)&&spread<.2){
     const face=t.face,alpha=c.globalAlpha,blend=spread*5;
     c.globalAlpha=alpha*(1-blend);
     c.drawImage(flowerDye.tint(face.layer,v.dye),face.left,face.top);
     c.globalAlpha=alpha;
     if(!blend)return;
     c.globalAlpha=alpha*blend;
   }
   c.save();
   c.translate(t.cx+(v.dx||0),t.cy+(v.dy||0));c.rotate((v.rotate||0)*Math.PI/180);
   const f=(v.scale||100)/100;c.scale(f,f);
   const x=t.left-t.cx,y=t.top-t.cy;
   if(!v.fold||t.layer.width<2)c.drawImage(flowerDye.tint(t.layer,v.dye),x,y);
   else{
     const split=clamp(Math.round(-x),1,Math.max(1,t.layer.width-1)),left=v.fold<0;
     const fold=Math.abs(v.fold)*Math.PI/180;
     for(let side=0;side<2;side++){
       const start=side?split:0,n=side?t.layer.width-split:split;if(n<=0||n>t.layer.width)continue;
       c.save();
       if(!!side!==left){c.transform(Math.cos(fold),Math.sin(fold)*.26,0,1,0,0);c.filter='brightness('+(1-.32*Math.sin(fold))+')'}
       c.drawImage(t.layer,start,0,n,t.layer.height,x+start,y,n,t.layer.height);c.restore();
     }
   }
   c.restore();
 }
 function exploded(t){
   const row=items.filter(b=>!!b.wrap===group),{w,h}=plate;
   const n=plate.registered&&!group?(t.i+20)%24:row.indexOf(t);
   const cols=Math.max(1,Math.ceil(Math.sqrt(row.length*w/h))),rows=Math.ceil(row.length/cols);
   const dx=w/cols,dy=h/rows,size=Math.min(dx,dy);
   const k=size*.91/Math.max(t.layer.width,t.layer.height)*(t.registered||t.wrap?1:1.28);
   return {x:dx*(n%cols+.5),y:dy*((n/cols|0)+.5),size,k};
 }
 function spreadOut(enabled,snap=false){
   cancelAnimationFrame(tween);showDots=enabled;
   const btn=el('.uf-dots');
   btn.setAttribute('aria-pressed',enabled);btn.textContent=enabled?'合成花束':group?'拆开包材':'逐朵拆开';
   const start=performance.now(),from=spread,to=enabled?1:0;
   const run=()=>{
     const f=snap||matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(performance.now()-start)/590);
     spread=from+(to-from)*(f*f*(3-2*f));draw();
     if(f<1&&active)tween=requestAnimationFrame(run);
   };
   run();
 }
 function inspect(v){
   full=false;az=up=0;el('.uf-whole').setAttribute('aria-pressed',false);
   el('.uf-whole').textContent='看整枝';
   single=v;el('.uf-single').textContent=single?'回到花束':'单独看';
   el('.uf-single').setAttribute('aria-pressed',single);dialog.classList.toggle('solo-view',single);draw();
 }
 function draw(){
   if(!active)return;
   const {src,w,h}=plate;ctx.clearRect(0,0,w,h);
   if(original)ctx.drawImage(src,0,0);
   else if(full&&dot().head){
     ctx.drawImage(crimsonViews.whole(dot().head.n,changes[index],az,up),0,0,w,h);
   }
   else if(single){
     const t=dot(),v=changes[index]||{},k=.79*Math.min(w/t.layer.width,h/t.layer.height);
     if(t.head){
       const side=Math.min(w,h)*.97;
       ctx.drawImage(turned(t,v,640),(w-side)/2,(h-side)/2,side,side);
     }else{
       ctx.save();ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.rotate((v.rotate||0)*Math.PI/180);
       ctx.drawImage(flowerDye.tint(t.layer,v.dye),-t.layer.width/2,-t.layer.height/2);ctx.restore();
     }
   }else{
     if(plate.registered&&!spread){
       if(practice){ctx.globalAlpha=.105;ctx.drawImage(src,0,0);ctx.globalAlpha=1}
       crimsonViews.paint(ctx,changes,bare);
     }else{
     if(practice){ctx.globalAlpha=.15;ctx.drawImage(src,0,0);ctx.globalAlpha=1}
     for(const t of plate.stack){
       const change=changes[t.i]||{};
       if(change.hidden&&!spread)continue;
       if(spread===1&&(!!t.wrap!==group||items[t.i]!==t))continue;
       if(spread){
         ctx.save();
         if(!!t.wrap!==group||items[t.i]!==t)ctx.globalAlpha=1-spread;
         else{
           const pos=exploded(t);
           if(change.hidden)ctx.globalAlpha=.22;
           const x=t.left+t.layer.width/2+(change.dx||0),y=t.top+t.layer.height/2+(change.dy||0);
           ctx.translate(x+(pos.x-x)*spread,y+(pos.y-y)*spread);
           const resting=t.registered?(t.head?2*t.radius/.85:2*t.radius)/Math.max(t.layer.width,t.layer.height):1;
           const scale=resting+(pos.k*100/(change.scale||100)-resting)*spread;ctx.scale(scale,scale);ctx.translate(-x,-y);
         }
       }
       if(t.registered&&!group&&t.wrap)ctx.globalAlpha=0;
       paintPart(ctx,t,change);
       if(spread)ctx.restore();
     }
     }
   }
   const t=dot(),v=changes[index]||{};
   focus.style.left=(t.cx+(v.dx||0))/w*100+'%';focus.style.top=(t.cy+(v.dy||0))/h*100+'%';
   focus.style.width=Math.min(.55,2*t.radius*(v.scale||100)/100/w)*100+'%';focus.hidden=original||single||spread>0;
   if(!original&&showDots&&spread===1){
     const {x,y,size}=exploded(t);focus.hidden=false;
     focus.style.left=x/w*100+'%';focus.style.top=y/h*100+'%';focus.style.width=size*.96/w*100+'%';
   }
   const cut=el('.uf-cut');
   cut.hidden=!plate.registered||!bare||single||practice||group||original||spread>0||!t.head||v.hidden;
   if(!cut.hidden){
     const end=crimsonViews.trace(ctx,t.i);
     if(end){
       cut.textContent=t.head.number;
       cut.style.left=end[0]*100/w+'%';cut.style.top=end[1]*100/h+'%';
     }else cut.hidden=true;
   }
   const points=el('.uf-points');
   points.hidden=!plate.registered||single||practice||group||el('.uf-map').getAttribute('aria-pressed')!=='true';
   if(!points.hidden){
     for(const tag of points.children){
       const o=items[+tag.dataset.i];
       const pt=exploded(o);
       const [x,y]=crimsonViews.eye(o.head.n,original?{}:changes[o.i]);
       tag.style.left=(x+spread*(pt.x-x))*100/w+'%';
       tag.style.top=(y+spread*(pt.y+pt.size*.32-y))*100/h+'%';
       tag.classList.toggle('here',t.i===o.i);
     }
   }
   if(plate.registered&&!practice){
     el('.uf-hint').textContent=original?'成品对照 · 点「返回编辑」继续':full?'拖动整枝可环绕查看。调节「弯折」时，花托与束腰保持原位。':bare&&!single?'选中花头或茎，点「看整枝」查看它对应的切口。':single&&t.head?'左右拖动看一圈，上下拖动看俯仰。':showDots?'点选单朵，可以查看花型和转动花头。':t.head?'拖动花朵换位置，拖动单花特写转动花头。':t.wrap?'包纸与花结可分别调整。':'拖动调整枝叶位置。';
   }
   focus.classList.toggle('ghost',!!v.hidden);
   el('.uf-undo').disabled=!history.length||practice;
 }
 function list(){
   const parent=el('.uf-list');parent.replaceChildren();
   const rows=plate.registered?[...items.slice(4,24),...items.slice(0,4),...items.slice(24)]:items;
   for(const t of rows){
     if(!!t.wrap!==group)continue;
     const b=document.createElement('button');b.dataset.component=t.i;
     const img=make(96,96);
     const text=document.createElement('span');text.textContent=t.head?t.head.name:t.label;
     const count=document.createElement('small');count.textContent=plate.registered?(t.head?'':t.wrap?'材':'叶'):String(t.i+1).padStart(2,'0');
     b.append(img,text,count);b.onclick=()=>select(t.i);parent.append(b);
   }
   el('.uf-flowers').setAttribute('aria-pressed',!group);el('.uf-papers').setAttribute('aria-pressed',group);
 }
 function select(i,reveal=false){
   if(!active||!items[i])return;
   index=i;const t=dot(),v=changes[i]||{};
   if(!t.head&&full)inspect(false);
   el('.uf-whole').hidden=!t.head;
   el('.uf-stems').hidden=!plate.registered||!!t.wrap||single||showDots||practice;
   if(t.wrap&&bare)setBare(false);
   if(!!t.wrap!==group){group=!!t.wrap;list();if(!showDots)el('.uf-dots').textContent=group?'拆开包材':'逐朵拆开'}
   for(const b of dialog.querySelectorAll('[data-component]')){
     const n=+b.dataset.component;b.setAttribute('aria-pressed',n===index);
     b.classList.toggle('removed',!!changes[n]?.hidden);
     const img=b.firstElementChild,hex=changes[n]?.dye||'';
     if(img.dataset.hue!==hex){
       const part=items[n],k=(part.wrap?85:108)/Math.max(part.layer.width,part.layer.height);
       const g=img.getContext('2d');
       g.resetTransform();g.clearRect(0,0,96,96);g.translate(48,48);g.scale(k,k);
       g.drawImage(flowerDye.tint(part.layer,hex),-part.layer.width/2,-part.layer.height/2);
       img.dataset.hue=hex;
     }
     if(n===i&&reveal)b.scrollIntoView({block:'nearest',inline:'nearest'});
   }
   el('.uf-card small').textContent=(t.wrap?'包材与配件':'花材与枝叶')+'　'+String(i+1).padStart(2,'0')+' / '+items.length;
   el('.uf-card h2').textContent=t.head?t.head.name:t.label;
   if(t.head)el('.uf-card small').textContent=(full?'整枝环绕':'单朵环绕')+'　'+t.head.number+' / 20';
   dialog.classList.toggle('can-turn',!!t.head);
   showDye(t,v);
   detailView();
   el('.uf-download').textContent=t.wrap?'保存包材 PNG ↓':full?'保存整枝 PNG ↓':'保存单朵 PNG ↓';
   el('.uf-note').textContent=(full||bare&&!single)&&t.head?stemNote(t):t.head?.note||specimens.info(t);
   const pos=(t.y<360?'上':t.y>655?'下':'')+(t.x<385?'左侧':t.x>615?'右侧':'中部');
   el('.uf-card p').textContent=pos+'　·　距左 '+Math.round(t.x/10)+'%　距顶 '+Math.round(t.y/10)+'%';
   controls.forEach((input,k)=>{
     const [key,,, ,init,unit]=sliders[k];
     input.parentElement.hidden=(key==='fold'&&!t.wrap)||(['yaw','tilt','bend','cup'].includes(key)&&!t.head);input.value=v[key]??(key==='cup'?t.head?.cup:undefined)??init;
     input.nextElementSibling.value=input.value+unit;
   });
   el('.uf-remove').textContent=v.hidden?'放回':'取下';
   el('.uf-hint').textContent=practice?(editions.byId[work.data.plate]?.lesson||work.lesson||'沿着标记逐枝还原，注意花材的朝向和重叠。'):t.wrap?'选中包材，可拖动、转向或折叠。':'点一朵花即可拖动，或逐朵拆开看完整花型。';
   draw();
 }
 for(const [k,c] of controls.entries()){
   c.onpointerdown=take;c.onkeydown=e=>{if(['Home','End','PageDown','PageUp'].includes(e.key)||e.key.startsWith('Arrow'))take()};
   c.oninput=()=>{
     changed()[c.dataset.key]=+c.value;
     if(c.dataset.key==='cup'&&+c.value===dot().head?.cup)delete changed().cup;
     c.nextElementSibling.value=c.value+sliders[k][5];
     if(c.dataset.key==='bend'&&!full&&(single||showDots||!bare||changes[index].hidden))return showWhole(true);
     if(dot().head)detailView();
     draw();
   };
 }
 function coords(e){
   const rect=board.getBoundingClientRect();
   return [(e.clientX-rect.left)*plate.w/rect.width,(e.clientY-rect.top)*plate.h/rect.height];
 }
 function hit(x,y){
   if(showDots){
     for(const t of items){
       if(!!t.wrap!==group)continue;
       const p=exploded(t);
       if(Math.hypot(p.x-x,p.y-y)<p.size*.62)return t.i;
     }
     return -1;
   }
   if(practice){
     const t=items[order[step]];
     if(Math.hypot(x-t.cx,y-t.cy)<=t.radius*1.3)return t.i;
   }
   if(plate.registered)return crimsonViews.pick(x,y);
   for(const t of plate.stack.slice().reverse()){
     const v=changes[t.i]||{};if(t.stalk||v.hidden)continue;
     if(t.face&&seated(v)){
       const {left,top,alpha,layer}=t.face;
       const xx=Math.floor(x-left),yy=Math.floor(y-top);
       if(xx>=0&&xx<layer.width&&yy>=0&&yy<layer.height&&alpha[4*(yy*layer.width+xx)+3]>28)return t.i;
       continue;
     }
     const dx=x-t.cx-(v.dx||0),dy=y-t.cy-(v.dy||0),a=(v.rotate||0)*Math.PI/180,s=(v.scale||100)/100;
     const xx=Math.floor(t.cx-t.left+(dx*Math.cos(a)+dy*Math.sin(a))/s),yy=Math.floor(t.cy-t.top+(dy*Math.cos(a)-dx*Math.sin(a))/s);
     if(xx>=0&&xx<t.layer.width&&yy>=0&&yy<t.layer.height&&t.alpha[4*(yy*t.layer.width+xx)+3]>(t.wrap?28:62))return t.i;
   }
   return -1;
 }
 function stemNote(t){
   const o=crimsonStems.plan(t.head.n);
   const side=o.u<421?'左侧':o.u>500?'右侧':'中部';
   return '第 '+t.head.number+' 枝穿过束腰，切口在花脚'+side+'。纸内走向根据花位和切口推算。';
 }
 function setBare(v){
   bare=v;el('.uf-stems').textContent=v?'包好花束':'看花茎';
   el('.uf-stems').setAttribute('aria-pressed',v);
 }
 on('.uf-stems',()=>{compare(false);setBare(!bare);select(index)});
 function showWhole(start){
   compare(false);spreadOut(false,true);inspect(true);full=start;
   el('.uf-whole').textContent=full?'看花头':'看整枝';
   el('.uf-whole').setAttribute('aria-pressed',full);
   select(index);
 }
 on('.uf-whole',()=>showWhole(!full));
 on('.uf-map',()=>{const b=el('.uf-map');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');draw()});
 on('.uf-single',()=>{if(!single){compare(false);spreadOut(false,true)}inspect(!single);select(index)});
 on('.uf-download',()=>{
   const t=dot(),a=document.createElement('a'),locale=window.fleuraLocale;
   a.download='Fleura-'+locale.t(t.label)+'-'+(t.i+1)+'.png';
   const download=source=>{
     const link=make(source.width,source.height);link.getContext('2d').drawImage(source,0,0);
     a.href=link.toDataURL('image/png');a.click();
   };
   if(t.head){
     a.download='Fleura-'+locale.t(t.head.name)+'.png';
     const v=changes[t.i]||{};
     if(full)a.download='Fleura-'+locale.t(t.head.name)+(locale.english?'-stem.png':'-整枝.png');
     download(full?crimsonViews.whole(t.head.n,v,az,up):turned(t,v,800));
     return;
   }
   const hex=changes[t.i]?.dye;
   if(t.complete||t.registered||t.wrap){download(flowerDye.tint(t.complete||t.layer,hex));return}
   const source=new Image();source.onload=()=>download(flowerDye.tint(source,hex));source.src=specimens.path(t);
 });
 function beginTurn(e){
   const v=changes[index]||{};
   grab={id:e.pointerId,turn:true,orbit:full&&e.currentTarget===board,az,up,x:e.clientX,y:e.clientY,scale:360/Math.max(140,e.currentTarget.clientWidth),yaw:v.yaw||0,tilt:v.tilt||0};
   e.currentTarget.setPointerCapture(e.pointerId);
 }
 function dragTurn(e){
   if(!grab?.turn||e.pointerId!==grab.id)return;
   if(grab.orbit){
     az=grab.az-(e.clientX-grab.x)*grab.scale;
     up=clamp(grab.up+(e.clientY-grab.y)*grab.scale*.42,-70,70);draw();return;
   }
   if(!grab.moved){if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<3)return;take();grab.moved=true}
   const v=changed();
   v.yaw=(Math.round(grab.yaw+(e.clientX-grab.x)*grab.scale)%360+360)%360;
   v.tilt=clamp(Math.round(grab.tilt+(grab.y-e.clientY)*grab.scale*.55),-75,75);
   select(index);
 }
 const detail=el('.uf-card canvas');
 detail.onpointerdown=e=>{if(active&&e.button===0&&dot().head&&!practice&&!original)beginTurn(e)};
 detail.onpointermove=dragTurn;
 detail.onlostpointercapture=()=>{grab=null};
 board.onpointerdown=e=>{
   if(!active||e.button!==0)return;
   if(original){compare(false);return}
   if(single){if(dot().head)beginTurn(e);else inspect(false);return}
   const [x,y]=coords(e),i=hit(x,y);if(!items[i])return;
   if(practice){if(i===order[step])place();else el('.uf-learn p').textContent='先找到亮圈中的「'+(items[order[step]].head?.name||items[order[step]].label)+'」，也可以点下方按钮放入。';return}
   select(i,true);if(showDots)return;const v=changes[i]||{};
   grab={x,y,dx:v.dx||0,dy:v.dy||0,id:e.pointerId};board.setPointerCapture(e.pointerId);
 };
 board.onpointermove=e=>{
   if(!grab||grab.id!==e.pointerId)return;
   if(grab.turn){dragTurn(e);return}
   const [x,y]=coords(e),t=dot();
   if(!grab.moved){if(Math.hypot(x-grab.x,y-grab.y)<4)return;take();grab.moved=true}
   Object.assign(changed(),{hidden:false,dx:clamp(grab.dx+x-grab.x,-t.cx,plate.w-t.cx),dy:clamp(grab.dy+y-grab.y,-t.cy,plate.h-t.cy)});draw();
 };
 board.onlostpointercapture=()=>{
   if(!grab||!active)return;
   if(grab.moved&&!grab.turn&&(dot().registered||plate.fitted)){
     const v=changed();
     if(Math.hypot(v.dx,v.dy)<Math.min(32,dot().radius*.22)){v.dx=v.dy=0}
   }
   grab=null;select(index);
 };
 function assemblyTip(t,where){
   if(/珍珠|水钻|晶石|饰珠/.test(t.label))return '对照成品，把小装饰贴在亮圈内，避开花瓣折痕。';
   if(/花器|花瓶|匣|杯|花盒|花篮|花筒/.test(t.label))return '先摆稳底座，记住开口的位置，再确定花枝伸出的方向。';
   if(/结|缎带|流苏|飘带|丝带/.test(t.label))return '先找固定点，再对照成品调整下垂的长度和方向。';
   return '沿'+where+'的折痕放好，留出花面的边缘。';
 }
 function study(){
   const t=items[order[step]];compare(false);select(t.i,true);
   el('.uf-learn small').textContent='跟着插　'+(step+1)+' / '+order.length;
   if(t.registered){
     const hints={
       0:'从最高的花苞背后探出两片绿叶，留出花心。',
       1:'把短藤弯向右侧，让叶尖停在 02 号花和纸角之间。',
       2:'让叶片贴着右侧的 07 号花，压住一点外瓣。',
       3:'沿右下边缘垂下细藤，末端越过包纸。',
       24:'将象牙色包纸围住花束，前襟收成浅 V 形，刚好托住 15 号花。',
       25:'在纸襟下方收紧束腰，系上红纱结，让花脚从两条缎带中间露出来。'
     };
     el('.uf-learn p').textContent=t.head?t.head.name+' · '+t.head.note:hints[t.i];
     el('.uf-learn button').textContent=t.head?'放入 '+t.head.number+' 号花':t.wrap?'放入这件配材':'放入这枝藤叶';
     el('.uf-hint').textContent='点亮圈放入，或点「对照成品」查看它在整束里的位置。';
     return;
   }
   const prev=items[order[step-1]];
   const where=t.x<350?'左侧':t.x>650?'右侧':'中间';
   const tip=t.wrap?assemblyTip(t,where):prev&&!prev.wrap?'放在上一枝的'+(t.x>prev.x?'右':'左')+(t.y>prev.y?'下':'上')+'方，花心落在亮圈里。':'先在'+where+'定位，确定整束的宽度和高度。';
   el('.uf-learn p').textContent=t.label+'。'+tip;
   el('.uf-learn button').textContent=t.wrap?'放入这件配材':'放入这一朵';
 }
 function place(){
   if(!practice)return;
   delete changes[order[step++]];fleuraSound.chime('place');
   if(step===order.length){compare(false);endStudy();if(plate.registered)select(19,true);el('.uf-hint').textContent='全部放好了。点「对照成品」检查花面和包纸。';return}
   study();
 }
 function endStudy(){
   practice=false;dialog.classList.remove('practicing');el('.uf-learn').hidden=true;el('.uf-mode').textContent='跟着插';select(index);
 }
 function compare(val){original=val;el('.uf-original').setAttribute('aria-pressed',val);el('.uf-original').textContent=val?'返回编辑':'对照成品';dialog.classList.toggle('comparing',val);draw()}
 on('.uf-original',()=>compare(!original));
 on('.uf-mode',()=>{
   if(practice){changes=history.pop()||{};endStudy();return}
   take();setBare(false);inspect(false);spreadOut(false,true);compare(false);practice=true;dialog.classList.add('practicing');el('.uf-learn').hidden=false;el('.uf-mode').textContent='退出跟练';
   const priority=t=>t.wrap?(/后|底|器|瓶|杯|匣|筒|盘|内衬/.test(t.label)?0:4):studio.lookup(t.id).kind==='枝叶'?1:studio.lookup(t.id).kind==='主花'?2:3;
   order=plate.registered?[...crimsonMap.order.map(n=>n+4),0,1,2,3,24,25]:
     [...items].sort((a,b)=>priority(a)-priority(b)||a.y-b.y).map(t=>t.i);
   step=0;
   changes=Object.fromEntries(order.map(i=>[i,{hidden:true}]));study();
 });
 on('.uf-learn button',place);
 on('.uf-flowers',()=>select(plate.registered?4:0));on('.uf-papers',()=>select(model.blooms.length));
 on('.uf-dots',()=>{if(practice)return;inspect(false);setBare(false);compare(false);spreadOut(!showDots);select(index)});
 on('.uf-remove',()=>{take();changed().hidden=!changes[index]?.hidden;select(index)});
 on('.uf-home',()=>{take();delete changes[index];if(dot().registered){inspect(false);spreadOut(false,true)}select(index)});
 on('.uf-reset',()=>{take();setBare(false);changes={};compare(false);inspect(false);spreadOut(false,true);endStudy()});
 on('.uf-undo',()=>{if(history.length){changes=history.pop();select(index)}});
 on('.uf-close',()=>dialog.close());
 dialog.onclose=()=>{if(dialog.open)return;epoch++;active=false;cancelAnimationFrame(tween);grab=null;plate=null;items=[];el('.uf-list').replaceChildren()};
 function output(){
   setBare(false);inspect(false);spreadOut(false,true);compare(false);
   const data=structuredClone(work.data),{w,h}=plate;
   if(plate.registered)Object.assign(data,crimsonViews.state(changes));
   else{
     const stems=model.models.map((s,i)=>{
       const v=changes[i]||{};if(v.hidden)return null;

       return {...s,...(v.dye?{dye:v.dye}:{}),x:s.x+(v.dx||0)*640/w,y:s.y+(v.dy||0)*570/h,roll:s.roll-(v.rotate||0),size:s.size*(v.scale||100)/100};
     }).filter(Boolean);
     const parts=vessels3D.parts(data.vase);
     const papers=parts.filter(p=>p.id!=='bow');
     let next=0;data.layers||={};
     for(const t of items.filter(t=>t.wrap)){
       const v=changes[t.i],part=/蝴蝶结|缎带|飘带/.test(t.label)?parts.find(p=>p.id==='bow'):papers[next++];if(!part||!v)continue;
       data.layers[part.id]={x:Math.round((v.dx||0)*530/w),y:Math.round(-(v.dy||0)*530/h),roll:-(v.rotate||0),scale:v.scale||100,fold:v.fold||0,hidden:!!v.hidden};
     }
     data.stems=stems;
   }
   // A dyed flower still uses its exact fitted outline, but must keep its
   // edit when saving or reopening the plate.
   if((plate.registered||plate.fitted)&&Object.values(changes).every(v=>
       !v.dye&&(plate.registered?crimsonViews.inPlace(v):seated(v))))delete data.changes;
   else data.changes=structuredClone(changes);
   const thumb=make(Math.round(w*720/h),720);
   thumb.getContext('2d').drawImage(board,0,0,thumb.width,720);
   return {id:'draft',data,thumb:thumb.toDataURL('image/webp',.91)};
 }
 on('.uf-ai',()=>{
   if(practice)return;
   const w=output();if(!w.data.stems.length){el('.uf-hint').textContent='先放回一枝花。';return}
   compare(false);showDots=false;el('.uf-dots').setAttribute('aria-pressed',false);draw();
   const size=1024,c=make(size,size),k=size/Math.max(plate.w,plate.h),dw=plate.w*k,dh=plate.h*k;
   c.getContext('2d').drawImage(board,(size-dw)/2,(size-dh)/2,dw,dh);
   const row=t=>{
     const v=changes[t.i]||{};
     return [t.wrap?t.label:t.id,500+((t.cx+(v.dx||0))/plate.w-.5)*dw*1000/size,500+((t.cy+(v.dy||0))/plate.h-.5)*dh*1000/size,t.r*(v.scale||100)*dw/(100*size),t.label]
   };
   const shown=items.filter(t=>!changes[t.i]?.hidden);
   w.data.finishMap={fromPhoto:true,blooms:shown.filter(t=>!t.wrap).map(row),wrap:shown.filter(t=>t.wrap).map(row),models:w.data.stems};
   if(w.data.plate)w.data.editPlate={plate:w.data.plate,changes:w.data.changes};
   delete w.data.changes;delete w.data.plate;
   finishing.open(w,c,(list,n)=>{dialog.close();preview(list,n)});
 });
 on('.uf-3d',()=>{const w=output();dialog.close();atelier(w)});
 on('.uf-save',()=>{if(studio.saveWork(output()))el('.uf-hint').textContent='已收藏到「我的花作」，可随时回来继续修改。'});
 on('.uf-preview',()=>{const w=output();dialog.close();preview(studio.previewList(w),0)});
 async function open(w,edit,view,flower){
   const token=++epoch;active=false;work=w;atelier=edit;preview=view;picking=null;
   model=w.data.finishMap||editions.marks[w.data.plate];items=editions.parts(w.data.plate,model);
   changes=structuredClone(w.data.changes||{});history=[];original=practice=group=showDots=false;grab=null;
   el('header strong').toggleAttribute('data-no-i18n',studio.isCustomTitle(w.data));
   el('header strong').textContent=studio.displayName(w.data);
   dialog.classList.remove('solo-view','can-turn');
   el('.uf-map').hidden=true;el('.uf-map').setAttribute('aria-pressed',false);el('.uf-points').replaceChildren();
   full=false;setBare(false);az=up=0;el('.uf-whole').textContent='看整枝';el('.uf-whole').setAttribute('aria-pressed',false);
   single=false;spread=0;el('.uf-single').textContent='单独看';el('.uf-single').setAttribute('aria-pressed',false);el('.uf-dots').textContent='逐朵拆开';dialog.classList.remove('practicing','comparing');el('.uf-original').textContent='对照成品';el('.uf-mode').textContent='跟着插';
   el('.uf-learn').hidden=true;el('.uf-dots').setAttribute('aria-pressed',false);el('.uf-original').setAttribute('aria-pressed',false);
   el('.uf-flowers').textContent='花材 '+model.blooms.length;el('.uf-papers').textContent='包材 '+model.wrap.length;el('.uf-papers').disabled=!model.wrap.length;
   const a=el('.uf-side a'),ref=editions.byId[w.data.plate];a.hidden=!ref?.source;if(ref?.source){a.href=ref.source;a.textContent=ref.author+' · 原作 ↗'}
   el('.uf-space span').textContent='正在摆放单花…';el('.uf-space span').hidden=false;dialog.classList.add('busy');dialog.showModal();
   const img=new Image();img.src=model.url||w.thumb;
   try{
     if(w.data.finishId){
       img.dataset.finishId=w.data.finishId;
       if(!await finishing.restore(w.data.finishId,img)&&w.data.changes)throw Error('原成片未找到');
     }
     if(img.src)await img.decode();if(token!==epoch)return;
     const fresh=await assembleFlowers(img,items,model,w.data.finishMap?null:w.data.plate);
     if(token!==epoch)return;
     plate=fresh;board.width=plate.w;board.height=plate.h;
     dialog.classList.toggle('registered',!!plate.registered);
     if(plate.registered){
       el('.uf-map').hidden=false;
       for(const t of items.filter(t=>t.head)){
         const tag=document.createElement('b');tag.dataset.i=t.i;tag.textContent=t.head.number;
         el('.uf-points').append(tag);
       }
     }
     el('.uf-shot').style.setProperty('--ratio',plate.w/plate.h);el('.uf-space span').hidden=true;
     active=true;dialog.classList.remove('busy');list();
     const rank=t=>t.r-0.20*Math.hypot(t.x-500,t.y-480)-(studio.lookup(t.id)?.kind==='枝叶'?100:0);
     if(plate.registered&&Number.isInteger(flower)&&items[flower+4]?.head){
       select(flower+4,true);inspect(true);select(flower+4);return;
     }
     const center=plate.registered?items[19]:items.filter(t=>!t.wrap).sort((a,b)=>rank(b)-rank(a))[0]||items[0];if(center)select(center.i,true);
   }catch(e){if(token===epoch){el('.uf-space span').textContent='无法拆分图片，请从本机预览地址重新打开。';console.error(e)}}
 }
 window.decompose={open};
})();
