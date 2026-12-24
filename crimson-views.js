// A single 3D study of the red letter. All distances are expressed in the
// 900-unit atelier frame. The central 565 × 840 region is the printed plate.
(() => {
  'use strict';
  const T=THREE,V=T.Vector3,rad=Math.PI/180;
  const W=1044,H=1552,sx=565/W,sy=840/H;
  const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const wrap=a=>((a%360)+540)%360-180;
  const indexed=s=>Number.isInteger(s.crimsonIndex),branch=s=>Number.isInteger(s.crimsonPart);
  const radius=s=>s.size*flora3D.items.find(t=>t.id===s.id).r;
  const reference=()=>editions.byId['sample-0'].data;
  const views=new Map(),parts=[],heads=new Map();
  let renderer,scene,camera,rig,surface,base,previous;
  // The printed face and the 3D branches share stable component numbers.
  // Mask values 1–4 are vines, 5–24 heads, 25/27 paper and 26 the knot.
  let owners,front,edited,projection,stencil,holes;
  const liner=new Image();
  const mask=new Image();
  mask.src='assets/crimson/ownership.png';
  const registered=mask.decode().then(()=>{
    if(mask.naturalWidth!==W||mask.naturalHeight!==H)throw Error('Unexpected crimson plate dimensions');
    const g=canvas(W,H).getContext('2d');
    g.drawImage(mask,0,0);
    const pixels=g.getImageData(0,0,W,H).data;
    owners=new Uint8Array(W*H);
    for(let i=0;i<owners.length;i++)owners[i]=pixels[i*4]===27?25:pixels[i*4];
  }).catch(()=>{owners=null}); // A missing mask leaves the live 3D study available.
  function flowerAt(u,v){
    if(!owners||u<0||v<0||u>=1||v>=1)return -1;
    const id=owners[Math.floor(u*W)+Math.floor(v*H)*W];
    return id>=5&&id<=24?id-5:-1;
  }
  function init(){
    if(renderer)return;
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    renderer.setClearColor(0,0);
    renderer.outputColorSpace=T.SRGBColorSpace;
    scene=new T.Scene();
    const fill=new T.HemisphereLight(0xfff9f5,0xd6c4be,1.62);
    const sky=new T.DirectionalLight(0xfff6ea,1.28);sky.position.set(-3,6,5);
    scene.add(fill,sky);
    camera=new T.OrthographicCamera(-1,1,1,-1,.01,5000);
  }
  function photo(obj,center,half,w,h=w,yaw=0,tilt=0){
    init();
    const x=half*w/h;
    Object.assign(camera,{left:-x,right:x,top:half,bottom:-half});
    camera.position.set(0,0,half*4).applyEuler(new T.Euler(-tilt*rad,yaw*rad,0,'YXZ')).add(center);
    camera.lookAt(center);camera.updateProjectionMatrix();
    const el=renderer.domElement;
    if(el.width!==w||el.height!==h)renderer.setSize(w,h,false);
    scene.add(obj);renderer.render(scene,camera);scene.remove(obj);
    const image=canvas(w,h),g=image.getContext('2d');
    g.drawImage(el,0,0);
    return image;
  }
  // Cache only identical rendered pixels, never interpolate between pictures.
  function frame(n,yaw=0,tilt=0,roll=0,size=384,cup=crimsonMap.heads[n].cup,dye){
    const key=[n,wrap(yaw),wrap(tilt),wrap(roll),size,cup,dye].join('/');
    if(views.has(key))return views.get(key);
    if(!heads.has(n))heads.set(n,crimsonModel.make(n));
    const head=heads.get(n);
    crimsonModel.dye(head,dye);
    crimsonModel.cup(head,cup);
    head.quaternion.copy(crimsonModel.pose(n,wrap(yaw),wrap(tilt),wrap(roll)));
    const image=photo(head,new V(),1/.85,size);
    views.set(key,image);
    if(views.size>54)views.delete(views.keys().next().value);
    return image;
  }
  function atReference(v){
    return !v||(!v.hidden&&!v.dx&&!v.dy&&!wrap(v.yaw||0)&&!wrap(v.tilt||0)&&
      !wrap(v.rotate||0)&&!v.fold&&!v.bend&&v.cup==null&&(v.scale||100)===100);
  }
  const inPlace=v=>!v?.dye&&atReference(v);
  function stemAt(s,v={}){
    return {...s,x:s.x+(v.dx||0)*sx,y:s.y+(v.dy||0)*sy/Math.cos(9*rad),
      ...(v.dye?{dye:v.dye}:{}),
      ...(indexed(s)?{cup:v.cup??s.cup,bend:crimsonStems.bendAngle(v.bend??s.bend)}:{}),
      yaw:s.yaw+wrap(v.yaw||0),tilt:s.tilt+(v.tilt||0),roll:s.roll-wrap(v.rotate||0),size:s.size*(v.scale||100)/100};
  }
  function state(changes){
    const d=reference(),layers={};
    for(const p of vessels3D.parts('ivory',d.ribbon)){
      const v=changes[p.id==='bow'?25:24]||{};
      layers[p.id]={...d.layers[p.id],x:(v.dx||0)*sx,y:-(v.dy||0)*sy,
        roll:-(v.rotate||0),scale:d.layers[p.id].scale*(v.scale||100)/100,fold:v.fold||0,hidden:!!v.hidden};
    }
    const stems=d.stems.flatMap((s,i)=>changes[i]?.hidden?[]:[stemAt(s,changes[i])]);
    return {...d,stems,layers,photo:false};
  }
  // Place the camera around the branch as a rigid unit. The cut and the
  // receptacle belong to this branch even while it is out of the bouquet.
  let branchCache;
  function whole(n,v={},yaw=0,tilt=0){
    const s=stemAt(reference().stems[n+4],v),key=JSON.stringify(s);
    if(key!==branchCache?.key){
      if(branchCache){
        crimsonModel.release(branchCache.head);
        crimsonStems.dispose(branchCache.stem);
      }
      const head=crimsonModel.make(n),r=radius(s),obj=new T.Group();
      crimsonModel.dye(head,s.dye);
      head.position.set(s.x-450,818-s.y,s.z);head.scale.setScalar(r);
      crimsonModel.orient(head,s);
      const socket=head.localToWorld(new V(0,0,-crimsonModel.spec(n).base));
      const stem=crimsonStems.build(n,socket,new V(0,0,1).applyQuaternion(head.quaternion),r,{orientation:head.quaternion,bend:s.bend});
      obj.add(head,stem);
      const center=stem.userData.cut.clone().lerp(head.position,.52);
      const top=head.position.clone().sub(center),foot=stem.userData.cut.clone().sub(center);
      const h=Math.max(top.length()+r,foot.length()+6,1.5*(Math.hypot(top.x,top.z)+r));
      branchCache={key,obj,head,stem,center,h};
    }
    const {obj,center,h}=branchCache;
    return photo(obj,center,h*1.06,610,910,yaw,tilt+9);
  }
  function partImage(i){
    if(i<4){
      const obj=crimsonWrap.vine(i);
      const img=photo(obj,new V(),1.28,246);crimsonWrap.dispose(obj);return img;
    }
    if(i<24)return frame(i-4,0,0,0,306);
    const o=crimsonWrap.build(reference().ribbon,reference().layers);
    for(const c of o.children)c.visible=(i===25)===(c.name==='bow');
    const img=photo(o,new V(-6,i===25?144:369,0),i===25?208:320,420,420,0,9);
    crimsonWrap.dispose(o);return img;
  }
  function prepare(){
    if(parts.length)return;
    for(const p of editions.parts('sample-0')){
      const i=p.i,head=crimsonMap.heads[i-4],layer=partImage(i);
      const cx=Math.round(W*p.x/1000),cy=Math.round(H*p.y/1000),r=i<24?radius(reference().stems[i])/sx:W*p.r/1000;
      parts.push({...p,cx,cy,radius:r,head,layer,registered:true,left:cx-layer.width/2,top:cy-layer.height/2});
    }
  }
  // An edited pose uses the same branch graph and z-buffer as the atelier.
  function render(changes={},bare=false){
    const key=JSON.stringify([changes,bare]);
    if(!rig){
      surface=canvas(1560);rig=createSpatial(surface,()=>{},true);
    }
    if(previous!==key){
      const data=state(changes);
      // Keep the proper wrapping when the last flower is removed.
      data.crimsonStudy=true;
      rig.load(data);
      if(bare)rig.setBare(true);
      rig.renderStudy(1560);
      previous=key;
    }
    return surface;
  }
  // Keep the untouched blossoms in register on the printed face. Removing
  // one reveals the foliage inside the paper, never the old flower under it.
  function composite(g,source){
    stencil.putImageData(holes,0,0);
    if(!source){
      g.save();g.globalCompositeOperation='destination-out';g.drawImage(stencil.canvas,0,0);g.restore();
      source=liner;
    }
    stencil.globalCompositeOperation='source-in';
    if(source===liner)stencil.drawImage(liner,0,0,W,H);
    else{
      const k=source.width/900;
      stencil.drawImage(source,167.5*k,30*k,565*k,840*k,0,0,W,H);
    }
    stencil.globalCompositeOperation='source-over';
    g.drawImage(stencil.canvas,0,0);
  }
  // A dye-only edit must leave the printed picture in register. Use that
  // stem's visible pixels until its pose changes or its full 3D view opens.
  const faces=new Map();
  function visibleFace(i){
    if(faces.has(i))return faces.get(i);
    let left=W,top=H,right=-1,bottom=-1;
    for(let j=0;j<owners.length;j++)if(owners[j]===i+1){
      const x=j%W,y=Math.floor(j/W);
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    if(right<left)return null;
    const w=right-left+1,h=bottom-top+1,layer=canvas(w,h);
    const ctx=layer.getContext('2d');
    ctx.drawImage(base,-left,-top);
    const pixels=ctx.getImageData(0,0,w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)
      if(owners[(top+y)*W+left+x]!==i+1)pixels.data[4*(y*w+x)+3]=0;
    ctx.putImageData(pixels,0,0);
    const face={layer,left,top};
    faces.set(i,face);
    return face;
  }
  function paint(g,changes,bare=false){
    const touched=Object.keys(changes).map(Number);
    edited=touched.filter(i=>!atReference(changes[i]));
    front=base&&owners&&!bare&&edited.every(i=>i>=4&&i<24);
    projection=null;
    // Opening the wrapper or showing stems needs the entire spatial view.
    if(!front){
      const img=render(changes,bare),k=img.width/900;
      g.drawImage(img,167.5*k,30*k,565*k,840*k,0,0,W,H);
      return;
    }
    g.drawImage(base,0,0);
    for(const i of touched)if(changes[i]?.dye&&atReference(changes[i])&&i<24){
      const face=visibleFace(i);
      if(!face)continue;
      g.save();g.globalCompositeOperation='source-atop';
      g.drawImage(flowerDye.tint(face.layer,changes[i].dye),face.left,face.top);
      g.restore();
    }
    if(!edited.length)return;
    stencil??=canvas(W,H).getContext('2d');
    holes??=stencil.createImageData(W,H);
    const active=new Uint8Array(27);
    for(const i of edited)active[i+1]=255;
    for(let i=0;i<owners.length;i++)holes.data[i*4+3]=active[owners[i]];
    composite(g);
    if(edited.every(i=>changes[i].hidden))return;

    // Only the depth-tested projection of the manipulated heads is replaced.
    // Turning a single flower leaves all of its untouched neighbours intact.
    const img=render(changes,bare);
    projection=rig.flowerMap(768);
    if(!projection)return;
    for(let y=0,i=0;y<H;y++){
      const v=(30+(y+.5)*sy)/900;
      for(let x=0;x<W;x++,i++){
        holes.data[i*4+3]=active[5+projection((167.5+(x+.5)*sx)/900,v)];
      }
    }
    composite(g,img);
  }
  function rebuild(){
    const c=canvas(W,H);paint(c.getContext('2d'),{});return c;
  }
  function trace(g,i){
    const points=rig.studyPath(reference().stems[i].uid);
    if(!points?.length)return;
    g.save();g.beginPath();
    for(const [x,y] of points)g.lineTo((x-167.5)/sx,(y-30)/sy);
    g.lineCap=g.lineJoin='round';
    g.strokeStyle='#fff2e6cc';g.lineWidth=13;g.stroke();
    g.strokeStyle='#9b3243';g.lineWidth=6;g.stroke();
    g.restore();
    const [x,y]=points.at(-1);
    return [(x-167.5)/sx,(y-30)/sy];
  }
  function pick(x,y){
    if(front){
      if(x<0||y<0||x>=W||y>=H)return -1;
      const i=Math.floor(y)*W+Math.floor(x);
      const moved=projection?4+projection((167.5+x*sx)/900,(30+y*sy)/900):-1;
      if(edited.includes(moved))return moved;
      const part=owners[i]-1;
      return edited.includes(part)?-1:part;
    }
    if(!rig)return -1;
    const id=rig.pickStudy(167.5+x*sx,30+y*sy);
    if(id==='bow')return 25;
    if(id==='paper')return 24;
    return reference().stems.findIndex(s=>s.uid===id);
  }
  function assemble(items,img){
    prepare();
    items.forEach((t,i)=>Object.assign(t,parts[i]));
    if(!base){
      if(owners){
        // Decode once so translucent edges use the same premultiplied pixels
        // on reassembly, even when the board moves between GPU and CPU.
        base=canvas(W,H);
        base.getContext('2d').drawImage(img,0,0);
      }else base=rebuild();
    }
    return {w:W,h:H,src:base,stack:items,registered:true};
  }
  function eye(n,v={}){
    if(front&&inPlace(v)){
      const {eyeX,eyeY}=crimsonMap.heads[n];
      return [eyeX*W/975,eyeY*W/975];
    }
    const p=parts[n+4],k=p.radius*(v.scale||100)/100;
    const eye=new V(...crimsonModel.spec(n).eye);
    if(n<16)eye.z+=.08*(v.cup??p.head.cup)/100;
    const dir=eye.multiplyScalar(k)
      .applyQuaternion(crimsonModel.pose(n,v.yaw||0,v.tilt||0,-(v.rotate||0)));
    return [p.cx+(v.dx||0)+dir.x,p.cy+(v.dy||0)-dir.y];
  }
  async function ready(){
    if(!liner.src)liner.src='assets/crimson/liner.webp';
    await Promise.all([registered,liner.decode()]);
    prepare();
  }
  window.crimsonViews={prepare,ready,flowerAt,frame,whole,inPlace,rebuild,assemble,paint,pick,trace,state,eye,
    part:i=>parts[i],model:n=>heads.get(n),branchGeometry:()=>branchCache?.obj};
  window.crimsonHeads={indexed,branch,view(s){
    return {img:frame(s.crimsonIndex,s.yaw-s.baseYaw,s.tilt-s.baseTilt,s.roll-s.baseRoll,126,s.cup,s.dye)};
  },part(i){prepare();return parts[i]}};
})();
