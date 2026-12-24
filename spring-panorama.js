// Two 360° rooms connected by a walk through the arch in the shop.
// Each half panorama spans 1440 × 480 illustration units.
window.createShopPanorama = function createShopPanorama(canvas) {
  'use strict';
  const radius = 1440 / Math.PI;
  // A partial perspective projection keeps the shop's straight verticals
  // without stretching flowers too much at the edges of a wide screen.
  const lens = .6 / radius;
  const vertical = y => 300*Math.tan((y-240)/300);
  const span = vertical(480)*2;
  const baseScale=(w,h)=>Math.max(h/span,w/1470);
  let width, height, scale, centre, position, renderer, images, inside, crossing;
  // Aperture on the near wall in gallery.webp's original coordinates. Its
  // left edge follows the hydrangea, pot, table top and curved table leg.
  const opening = new Path2D('M368 329 L368 235 Q369 173 463 166 Q554 165 559 227 L559 242 L568 246 L568 515 L572 542 L429 542 Q425 512 431 488 L437 466 Q451 453 427 448 L382 448 L389 415 L378 404 L400 401 L406 385 L418 379 L424 366 L417 346 L396 342 L388 348 L379 339 Z');
  // The opposite arch frames the florist's worktable. Pack both openings
  // in separate colour channels, each a third of its source panorama.
  const returnArch = new Path2D('M948 529 L948 259 L954 247 Q954 231 961 209 L1185 209 L1190 241 L1184 249 L1191 260 L1191 408 L1174 426 L1191 420 L1191 529 Z');
  function portal(){
    const mask=document.createElement('canvas');
    mask.width=mask.height=724;
    const c=mask.getContext('2d');
    c.fillStyle='#f00';c.fill(opening);
    c.globalCompositeOperation='lighter';
    c.translate(-724,0);
    c.fillStyle='#0f0';c.fill(returnArch);
    return mask;
  }
  function project(x, y, w, h) {
    const offset = ((x - position) % 2880 + 4320) % 2880 - 1440;
    const a = offset * lens;
    if (Math.abs(a) > 1.53) return null;
    const size = scale / Math.cos(a);
    const left=width/2 + Math.tan(a)*scale/lens;
    const top=centre + vertical(y-h/2)*size;
    return {left,top,width:w*size/Math.cos(a),height:centre+vertical(y+h/2)*size-top};
  }

  function accelerated(gl) {
    const pipeline = gl.createProgram();
    function shader(type, source) {
      const stage = gl.createShader(type);
      gl.shaderSource(stage, '#version 300 es\n' + source);
      gl.compileShader(stage);
      if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(stage));
      gl.attachShader(pipeline, stage);
      gl.deleteShader(stage);
    }
    shader(gl.VERTEX_SHADER, `
      void main() {
        vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
        gl_Position = vec4(2.0*p-1.0, 0., 1.);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform sampler2D front, back, garden, arch, opening;
      uniform vec4 view;
      uniform vec4 walk;
      uniform bool inside;
      uniform float lens;
      out vec4 pixel;
      vec2 cylinder(vec2 p, float yaw) {
        float ray = p.x * lens;
        float x = mod(yaw + atan(ray) / lens, 2880.0) / 1440.0;
        float y = 0.5 + atan(p.y / (300.0 * sqrt(1.0+ray*ray))) * 300.0/480.0;
        return vec2(x,y);
      }
      vec4 boutique(vec2 tex) {
        return tex.x<1.0 ? texture(front,tex) : texture(back,tex-vec2(1,0));
      }
      vec4 flowers(vec2 tex) {
        return tex.x<1.0 ? texture(garden,tex) : texture(arch,tex-vec2(1,0));
      }
      void main() {
        vec2 p = vec2(gl_FragCoord.x-view.x,view.y-gl_FragCoord.y) / view.z;
        if(walk.x<=0.) {
          vec2 uv=cylinder(p,view.w);
          pixel=inside ? flowers(uv) : boutique(uv);
          return;
        }
        // Camera moves from z=0, through a masked wall at z=1, to z=1.8.
        // Intersect a view ray with the end wall or the two nearer flower
        // benches. Near flowers travel past the eye faster than the far door.
        float z=walk.x;
        float remaining=1.8-z;
        float t=min(2.45+remaining, 940./max(abs(p.x),1.));
        float ratio=t/max(t-remaining, .45*t);
        vec2 farPoint=p*ratio+walk.zw*.48;
        // Keep the full barrel vault and floor in view at the threshold.
        farPoint.y/=1.+(ratio-1.)*abs(p.y)/309.;
        vec2 farUV=cylinder(farPoint,walk.y);
        vec4 beyond=inside ? boutique(farUV) : flowers(farUV);
        if(z>=1.) { pixel=beyond; return; }
        vec2 wall=cylinder(p*(1.-z)+walk.zw,view.w);
        vec4 room=inside ? flowers(wall) : boutique(wall);
        vec4 mask=texture(opening,wall*vec2(3,1)-vec2(inside?4.:0.,0.));
        float aperture=inside ? mask.g : mask.r;
        pixel=mix(room,beyond,aperture*smoothstep(.01,.23,z));
      }`);
    gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pipeline));
    gl.useProgram(pipeline);
    gl.uniform1f(gl.getUniformLocation(pipeline,'lens'), lens);
    const view = gl.getUniformLocation(pipeline,'view');
    const walk=gl.getUniformLocation(pipeline,'walk'),room=gl.getUniformLocation(pipeline,'inside');
    ['front','back','garden','arch','opening'].forEach((name,i)=>{
      gl.uniform1i(gl.getUniformLocation(pipeline,name),i);
      gl.activeTexture(gl.TEXTURE0+i);
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    });
    return {
      upload(list,first=0) {
        list.forEach((art,i)=>{
          gl.activeTexture(gl.TEXTURE0+first+i);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
        });
      },
      paint(){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform4f(view,canvas.width/2,(height-centre)*canvas.height/height,scale*canvas.height/height,position);
        gl.uniform1i(room,inside?1:0);
        gl.uniform4f(walk,crossing?.z||0,crossing?.yaw||0,crossing?.x||0,crossing?.y||0);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
    };
  }

  // Same projection in narrow vertical slices for devices without WebGL.
  function software(){
    const ctx = canvas.getContext('2d',{alpha:false});
    const slices=[];
    function stretch(image){
      const sheet=document.createElement('canvas');
      sheet.width=image.width;sheet.height=Math.round(image.height*span/480);
      const c=sheet.getContext('2d',{alpha:false});
      const row=y=>image.height*(.5+300/480*Math.atan((y/sheet.height-.5)*span/300));
      for(let y=0;y<sheet.height;y++){
        const sy=row(y);
        c.drawImage(image,0,sy,image.width,row(y+1)-sy,0,y,sheet.width,1);
      }
      return sheet;
    }
    function layer(at,first,magnify=1){
      const density = canvas.width/width;
      const factor=scale*magnify;
      const strip = Math.ceil(canvas.width/1280);
      for (let x=0; x<canvas.width; x+=strip) {
        const ray = (x+strip/2-canvas.width/2)*lens/(density*factor);
        const u = ((at + Math.atan(ray)/lens)%2880+2880)%2880;
        const image = slices[first+Math.floor(u/1440)];
        const h = span*Math.max(scale,factor)*density*Math.hypot(1,ray);
        const w = strip*image.width/(1440*factor*density*(1+ray*ray));
        const sx = Math.min(image.width-w,Math.max(0,(u%1440)*image.width/1440-w/2));
        ctx.drawImage(image,sx,0,w,image.height,x,centre*density-h/2,strip,h);
      }
    }
    return {upload(list,first=0){
      list.forEach((img,i)=>{if(first+i<4)slices[first+i]=stretch(img)});
    },paint(){
      if(!crossing)return layer(position,inside?2:0);
      const {z,yaw,x,y}=crossing;
      const beyond=inside?0:2;
      // Keep the floor and glass ceiling in frame while the side benches
      // move past, including on devices with WebGL turned off.
      const approach=1/(1+(1.8-z)/2.45);
      if(z>=1)return layer(yaw,beyond,approach);
      const mag=1/(1-z);
      layer(position,inside?2:0,mag);
      const ratio=scale*mag*canvas.width/width;
      ctx.save();
      const local=position%1440;
      ctx.setTransform(ratio*480/724,0,0,ratio*480/724,canvas.width/2-(local+x)*ratio,canvas.height/2-(240+y)*ratio);
      ctx.clip(inside?returnArch:opening);ctx.resetTransform();
      ctx.globalAlpha=Math.min(1,z/.23);
      layer(yaw,beyond,approach);
      ctx.restore();
    }};
  }
  function initialize(){
    const gl = canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    if(gl && gl.getParameter(gl.MAX_TEXTURE_SIZE)>=3600){
      try {return accelerated(gl)} catch(error){console.warn('Panorama',error)}
    }
    if(gl){
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas=replacement;
    }
    return software();
  }
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer=initialize();
    renderer.upload(images);
    renderer.paint();
  });
  return {
    project,baseScale,lens,vertical,halfSpan:span/2,
    setImages(list){
      images=[...list,...(images?.slice(2)||[])];
      renderer ||= initialize();
      renderer.upload(list);
    },
    setGlasshouse(list){
      const extra=[...list,portal()];
      images[2]=extra[0];images[3]=extra[1];images[4]=extra[2];
      renderer.upload(extra,2);
    },
    paint(x,w,h,zoom=1,glass=false,shift=0,walk=null){
      position=(x%2880+2880)%2880;
      width=w; height=h;
      inside=glass;crossing=walk;
      centre=h*.5+shift;
      scale=baseScale(w,h)*zoom;
      const density=Math.min(devicePixelRatio||1,2,3200/w,2000/h);
      if(canvas.width!==Math.round(w*density)||canvas.height!==Math.round(h*density)){
        canvas.width=Math.round(w*density); canvas.height=Math.round(h*density);
      }
      renderer?.paint();
      return scale;
    }
  };
};

