// The two masters are immutable textured GLBs reconstructed offline from the
// ChatGPT flower studies. A branch owns only its placement and deformation.
// All windows (including the extracted branch) share the same surface and UVs.
(() => {
  'use strict';
  const T=THREE,deg=Math.PI/180;
  const masters=new Map(),species=n=>n<16?'ranunculus':'anemone';
  const spec=n=>masters.get(species(n)).data;

  // Small reader specifically for the two embedded, single-primitive GLBs.
  // No model generator, view selection or texture animation runs here.
  function decode(bytes) {
    const header=new DataView(bytes),word=i=>header.getUint32(i,true);
    if(word(0)!==0x46546c67||word(4)!==2||word(8)!==bytes.byteLength)throw Error('Invalid flower asset');
    const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,word(12))));
    const binary=28+word(12);
    const {extras:data,primitives:[prim]}=json.meshes[0];
    const geo=new T.BufferGeometry();
    // Each surface in the shared GLB has a stable vertex range. Dye only
    // those labelled as petals, even where a black eye touches the rim.
    const mask=new Uint8Array(json.accessors[prim.attributes.POSITION].count);
    for(const p of data.parts)if(p.kind==='petal')mask.fill(1,p.first,p.first+p.vertices);
    geo.setAttribute('dyeMask',new T.BufferAttribute(mask,1));
    for(const [key,semantic,size] of [['position','POSITION',3],['normal','NORMAL',3],['uv','TEXCOORD_0',2]]){
      const a=json.accessors[prim.attributes[semantic]],v=json.bufferViews[a.bufferView];
      const offset=binary+(v.byteOffset||0)+(a.byteOffset||0);
      const stride=v.byteStride/4||size,arr=new Float32Array(a.count*size);
      const src=new Float32Array(bytes,offset,(a.count-1)*stride+size);
      for(let i=0;i<a.count;i++)for(let c=0;c<size;c++)arr[i*size+c]=src[i*stride+c];
      geo.setAttribute(key,new T.BufferAttribute(arr,size));
    }
    const a=json.accessors[prim.indices],v=json.bufferViews[a.bufferView];
    const id=a.componentType===5123?Uint16Array:Uint32Array;
    geo.setIndex(new T.BufferAttribute(new id(bytes,binary+(v.byteOffset||0)+(a.byteOffset||0),a.count),1));
    const fold=json.accessors[prim.targets[0].POSITION],d=json.bufferViews[fold.bufferView];
    // A stored GLB shape key pulls in the rim while keeping the socket fixed.
    const delta=new Float32Array(bytes,binary+(d.byteOffset||0)+(fold.byteOffset||0),3*fold.count);
    geo.morphTargetsRelative=true;
    geo.morphAttributes.position=[new T.BufferAttribute(delta,3)];
    const image=json.images[0],view=json.bufferViews[image.bufferView];
    const jpeg=new Uint8Array(bytes,binary+(view.byteOffset||0),view.byteLength);
    return {geo,data,jpeg};
  }
  async function install(name,bytes){
    const {geo,data,jpeg}=decode(bytes);
    let texture;
    if(typeof document!=='undefined'){
      const url=URL.createObjectURL(new Blob([jpeg],{type:'image/jpeg'}));
      try{texture=await new T.TextureLoader().loadAsync(url)}finally{URL.revokeObjectURL(url)}
    }else texture=new T.Texture();
    texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.anisotropy=4;
    // The studies include soft illumination. A broad fill across the normals
    // makes grazing angles legible without imposing a second set of shadows.
    const material=new T.MeshBasicMaterial({side:T.DoubleSide,map:texture});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 nFlower;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n nFlower=normalMatrix*normal;');
      shader.fragmentShader='varying vec3 nFlower;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 n=normalize(nFlower);
        float lambert=dot(n*sign(n.z),vec3(-.36,.59,.72));
        // Match the printed scarlet's deep folds and warm translucent rims.
        float lift=smoothstep(.09,.93,diffuseColor.r);
        vec3 pigment=mix(vec3(.33,.77,.52),vec3(.79,1.16,.98),lift);
        diffuseColor.rgb=diffuseColor.rgb*pigment*(.82+.22*lambert)+vec3(.003,.001,.001);
      `);
    };
    const mesh=new T.Mesh(geo,material);
    mesh.name='Petals';
    mesh.userData.petals=data.parts.filter(p=>p.kind==='petal');
    mesh.castShadow=true;mesh.receiveShadow=true;
    // The gallery has an alternate ChatGPT watercolour atlas in exactly
    // the same UV layout as the study. Keep the sockets and shape keys.
    const paints=new Map();
    let wash;
    if(typeof document!=='undefined'){
      try{
        wash=await new T.TextureLoader().loadAsync('assets/crimson/watercolour/'+name+'.webp');
        wash.colorSpace=T.SRGBColorSpace;wash.flipY=false;wash.anisotropy=4;
      }catch{ /* The embedded atlas also works offline. */ }
    }
    masters.set(name,{mesh,data,wash,paints});
  }
  const ready=typeof document==='undefined'?Promise.resolve():Promise.all(['ranunculus','anemone'].map(async name=>{
    const response=await fetch('assets/crimson/masters/'+name+'.glb');
    if(!response.ok)throw Error('Failed to load '+name);
    await install(name,await response.arrayBuffer());
  }));
  function make(n){
    const key=species(n),{mesh,data,wash,paints}=masters.get(key);
    const g=new T.Group();
    g.name='Crimson '+(n+1);
    g.userData={crimsonIndex:n,species:key,socket:[0,0,-data.base]};
    const flower=mesh.clone();
    if(wash){
      if(!paints.has(n)){
        const m=mesh.material.clone();
        m.map=wash;m.onBeforeCompile=mesh.material.onBeforeCompile;
        const light=[.82,.63,.94,.76,.62,1,.8,.72,1.08,.95,.74,.65,.69,1.04,.68,1,.88,.92,.78,.74][n];
        m.color.setRGB(light,light*(.86+light*.34),light*(1.54-light*.48));
        paints.set(n,m);
      }
      flower.material=paints.get(n);
    }
    g.add(flower);
    cup(g,crimsonMap.heads[n].cup);
    return g;
  }
  function cup(head,percent){
    head.children[0].morphTargetInfluences[0]=Math.min(1,Math.max(0,(percent||0)/100));
  }
  const quat=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x*deg,y*deg,z*deg,'YXZ'));
  function pose(n,yaw=0,tilt=0,roll=0){
    const h=crimsonMap.heads[n];
    return quat(0,0,roll).multiply(quat(-tilt,yaw,0)).multiply(quat(-h.tilt,h.yaw,h.roll));
  }
  function orient(head,s){
    cup(head,s.cup??crimsonMap.heads[s.crimsonIndex].cup);
    head.quaternion.copy(quat(-9,0,0)).multiply(pose(s.crimsonIndex,s.yaw-s.baseYaw,s.tilt-s.baseTilt,s.roll-s.baseRoll));
  }
  function dye(head,hex){
    // Linear midtones of the two watercolour atlases after scarlet shading.
    window.flora3D?.dye(head,hex,head.userData.species==='anemone'?.205:.24);
  }
  function release(head){
    dye(head,null);
    head.removeFromParent();
  }
  window.crimsonModel={spec,make,cup,orient,pose,dye,ready,install,release};
})();
