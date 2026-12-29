// One curved mesh per petal. Coordinates are in CSS pixels with the eye on +Z.
(() => {
  const PI = Math.PI, TAU = PI * 2, {cos,sin,abs,pow} = Math;
  const sat = x => Math.min(1,Math.max(0,x));
  const ease = x => (x=sat(x), x*x*(3-2*x));
  const mix = (a,b,t) => a+(b-a)*t;
  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec2 uv;
    layout(location=1) in vec4 point;
    layout(location=2) in vec4 turn;
    layout(location=3) in vec4 color;
    layout(location=4) in vec2 detail;
    uniform vec2 screen;
    out vec2 p;
    out vec3 viewPos;
    out vec3 bladeNormal;
    out vec4 tint;
    out vec2 fx;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 orient(vec3 v){
      v.xz=rot(turn.y)*v.xz;
      v.yz=rot(turn.x)*v.yz;
      v.xy=rot(turn.z)*v.xy;
      return v;
    }
    void main(){
      p=uv; tint=color; fx=detail;
      float f=detail.y;
      // Cup the blade across the midrib. The lip curls back towards the light.
      vec3 v=vec3(p.x*turn.w, p.y, .22*p.x*p.x-.115*p.y*p.y
        + .09*p.x*p.y*sin(f) + .032*cos(p.x*5.+f)*p.y);
      bladeNormal=vec3(0.,0.,1.);
      if(f>34.){
        // The opening poppy has paper-thin fluted blades and a shallow seed cup.
        float lip=smoothstep(-.7,.94,p.y);
        float fold=atan(p.x,1.5+p.y);
        float wave=.14*sin(9.*fold+f)+.064*cos(18.*fold-f)+.056*sin(f+p.y*4.);
        v.z+=lip*wave;
        // Smooth tangent normals keep the close-up highlights off the mesh seams.
        vec2 slope=vec2(.44*p.x-.16*sin(p.x*5.+f)*p.y,-.23*p.y+.032*cos(p.x*5.+f))+.09*p.yx*sin(f);
        vec2 axis=vec2(1.5+p.y,-p.x);
        slope+=lip*(1.26*cos(9.*fold+f)-1.152*sin(18.*fold-f))*axis/dot(axis,axis);
        float u=clamp((p.y+.7)/1.64,0.,1.);
        slope.y+=.224*lip*cos(f+p.y*4.)+6.*u*(1.-u)*wave/1.64;
        bladeNormal=orient(vec3(-slope.x/turn.w,-slope.y,1.));
        if(f>68.)v.z=.09*(1.-dot(p,p));
      }
      viewPos=orient(v)*point.w;
      float scale=1./max(.12,1.-(viewPos.z+point.z)/max(screen.x,screen.y));
      vec2 outPos=point.xy+viewPos.xy*scale;
      gl_Position=vec4((outPos/screen*2.-1.)*vec2(1,-1),0.,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec2 p;
    in vec3 viewPos;
    in vec3 bladeNormal;
    in vec4 tint;
    in vec2 fx;
    out vec4 outColor;
    // Two irregular ranks of golden anthers on fine, dark filaments.
    vec4 stamens(vec2 q){
      float r=length(q), a=atan(q.y,q.x);
      float aa=max(.007,fwidth(r)*.64);
      vec3 c=vec3(.11,.022,.045);
      float alpha=1.-smoothstep(.43,.84,r);
      for(int i=0;i<2;i++){
        float row=float(i), k=(a+.24*row)*(33.-8.*row)/6.2831853;
        float idx=floor(k+.5);
        float id=mod(idx,33.-8.*row);
        float phase=3.2*sin(id*2.24+row)+id*8.24;
        float along=.88-.207*row+.077*sin(phase);
        float across=(k-idx+.14*sin(phase+r*3.))*(.19+.06*row)*r;
        float thread=(1.-smoothstep(.008,.009+aa,abs(across)))*step(r,along);
        c=mix(c,vec3(.93,.43,.08)*(.43+.51*r),thread);
        float head=length(vec2(across*1.45,r-along));
        float pollen=1.-smoothstep(.058-aa,.061+aa,head);
        vec3 gold=mix(vec3(1.,.85,.37),vec3(.74,.30,.04),smoothstep(-.05,.049,r-along));
        c=mix(c,gold*(.91+.16*cos(phase)),pollen);
        alpha=max(alpha,max(thread,pollen));
      }
      float rib=cos(12.*a+.2*sin(5.*a)+1.1*r);
      float cap=1.-smoothstep(.32-aa,.32+aa,r-.023*rib);
      vec3 seed=vec3(.29,.28,.084)*(1.+.22*rib-.93*q.y-.76*q.x);
      seed+=vec3(.69,.48,.14)*smoothstep(.35,1.,rib)*smoothstep(.06,.30,r);
      return vec4(mix(c,seed,cap),alpha);
    }
    void main(){
      float seed=fx.y;
      if(seed>68.){
        outColor=stamens(p);
        outColor.a*=tint.a;
        return;
      }
      vec2 xy=vec2(p.x/(1.+.18*p.y+.03*sin(seed+p.y*4.)),p.y);
      float a=atan(xy.x,xy.y);
      float r=length(xy)+.023*sin(3.*a+seed)+.015*cos(7.*a+seed)+.007*sin(10.*a);
      r+=.055*exp(-25.*a*a);
      float pleat=atan(p.x,p.y+1.52);
      float lip=smoothstep(-.67,.64,p.y);
      if(seed>34.){
        r+=lip*(.041*sin(6.*a-seed)+.023*cos(13.*a+seed)+.015*sin(23.*a-seed)
          +.007*sin(39.*a+2.*seed)+.004*sin(66.*a+seed));
      }
      float blur=fx.x+clamp(fwidth(r)*.55,.002,.2);
      float alpha=1.-smoothstep(.964-blur, .964+blur,r);
      vec3 n=normalize(seed>34.?bladeNormal:cross(dFdx(viewPos),dFdy(viewPos)));
      if(n.z<0.)n=-n;
      float diffuse=dot(n,vec3(-.50,-.55,.67));
      float lighting=.73+.26*diffuse+.12*p.y-.11*p.x+.062*sin(p.x*5.+seed);
      float veins=sin(85.*atan(p.x,p.y+1.45)+3.*sin(a+seed)+p.y);
      vec3 c=tint.rgb*(lighting+.018*veins);
      c*=mix(vec3(.56,.33,.5),vec3(1.),smoothstep(-1.,.23,p.y+.22*abs(p.x)));
      // Light travels further through the thinning margin than through the base.
      float thin=smoothstep(.53,1.,r)*smoothstep(-.94,.36,p.y);
      float grazing=pow(1.-clamp(n.z,0.,1.),2.);
      float key=.54+.46*diffuse;
      c+=vec3(.34,.065,.048)*(thin*(.45+key)+grazing*.37);
      c+=vec3(1.,.56,.36)*(.069*pow(max(0.,diffuse),8.)+
         (.17+.46*key)*smoothstep(.874,.973,r)*(.23+.77*thin)*(1.-smoothstep(.04,.23,blur)));
      if(seed>34.){
        float crease=sin(38.*pleat+seed+.74*sin(12.*pleat-p.y*3.));
        float fibre=sin(197.*pleat+seed+1.2*crease);
        c+=vec3(.11,.042,.024)*lip*(crease+.26*fibre+.64*sin(17.*pleat-seed));
        c=mix(vec3(.14,.018,.056),c,smoothstep(-.83,-.38,p.y+.53*p.x*p.x+.05*crease));
      }
      if(alpha<.006)discard;
      outColor=vec4(c,alpha*tint.a);
    }`;

  // Geometry comes straight from each flower in the arrangement. Keep the
  // opening shader separate so the poppy folds on its own timeline.
  const surfaceVertex=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 pos;
    layout(location=1) in vec4 point;
    layout(location=2) in vec4 turn;
    layout(location=3) in vec4 color;
    layout(location=4) in vec2 detail;
    layout(location=5) in vec3 normal;
    layout(location=6) in vec3 pigment;
    uniform vec2 screen;
    out vec4 shade;
    out vec3 face;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec3 rotate(vec3 v){
      v.y=-v.y;
      v.xz=rot(turn.y)*v.xz;
      v.yz=rot(turn.x)*v.yz;
      v.xy=rot(turn.z)*v.xy;
      return v;
    }
    void main(){
      vec3 v=pos;
      v.x*=abs(turn.w);
      float curl=.059*sin(detail.y+turn.z*1.8);
      v.z+=curl*v.y*v.y;
      face=rotate(vec3(normal.x/abs(turn.w),normal.y-2.*curl*v.y*normal.z,normal.z));
      v=rotate(v)*point.w;
      float depth=(point.z+v.z)/max(screen.x,screen.y);
      vec2 pixel=point.xy+v.xy/max(.12,1.-depth);
      gl_Position=vec4((pixel/screen*2.-1.)*vec2(1,-1),clamp(-depth,-.99,.99),1.);
      vec3 rgb=1.055*pow(max(pigment,vec3(0)),vec3(1./2.4))-.055;
      shade=vec4(rgb*(.976+.054*cos(detail.y)),color.a);
    }`;
  const surfaceFragment=`#version 300 es
    precision highp float;
    in vec4 shade;
    in vec3 face;
    out vec4 outColor;
    void main(){
      vec3 n=normalize(face);
      if(n.z<0.)n=-n;
      float d=dot(n,vec3(-.46,-.55,.698));
      float light=.78+.23*max(0.,d)+.072*d;
      float edge=pow(1.-clamp(n.z,0.,1.),2.)*(.17+.28*max(0.,d));
      vec3 warm=vec3(1.,.89,.78)*.062*pow(max(0.,d),12.)+mix(vec3(1.,.68,.49),shade.rgb,.46)*edge;
      outColor=vec4(shade.rgb*light+warm,shade.a);
    }`;

  function program(gl,vs,fs) {
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return {p,screen:gl.getUniformLocation(p,'screen')};
  }

  // A quarter-resolution foreground pass softens only the nearest silhouettes.
  function lensLayer(gl){
    const {p}=program(gl,`#version 300 es
      out vec2 uv;
      void main(){
        uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
        gl_Position=vec4(uv*2.-1.,0.,1.);
      }`,`#version 300 es
      precision highp float;
      in vec2 uv;
      uniform sampler2D frame;
      out vec4 outColor;
      void main(){
        vec2 dx=vec2(.79,.39)/vec2(textureSize(frame,0));
        vec2 dy=vec2(-.39,.79)/vec2(textureSize(frame,0));
        outColor=.25*texture(frame,uv)+.125*(texture(frame,uv+dx)+texture(frame,uv-dx)+texture(frame,uv+dy)+texture(frame,uv-dy))
          +.0625*(texture(frame,uv+dx+dy)+texture(frame,uv-dx-dy)+texture(frame,uv+dy-dx)+texture(frame,uv-dy+dx));
      }`);
    const fb=gl.createFramebuffer(),tex=gl.createTexture(),z=gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
    let w=0,h=0;
    return {
      begin(width,height){
        gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
        if(w!==width||h!==height){
          w=width;h=height;
          gl.bindTexture(gl.TEXTURE_2D,tex);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
          gl.bindRenderbuffer(gl.RENDERBUFFER,z);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z);
        }
        gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      },
      finish(){
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.disable(gl.DEPTH_TEST);gl.useProgram(p);gl.bindVertexArray(null);
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
    };
  }

  // Three sRGB samples per specimen, measured in the opaque petals outside
  // the flower centre (14th, 52nd and 90th luminance percentiles). Keeping
  // the samples here avoids downloading a second image set during a swipe.
  const tints={
    smilax:'6b7c1f7e8e2b99a750', plume:'c6c0b2d9d4cbece9e3', ruscus:'3f4f104f5f2175804f',
    'protea':'9f4942c57a71e3bdb6', 'pink-anthurium':'b95c56cd7a77e5a9a5',
    'pink-cymbidium':'b8655cd39791eabcb8', 'striped-phalaenopsis':'c26774d394a0e1b1bb',
    'rose-cymbidium':'a5303acb5864e1868e', 'ivory-cymbidium':'c2a688d7c3ade9dccf',
    'lime-cymbidium':'a1972cbfb44fd5c774', 'gold-oncidium':'c78602dea508f7cb31',
    'blush-pompon':'bd847fd3a5a1eacccb', 'garden-blush':'b95e54ce908aebbdb7',
    'spray-blush':'bb8861cfad90e6c9b4', 'bud-blush':'9a4343c05a61f09fa8',
    'caramel':'ba5e24cd9875e8bca1', 'gold-rose':'c87503e0a132ebc177',
    'canary-rose':'bfa451d1bb7be4d198', 'pink-cup':'af4845c76566e69d9e',
    'pink-buttercup':'b2594ad58175e6a9a2', 'lemon-buttercup':'b18b2bd0b154e9cf7e',
    'clematis':'8b639aad87bcd1b3e0', 'ice-gerbera':'5b7ca38baacdbadaf7',
    'pink-gerbera':'d07b82e6aab1f9d5d9', 'pink-astrantia':'9c5d5ecb7d8deab2b9',
    'wine-globe':'6a050dab1c2ede5a6d', 'pink-daisy':'cc8c8ae3b3b7f7d5d7',
    'lavender-daisy':'9c69abbb92d2d4b7f1', 'blue-calla':'88989d95aab3bbd4e7',
    'pink-calla':'bc5964cd7282f1a3bb', 'white-up':'c4b39cd6c7b1ebe0d3',
    'pink-up':'d47f84e49ca5f4bfc8', 'sun-up':'d5a82be3bc4df7dc89',
    'violet-up':'9a6d99b78cb6dcb6db', 'ice-up':'94a4b6abb9cccad6e7',
    'mint-up':'8fa67ba8be9bceddc5', 'rose-edge':'d99699dbc2b4edddd2',
    'amethyst-edge':'a37099cfb6bee5dad9', 'coral-up':'d75731e77551f69c7a',
    'red-cup':'5505077e171bb93d45', 'red-open':'7a0503b51812d83c33',
    'red-bud':'631411962823cc5d4f', 'anemone-front':'780b0ca11b1cc83436',
    'anemone-side':'780d0e9d1b1dc53c3c', 'red-layers':'540605801414bf3f3f',
    'orange-red':'7d0603ba2519e35444', 'anemone-half':'770c0c951b1fc33639',
    'vermilion-bud':'520b0c741415c14045', 'peach-carnation':'b75d4dd28e80e7bcb4',
    'pink-stock':'af5266cd7a8feaa3b6', 'purple-stock':'9a6691b48ab0d3b2d4',
    'white-astilbe':'bda672d6c195f0e0c0', 'pink-astilbe':'c9787bdd9296f2b6b8',
    'waxflower':'c57281d1889adfa6b3', 'white-freesia':'c4b9abd1c8bce9e1db',
    'pink-gladiolus':'c05c67d97f8eefa5b4', 'gold-gladiolus':'cea343e0ba66f5d895',
    'spot-lily':'c0a88ed4c5bae7dad3', 'ice-lily':'6d75a59196c8b3b7df',
    'salmon-lily':'c36a60e08d8af0aca7', 'amber-cymbidium':'a84431ce6b53e6a380',
    'ice-orchid':'7682ac90a1d0b2bfe1', 'yellow-cymbidium':'c6860ddba52deec15c',
    'orchid-bud':'945713c1872feabd5c', 'pink-hydrangea':'ba6e71d79399f2c1c5',
    'sky-floret':'7b92c492a6d1aabbde',
    // Some studies identify a shade more specifically than the atlas does.
    'white':'d7c9b5f1e8dbfffdf6', 'red-rim':'870c1bc92234f26662',
    'fuchsia':'a91552d63771f2799b', 'deep-blue':'1322532c437b617ebf',
    'dark-green':'10352b29594682a487', 'pale-green':'acc08bd6e2b9f6f7df',
    'pale-pink':'d2959aeebfc4ffe4e1', 'blue':'3750845678a99fb5d5'
  };
  const rgb=hex=>hex.match(/../g).map(v=>parseInt(v,16)/255);
  const rims={'rose-edge':'e05e81','amethyst-edge':'8f408b','dark-green':'f2efdc','red-rim':'fff0dc'};
  // Keep the mesh's folds and fine ribs. Remap lightness into the measured
  // range without modifying the shared flower or its cached Three.js buffers.
  function pigment(geometry,tone){
    const source=geometry.attributes.color.array;
    const values=new Float32Array(source.length/3);
    for(let i=0;i<values.length;i++){
      const k=i*3;
      values[i]=Math.sqrt(.24*source[k]+.64*source[k+1]+.12*source[k+2]);
    }
    const sorted=values.slice().sort(),q=t=>sorted[Math.floor(t*sorted.length)];
    const lo=q(.14),mid=q(.52),hi=q(.90);
    const [dark,base,light]=tints[tone].match(/.{6}/g).map(rgb);
    const out=new Float32Array(source.length);
    for(let i=0;i<values.length;i++){
      const v=values[i],offset=v-mid;
      const f=sat(abs(offset)/Math.max(.045,offset<0?mid-lo:hi-mid));
      for(let c=0;c<3;c++){
        const srgb=mix(base[c],(offset<0?dark:light)[c],f);
        out[3*i+c]=pow((srgb+.055)/1.055,2.4);
      }
    }
    // The variegated cultivars carry pigment on the existing free edge.
    if(rims[tone]){
      const edge=rgb(rims[tone]),indices=geometry.index.array,exposed=new Set();
      for(let i=0;i<indices.length;i++){
        const a=indices[i],b=indices[i%3===2?i-2:i+1];
        const key=Math.min(a,b)*65536+Math.max(a,b);
        if(!exposed.delete(key))exposed.add(key);
      }
      for(const e of exposed)for(const i of [Math.floor(e/65536),e%65536])
        for(let j=0;j<3;j++)out[3*i+j]=pow((edge[j]+.055)/1.055,2.4);
    }
    return out;
  }
  // Use actual detached laminae from this bouquet, with the same geometry
  // and smooth colour gradient. Never mutate the source flower's vertices.
  const textures=new WeakMap();
  function falling(n){
    const head=crimsonModel.make(n),mesh=head.getObjectByName('Petals');
    const petals=mesh.userData.petals,geo=mesh.geometry;
    const p=petals[n>=16?n-16:petals.length-1-n%8];
    const piece=new THREE.BufferGeometry();
    // Both GLBs store each detached blade as a regular, edge-inclusive
    // grid. Retain its two rims and sample a lighter mesh for instancing.
    const stride=geo.index.array[p.start+5]-p.first,rows=p.vertices/stride-1;
    const at=(r,c)=>p.first+Math.round(r*rows)*stride+Math.round(c*(stride-1));
    const sample=(r,c)=>new THREE.Vector3().fromBufferAttribute(geo.attributes.position,at(r,c));
    const up=sample(1,.5).sub(sample(0,.5)).normalize();
    const normal=sample(.52,.82).sub(sample(.52,.18)).cross(up).normalize();
    const right=up.clone().cross(normal);
    const image=mesh.material.map.image;
    if(!textures.has(image)){
      const canvas=document.createElement('canvas');
      canvas.width=512;canvas.height=256;
      const ctx=canvas.getContext('2d');
      ctx.drawImage(image,0,0,512,256);
      textures.set(image,ctx.getImageData(0,0,512,256).data);
    }
    const rgba=textures.get(image),pos=[],norm=[],color=[],indices=[];
    const {position,normal:normals,uv}=geo.attributes;
    const cols=n>=16?18:13,steps=10,c=new THREE.Color();
    for(let r=0;r<=steps;r++)for(let s=0;s<=cols;s++){
      const i=at(r/steps,s/cols),k=r*(cols+1)+s;
      pos.push(position.getX(i),position.getY(i),position.getZ(i));
      norm.push(normals.getX(i),normals.getY(i),normals.getZ(i));
      const j=4*(Math.floor(uv.getX(i)*511)+Math.floor(uv.getY(i)*255)*512);
      c.setRGB(rgba[j]/255,rgba[j+1]/255,rgba[j+2]/255,THREE.SRGBColorSpace).multiply(mesh.material.color);
      color.push(c.r,c.g,c.b);
      if(s&&r)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1);
    }
    piece.setIndex(indices);
    piece.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    piece.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
    piece.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    piece.applyMatrix4(new THREE.Matrix4().makeBasis(right,up,normal).transpose());
    piece.center();
    const extent=piece.boundingBox.getSize(new THREE.Vector3());
    const scale=2/Math.max(extent.x,extent.y,extent.z);
    // The ranunculus guards wrap under the cup. As they leave it, open
    // the fold along its short axis while keeping the scanned wavy edge.
    if(n<16){
      const a=piece.attributes.position;
      for(let i=0;i<a.count;i++){
        const u=a.getX(i)*scale,v=a.getY(i)*scale;
        a.setXYZ(i,u*(.88+.22*v),v*1.58-.21*u*u,a.getZ(i)*scale*.68);
      }
      piece.computeVertexNormals();piece.center();
    }else piece.scale(scale,scale,scale);
    return piece;
  }
  function surface(key){
    if(key.startsWith('crimson/'))return falling(+key.slice(8));
    const [id,crystals,tone]=key.split(':');
    const geometry=flora3D.petal(id,19,Number(crystals)||0).geometry;
    if(!tone)return geometry;
    return {index:geometry.index,attributes:{...geometry.attributes,color:{array:pigment(geometry,tone)}}};
  }

  // Tiny florets use a sparse grid in the original bloom. Refine those few
  // boundary edges once for close-ups without changing the shared geometry.
  function refine(attributes,indices){
    const edges=new Map(),out=[],data=attributes.map(a=>Array.from(a));
    function midpoint(i,j){
      const key=Math.min(i,j)*65536+Math.max(i,j);
      const known=edges.get(key);
      if(known){known.outer=false;return known.vertex}
      const vertex=data[0].length/3;
      edges.set(key,{vertex,i,j,outer:true});
      for(const values of data)for(let k=0;k<3;k++)
        values.push((values[i*3+k]+values[j*3+k])*.5);
      return vertex;
    }
    for(let n=0;n<indices.length;n+=3){
      const i=indices[n],j=indices[n+1],k=indices[n+2];
      const a=midpoint(i,j),b=midpoint(j,k),c=midpoint(k,i);
      out.push(i,a,c, a,j,b, b,k,c, a,b,c);
    }
    for(const {i,j,outer} of edges.values())if(outer)for(let k=0;k<3;k++){
      const d=(attributes[0][j*3+k]-attributes[0][i*3+k])*.125;
      data[0][i*3+k]+=d;data[0][j*3+k]-=d;
    }
    return [data.map(a=>new Float32Array(a)),new Uint16Array(out)];
  }

  function renderer(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
    if(!gl)return fallback(canvas);
    const ringShader=program(gl,vertex,fragment),plantShader=program(gl,surfaceVertex,surfaceFragment);
    const meshes=new Map();
    let lens;
    const instances=gl.createBuffer(),data=new Float32Array(2304*14);
    gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    function mesh(attrs,indices){
      const vao=gl.createVertexArray();gl.bindVertexArray(vao);
      for(const [i,n,values] of attrs) {
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
        gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,instances);
      for(let i=1;i<=4;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===4?2:4,gl.FLOAT,false,56,(i-1)*16);
        gl.vertexAttribDivisor(i,1);
      }
      return {vao,count:indices.length,type:indices.BYTES_PER_ELEMENT===4?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT};
    }
    const grid=[],faces=[],steps=22;
    for(let y=0;y<=steps;y++) for(let x=0;x<=steps;x++){
      grid.push((x/steps-.5)*2.93,(y/steps-.5)*2.93);
      if(x*y){
        let n=y*(steps+1)+x;
        faces.push(n-steps-2,n-steps-1,n,n,n-1,n-steps-2);
      }
    }
    const ring=mesh([[0,2,new Float32Array(grid)]],new Uint16Array(faces));
    function petal(id){
      if(!meshes.has(id)){
        const {attributes:a,index}=surface(id);
        let attrs=[a.position.array,a.normal.array,a.color.array],faces=index.array;
        if(a.position.count<90)[attrs,faces]=refine(attrs,faces);
        meshes.set(id,mesh([[0,3,attrs[0]],[5,3,attrs[1]],[6,3,attrs[2]]],faces));
      }
      return meshes.get(id);
    }
    function draw(shape,rows) {
      gl.bindVertexArray(shape.vao);
      for(let i=0;i<rows.length;i++)data.set(rows[i],i*14);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,rows.length*14);
      gl.drawElementsInstanced(gl.TRIANGLES,shape.count,shape.type,0,rows.length);
    }
    gl.enable(gl.BLEND);
    return (batch,w,h)=>{
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      if(!batch.length)return;
      const opening=[],sharp=new Map(),soft=new Map();
      for(const row of batch){
        if(!row.species){opening.push(row);continue}
        const group=row[12]>.29&&row[3]>10?soft:sharp;
        if(!group.has(row.species))group.set(row.species,[]);
        group.get(row.species).push(row);
      }
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      if(opening.length){
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(ringShader.p);gl.uniform2f(ringShader.screen,w,h);
        draw(ring,opening);
      }
      if(sharp.size||soft.size){
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(plantShader.p);gl.uniform2f(plantShader.screen,w,h);
        for(const [id,rows] of sharp)draw(petal(id),rows);
        if(soft.size){
          lens??=lensLayer(gl);
          const depth=batch.some(p=>p[12]>.9)?8:4;
          lens.begin(Math.ceil(w/depth),Math.ceil(h/depth));
          for(const [id,rows] of soft)draw(petal(id),rows);
          lens.finish();
        }
      }
    };
  }

  // A cached front projection for devices without WebGL2. Use the same triangles
  // and vertex colors as the full renderer, including dots, veins and leaf edges.
  function projectedPetal(id) {
    const image=document.createElement('canvas');
    image.width=image.height=160;
    const ctx=image.getContext('2d');
    const {attributes:a,index}=surface(id);
    const pos=a.position.array,rgb=a.color.array,triangles=[];
    for(let i=0;i<index.count;i+=3) {
      const [p,q,r]=[index.array[i]*3,index.array[i+1]*3,index.array[i+2]*3];
      triangles.push([p,q,r,pos[p+2]+pos[q+2]+pos[r+2]]);
    }
    ctx.translate(80,80);ctx.scale(76,-76);ctx.lineWidth=.011;
    for(const [p,q,r] of triangles.sort((a,b)=>a[3]-b[3])){
      const light=.78+.22*abs(a.normal.array[p+2]);
      const c=[0,1,2].map(j=>pow(Math.max(0,(rgb[p+j]+rgb[q+j]+rgb[r+j])/3),.455));
      ctx.strokeStyle=ctx.fillStyle='rgb('+c.map(k=>Math.round(k*light*255)).join(',')+')';
      ctx.beginPath();
      ctx.moveTo(pos[p],pos[p+1]);ctx.lineTo(pos[q],pos[q+1]);ctx.lineTo(pos[r],pos[r+1]);
      ctx.closePath();ctx.fill();ctx.stroke();
    }
    return image;
  }
  function fallback(canvas){
    const ctx=canvas.getContext('2d'),images=new Map();
    const shape=new Path2D('M0 -.96C.55 -.72 1.24 -.12 .96 .54C.75 1.1 .28 1.02 0 .91C-.58 1.18 -1.07 .66 -1 .14C-.93 -.36 -.4 -.94 0 -.96Z');
    const poppyBlade=new Path2D('M0 -.96C.55 -.91 1.15 -.18 1 .33 Q.94 .47 .96 .54 Q.8 .61 .79 .72 Q.69 .72 .63 .83 Q.56 .78 .49 .89 Q.24 .88 .19 .98 Q.06 .93 0 .96 Q-.12 .91 -.26 .98 Q-.35 .87 -.54 .89 Q-.65 .78 -.75 .8 Q-.74 .72 -.9 .62 Q-.85 .53 -1 .43 C-1.08 -.15 -.64 -.91 0 -.96Z');
    return(batch,w,h)=>{
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
      ctx.clearRect(0,0,w,h);
      for(const row of batch){
        let [x,y,z,s,rx,ry,rz,aspect,r,g,b,alpha,blur]=row;
        s/=Math.max(.12,1-z/Math.max(w,h));
        ctx.save();ctx.translate(x,y);ctx.rotate(rz);
        ctx.scale(s*abs(aspect)*Math.max(.08,abs(cos(ry))),s*Math.max(.08,abs(cos(rx))));
        if(row.species){
          const key=row.species;
          if(!images.has(key))images.set(key,projectedPetal(key));
          ctx.globalAlpha=alpha*(1-blur*.6);
          ctx.drawImage(images.get(key),-1,-1,2,2);ctx.restore();continue;
        }
        if(row[13]>68){
          ctx.globalAlpha=alpha;
          ctx.fillStyle='#2c1119';ctx.beginPath();ctx.arc(0,0,.72,0,TAU);ctx.fill();
          for(let i=0;i<58;i++){
            const a=i<33?i*TAU/33:i*TAU/25+.17;
            const d=(i<33?.88:.67)+.075*sin(2.3*i);
            ctx.strokeStyle='#983e13';ctx.lineWidth=.017;
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(d*cos(a),d*sin(a));ctx.stroke();
            ctx.fillStyle=i%3?'#f6b233':'#ffdc87';
            ctx.beginPath();ctx.arc(d*cos(a),d*sin(a),.047,0,TAU);ctx.fill();
          }
          ctx.fillStyle='#98802a';ctx.beginPath();ctx.arc(0,0,.32,0,TAU);ctx.fill();
          ctx.restore();continue;
        }
        const grad=ctx.createLinearGradient(.3,-1,-.45,1);
        for(let [d,f] of [[0,.38],[.57,.95],[1,1.27]]) grad.addColorStop(d,'rgb('+[r,g,b].map(c=>Math.round(c*f*255)).join(',')+')');
        const blade=row[13]>34?poppyBlade:shape;
        ctx.globalAlpha=alpha*(1-blur*.6);ctx.fillStyle=grad;ctx.fill(blade);
        if(blade===poppyBlade){
          const shadow=ctx.createRadialGradient(0,-.94,.18,0,-.94,1.88);
          shadow.addColorStop(0,'#25101c');shadow.addColorStop(.56,'rgba(128,7,15,.18)');
          shadow.addColorStop(1,'rgba(255,216,90,.18)');
          ctx.fillStyle=shadow;ctx.fill(blade);
          ctx.clip(blade);
          for(let j=-23;j<24;j++){
            ctx.beginPath();ctx.moveTo(0,-1.05);ctx.lineTo(j*.073,1.14);
            ctx.strokeStyle=j%3?'rgba(86,7,21,.095)':'rgba(255,190,119,.12)';
            ctx.lineWidth=.022+.013*sin(j);ctx.stroke();
          }
        }
        ctx.strokeStyle='rgba(255,186,124,.6)';ctx.lineWidth=.035;ctx.stroke(blade);
        ctx.restore();
      }
    };
  }
  const palettes=[
    ['ab0e19','ce2e1e','920916','b61b23','df3619','870812'],
    ['ecaeae','f5c2c1','ebb9ab','ffedda','bb757a','eac7b1'],
    ['ff7e22','ffc431','ff9d27','ffb321','ff7430','ffda44'],
    ['7d87f1','bccaff','647bdf','8d9cfe','6575bb','9ea8f6'],
    ['f3eedc','fffdf3','e7e6df','a8ad90','fafaf0','d4cfc7'],
    ['e7608a','c2295c','d5a4e8','e398b3','ffd3cd','e34484'],
    ['fffdf8','f2e8de','dcd4cb','ece1d8','fff3e8','dad4d2'],
    ['b3e3cf','ceefdf','ffe9e8','f5f3db','fbfaed','c7d7c0'],
    ['b72630','efb7bd','ff982e','a1a1f1','f5f1de','d9446a']
  ].map(p=>p.map(s=>s.match(/../g).map(v=>parseInt(v,16)/255)));
  // The film can run separately from the editor. Keep the photo species
  // available there too, with every live bouquet taking priority.
  const studies=[
    ['red-ranunculus','red-ranunculus','red-anemone','red-ranunculus','olive'],
    ['blush-dahlia','pink-rose','silver-leaf','pink-rose','blush-dahlia'],
    ['orange-poppy','yellow-poppy','craspedia','orange-poppy','fern'],
    ['hydrangea','delphinium','indigo-hydrangea','lilac-hydrangea','eucalyptus'],
    ['anemone','anemone','white-lisianthus','anemone','olive'],
    ['sweet-pea','lilac-pea','scabiosa','blush-pea','pink-scabiosa','jasmine'],
    ['double-lily','double-lily','grass','double-lily'],
    ['white-ranunculus','mint-rose','white-gerbera','white-lisianthus','silver-leaf'],
    ['red-ranunculus','blush-dahlia','orange-poppy','indigo-hydrangea','anemone','sweet-pea','double-lily','mint-rose']
  ];
  // A plate may use the same structural stem for different cultivars.
  // Prefer its actual photographed cultivar, including older saved labels.
  // Reuse the same small palette of detached petals for the new dyes.
  const coverTints={
    '#63132b':'wine-globe','#fab25b':'caramel','#5953a5':'blue',
    '#f8c6bb':'pale-pink','#c82758':'fuchsia','#e9919e':'garden-blush',
    '#f3b4b6':'pale-pink','#d33561':'fuchsia','#e13b62':'fuchsia'
  };
  function tintFor(label,sprite){
    if(/^红底白边/.test(label))return 'red-rim';
    if(/^墨绿/.test(label))return 'dark-green';
    if(/^深蓝/.test(label))return 'deep-blue';
    if(/^玫红条纹/.test(label))return 'rose-edge';
    if(/^玫红.*(?:郁金香|洋牡丹)/.test(label))return 'fuchsia';
    if(/^橙色大花蕙兰/.test(label))return 'amber-cymbidium';
    if(/^淡黄剑兰/.test(label))return 'gold-gladiolus';
    if(/^藕紫.*花烛|^粉紫色大花蕙兰/.test(label))return 'violet-up';
    if(/^白色(?:澳洲蜡花|花烛)/.test(label))return 'white';
    if(/^淡绿花烛/.test(label))return 'pale-green';
    if(Object.hasOwn(tints,sprite))return sprite;
    if(/^(白芍药|白色重瓣芍药|乳白)/.test(label))return 'white';
    if(/^(浅黄|淡黄)/.test(label))return 'gold-gladiolus';
    if(/^紫色锥形/.test(label))return 'purple-stock';
    if(/^(黄|明黄)/.test(label))return 'sun-up';
    if(/^(浅绿|薄荷色|绿色花苞)/.test(label))return 'pale-green';
    if(/^(浅紫|银紫)/.test(label))return 'lavender-daisy';
    if(/^深紫/.test(label))return 'purple-stock';
    if(/^蓝色/.test(label))return 'blue';
    if(/^灰蓝/.test(label))return 'ice-up';
    if(/^(淡粉|浅粉)/.test(label))return 'pale-pink';
    if(/^(深粉|玫粉)/.test(label))return 'fuchsia';
    if(/^珊瑚/.test(label))return 'coral-up';
    if(/^(杏色|浅杏)/.test(label))return 'caramel';
    if(/^酒红/.test(label))return 'wine-globe';
    return '';
  }
  function bouquet(theme,stems){
    const catalog=window.flora3D?.items||[];
    stems??=window.studio?.homeLetters?.[theme]?.data.stems;
    const list=stems||studies[theme]||studies.at(-1);
    const groups=new Map();
    for(const [i,stem] of list.entries()){
      if(!stem||stem.hidden||stem.wrap)continue;
      if(Number.isInteger(stem.crimsonIndex)){
        const n=stem.crimsonIndex,key='crimson/'+n;
        groups.set(key,{form:{id:key,surface:key,size:1,color:rgb('bc3547')},weight:stem.size||1});
        continue;
      }
      if(Number.isInteger(stem.crimsonPart))continue;
      const label=stem.label||'';
      const sprite=stem.sprite||(label&&window.specimens?.sprite?.(stem,i))||'';
      const specimen=sprite&&window.specimens?.catalog?.find(f=>f.sprite===sprite);
      const id=/剑兰/.test(label)?'gladiolus':specimen?.id||(typeof stem==='string'?stem:stem.id);
      const item=catalog.find(it=>it.id===id);
      if(!item)continue;
      // The poppies shed their petals. Keep the berry clusters on the stems.
      if(id==='berries'&&stem.uid?.startsWith('cinder-'))continue;
      const tone=coverTints[stem.dye]||tintFor(label,sprite);
      const color=rgb(tone?tints[tone].slice(6,12):item.color.slice(1));
      const foliage=item.kind==='枝叶';
      const small=['gypsophila','lavender','berries','delphinium','craspedia','jasmine'].includes(id)||id.endsWith('hydrangea');
      const size=small?.71:foliage?.86:id.endsWith('lily')?1.13:1;
      const crystals=id.endsWith('lily')?Math.min(2,Math.max(0,Math.round(stem.crystals||0))):0;
      const key=n=>tone?id+':'+n+':'+tone:n?id+':'+n:id;
      const surface=item.src?'rose':key(crystals);
      if(!groups.has(surface))groups.set(surface,{form:{id,sprite,crystals,surface,plain:key(0),color,size},weight:0});
      groups.get(surface).weight+=(item.kind==='主花'?2:1)*Math.max(.5,Math.min(1.6,stem.size||1));
    }
    // Distribute a stable mix across the actual number of particles. The first
    // 23 are also the ambient set, so late entries such as the white orchids
    // in a mass of 92 pink roses must not get cut off at the end of the array.
    const mixList=[...groups.values()].sort((a,b)=>b.weight-a.weight);
    const forms=mixList.map(g=>g.form);
    for(const g of mixList){g.weight=Math.sqrt(g.weight);g.next=1/g.weight}
    while(mixList.length&&forms.length<pieces.length){
      const g=mixList.reduce((a,b)=>a.next<=b.next?a:b);
      forms.push(g.form);g.next+=1/g.weight;
    }
    return {forms,colors:stems&&catalog.length?[]:palettes[theme]||palettes.at(-1)};
  }

  let seed=222408;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  const pieces=[];
  let ring=0;
  // Staggered concentric ranks preserve the fold order when the flower closes.
  for(const count of [7,9,10,13,15,18,21,22,24]){
    for(let i=0;i<count;i++){
      pieces.push({rank:ring/8,az:(i+.5+rand()*.21)*TAU/count+ring*2.4,
        a:rand(),b:rand(),c:rand(),d:rand(),e:rand(),f:rand(),g:rand(),k:rand(),i:pieces.length});
    }
    ring++;
  }
  // Read the actual displayed image once, before changing the plate or the
  // spin angle. Sample small transparent gaps as well as the edge of the bow.
  // Only positions and flower choices survive the read, never image fragments.
  function silhouette(from){
    if(document.body.dataset.screen!=='letter')return null;
    const live=document.getElementById('live-work');
    const source=live.hidden?document.getElementById('flowers'):live;
    const box=source.getBoundingClientRect();
    const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
    if(!width||!height||!box.width||!box.height)return null;
    const mask=document.createElement('canvas');
    const scale=208/Math.max(box.width,box.height);
    mask.width=Math.round(box.width*scale);mask.height=Math.round(box.height*scale);
    const W=mask.width,H=mask.height,ctx=mask.getContext('2d',{willReadFrequently:true});
    const k=Math.min(W/width,H/height);
    let rgba;
    try{
      if(source===live&&getComputedStyle(live).objectFit==='fill')ctx.drawImage(source,0,0,W,H);
      else ctx.drawImage(source,(W-k*width)/2,(H-k*height)/2,k*width,k*height);
      rgba=ctx.getImageData(0,0,W,H).data;
    }catch{return null}
    let left=W,top=H,right=0,bottom=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      if(rgba[(y*W+x)*4+3]<90)continue;
      left=Math.min(x,left);right=Math.max(x,right);
      top=Math.min(y,top);bottom=Math.max(y,bottom);
    }
    if(right<=left||bottom<=top)return null;
    const span=Math.max(bottom-top,right-left),anchors=[];
    const gap=span/(innerWidth<600?26:31);
    const byColour=[...new Set(from.forms)];
    const flowerAt=source===live?window.studio?.flowerMap():
      document.body.classList.contains('crimson')?crimsonViews.flowerAt:null;
    const blades=new Map(byColour.map(f=>[f.id,f]));
    for(let row=0;top+row*gap<=bottom;row++){
      for(let col=0;left+col*gap<=right;col++){
        const x=left+(col+(row%2)*.5+.45*(rand()-.5))*gap,y=top+(row+.46*(rand()-.5))*gap;
        if(x<0||y<0||x>=W||y>=H)continue;
        const j=(Math.floor(y)*W+Math.floor(x))*4;
        if(rgba[j+3]<84)continue;
        const p={a:rand(),b:rand(),c:rand(),d:rand(),e:rand(),f:rand(),g:rand(),k:rand(),i:Math.floor(rand()*pieces.length)};
        // Mixed arrangements keep coloured clusters where the blooms were.
        const head=flowerAt&&blades.get('crimson/'+flowerAt(x/W,y/H));
        let form=head||from.forms[p.i%from.forms.length];
        if(!head&&p.a<.74&&byColour.length>1){
          let best=Infinity;
          for(const candidate of byColour){
            const [r,g,b]=candidate.color;
            const dist=(r-rgba[j]/255)**2+(g-rgba[j+1]/255)**2+(b-rgba[j+2]/255)**2+.04*rand();
            if(dist<best){best=dist;form=candidate}
          }
        }
        p.u=(x-left)/(right-left);p.v=(y-top)/(bottom-top);
        p.x=(box.left+x*box.width/W)/innerWidth;
        p.y=(box.top+y*box.height/H)/innerHeight;
        p.shade=form?{forms:[form],colors:[]}:from;
        anchors.push(p);
      }
    }
    if(!anchors.length)return null;
    return {anchors,gap:gap/scale/Math.min(innerWidth,innerHeight),left:left/W,right:right/W};
  }
  window.createWind = (canvas)=>{
    let current=null;
    let paint=renderer(canvas),w=0,h=0,unit,batch=[],flurries=[],lastBatch=false;
    canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{paint=renderer(canvas)});
    function put(x,y,z,size,rx,ry,rz,aspect,p,shade,opacity=1,blur=0,order=z){
      if(opacity<.003||size<=0)return;
      let species;
      if(shade.forms){
        const {colors,forms}=shade;
        const form=forms.length?forms[p.i%forms.length]:null;
        if(!form&&!colors.length)return;
        shade=form?.color||colors[p.i%colors.length];
        if(form){
          size*=form.size;
          if(window.flora3D?.petal){
            // Sparse settings decorate about a third of the flower's blades.
            species=form.crystals===1&&p.e>1/3?form.plain:form.surface;
            aspect=.92+.16*p.d;
          }
        }
        const pad=size*1.8/Math.max(.12,1-z/Math.max(w,h));
        if(x<-pad||x>w+pad||y<-pad||y>h+pad)return;
      }
      const row=[x,y,z,size,rx,ry,rz,aspect,...shade,opacity,blur,p.f*17];
      row.species=species;row.order=order;batch.push(row);
    }
    const poppy=['d51d25','e84a34','ce1529','f05a40','ca1925','e33229','b91724','ed4a33','d51c28','85132b'].map(rgb);
    function opening(t){
      const lens=Math.max(w,h),r=Math.min(h*.236,w*.353);
      const cx=w*.5,cy=h*(.444-.02*ease((t-.8)/1.05));
      const push=pow(sat((t-2.36)/.85),3.5);
      const zoom=1+4.7*push;
      const turn=.12*sin(1.7*t)-.4*push;
      // Release a few light blades from behind the cup as the camera passes it.
      if(t>3.03){
        for(let i=78;i<94;i++){
          const p=pieces[i],fly=t-3.03;
          const az=TAU*((i-78+.64*p.f)/16)+fly*(p.a-.46)*1.36;
          const distance=.082+.72*fly*(.45+p.g);
          const z=.51*p.d-.16+.38*fly;
          put(cx+w*distance*cos(az),cy+h*(distance*sin(az)+.12*fly*fly),z*lens,
            unit*(.009+.016*p.g),3*p.d+fly*2.23,1.4*p.f+fly*3.5,az+fly*3*p.d,.68+.16*p.a,
            p,poppy[i%10],1-ease((fly-.43-.33*p.e)/.47),.025+.75*z*z,-4);
        }
        if(t>3.74)return;
      }
      // Two opposing currents. Their crests meet at different depths. Only
      // the front blades slow down and curl around the seed capsule.
      for(let i=0;i<78;i++){
        const p=pieces[i], {a,b,c,d,e,f,g}=p;
        const side=i%2?1:-1;
        const start=i<9?-side*(.10+.29*a):((i-9)/69-.5)*1.29;
        const u=start+(b-.5)*.034+side*(t-.52)*(.34+.068*d);
        const wave=sin(5.7*u+.53*t+.14*side);
        const depth=.31*cos(u*5.8+side*2.3+t*.58)+.47*(c-.5);
        const x=cx+w*u;
        const y=cy+h*(side*(.20*wave+.056*u)+(.072+.079*a)*(d-.5)+.046*sin(2.5*t+15*a));
        const s=unit*(.009+.021*g*g+.009*c);
        const rx=(b-.5)*2.4+t*(c-.47)*4,ry=f*4+side*t*(1+1.8*e);
        if(i>=9){
          const alpha=1-ease((t-.76-.74*a)/.88);
          if(alpha)put(x,y,lens*depth,s,rx,ry,4*g+t*side+.6*wave,.71+.26*b,p,poppy[i%10],
            alpha,.009+.72*depth*depth,lens*(depth-.55));
          continue;
        }
        const inner=i>=5;
        const pull=ease((t-.21-.31*g-(inner?.21:0))/(1.02+.19*c));
        const stretch=ease((t-1.28-.21*f)/.88);
        const az=(inner?(i-5)*TAU/4+.32:i*TAU/5-.29)+turn+.2*(a-.5);
        const open=az+(1-pull)*side*1.3;
        const peel=ease((t-3.02-.065*b)/.43);
        const fling=peel*(.55+.81*c)+Math.max(0,t-3.29);
        const size=r*(inner?.464:.573)*(.96+.12*d);
        const offset=size*(.68+.122*stretch+.092*d)*zoom+lens*fling*.71;
        const z=mix(depth*lens,0,pull);
        const px=cx+offset*cos(open+peel*(a-.5));
        const py=cy+.87*offset*sin(open+peel*(a-.5));
        const tilt=(inner?.94:.56)+.36*(e-.5)+.34*sin(az)-.24*stretch+.04*sin(t*4+8*g);
        put(mix(x,px,pull),mix(y,py,pull),z,mix(s,size*Math.min(zoom,2.9),pull),
          mix(rx,tilt,pull)+fling*(b-.5)*3,mix(ry,.45*(f-.5),pull)+fling*e*3,
          open-PI/2+.24*(c-.5)+(1-pull)*side*(2+g*3)+fling*side,
          mix(.78,1.12+.17*b,pull),{f:2+f},poppy[i],1-ease((t-3.19-.18*b)/.62),
          .007+.54*(1-pull)*depth*depth+.15*push+.46*peel,i);
      }
      const heart=ease((t-1.24)/.46);
      put(cx,cy,0,r*.244*heart*zoom,.54,.19,turn,1,{f:5},poppy[0],heart*(1-ease((t-3.02)/.16)),0,12);
    }
    // A single travelling frame carries both the bouquet and its petals.
    // Start with nonzero velocity. The wind then opens up the silhouette
    // without an intermediate pose or a second start.
    function travel(t,dir){
      return -dir*innerWidth*(.114*t+.64*t*t);
    }
    function release(t,shape,dir){
      const lens=Math.max(w,h),cell=shape.gap*unit,shift=travel(t,dir);
      for(const p of shape.anchors){
        const {a,b,c,d,e,f,g,k}=p;
        const edge=dir>0?1-p.u:p.u;
        const bloom=ease((t+.012-.083*edge-.022*b)/.093);
        if(!bloom)continue;
        const age=Math.max(0,t-.058*edge-.038*d-.014*p.v);
        const q=sat(age/(.78+.23*f)),drift=q*ease(q/.36);
        const life=.47+.42*c*c+.06*k;
        const alpha=bloom*(1-ease((age-life*.64)/(.36*life)));
        if(!alpha)continue;
        // Stagger the turns, keeping the head, bow and cut stems legible
        // during the first few frames of movement in either direction.
        const wave=sin(drift*PI),lift=sin(7*drift+TAU*g)-sin(TAU*g);
        const x=w*p.x+shift-dir*w*drift*(.14+.41*b)+unit*(.14*(f-.5)*wave+.042*lift);
        const y=h*p.y+unit*(wave*((a-.52)*.53-.1)+.06*lift+drift*drift*(.27+.19*d));
        const close=k>.945;
        const z=lens*((e-.5)*.074+wave*(close?.62:(k-.54)*.65));
        const size=cell*(.74+.44*e)*(.67+.33*bloom)*(1+wave*(close?.29:-.21));
        const spin=drift*(1.4+9.45*f*f);
        put(x,y,z,size,(c-.5)*.94+spin,(b-.5)*1.12-drift*(1.5+6*b*b),TAU*g+spin*(a-.5)*1.6+dir*.35*bloom,
          1,p,p.shade,alpha,close?wave*1.25:.06);
      }
    }
    function sweep(t,source,dir,curtain=false){
      const {from,to}=source;
      if(t<0||t>1.95)return;
      const lens=Math.max(w,h);
      for(const p of pieces){
        const {a,b,c,d,e,f,g,k}=p;
        // The outgoing flowers scatter from the binding, the next palette sweeps past the lens.
        const q=sat((t-a*.33)/(curtain?1.18:1.43));
        const close=b>(curtain?.62:.72);
        const x=w*(.5+dir*(1.05+c*.48-q*(2.06+c*.65)+.17*sin(q*6+e*7)));
        const y=h*(d*1.42-.24+sin(q*6+f*7)*.13);
        const z=lens*(close?b*.68:c*.47-.32);
        // A few larger pieces turn broadside as they cross the focal plane.
        const focus=close&&k<(source.shape ? .12 : .46);
        const spin=focus?(q-.54)*4.5+(f-.5)*.5:f*5+t*5;
        const roll=focus?(q-.54)*2.8+(g-.5)*.91:g*12+t*4;
        put(x,y,z,unit*(.014+.039*g*g+(focus?.009:0)),spin,roll,c*11-t*3,.8,p,
          to,ease(q*5)*(1-ease((q-.74)/.25))*(source.shape&&close ? .81 : 1),
          close&&!focus?(source.shape ? .98 : .34):.09*k);
        if(curtain)continue;
        const release=sat((t-.07-f*.33)/1.48),u=1-pow(1-release,2.6);
        const spread=.09+u*.68;
        put(w*(.535-dir*u*(.39+g*.46))+unit*(c-.5)*spread,
          h*(.42+release*.16)+unit*((a-.5)*spread*1.95+.11*sin(e*8+u*6)),
          lens*(b-.35)*.62,unit*(.011+.026*d),c*7+t*6,g*7+t*5,d*9+t*5,.79,p,
          from,ease(release*7)*(1-ease((release-.63)/.36)),.08*b);
      }
    }
    function shower(t,x,y,palette,intensity){
      for(let i=0;i<Math.floor(80*intensity);i++){
        const p=pieces[i],{a,b,c,d,e,f,g}=p;
        let life=1.7+1.8*a, u=t/life;
        if(u<0||u>1)continue;
        const vx=cos(b*TAU)*(.2+c*.52),vy=sin(b*TAU)*(.23+e*.54);
        const s=1-Math.exp(-3.8*u);
        const drift=sin(10*u+12*c);
        put(x+unit*(vx*(s+.15)+drift*.056),y+unit*(vy*(s+.12)+1.51*u*u-.13*s),
          Math.max(w,h)*(.85*g-.24)*s,unit*(.009+.022*d),
          f*6+u*12,5*g+u*7,10*c+u*8,.84,p,
          palette,ease(t*11)*(1-ease((u-.58)/.42)),g>.83?.29:.04);
      }
    }
    // Petals hang in distinct depth planes instead of raining across text.
    // The near plane is out of focus, the distant edges stay legible.
    const drifts=[
      [.019,.284,.061,.43,.37,2.7,17],[.23,.89,.029,-.17,.78,1.2,6],
      [.363,.217,.028,-.22,.84,.3,15],[.39,.655,.021,-.12,.76,1.9,16],
      [.435,.775,.043,.20,.48,2.1,18],[.629,.166,.017,-.26,.74,-.2,4],
      [.704,.268,.028,.11,.84,1.4,19],[.745,.73,.028,-.18,.85,.4,15],
      [.956,.783,.063,.43,.35,1.65,19],[.907,.197,.018,-.21,.79,2.2,17],
      [.653,.581,.018,-.25,.74,2.9,6],[.427,.343,.014,-.12,.61,1.7,8],
      [.69,.858,.016,-.24,.62,2,16]
    ];
    function suspended(t,alpha,hand){
      if(!alpha)return;
      const compact=w/h<.94;
      for(const [i,[x,y,r,z,a,rz,n]] of drifts.entries()){
        const p=pieces[i],phase=p.b*6.28+t*(.18+p.c*.13);
        let X=x,Y=y;
        if(document.body.classList.contains('art-only')){
          X=.5+(x-.53)*1.04;Y=.5+(y-.49)*1.12;
          if(compact){X=.5+(x-.53)*1.97;Y=.495+(y-.48)*.89}
        }else if(compact){
          X=.5+(x-.537)*1.75;Y=.38+(y-.464)*.60;
          if(i===0){X=.012;Y=.34}
          if(i===8){X=.96;Y=.58}
          if(i===1||i===9||i===11||i===10)continue;
        }
        const u=w*X+unit*(.014*sin(phase)+z*.036*(hand.x/w-.5));
        const v=h*Y+unit*(.019*cos(phase*.87)+z*.026*(hand.y/h-.5));
        const size=unit*r*(compact?1.15:1);
        const shape={forms:[{surface:'crimson/'+n,size:1,color:rgb('c53b4e')}],colors:[]};
        put(u,v,Math.max(w,h)*z,size,.66*sin(phase+.8),.65*cos(phase)+rz*.23,
          rz+.25*sin(phase),1,p,shape,a*alpha,z>.3?.93:z>.18?.35:0);
      }
    }
    function idle(t,index,alpha,hand){
      for(let i=0;i<23;i++){
        const p=pieces[i],{a,b,c,d,e,f,g}=p;
        const q=(t*(.046+.047*b)+f)%1;
        let x=w*(a+.087*sin(q*6+c*20)+.042*sin(4*q+e*23)),y=h*(q*1.34-.18);
        let z=(g-.47)*.91;
        let dx=x/w-.52,dy=y/h-.44;
        let face=ease((Math.hypot(dx,dy)-.26)/.24);
        let opacity=(.12+face*.79)*alpha*ease(q*6)*(1-ease((q-.77)/.23));
        if (w>h && y>h*.23 && y<h*.75 && (x<w*.29||x>w*.77))opacity*=.31;
        if (w<=h && y>h*.59 && y<h*.86)opacity*=.32;
        let distance=Math.hypot(hand.x-x,hand.y-y);
        let repel=ease(1-distance/144);
        x+=(x-hand.x)*repel;y+=(y-hand.y)*repel;
        put(x,y,Math.max(w,h)*z,unit*(.009+.012*c+.01*g*g),
          8*d+t*(.74+a),13*e+t*(.53+b),b*TAU-t*(.41+f),.71+.22*d,p,
          index,opacity,g>.84?.24:g<.2?.17:.04);
      }
    }
    return {
      travel,
      setBouquet(theme,stems){current=bouquet(theme,stems)},
      transition(to,stems){
        const from=current||bouquet(0);
        return {from,to:bouquet(to,stems),shape:silhouette(from)};
      },
      clear(){flurries=[]},
      shake(now,x,y,palette,intensity=1){
        flurries.push({now,x,y,palette:current||bouquet(palette),intensity});flurries=flurries.slice(-2);
      },
      draw(t,opts){
        if(w!==innerWidth||h!==innerHeight){
          w=innerWidth;h=innerHeight;unit=Math.min(w,h);
          const ratio=Math.min(2,devicePixelRatio,2160/Math.max(w,h));
          canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        }
        batch=[];
        if(opts.intro!=null)opening(opts.intro);
        if(opts.slide){
          const {t,petals,from,to,dir}=opts.slide;
          if(petals?.shape){
            release(t,petals.shape,dir);
            sweep((t+.072)*1.39,petals,dir,true);
          }else sweep(t,petals||{from:bouquet(from),to:bouquet(to)},dir);
        }
        if(opts.curtain>=0&&opts.curtain<1.54)sweep(opts.curtain,{to:current||bouquet(studies.length-1)},1,true);
        if(opts.suspended)suspended(opts.still?1.2:t,opts.intro!=null?0:opts.slide?ease((opts.slide.t-.56)/.37):1,opts.hand);
        else if(opts.ambient)idle(t,current||bouquet(opts.index),opts.ambient,opts.hand);
        flurries=flurries.filter(b=>t-b.now<3.52);
        for(let b of flurries)shower(t-b.now,b.x,b.y,b.palette,b.intensity);
        if(batch.length||lastBatch)paint(batch.sort((a,b)=>a.order-b.order),w,h);
        lastBatch=batch.length>0;
      }
    };
  };
})();
