// The ivory binding is shaped around the *actual* numbered stalks. Nothing
// below the bow represents a stalk here. All parts pivot around the same tie.
(() => {
  'use strict';
  const T=window.THREE, V=T.Vector3;
  const {PI,sin,cos,pow,abs,max,min}=Math, rad=PI/180;
  const knot=new V(-6,245,0), v=(x=0,y=0,z=0)=>new V(x,y,z);
  const clamp=x=>min(1,max(0,x));
  const bendSpecs=new WeakMap();
  const blank=()=>{};

  function grid(cols,rows,at){
    const pos=[],colour=[],index=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,t=j/rows,[x,y,z,c=1]=at(u,t,i,j);
      pos.push(x,y,z);colour.push(c,c,c);
      const a=j*(cols+1)+i;
      if(i&&j)index.push(a-cols-2,a-cols-1,a,a,a-1,a-cols-2);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colour,3));
    geo.setIndex(index);geo.computeVertexNormals();
    return geo;
  }

  // Clockwise from front. X and row are measured on the 975 x 1449 reference,
  // depth is inferred from the heads behind each edge. Unproject at 9 degrees.
  const edge=[
    [0,474,809,136],[18,598,750,124],[39,761,692,106],[55,864,636,85],
    [70,925,572,48],[86,956,489,17],[94,951,430,-12],[111,893,272,-72],
    [123,846,268,-113],[138,800,85,-152],[152,681,163,-174],[171,561,127,-182],
    [189,437,110,-185],[201,320,28,-171],[214,279,114,-153],[226,213,79,-134],
    [239,146,249,-105],[250,63,266,-74],[264,72,362,-27],[273,21,422,9],
    [285,48,547,45],[299,82,618,83],[320,224,693,113],[342,367,760,136],
    [360,474,809,136]
  ].map(([theta,x,y,z])=>[theta,(x-487.5)*565/975+6,
    123+(420-y*840/1449+z*sin(9*rad))/cos(9*rad),z]);
  function rimPoint(angle){
    const a=(angle+360)%360;
    let k=1;
    while(a>edge[k][0])k++;
    const [lo,x,y,z]=edge[k-1],[hi,X,Y,Z]=edge[k],f=(a-lo)/(hi-lo);
    return v(x+(X-x)*f,y+(Y-y)*f,z+(Z-z)*f);
  }
  // Round the changes in direction across adjacent paper corners.
  function lip(angle){
    return rimPoint(angle).multiplyScalar(.46)
      .addScaledVector(rimPoint(angle-3.3),.27)
      .addScaledVector(rimPoint(angle+3.3),.27);
  }
  // Smooth, camera-space diffuse lighting. No fibre, veins, hard cast
  // shadows or specular texture. The pale rim is part of the tonal ramp.
  function matte(hex,style='paper'){
    const t=new T.Color(hex);
    const gauze=style==='gauze',rose=gauze||style==='rose',green=style==='green';
    const material=new T.ShaderMaterial({
      uniforms:{pigment:{value:t},green:{value:green?1:0},rose:{value:rose?1:0},alpha:{value:gauze?.87:1}},
      transparent:gauze,depthWrite:!gauze,vertexColors:true,side:T.DoubleSide,
      vertexShader:`
        varying vec3 N;
        varying float tint;
        void main(){
          N=normalMatrix*normal;tint=color.r;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform vec3 pigment;uniform float alpha,rose,green;
        varying vec3 N;varying float tint;
        void main(){
          vec3 n=normalize(N+vec3(0.,0.,.0001));if(n.z<0.)n=-n;
          float lit=.5+.5*dot(n,normalize(vec3(-.57,.93,.6)));
          float glow=(1.-abs(n.z))*(1.-abs(n.z));
          vec3 rgb=pow(pigment,vec3(.454545));
          float blush=rose*.046;
          vec3 base=mix(rgb,vec3(1.,.828,.758),blush);
          float bright=.728+.247*lit+.29*(tint-.72);
          bright+=rose*(.18*(lit-.72)+.38*(tint-.74));
          bright+=green*.08;
          vec3 light=base*bright;
          light=mix(light,vec3(1.,.964,.937),.045+.081*glow+.04*lit+green*.07);
          float sheen=smoothstep(.77,1.27,tint)*(.22+.78*lit);
          light+=rose*sheen*vec3(.12,.22,.17);
          light+=rose*glow*.057;
          gl_FragColor=vec4(pow(max(light,vec3(0.)),vec3(2.2)),alpha);
          #include <colorspace_fragment>
        }`
    });
    return material;
  }
  function add(pivot,geo,kind){
    const mat=matte(0xffffff,kind==='gauze'?'gauze':pivot.name==='bow'?'rose':'paper');
    const m=new T.Mesh(geo,mat);
    m.name=kind;m.userData.partId=pivot.name;m.receiveShadow=false;
    pivot.add(m);
    bendSpecs.set(m,{kind,amount:0,rest:geo.attributes.position.array.slice()});
    return m;
  }
  function panel(pivot,k,inner){
    const count=inner?7:5,spread=inner?1.30:1.36;
    const center=(k+(inner?.28:.5))*360/count;
    const span=180*spread/count;
    const h=sin(k*43.1),order=inner?1:0;
    function sample(u,t,down=false){
      const s=2*u-1,ang=center+s*span,theta=ang*rad;
      const f=cos(theta);
      const ridge=sin(s*4.7+t+k)+.16*cos(9*s+t*4+3*k);
      const crimp=sin(theta*13+t*1.3);
      const radius=inner?35:39;
      if(down){
        const r=radius+t*(22+3*h+2*s+1.5*ridge);
        return [r*sin(theta)-t*6,-t*(89+5*h+4*s),r*cos(theta),
          (.42+.52*t)*(1+.09*ridge)];
      }
      const p=lip(ang);
      const point=1-abs(s-.14*h);
      const rise=inner?-8+point*11:-21+22*point;
      const drop=f>0?max(0,f)**4:0;
      const far=clamp(.52-.67*f);
      const nominal=p.y*(1.14-.156*far)+rise+7*h*(1-drop)+2.4*ridge;
      const y=t*(nominal+(inner?3:-4)*drop);
      const gather=1-Math.exp(-y/33);
      // Folded sheets build thickness outwards from the waist, then turn
      // almost vertical beside the outer flowers. The inner folds sit lower.
      const tx=t+.21*sin(PI*t)*(1-.67*drop),tz=t+(.21-.392*drop)*sin(PI*t);
      // The side crowns are wider than their printed outlines. Leave room
      // for the backs of the outer petals when the paper turns away.
      const shoulder=clamp((.42-f)/.62)*sin(theta)**2;
      p.x*=1.01-.022*far+.13*shoulder;
      p.z*=1.14+.18*drop+.30*shoulder+.13*max(0,-f);
      let x=radius*sin(theta)*(1-tx)+p.x*tx;
      let z=radius*cos(theta)*(1-tz)+p.z*tz;
      const fold=(inner?-4:6)+1.3*crimp*(1-t)+t*(4.5*ridge+3*s+2*h);
      const offset=gather*fold;
      x+=sin(theta)*offset;z+=f*offset;
      const shadow=(.31+.68*gather)*(.98+.17*ridge+.088*crimp*(1-t)-.14*order-.17*abs(s)**4);
      return [x,y,z,shadow];
    }
    const cols=72;
    add(pivot,grid(cols,24,(u,t)=>sample(u,t)),'fold');
    if(!inner)add(pivot,grid(cols,10,(u,t)=>sample(u,1-t,true)),'skirt');
  }

  // The organza loops are strips with a continuous local frame, tied in front
  // of the paper. The two lengths of fabric fold differently under gravity.
  function organza(pivot){
    add(pivot,grid(80,12,(u,t)=>{
      const a=u*2*PI,r=42+abs(t-.5)*9+1.25*cos(5*a+t*3);
      return [r*sin(a),(t-.5)*26+1.4*sin(3*a),r*cos(a),.71+.22*sin(t*PI)];
    }),'sash');
    function ribbon(points,sign,loop){
      const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>v(sign*x,y,z)));
      const rows=74,width=26,centres=path.getPoints(rows);
      const tangents=centres.map((p,i)=>path.getTangent(i/rows));
      const across=tangents.map((d,i)=>{
        const t=i/rows;
        const a=loop?.71*sin(2*PI*t+.18*sign)-.16*sign:.91*sin(6.93*t+.55*sign)+.28;
        // Transport the band across the rounded turn of a loop so the
        // broad face is visible on both sides of the knot.
        const x=loop?v(-.17*sign,1,.29):v(-d.y,d.x,0);
        x.addScaledVector(d,-x.dot(d)).normalize().applyAxisAngle(d,a);
        return x;
      });
      const geo=grid(width,rows,(u,t,i,j)=>{
        const s=2*u-1,edge=abs(s);
        const p=centres[j].clone(),d=tangents[j],ac=across[j];
        const w=loop?12+23*sin(PI*t)**.7:11+21*sin(t*PI*.93)**.7;
        p.addScaledVector(ac,w*s);
        const face=v().crossVectors(d,ac).normalize();
        const pleat=sin(4.9*s+2*t+sign)+.18*sin(11*s+4*t);
        p.addScaledVector(face,(3+1.2*sign)*pleat-edge**2*4.6);
        if(!loop)p.y+=t**7*(s*sign*21);
        const light=(.78+.22*pleat+.18*sin(10*t+sign)+.26*edge**5)*(.66+.43*sin(PI*t));
        return [p.x,p.y,p.z,light];
      });
      const strip=add(pivot,geo,'gauze');
      strip.renderOrder=loop?2:1;
    }
    ribbon([[4,6,75],[49,29,95],[99,31,100],[125,14,111],[118,-5,124],[69,-1,109],[5,5,76]],1,true);
    ribbon([[4,6,72],[50,30,91],[101,41,101],[130,26,113],[123,4,125],[82,-2,112],[5,4,73]],-1,true);
    ribbon([[0,4,78],[27,-43,99],[51,-87,115],[80,-147,96],[79,-201,76],[90,-224,64]],1,false);
    ribbon([[0,3,76],[31,-38,101],[64,-89,112],[84,-141,106],[97,-193,91],[103,-237,59]],-1,false);
    add(pivot,grid(60,25,(u,t)=>{
      const a=2*PI*u,b=PI*(t-.5),r=cos(b)**.6*(1+.043*sin(7*a+2*t));
      return [15*r*sin(a),6+14*sin(b),66+32*r*cos(a),.71+.1*sin(3*a+2*t)];
    }),'knot');
  }
  function bend(mesh,amount){
    const spec=bendSpecs.get(mesh);
    if(!spec||spec.amount===amount)return;
    const {kind,rest}=spec,geo=mesh.geometry,p=geo.attributes.position;
    spec.amount=amount;p.array.set(rest);
    if(amount)for(let i=0;i<rest.length;i+=3){
      const x=rest[i],y=rest[i+1],z=rest[i+2],r=Math.hypot(x,z);
      if(kind==='gauze'){
        const a=amount*min(1,Math.hypot(x,y)/165);
        p.setXYZ(i/3,x*(1-.23*a),y+.25*a*abs(y),z+a*abs(x)*.68);
      }else if(kind==='fold'||kind==='skirt'){
        const h=abs(y),crease=kind==='skirt'?21:36+.13*r;
        if(h<crease)continue;
        const a=amount*1.45*clamp((h-crease)/144);
        const reach=h-crease,rotate=reach*sin(a),f=1+rotate/max(10,r);
        p.setXYZ(i/3,x*f,Math.sign(y)*(crease+reach*cos(a)),z*f);
      }
    }
    p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
  }
  function update(group,ribbon,layers={}){
    for(const part of vessels3D.parts('ivory',ribbon)){
      const joint=group.getObjectByName(part.id),opts=layers[part.id]||{};
      joint.visible=!opts.hidden;
      joint.position.copy(knot).add(v(opts.x||0,opts.y||0,opts.z||0));
      joint.rotation.set(-(opts.tilt||0)*rad,(opts.yaw||0)*rad,(opts.roll||0)*rad,'YXZ');
      // The original letter prescribes 113% paper and 135% bow. The
      // measured dimensions already account for these two values.
      const isBow=part.id==='bow',scale=(opts.scale||100)/(isBow?135:113);
      joint.scale.set(scale,isBow?scale:1,scale);
      for(const mesh of joint.children){
        mesh.raycast=joint.visible?T.Mesh.prototype.raycast:blank;
        const source=opts.color||part.color;
        const pigment=mesh.material.uniforms.pigment.value;
        pigment.set(source);
        if(!opts.color){
          if(!isBow)pigment.set(mesh.name==='skirt'?'#ddbd9e':part.id.startsWith('lining')?'#fff1e3':'#f2d7b2');
          else if(source==='#b62337')pigment.set('#a02d36');
        }
        bend(mesh,max(-1,min(1,(opts.fold||0)/100)));
      }
    }
    return group;
  }
  function build(ribbon,layers={}){
    const group=new T.Group();group.userData.crimson=true;group.name='ivory';
    for(const part of vessels3D.parts('ivory',ribbon)){
      const pivot=new T.Group();
      pivot.name=pivot.userData.partId=part.id;
      group.add(pivot);
      if(part.id==='bow')organza(pivot);
      else panel(pivot,Number(part.id.split('-')[1])-1,part.id.startsWith('lining'));
    }
    return update(group,ribbon,layers);
  }
  // Four smilax cuttings. The measured leaf tips are converted into the
  // same local radius as the indexed blossoms so they can be edited in 3D.
  const cuttings=[
    [[641,86,73],[[688,124,-.12],[672,96,0],[666,69,.15],[647,58,.19],[589,80,.11]],
      [[1,[626,42],12],[2,[619,22],12],[3,[602,78],13]]],
    [[762,177,51],[[708,191,0],[721,159,.09],[742,139,.15],[766,137,.06]],
      [[1,[810,226],23],[2,[785,153],12],[3,[727,146],8]]],
    [[806,451,99],[[711,366,-.28],[771,395,.16],[808,434,.43],[854,470,.52],[853,548,.36]],
      [[1,[736,408],12],[3,[906,533],20],[4,[843,501],9]]],
    [[821,726,155],[[852,534,-.07],[862,591,.21],[851,680,.36],[790,778,.53],[743,818,.43],[707,905,.29]],
      [[1,[810,628],18],[1,[911,654],20],[2,[858,767],13],[3,[717,827],18],[4,[799,871],11]]]
  ];
  function twig(points,radius){
    const path=new T.CatmullRomCurve3(points);
    const mesh=new T.Mesh(new T.TubeGeometry(path,34,radius,7,false),
      new T.MeshBasicMaterial({color:0x849889}));
    return mesh;
  }
  function vine(n){
    const g=new T.Group(),[[x,y,r],nodes,leaves]=cuttings[n];
    const point=([u,t,z])=>v((u-x)/r,(y-t)/r,z);
    const points=nodes.map(point);g.userData.socket=points[0];
    g.add(twig(points,1.64/r));
    leaves.forEach(([i,[tx,ty],w],k)=>{
      const base=points[i],tip=point([tx,ty,base.z+.14*cos(k*3+n)]);
      const spine=tip.clone().sub(base);
      const lateral=v(-spine.y,spine.x,0).normalize().applyAxisAngle(spine.clone().normalize(),.47*sin(2.8*k+n));
      const world=grid(16,20,(u,t)=>{
        const s=2*u-1,blade=pow(sin(t*PI),.67)*(1.3-.59*t);
        const p=base.clone().addScaledVector(spine,t)
          .addScaledVector(lateral,(s*blade+.4*sin(PI*t))*w/r);
        p.z+=(sin(PI*t)*.45-s*s*.24)*w/r;
        return [p.x,p.y,p.z,.58+.34*t+.08*s];
      });
      const leaf=new T.Mesh(world,matte(0x899e88,'green'));
      g.add(leaf);
    });
    return g;
  }
  function vineStalk(n,end,base){
    const from=base||knot.clone().add(v(7+n*3,0,-9));
    const shoulder=[v(24,529,-96),v(98,524,-99),v(148,526,-25),v(189,483,-12)][n];
    if(base)shoulder.lerp(from.clone().lerp(end,.76),.8);
    const path=[from,from.clone().lerp(shoulder,.47),shoulder,end];
    if(n===2&&!base)path.splice(3,0,v(141,541,32));
    if(n===3&&!base)path.splice(3,0,v(209,487,43),v(219,487,77));
    return twig(path,1.13);
  }
  function dye(group,hex){
    // Each leaf owns its matte pigment. The twig uses a separate material.
    for(const part of group.children){
      const pigment=part.material.uniforms?.pigment;
      if(pigment)pigment.value.set(/^#[\da-f]{6}$/i.test(hex)?hex:0x899e88);
    }
  }
  function dispose(group){
    group.traverse(mesh=>{
      if(!mesh.isMesh)return;
      mesh.material.dispose();mesh.geometry.dispose();bendSpecs.delete(mesh);
    });
  }
  window.crimsonWrap={build,update,dispose,vine,vineStalk,dye};
})();
