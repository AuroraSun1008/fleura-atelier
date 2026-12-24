// The heart stays on its original plate. Only the silk and the organza move.
// Coordinates are measured on the 560 x 701 paper, with depth towards the viewer.
(() => {
  'use strict';
  const {sin,cos,PI}=Math, duration=3.36;
  const mix=(a,b,t)=>a+(b-a)*t;
  function ease(a,b,x){
    const u=Math.min(1,Math.max(0,(x-a)/(b-a)));
    return u*u*(3-2*u);
  }

  function dress(canvas,invalidate){
    const T=window.THREE;
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    const scene=new T.Scene(), camera=new T.OrthographicCamera(-160,720,70.1,-799.14,1,2000);
    camera.position.z=1000;
    const fabric=new T.TextureLoader().load('assets/bindings/mint-organza.png',invalidate);
    const vertexShader=`
      varying vec2 coord;
      varying vec3 facing;
      void main(){
        coord=uv;
        facing=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`;
    const satin=`
      vec3 N=normalize(facing);
      if(N.z<0.)N=-N;
      float l=dot(N,normalize(vec3(-.5,.67,.69)));
      float shine=pow(max(0.,dot(N,normalize(vec3(-.35,.31,1.)))),9.);
      float edge=abs(2.*coord.y-1.);
      float rib=sin(1250.*coord.x)*.011+sin(410.*coord.y)*.008;
      float crimp=smoothstep(.94,1.,edge);
      vec3 mint=mix(vec3(.20,.37,.30),vec3(.722,.823,.74),.5+.5*l);
      mint+=vec3(.277,.265,.26)*shine+.10*pow(1.-N.z,3.)+rib;
      mint+=crimp*vec3(.17,.14,.10);
      mint*=.85+.15*smoothstep(.0,.16,coord.x);
      gl_FragColor=vec4(mint,fade);`;
    const organza=`
      float u=coord.x,v=coord.y;
      vec4 weave=texture2D(cloth,vec2(.987-.974*u,.5+(v-.5)*(.35+.65*u)));
      float tilt=1.-abs(normalize(facing).z);
      float hem=1.-smoothstep(0.,.012,min(u,1.-u));
      float light=dot(normalize(facing),normalize(vec3(-.52,.70,.52)));
      vec3 color=mix(vec3(.405,.557,.474),weave.rgb,.62*weave.a);
      color+=.16*tilt+.095*hem+.064*abs(light);
      float opacity=.29+.43*weave.a+.30*tilt+.20*hem;
      gl_FragColor=vec4(color,fade*min(.96,opacity));`;

    // Each panel has permanent UVs, with changing positions, normals and folds.
    function panel(nx,ny,sheer=false){
      const g=new T.PlaneGeometry(1,1,nx,ny);
      const pos=g.attributes.position, uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setY(i,1-uv.getY(i));
      pos.setUsage(T.DynamicDrawUsage);
      const m=new T.ShaderMaterial({
        uniforms:{fade:{value:1},cloth:{value:fabric}},vertexShader,
        fragmentShader:`varying vec2 coord; varying vec3 facing;
        uniform sampler2D cloth; uniform float fade;
        void main(){${sheer?organza:satin}}`,
        transparent:true,side:T.DoubleSide,depthWrite:!sheer
      });
      m.forceSinglePass=true;
      const mesh=new T.Mesh(g,m);
      mesh.renderOrder=sheer?0:1;
      mesh.frustumCulled=false;
      scene.add(mesh);
      return (fade,point)=>{
        mesh.visible=fade>.001;
        if(!mesh.visible)return;
        m.uniforms.fade.value=fade;
        let i=0;
        for(let row=0;row<=ny;row++){
          for(let col=0;col<=nx;col++){
            const [x,y,z]=point(col/nx,row/ny);
            pos.setXYZ(i++,x,-y,z);
          }
        }
        pos.needsUpdate=true;
        g.computeVertexNormals();
      };
    }

    // The two selvages follow opposite halves of the heart. A moving free
    // edge peels from the knot, catches air, and settles back onto this rim.
    function veil(side){
      const sheet=panel(40,82,true);
      const rim=new T.CatmullRomCurve3([
        [0,183],[44,142],[102,130],[153,145],[191,199],
        [203,261],[185,329],[141,392],[76,450],[0,488]
      ].map(([x,y])=>new T.Vector3(282+side*x,y,0))).getPoints(82);
      return time=>{
        const opening=time-1.46-(side>0?.065:0);
        sheet(1-ease(1.16,1.65,opening),(u,v)=>{
          const edge=rim[Math.round(v*82)];
          // Release a vertical seam before the hands of the veil turn out.
          const unfurl=ease(0,.63,opening);
          const pull=ease(.03+.15*v*v,1.43+.13*v,opening);
          const catchAir=sin(PI*pull)*(1-u);
          const reach=u+(1-u)*pull;
          const crest=PI*(v*15+u*.78+.19*sin(13*v+side)+.85*pull);
          const fold=sin(crest)+.43*sin(crest*1.81+u);
          const ruffle=sin(PI*u)*fold;
          const arc=sin(PI*v);
          const x=mix(282-side*3,edge.x,reach)+side*(catchAir*37*arc+3*ruffle*arc);
          const seamY=mix(300,183+305*v,unfurl);
          const y=mix(seamY,edge.y,reach)+catchAir*arc*(60*pull-36+13*sin(10*v+side))+4*ruffle;
          const z=9+27*(1-reach*reach)+fold*(2+6*u)+catchAir*(98+16*fold);
          return [x,y,z];
        });
      };
    }

    // Control points hold centreline, width and roll in radians. Transport
    // the ribbon's cross section along the curve, cupping its stitched edges.
    function strip(steps=56){
      const draw=panel(steps,12);
      const center=new T.Vector3(), tangent=new T.Vector3();
      const rows=[];
      return (opacity,points)=>{
        if(opacity<=.001){draw(0);return}
        const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)),false,'catmullrom',.52);
        for(let i=0;i<=steps;i++){
          const t=i/steps,k=t*(points.length-1),j=Math.min(Math.floor(k),points.length-2);
          const a=points[j], b=points[j+1], f=ease(0,1,k-j);
          const w=mix(a[3],b[3],f), roll=mix(a[4],b[4],f);
          curve.getPoint(t,center);
          curve.getTangent(t,tangent);
          const angle=Math.atan2(tangent.y,tangent.x);
          const c=cos(angle), s=sin(angle), dx=-s*cos(roll)-c*tangent.z*sin(roll);
          const dy=c*cos(roll)-s*tangent.z*sin(roll),dz=Math.hypot(tangent.x,tangent.y)*sin(roll);
          rows[i]=[center.x,center.y,center.z,w,dx,dy,dz];
        }
        draw(opacity,(u,v)=>{
          const [x,y,z,w,dx,dy,dz]=rows[Math.round(u*steps)];
          const d=(v-.5)*w;
          const cup=w*(.084*sin(PI*v)+.021*sin(3*PI*v+4*u))+(1-w/48)*1.5*sin(5*PI*v);
          return [x+dx*d,y+dy*d,z+dz*d+cup];
        });
      };
    }

    function ribbon(side){
      const loop=strip(), sash=strip(), tail=strip(84);
      const left=side<0;
      return t=>{
        const take=ease(.04,.31,t), slip=ease(left?.22:.34,left?.87:1.02,t);
        const pull=ease(.24,1.04,t), loose=ease(.84,1.58,t);
        const flutter=sin(PI*loose);
        const x=288+side*(4*pull+229*loose), y=300-10*take+12*pull+96*loose*loose-40*flutter;
        const z=74+18*flutter;
        const fade=1-ease(1.28,1.67,t);

        // Folded bights feed back into the centre at slightly different rates.
        const size=(1+.1*take)*(1-slip);
        const angle=(left?-2.10:.48)+side*(.16*take-.52*slip);
        const c=cos(angle),s=sin(angle);
        loop(1-ease(.91,1,slip),[
          [0,-4,-7,16,-.3],[46,-25,-9,38,.15],[92,-24,-3,45,.48],
          [111,-10,10,44,1.27],[110,11,27,43,2.05],[78,24,35,48,2.83],
          [34,16,27,32,3.44],[0,2,14,11,3.6]
        ].map(([a,b,h,w,r])=>[x+size*(c*a-s*b),y+size*(s*a+c*b),
          z+h*size,w*Math.sqrt(size),r+.33*slip]));

        // The waist band bows away from the flowers before dropping free.
        const span=1-loose;
        sash(fade,[
          [x,y,z-6,15,.38*side],
          [x+side*61*span,y-(left?13:27)*span+15*flutter,z-12,34,-.08],
          [x+side*124*span,y-(left?27:46)*span+59*flutter,56,40,-.38*side],
          [x+side*177*span,y-25*span+83*flutter,46,37,.44*side],
          [x+side*194*span,y+7*span+121*flutter,9,29,1.15*side]
        ]);

        const looseEnd=left?[
          [0,0,0,15,.2],[-46,12,20,33,.6],[-94,65,27,43,-.22],
          [-124,116,23,45,-.45],[-172,156,19,42,.31],[-202,194,12,43,1.42],
          [-174,232,10,39,2.5],[-106,240,22,34,3.48]
        ]:[
          [0,0,0,16,-.4],[18,54,4,33,.22],[2,104,20,44,.38],
          [-42,148,26,48,-.18],[-83,188,24,46,-.6],[-110,247,13,41,.1],
          [-94,295,9,42,1.45],[-45,324,25,33,2.68]
        ];
        tail(fade,looseEnd.map(([a,b,h,w,r],i)=>{
          const v=i/7,draw=ease(.09+v*.23,.95+v*.18,t);
          const wave=sin(PI*v), ripple=sin(9*v-6*t+side);
          const out=side*((275+60*pull)*v+22*wave*ripple);
          return [x+mix(a,out,draw)-side*145*v*loose,
            y+mix(b,135*v-66*wave+40*wave*ripple,draw)+(195*v-38*wave)*loose,
            z+h+10*wave+pull*25*wave*ripple, w*(1-.17*loose),
            mix(r,1.14*sin(7*v-4*t+side)+v*1.87,draw)];
        }));
      };
    }
    const knot=strip(32);
    function untie(t){
      const twist=ease(0,.35,t),draw=ease(.77,1.12,t);
      const center=300-10*twist+12*ease(.24,1.04,t);
      const angle=.35+.4*twist-1.5*draw,c=cos(angle),s=sin(angle),k=1-draw;
      knot(1-ease(.74,1,draw),[
        [-18,89,16,-.1],[-12,106,28,.35],[1,116,34,-.12],[12,109,28,-.41],[18,88,21,.31]
      ].map(([d,z,w,r])=>[288-s*d*k,center+c*d*k,z+10*twist,w*k,r]));
    }

    const motions=[veil(-1),veil(1),ribbon(-1),ribbon(1),untie];
    return time=>{
      const w=Math.min(1720,Math.max(640,Math.ceil(canvas.clientWidth*devicePixelRatio)));
      if(w!==canvas.width)renderer.setSize(w,Math.round(w*869.24/880),false);
      for(const move of motions)move(time);
      renderer.render(scene,camera);
    };
  }

  window.createUnravel=gift=>{
    const canvas=gift.querySelector('canvas');
    const flowers=document.getElementById('flowers');
    let time=0, target=0, last=0, rate=1, paint, dirty=true;
    function reset(){
      time=target=0;
      dirty=true;
      gift.className='';
      gift.dataset.phase='tied';
      flowers.style.removeProperty('scale');
      flowers.style.removeProperty('opacity');
    }
    function set(open,now,film){
      gift.classList.toggle('untied',open);
      target=open?duration:0;
      last=now;
      rate=film?1.57:1;
      dirty=true;
    }
    function render(now,still){
      if(!dirty&&time===target)return;
      const step=rate*Math.max(0,now-last);
      time=still?target:time<target?Math.min(target,time+step):Math.max(target,time-step);
      last=now;
      dirty=false;
      gift.classList.toggle('moving',time!==target);
      const phase=!time?'tied':time<.5?'loosening':time<1.5?'untying':time<2.69?'opening':time<duration?'bloom':'open';
      if(gift.dataset.phase!==phase)gift.dataset.phase=phase;
      const lift=sin(PI*ease(1.87,duration,time));
      flowers.style.scale=lift>0.001?String(1+.022*lift):'';
      canvas.hidden=time===duration;
      if(!paint){
        try{paint=dress(canvas,invalidate)}
        catch{
          // Keep the gift operable when the browser has no WebGL context.
          canvas.style.background='url("assets/renders/mint-tied.webp") center / contain no-repeat';
          canvas.style.inset='0';
          canvas.style.width=canvas.style.height='100%';
          paint=t=>{
            const cover=1-ease(.35,2.5,t);
            canvas.style.opacity=cover;
            flowers.style.opacity=1-cover;
          };
        }
      }
      if(!canvas.hidden)paint(time);
      else flowers.style.removeProperty('opacity');
    }
    function invalidate(){
      dirty=true;
      if(!gift.hidden&&time===target)render(last,false);
    }
    new ResizeObserver(invalidate).observe(gift);
    canvas.addEventListener('webglcontextrestored',()=>requestAnimationFrame(invalidate));
    return {reset,set,render};
  };
})();