// Composite real collection plates once, before projection. Positions are in
// the coordinates of the empty plinths and the easel painted into gallery.webp.
window.paintShopDisplay = async function paintShopDisplay(works, plinths, shown) {
  'use strict';
  async function load(src) {
    const image = new Image();
    image.src=src;
    await image.decode();
    return image;
  }
  const posters=[13,4,34,29];
  const numbers=[...plinths.map(p=>p.id),...posters];
  // shown(id) returns the arrangement currently on that plinth; default is the anthology print.
  const pick=id=>(shown&&shown(id))||works.find(w=>w.id==='anna-'+id);
  const [gallery,workroom,holder,...prints]=await Promise.all([
    ...['gallery','workroom','brass'].map(file=>load('assets/spring/'+file+'.webp')),
    ...numbers.map(id=>load(editions.photo(pick(id))))
  ]);
  const photo=id=>prints[numbers.indexOf(id)];
  const art=document.createElement('canvas');
  art.width=3600;art.height=1200;
  const ctx=art.getContext('2d',{alpha:false});
  ctx.scale(2.5,2.5);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(gallery,0,0,1440,480);

  function place(image,x,base,width,offset=.5){
    const h=width*image.height/image.width;
    // Give the transparent prints the same warm side light as the window.
    const lit=document.createElement('canvas');
    lit.width=Math.round(width*3);lit.height=Math.round(h*3);
    const c=lit.getContext('2d');
    c.imageSmoothingQuality='high';
    c.drawImage(image,0,0,lit.width,lit.height);
    c.globalCompositeOperation='source-atop';
    const light=c.createLinearGradient(0,lit.height,lit.width,0);
    light.addColorStop(0,'#2f200b42');
    light.addColorStop(.5,'#7b46151d');
    light.addColorStop(1,'#ffc0712b');
    c.fillStyle=light;c.fillRect(0,0,lit.width,lit.height);
    ctx.save();
    ctx.shadowColor='rgba(42,19,5,.36)';
    ctx.shadowBlur=11;
    ctx.shadowOffsetX=-5;
    ctx.shadowOffsetY=5;
    ctx.drawImage(lit,x-offset*width,base-h,width,h);
    ctx.restore();
  }
  for(const {id,x,y,width,foot=.5,drop=0,cup=0} of plinths){
    const img=photo(id);
    ctx.save();
    ctx.translate(x-3,y);
    ctx.scale(1,.15);
    const shade=ctx.createRadialGradient(0,0,0,0,0,32);
    shade.addColorStop(0,'#321900cf');shade.addColorStop(1,'#32190000');
    ctx.fillStyle=shade;ctx.fillRect(-32,-32,64,64);
    ctx.restore();
    place(img,x,y+drop,width,foot);
    if(cup)place(holder,x,y+.106*cup,cup);
  }

  // The ink sits on the easel's original warm paper. Keep an unprinted
  // copy so language changes never stamp ink on top of the previous title.
  const poster=document.createElement('canvas');
  poster.width=570;poster.height=900;
  const ink=poster.getContext('2d');
  ink.textAlign='center';
  const serif=getComputedStyle(document.documentElement).getPropertyValue('--serif').trim();
  await document.fonts.ready;
  return function print(){
    ink.clearRect(0,0,570,900);
    ink.strokeStyle='#866339';
    ink.lineWidth=2;
    ink.strokeRect(16,16,538,868);
    ink.fillStyle='#394631';
    ink.font='italic 600 46px '+serif;
    ink.fillText('fleura.',285,77);
    if(fleuraLocale.english){
      ink.font='500 94px '+serif;
      ink.fillText('Spring',285,166);
      ink.font='italic 500 92px '+serif;
      ink.fillText('Anthology',285,248);
    }else{
      ink.font='500 92px '+serif;
      ink.fillText('华 枝 春 满',285,190,493);
    }
    ink.fillRect(69,277,432,2);
    posters.forEach((id,i)=>{
      const img=photo(id),s=Math.min(202/img.width,235/img.height);
      const x=i%2?404:166,y=i<2?413:660;
      ink.drawImage(img,x-img.width*s/2,y-img.height*s/2,img.width*s,img.height*s);
    });
    ink.font='500 30px DM, sans-serif';
    ink.fillText(fleuraLocale.english?works.length+' ARRANGEMENTS':works.length+' 件花作',285,848);
    ctx.drawImage(gallery,868*gallery.width/1440,125*gallery.height/480,115*gallery.width/1440,179*gallery.height/480,868,125,115,179);
    ctx.drawImage(poster,869,125,113,179);
    return [art,workroom];
  };
};
