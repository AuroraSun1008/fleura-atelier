// Local finish. Assemble the studio's isolated botanical and wrapping assets
// into a new transparent print, leaving the editable stems and camera intact.
(() => {
  'use strict';
  const rad = Math.PI / 180;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const valid = value => /^#[a-f\d]{6}$/i.test(value);
  const tint = (image,color) => valid(color) ? window.flowerDye.tint(image,color) : image;
  const ceramicFor=id=>window.vessels3D.items.find(item=>item.id===id&&item.kind==='花器');
  const heights = {moon:332,celadon:395,jade:360,plum:361,bowl:198,goblet:295};
  const knots = {ivory:.597,blush:.593,kraft:.58,journal:.60,sage:.607,noir:.612,
    lilac:.58,polka:.566,periwinkle:.583,'snow-lace':.53,
    plisse:.615,mist:.615,picnic:.615,ballet:.615,denim:.615,celestial:.615,lace:.615,sunset:.615};
  const sprigs = /^(eucalyptus|olive|fern|gold-fern|grass|pine|silver-leaf|white-feather|white-mist|berries|gypsophila|gladiolus|lavender|delphinium|white-stock|chamomile|mimosa|lily-valley|astilbe|lunaria|amaranth)$/;
  const surface = (w,h=w) => {
    const result=document.createElement('canvas');
    result.width=w; result.height=h;
    return result;
  };

  // The editor exports normalized projected landmarks for the active camera.
  // In the flat editor the original coordinates are already on a 900-unit board.
  // Keep the exact same projected landmarks in compact postcard links.
  const quantize=(n,k=100)=>Math.round(n*k)/k;
  function project(data) {
    const a=(data.angle||0)*rad,e=(data.elevation||0)*rad;
    return data.stems.map((f,i)=>{
      const item=window.flora3D.items.find(m=>m.id===f.id);
      if(!item)throw Error('Unknown flower');
      const point=data.finishMap?.blooms?.[i];
      const aligned=point?.[0]===f.id;
      const dx=(f.x??450)-450,dy=(f.y??300)-450,dz=f.z||0;
      const depth=dx*Math.sin(a)+dz*Math.cos(a);
      const x=aligned?point[1]:500+(dx*Math.cos(a)-dz*Math.sin(a))/.9;
      const y=aligned?point[2]:500+(dy*Math.cos(e)+depth*Math.sin(e))/.9;
      const label=f.label||(aligned&&point[4])||item.name;
      const sprite=item.src?null:f.sprite||(aligned&&point[5])||window.specimens?.sprite({id:f.id,label},i);
      const spray=(sprigs.test(f.id)&&!sprite)||item.kind==='枝叶';
      const z=depth*Math.cos(e)-dy*Math.sin(e);
      const size=aligned&&point[3]>0?point[3]:item.r*(f.size||1)/.9;
      const rawSize=quantize(size);
      const r=clamp(rawSize,12,240)*(1+.055*(f.opening||0));
      return {i,f,sprite,label,x:quantize(x),y:quantize(y),z:quantize(z),rawSize,r,spray,leaf:item.kind==='枝叶',
        roll:-quantize(f.roll||0)*rad, flip:f.flip?-1:1};
    });
  }

  // Start at the artist's projected positions. Compact the empty space around
  // the stems, then separate crowded centers without changing the draw order.
  function gather(points,frame) {
    const flowers=points.filter(p=>!p.spray&&!p.leaf);
    const core=flowers.length?flowers:points;
    const span=(key)=>{
      const v=core.map(p=>p[key]),lo=Math.min(...v),hi=Math.max(...v);
      return {center:(lo+hi)/2,range:Math.max(1,(hi-lo)/2)};
    };
    const sx=span('x'),sy=span('y'),n=core.length;
    const {rx,ry,cy}=frame;
    const area=core.reduce((total,p)=>total+p.r*p.r,0);
    const mag=Math.sqrt(rx*ry/area)*1.23;
    const unit=Math.sqrt(area/n);
    const crowd=clamp((n-1)/7,0,1);
    for(const p of points){
      const dx=p.x-sx.center,dy=p.y-sy.center;
      const ratio=clamp(p.r/unit,.43,1.75);
      // Even a lone flower needs a little room to show its chosen size.
      const cap=clamp(128+Math.sqrt(p.r)*4.5-14*crowd,108,156);
      p.r=p.spray?clamp(p.r*mag*1.05,72,cap*.88):Math.min(ratio*unit*mag,cap);
      const ux=dx/Math.max(sx.range,.42*sy.range,unit*.48);
      const uy=dy/Math.max(sy.range,.4*sx.range,unit*.48);
      const free=p.spray&&flowers.length;
      p.tx=500+clamp(ux,-1,1)*(rx-p.r*(free?.38:.86))*(free?1:.86);
      p.ty=cy+clamp(uy,-1,1)*(ry-p.r*(free?.58:.82))*(free?1:.88);
      p.x=p.tx; p.y=p.ty;
      p.r*=1+.106*Math.sin(p.i*2.9+.28);
      p.contact=p.r*(p.spray?.36:.72);
    }
    for(let k=0;k<34;k++){
      for(let i=0;i<points.length;i++){
        const a=points[i];
        for(let j=i+1;j<points.length;j++){
          const b=points[j];
          let dx=b.x-a.x,dy=b.y-a.y;
          if(dx===0&&dy===0){dx=Math.sin(i*3+j);dy=Math.cos(j+i*3)}
          const d=Math.hypot(dx,dy),gap=a.contact+b.contact-d;
          if(gap<=0)continue;
          const pull=gap*.46/d;
          const share=b.r/(a.r+b.r);
          a.x-=dx*pull*share; a.y-=dy*pull*share;
          b.x+=dx*pull*(1-share); b.y+=dy*pull*(1-share);
        }
      }
      for(const p of points){
        p.x+=(p.tx-p.x)*.048; p.y+=(p.ty-p.y)*.048;
        const u=(p.x-500)/(rx-p.r*(p.spray?.36:.76));
        const v=(p.y-cy)/(ry-p.r*(p.spray?.45:.72));
        const scale=Math.max(1,Math.hypot(u,v));
        p.x=500+(p.x-500)/scale;
        p.y=clamp(cy+(p.y-cy)/scale,36+p.r,frame.limit-p.r*.87);
      }
    }
    for(const p of points){
      const u=(p.x-500)/rx, v=(p.y-cy)/ry;
      p.roll+=u*(p.spray?.94:.53)+.26*Math.sin(p.i*7.93);
      p.x+=v*rx*.13;
      p.y+=u*ry*(frame.ceramic?.25:.102);
      // Some of the nearest buds lean toward the viewer.
      if(!p.spray){
        p.r*=1.095-.14*Math.hypot(u,v);
        p.x=500+.98*(p.x-500);
      }
      p.y=clamp(p.y,32+p.r,frame.limit-.82*p.r);
    }
  }

  function support(data,n) {
    const vase=data.vase;
    const def=ceramicFor(vase);
    if(def){
      const h=heights[vase]||Math.min(398,def.mouthY*1.38),y=929-h;
      return {vase,ceramic:true,h,y,cy:y*.55,rx:Math.min(317,176+n*19),
        ry:Math.min(233,y*.39),limit:y+30,mouth:window.vessels3D.items.find(v=>v.id===vase).rx};
    }
    const id=Object.hasOwn(knots,vase)?vase:'ivory';
    const split=id==='ivory'||data.layers?.bow?.hidden;
    const w=clamp(476+n*22,514,718),y=split?83:202;
    return {vase:id,split,w,y,h:split?782:698,cy:split?331:276,rx:w*.43,ry:split?204:196,limit:split?580:497};
  }

  // A flat support is a single photograph. Register the loops and tails
  // separately from the paper so a dark bow on lace can be dyed by itself.
  // All coordinates here refer to the same 220 x 320 front elevation.
  const bowPose={
    ivory:[110,190,1.27],blush:[107,190,1.24],kraft:[110,187,1.35],journal:[108,190,1.5],
    sage:[109,191,1.34],noir:[105,191,1.54],lilac:[105,189,1.33],polka:[106,184,1.42,42],
    periwinkle:[106,188,1.3],'snow-lace':[111,165],
    plisse:[110,196],mist:[110,196,1.07],picnic:[110,194,1.03],ballet:[110,192,1.02],
    denim:[111,191],celestial:[109,192,1.04],lace:[110,191],sunset:[110,190]
  };
  const fabrics=new WeakMap();
  function fabric(img,data){
    const {vase,layers}=data,pose=bowPose[vase];
    if(!pose)return img;
    const originalRibbon=window.petalArt?.ribbons[vase];
    const ribbon=layers?.bow?.color||data.ribbon;
    const paper=layers?.['paper-1']?.color;
    const satin=valid(ribbon)&&ribbon.toLowerCase()!==originalRibbon&&
      (layers?.bow?.color||ribbon.toLowerCase()!=='#af3d48');
    const dyed=valid(paper)&&paper.toLowerCase()!==vessels3D.items.find(item=>item.id===vase)?.color;
    if(!satin&&!dyed)return img;
    const key=[vase,ribbon,paper].join('/');
    const last=fabrics.get(img);
    if(last?.key===key)return last.image;
    const [x,y,scale=1,loopHeight=30]=pose,w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
    const mask=surface(220,320),m=mask.getContext('2d');
    m.translate(x,y);
    if('filter' in m)m.filter='blur(1px)';
    const satinPath=vase==='snow-lace'
      ? 'M-1 -9 L8 -9 C32 -39 52 -56 61 -28 L53 32 L40 22 C75 55 92 99 104 162 L23 162 C28 82 15 40 6 11 L-1 10 Z'
      : originalRibbon
      ? 'M-1 -10 L7 -10 C21 -10 24 -28 46 -26 L57 -18 L55 11 L18 13 C36 32 52 82 61 122 L37 130 C30 92 20 44 4 10 L-1 10 Z'
      : 'M-1 -10 L7 -10 Q25 -'+loopHeight+' 40 -'+loopHeight+' L76 -33 L96 160 L20 160 C34 84 25 50 5 11 L-1 10 Z';
    for(const dir of [1,-1]){
      m.save();m.scale(dir*scale,1);
      m.fill(new Path2D(satinPath));m.restore();
    }
    const canvas=surface(w,h),c=canvas.getContext('2d');
    // Measure the midtones independently on each material. Calibrating
    // both against the whole image loses every fold on a pale ribbon.
    for(const [isBow,color] of [[false,dyed&&paper],[true,satin&&ribbon]]){
      const part=surface(w,h),p=part.getContext('2d');
      p.drawImage(img,0,0);
      p.globalCompositeOperation=isBow?'destination-in':'destination-out';
      p.drawImage(mask,0,0,w,h);
      c.globalCompositeOperation='lighter';
      c.drawImage(color?flowerDye.tint(part,color,true):part,0,0);
    }
    if(!originalRibbon&&dyed){
      // Keep the exposed cut ends on the original photographic papers.
      c.beginPath();c.rect(w*.4,Math.ceil(h*.91),w*.2,h*.09);c.clip();
      c.globalCompositeOperation='copy';c.drawImage(img,0,0);
    }
    fabrics.set(img,{key,image:canvas});
    return canvas;
  }

  // A nearest solid texel anchors fine, bent sprays even after flipping.
  // Sample once per illustration, not once per occurrence.
  const anchors=new WeakMap();
  function attachment(p){
    if(anchors.has(p.image))return anchors.get(p.image);
    const size=80,c=surface(size).getContext('2d',{willReadFrequently:true});
    c.drawImage(p.image,0,0,size,size);
    const mask=c.getImageData(0,0,size,size).data;
    const ty=p.spray?.44:.10;
    let best=Infinity,point=[0,ty];
    for(let i=0;i<size*size;i++){
      if(mask[i*4+3]<64)continue;
      const u=(i%size+.5)/size-.5,v=(Math.floor(i/size)+.5)/size-.5;
      const score=(p.spray?.22:1)*u*u+(v-ty)**2;
      if(score<best){point=[u,v];best=score}
    }
    anchors.set(p.image,point);
    return point;
  }

  function render(ctx,frame,points,materials,data){
    const {vase,split,ceramic,h,y}=frame;
    const {holder,front,bow,greens,diamond}=materials;
    const w=frame.w||holder.width/holder.height*h;
    const layers=[];
    const place=(image,x,y,w,h,rot=0)=>{
      ctx.save();ctx.translate(x,y);ctx.rotate(rot);
      if(w<0)ctx.scale(-1,1);
      ctx.drawImage(image,-Math.abs(w)/2,-h/2,Math.abs(w),h);
      ctx.restore();
    };
    if(ceramic){
      place(holder,500,y+h/2,w,h);
      layers.push([ceramicFor(vase).name,500,y+h*.54,w*.46]);
    }else{
      const paper=split?tint(holder,data.layers?.['paper-1']?.color):fabric(holder,data);
      place(paper,500,y+h/2,w,h);
      layers.push([window.vessels3D.items.find(e=>e.id===vase).name,500,y+h*.48,w*.36]);
    }
    const rim=ceramic?y+ceramicFor(vase).photo[1]*h:y+h*(split?.72:knots[vase]);
    const depth=p=>p.z-(p.leaf?150:0);
    const stems=points.slice().sort((a,b)=>depth(a)-depth(b)||a.i-b.i);
    // Stems converge inside the lip, with the outward ones curving down
    // into the neck. Straight diagonals to every blossom look like spokes.
    function drawStem(x,y,end,width){
      const dx=end-x,dy=rim-y;
      if(dy<0)return;
      const bend=clamp(dx*.32,-dy*.53,dy*.53);
      ctx.save();
      ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.bezierCurveTo(x+bend,y+dy*.06,end-dx*.13,rim-dy*.23,end,rim+5);
      ctx.strokeStyle='#4b5330';ctx.lineWidth=width;ctx.stroke();
      ctx.translate(-width*.19,0);
      ctx.strokeStyle='#96954b';ctx.lineWidth=width*.37;ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    if(ceramic){
      // Stems meet the inside of the vessel, just behind the nearest lip.
      ctx.beginPath();
      ctx.rect(0,0,1000,rim+Math.max(1,frame.mouth*.028));ctx.clip();
    }else{
      // Tuck the stems and leaves inside the folds of the wrapper.
      const tuck=y+h*(split?.32:.04);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1000,0);ctx.lineTo(1000,tuck);
      ctx.lineTo(500+w*.46,tuck);ctx.lineTo(500,y+h*(split?.64:.36));
      ctx.lineTo(500-w*.46,tuck);ctx.lineTo(0,tuck);
      ctx.closePath();ctx.clip();
    }
    for(const p of stems){
      const end=500+clamp(quantize(p.f.slot??(p.x-500)/300,1000),-1,1)*(ceramic?Math.min(frame.mouth*.46,w*.068):11)+Math.sin(p.i*2.4)*5;
      const aspect=p.image.width/p.image.height;
      p.width=p.r*2*Math.min(1,aspect)*p.flip*(1-.16*Math.abs((p.x-500)/frame.rx));
      p.height=p.r*2*Math.min(1,1/aspect);
      // A branch meets the stem near its cut end, not its leafy centre.
      const [u,v]=attachment(p);
      const cs=Math.cos(p.roll),sn=Math.sin(p.roll);
      const ax=p.x+u*p.width*cs-v*p.height*sn;
      const ay=p.y+v*p.height*cs+u*p.width*sn;
      drawStem(ax,ay,end,clamp(p.r*(p.spray?.038:.063),3,8));
    }
    ctx.restore();
    // Follow the inside of the front paper fold so the lowest petals do
    // not reappear under the outer edge of a hand-tied bouquet.
    ctx.save();
    if(split){
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(1000,0);
      for(const [u,v] of [[1,.40],[.94,.40],[.86,.50],[.74,.56],[.50,.63],
        [.26,.56],[.14,.50],[.06,.40],[0,.40]]){
        ctx.lineTo(500+w*(u-.5),y+h*v);
      }
      ctx.closePath();ctx.clip();
    }
    // Small groups of leaves emerge between flower faces, following the
    // curve of the crown. Anchor each branch behind its flower.
    const flowers=points.filter(p=>!p.spray&&!p.leaf);
    if(flowers.length&&!data.finishMap?.fromPhoto){
      const count=clamp(Math.ceil(flowers.length*.47),1,8);
      const accent=flowers.reduce((v,p)=>v+p.f.id.charCodeAt(0),0);
      const branch=(image,baseX,baseY,length,rot)=>{
        const x=baseX+Math.sin(rot)*length*.47;
        const yy=baseY-Math.cos(rot)*length*.47;
        place(image,x,yy,length*.82,length,rot);
      };
      if(flowers.length>2){
        for(let j=0;j<7;j++){
          const a=j*2.4;
          const l=Math.hypot(frame.rx*Math.sin(a),frame.ry*Math.cos(a));
          branch(greens[1],500,frame.cy+.16*frame.ry,l*.84,a);
        }
      }
      if(split&&flowers.length<=3){
        branch(greens[1],501,frame.cy+213,218,.63);
        branch(greens[0],492,frame.cy+196,228,-.64);
      }
      const central=flowers.reduce((a,b)=>Math.abs(a.x-500)-a.y>Math.abs(b.x-500)-b.y?b:a);
      for(let i=0;i<count;i++){
        const dir=(i+accent)%2?1:-1;
        const t=(i+.3)/count;
        const base=flowers.reduce((a,b)=>
          (b.x-a.x)*dir+(b.y-a.y)*(.72-t*1.55)>0?b:a);
        const length=clamp(base.r*1.62,113,202);
        const rot=dir*((ceramic?1.52:1.32)-t*1.02+.31*Math.sin(accent+i*1.7));
        const x=clamp(base.x+Math.sin(rot)*base.r*(ceramic?.73:.51),30+length*.5,970-length*.5);
        const yy=clamp(base.y-Math.cos(rot)*base.r*.76,32+length*.5,ceramic?rim-length*.36:frame.cy+45);
        const leaf=(accent+Math.floor(i*1.2))%3;
        place(greens[leaf===2?3:leaf],x,yy,length*.78*dir,length,rot);
      }
      if(ceramic){
        // Taper foliage down to the gathering point and let one sprig
        // fall across a shoulder of the vessel instead of ending abruptly.
        const baseY=rim-4;
        const length=clamp((rim-central.y)*.98,142,284);
        for(const side of [-1,1]){
          branch(greens[1],500+side*7,baseY,length*(side===1?.77:1.11),side*.68);
          if(flowers.length>=3)branch(greens[(side+accent)%3?0:3],500+side*12,baseY-9,
            length*(1.14+.17*Math.sin(accent+side)),side*1.09);
        }
      }
    }
    if(ceramic&&flowers.length>1){
      const length=clamp(w*.68,121,192);
      const dir=flowers.length%3?1:-1;
      place(greens[2],500+dir*length*.44,rim+length*.17,dir*length*.84,length,-dir*.24);
    }
    for(const p of stems){
      // Ground each flower only where two planes meet. No shadow is
      // painted beyond the silhouette, even on a dark postcard.
      if(!p.spray){
        ctx.save();
        ctx.globalCompositeOperation='source-atop';
        const shade=ctx.createRadialGradient(p.x,p.y+p.r*.06,p.r*.55,p.x,p.y+p.r*.06,p.r*1.10);
        shade.addColorStop(0,'rgba(58,26,36,.39)');
        shade.addColorStop(1,'rgba(58,26,36,0)');
        ctx.fillStyle=shade;
        ctx.fillRect(p.x-p.r*1.2,p.y-p.r*1.2,p.r*2.4,p.r*2.4);
        ctx.restore();
      }
      place(p.image,p.x,p.y,p.width,p.height,p.roll);
      if(p.f.crystals&&diamond) {
        for(let j=0;j<(p.f.crystals===1?3:6);j++){
          const a=p.roll+2.4*j+.3,d=p.r*(.52+.11*Math.sin(j*3.8));
          place(diamond,p.x+d*Math.cos(a),p.y+d*Math.sin(a),p.r*.095,p.r*.095,a);
        }
      }
    }
    ctx.restore();
    if(split){
      place(tint(front,data.layers?.['paper-1']?.color),500,y+h/2,w,h);
      if(!data.layers?.bow?.hidden){
        const b=data.layers?.bow||{},bw=Math.min(309,w*.46*clamp((b.scale||100)/100,.65,1.3));
        const bh=bw*bow.height/bow.width;
        const bx=500+clamp(b.x||0,-90,90),by=y+h*.686+bh*.35-clamp(b.y||0,-15,40);
        place(tint(bow,b.color||data.ribbon),bx,by,bw,bh,-(b.roll||0)*rad);
        layers.push(['缎带',bx,by-bh*.35,bw*.41]);
      }
    }else if(!ceramic)layers.push(['缎带',500,rim,w*.23]);
    return layers;
  }

  // Relight the actual 3D surface only while printing. The dye and spray
  // shaders still set the pigment. Closed buds and gems have no blade UVs.
  // Light ratios and colours are separate from the flowers' permanent dyes.
  // The last two triples set the bounce and the narrow translucent edge
  // in the print, including on plates without a depth buffer.
  const lighting={
    cinder:   {key:[1.21,0xfff4df],rim:[1.65,0xfff2e6],fill:[.62,0xfffaf5],bounce:[0,0,0],edge:[.56,.44,.36]},
    nocturne: {key:[1.03,0xe6eeff],rim:[1.86,0xfff3dc],fill:[.79,0xe5eaff],bounce:[-13,0,19],edge:[.50,.51,.67]},
    solstice: {key:[.97,0xfff2df],rim:[2.32,0xffdf9a],fill:[.81,0xfffdec],bounce:[17,10,-8],edge:[.79,.64,.32]},
    cherie:   {key:[.87,0xffedea],rim:[1.2,0xffebec],fill:[1.06,0xffeff3],bounce:[20,2,9],edge:[.47,.39,.43]}
  };
  const lightFor=id=>Object.hasOwn(lighting,id)?lighting[id]:lighting.cinder;
  function printLight(scene,id){
    const profile=lightFor(id);
    const lights=new Map(),materials=new Map(),originals=new Map();
    scene.traverse(obj=>{
      if(obj.isHemisphereLight||obj.isDirectionalLight){
        lights.set(obj,[obj.intensity,obj.color.clone()]);
        const [power,tint]=obj.isHemisphereLight?profile.fill:obj.castShadow?profile.key:profile.rim;
        obj.intensity*=power;
        obj.color.setHex(tint);
      }
      if(!obj.isMesh||!obj.geometry.attributes.petalUV||!obj.material.isMeshStandardMaterial)return;
      const base=obj.material;
      if(!materials.has(base)){
        const material=base.clone();
        material.customProgramCacheKey=()=>base.customProgramCacheKey()+'-petal-print';
        material.onBeforeCompile=(shader,renderer)=>{
          base.onBeforeCompile(shader,renderer);
          shader.vertexShader='attribute vec2 petalUV; varying vec2 blade; varying float sky;\n'+
            shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n blade=petalUV; sky=dot(normalize((modelViewMatrix*vec4(position,0.)).xy+vec2(.001)),vec2(.62,.78));');
          shader.fragmentShader='varying vec2 blade; varying float sky;\n'+
            shader.fragmentShader.replace('#include <opaque_fragment>',`
              // Pigment transmits at the thin tips and curled sides. Light
              // the folds in view space, so turning a bloom changes the rim.
              float tip=smoothstep(.08,.96,blade.y);
              float border=min(min(blade.x,1.-blade.x),1.-blade.y);
              float thin=exp2(-border*19.)*smoothstep(.02,.34,blade.y);
              float graze=pow(1.-clamp(normal.z,0.,1.),2.);
              float sideLight=smoothstep(-.65,.94,dot(normal.xy,vec2(.67,.74)));
              float petalLight=(.32+sideLight)*(.12*tip+.26*thin+.19*graze*tip) + .19*tip*smoothstep(.1,1.,sky);
              // Subtle silk grain runs along the petal. Fade it out below
              // a pixel, especially on distant clusters of small flowers.
              float phase=blade.x*142.+3.*sin(13.*blade.x+4.*blade.y);
              float silk=(sin(phase)+.56*sin(phase*1.69))*(1.-smoothstep(.7,2.6,fwidth(phase)));
              vec3 pigment=sqrt(max(diffuseColor.rgb,vec3(0.)));
              outgoingLight*=.84+.24*tip+.083*silk*tip;
              outgoingLight+=pigment*vec3(1.,.84,.76)*petalLight;
              // A soft shoulder keeps bright folds visible on pale petals.
              vec3 high=max(outgoingLight-.72,vec3(0.));
              outgoingLight-=high*high/(high+.28);
              #include <opaque_fragment>`);
        };
        materials.set(base,material);
      }
      originals.set(obj,base);
      obj.material=materials.get(base);
    });
    return ()=>{
      for(const [obj,base] of originals)obj.material=base;
      for(const [obj,[intensity,color]] of lights){
        obj.intensity=intensity;
        obj.color.copy(color);
      }
      for(const material of materials.values())material.dispose();
    };
  }

  // A small, alpha-weighted light map gives both photos and 3D prints a
  // soft reflected light inside the silhouette. Do not paint any new alpha,
  // even between fine stems or over the ground shadow.
  function print(ctx,size,id){
    const {bounce,edge}=lightFor(id);
    const sheet=ctx.getImageData(0,0,size,size),ink=sheet.data;
    const small=surface(Math.ceil(size/16)),soft=surface(size);
    const down=small.getContext('2d'),up=soft.getContext('2d',{willReadFrequently:true});
    down.imageSmoothingQuality='high';
    down.drawImage(ctx.canvas,0,0,small.width,small.height);
    up.drawImage(small,0,0,size,size);
    const light=up.getImageData(0,0,size,size).data;
    small.width=soft.width=0;
    let seed=701;
    const stride=size*4;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4;
      // Anchor the fine grain in the paper, independent of edge rounding.
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      if(!ink[i+3])continue;
      const r=ink[i],g=ink[i+1],b=ink[i+2];
      const lum=.27*r+.6*g+.13*b;
      const local=.27*light[i]+.6*light[i+1]+.13*light[i+2];
      const relief=clamp((lum-local)/64,-1,1);
      const a=light[i+3]/255;
      const dx=x<6||x>=size-6?0:light[i-24+3]-light[i+24+3];
      const dy=y<6||y>=size-6?0:light[i+6*stride+3]-light[i-6*stride+3];
      const rim=clamp((.66*dx+.75*dy)/200,0,1)*(1-a);
      const scatter=rim*(.25+.75*lum/255);
      const gain=.105*relief*a+.065*(lum/255-.5);
      const texture=(seed/4294967296-.5)*6;
      // Taper positive exposure toward white, keeping satin highlights.
      const headroom=1-Math.max(r,g,b)/255;
      const exposure=1+(gain>0?gain*Math.min(1,headroom*4):gain);
      // Restrict the bounce to midtones. Ink blacks and white petal
      // highlights should stay neutral, even under the cooler light.
      const mid=lum/255,reflected=mid*(1-mid)*3.6*(.58+.42*(1-y/size));
      ink[i]=r*exposure+scatter*(255-r)*edge[0]+bounce[0]*reflected+texture;
      ink[i+1]=g*exposure+scatter*(250-g)*edge[1]+bounce[1]*reflected+texture;
      ink[i+2]=b*exposure+scatter*(242-b)*edge[2]+bounce[2]*reflected+texture;
    }
    ctx.putImageData(sheet,0,0);
  }

  // A low arrangement may need to clear the front fold. Move the entire
  // crown as one object so no pair of blooms swaps height or depth.
  function bind(data){
    let top=Infinity,bottom=-Infinity;
    for(const f of data.stems){
      const r=flora3D.items.find(m=>m.id===f.id).r*(f.size||1);
      top=Math.min(top,f.y-r);
      bottom=Math.max(bottom,f.y+r);
    }
    const scale=Math.min(1,455/Math.max(1,bottom-top));
    const shift=Math.min(0,485-bottom*scale);
    return {...data,vase:'ivory',layers:{},vaseDye:undefined,
      stems:data.stems.map(f=>({...f,x:450+(f.x-450)*scale,y:f.y*scale+shift,
        z:(f.z||0)*scale,size:(f.size||1)*scale}))};
  }
  let readerView;
  async function studioPrint(canvas,data,convert,out,printModel){
    const state=convert?bind(data):data;
    const model=data.finishMap.view==='model';
    if(model&&!printModel){
      // Rebuild a shared, built-in arrangement without requiring an open editor.
      try{
        readerView??=createSpatial(surface(1),()=>{},true);
        readerView.load(data);
        printModel=readerView.printModel;
      }catch{readerView=null}
    }
    if(model&&printModel)printModel(canvas,convert?state:null,scene=>printLight(scene,data.finishLight));
    else{
      // The front-view photo layer already handles yaw, tilt, depth sorting,
      // individual stalk sockets and transparency, including on non-WebGL devices.
      paintPhotoStage(canvas,state);
      await photoReady();
      if(!paintPhotoStage(canvas,state))throw Error('Missing botanical asset');
    }
    if(convert)out.vase=state.vase;
    const points=project({...state,finishMap:null});
    out.finishMap={fromPhoto:true,models:structuredClone(data.stems),
      blooms:points.map(p=>[p.f.id,p.x,p.y,p.r,p.label,p.f.sprite]),
      wrap:convert?[['花纸',500,578,145],['缎带',500,710,110]]:data.finishMap.wrap||[]};
    print(canvas.getContext('2d'),canvas.width,data.finishLight);
    return canvas.toDataURL('image/png');
  }

  window.localWrap=async(data,sourceCanvas,out={},mode='wrap',printModel)=>{
    if(!data?.stems?.length)throw Error('Add a stem first');
    // A ceramic arrangement may still have hidden paper or ribbon settings
    // from earlier edits. Give its new ivory binding a fresh, visible bow.
    const convert=mode==='wrap'&&!!ceramicFor(data.vase);
    const styling=convert?{...data,vase:'ivory',layers:{}}:data;
    const size=1536;
    const canvas=surface(size),ctx=canvas.getContext('2d',{willReadFrequently:true}),scale=size/1000;
    if(data.finishMap?.view)return studioPrint(canvas,data,convert,out,printModel);
    // The editor for the cover plates provides its own transparent rendering.
    if(sourceCanvas&&data.finishMap?.fromPhoto&&!convert){
      ctx.drawImage(sourceCanvas,0,0,size,size);
      out.finishMap=structuredClone(data.finishMap);
      print(ctx,size,data.finishLight);
      return canvas.toDataURL('image/png');
    }
    // Legacy postcards have projected cutouts only. Keep their original layout.
    ctx.scale(scale,scale);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const points=project(data),frame=support(styling,points.length);
    if(data.finishMap?.fromPhoto){
      // A fitted album plate has no live model. Fit its projected cutouts
      // together above the new paper, retaining asymmetry and empty space.
      const top=Math.min(...points.map(p=>p.y-p.r));
      const bottom=Math.max(...points.map(p=>p.y+p.r));
      const width=Math.max(...points.map(p=>Math.abs(p.x-500)+p.r));
      const fit=Math.min(1,480/width,(frame.limit-65)/Math.max(1,bottom-top));
      for(const p of points){
        p.x=500+(p.x-500)*fit;
        p.y=frame.limit-30+(p.y-bottom)*fit;
        p.r*=fit;
      }
    }else gather(points,frame);
    const cache=new Map();
    const load=path=>{
      if(!cache.has(path)){
        const img=new Image();
        const id=path.split('/')[1];
        img.src=window.studio?.lookup(id)?.src||'assets/'+path+'.webp';
        cache.set(path,img.decode().then(()=>img));
      }
      return cache.get(path);
    };
    const materials={};
    await Promise.all([
      ...points.map(async p=>{
        const base=()=>load('heads/'+p.f.id);
        const image=p.sprite&&/^[a-z0-9-]+$/.test(p.sprite)?
          await load('specimens/'+p.sprite).catch(base):await base();
        const dyed=tint(image,p.f.dye);
        p.image=window.petalArt?.image(dyed,p.f)??dyed;
      }),
      load(frame.split?'bindings/sample-0':'supports/'+frame.vase).then(i=>materials.holder=frame.ceramic?flowerDye.vesselImage(i,data.vaseDye):i),
      frame.split&&load('bindings/sample-0-front').then(i=>materials.front=i),
      frame.split&&load('bindings/sample-0-bow').then(i=>materials.bow=i),
      points.some(p=>p.f.crystals)&&load('bindings/diamond').then(i=>materials.diamond=i),
      Promise.all([load('heads/eucalyptus'),load('specimens/ruscus'),load('specimens/smilax'),load('heads/olive')]).then(i=>materials.greens=i)
    ]);
    const wrap=render(ctx,frame,points,materials,styling);
    print(ctx,size,data.finishLight);
    if(convert)out.vase=frame.vase;
    out.finishMap={fromPhoto:true,models:structuredClone(data.stems),wrap,
      blooms:points.map(p=>[p.f.id,p.x,p.y,p.r,p.label,p.sprite])};
    return canvas.toDataURL('image/png');
  };
  window.localWrap.project=project;
  window.localWrap.fabric=fabric;
})();
