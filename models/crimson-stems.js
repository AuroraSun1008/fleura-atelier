// One continuous, numbered stem from each calyx to its own cut. Coordinates
// follow spatial.js (+Y up, +Z towards the eye). No detached decorative bundle.
(() => {
  'use strict';
  const T = window.THREE;
  const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const {PI,cos,sin,min,max} = Math;
  const TAU = PI*2;
  const waist = vec(-6,245,0);
  const pitch = PI/20;
  const clamp = t => min(1,max(0,t));
  const bendAngle = angle => Number.isFinite(angle)?min(60,max(-60,angle)):0;

  // Row = flower number minus one. Each cut is placed on the 975 px artwork
  // in the 9° camera. Hidden cuts, depths and paths inside the paper are
  // inferred. The two bend offsets keep the unedited upper stems separated.
  // Slot 0–12 outer ring, 13–18 inner ring, 19 centre.
  // slot, cut u, cut v, depth, shoulder dx, shoulder dz
  const routes = [
    [ 9,450,1289,-51, -3, -9], // 01
    [10,489,1275,-49,  4,-10],
    [ 7,378,1270,-22,  0,  0],
    [ 3,435,1315, 52,  1, 24],
    [11,521,1278,-35, -4,-14],
    [ 6,364,1275,  1,  9,-16],
    [12,544,1271,-19,  4,-13],
    [17,428,1284,-22,  9,-26],
    [19,458,1294,  0, -1, -4], // 09
    [ 2,494,1313, 47, 22, 14],
    [ 8,406,1290,-42, -5,  1],
    [ 5,389,1301, 22,-11, 24],
    [ 0,553,1275,  4, 10, 42],
    [13,506,1308,  1, -1, 16],
    [14,474,1293, 24, 25, 44],
    [18,471,1287,-23,  6,-15], // 16
    [15,443,1281, 22, 34, 32],
    [16,409,1292,  1, 31,  0],
    [ 1,536,1290, 28, 20,  5],
    [ 4,410,1249, 37,  0,  3]  // 20
  ];
  function plan(n,extra) {
    const [slot,u,v,z,dx,dz] = routes[n];
    const a = PI/6 + TAU*(slot<13 ? slot/13 : (slot-13)/6);
    const r = slot<13 ? 25 : slot<19 ? 12 : 0;
    const tie = waist.clone().add(vec(cos(a)*r,0,sin(a)*r));
    const cut = vec((u-487.5)*565/975,368+(420-v*840*1044/(1552*975)+z*sin(pitch))/cos(pitch),z);
    if(extra>0){
      const theta=extra*2.39996,radius=34+10*Math.floor((extra-1)/13);
      tie.copy(waist).add(vec(cos(theta)*radius,0,sin(theta)*radius));
      cut.set(-6+cos(theta)*radius*1.45,49+8*sin(theta*3),sin(theta)*radius*1.4);
    }
    return {slot,u,v,dx,dz,tie,cut};
  }

  function path(n,socket,outward,radius,opts={}) {
    const {tie,cut,dx,dz} = plan(n,opts.extra);
    const goal = opts.base || tie;
    const d = socket.distanceTo(goal);
    // The first control follows the moving flower's own axis. The rest
    // relaxes towards the bound portion without moving its slot or foot.
    const neck = socket.clone().addScaledVector(outward,-min(radius*1.5,d*.56));
    const shoulder = socket.clone().lerp(goal,.2);
    shoulder.y -= (socket.y-goal.y)*.28;
    const approach = goal.clone();
    if(!opts.base){
      shoulder.x += dx;
      shoulder.z = .58*neck.z - 28 + dz;
      approach.lerp(waist,-.11);
    }else{
      shoulder.x += dx*.2;
      shoulder.z = .5*(neck.z + goal.z) + dz*.15;
    }
    approach.y += min(92,d*.245);
    const points = [];
    const rows = opts.coarse ? 22 : 40;
    for(let k=0;k<=rows;k++){
      const t=k/rows,u=1-t;
      points.push(socket.clone().multiplyScalar(u**4)
        .addScaledVector(neck,4*t*u**3).addScaledVector(shoulder,6*t*t*u*u)
        .addScaledVector(approach,4*t*t*t*u).addScaledVector(goal,t**4));
    }
    const bend=bendAngle(opts.bend);
    if(bend){
      // Bow only the neck and shoulder, normal to the socket-to-knot chord.
      // Use the sagitta of the requested arc with a smooth asymmetric fade.
      // The two end rings and their neighbours stay fixed at either end.
      const right=vec(socket.y-goal.y,goal.x-socket.x,0);
      if(right.lengthSq()<1e-8)right.set(1,0,0);
      right.normalize().multiplyScalar(d*.5*Math.tan(bend*PI/720));
      for(let i=2;i<rows-1;i++){
        const t=(i-1)/(rows-2);
        points[i].addScaledVector(right,(t/.375)**3*((1-t)/.625)**5);
      }
    }
    if(!opts.base){
      // Common tangent above and below the knot. There is no seam in the
      // geometry. Lower stems flare out towards their individual end cuts.
      const control = tie.clone().lerp(approach,-.33);
      const bow = tie.clone().lerp(cut,.56).add(vec(3*sin(n*3.1),0,2*cos(n*4.7)));
      const lower = new T.CubicBezierCurve3(tie,control,bow,cut);
      const count = opts.coarse ? 9 : 17;
      for(let k=1;k<=count;k++)points.push(lower.getPoint(k/count));
    }
    // Close-up and full bouquet use the same curve, trimmed by arc length.
    if(opts.length>0){
      let left=opts.length;
      for(let i=1;i<points.length;i++){
        const gap=points[i].distanceTo(points[i-1]);
        if(left<=gap){
          points[i]=points[i-1].clone().lerp(points[i],left/gap);
          points.length=i+1;break;
        }
        left-=gap;
      }
    }
    return points;
  }

  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:1,metalness:0
  });
  const green=[0x707f60,0x788265,0x718669,0x83896f,0x737d60,0x6c7e5f];
  const color = hex => new T.Color(hex);

  // Sweep a smooth circular section in a parallel-transported frame.
  // Stem, sloped cut and simple leaf blades share a single indexed mesh per flower.
  function build(n,socket,outward,radius,opts={}) {
    const points=path(n,socket,outward,radius,opts);
    const bend=bendAngle(opts.bend);
    // Transport along the rest curve, then tilt each ring towards its new
    // tangent. This also locks the cut's bevel and the leaves' attachment
    // points to the same material coordinates as the user bends the shaft.
    const rest=bend&&!opts.length?path(n,socket,outward,radius,{...opts,bend:0}):points;
    const {tie,slot,cut:footPoint}=plan(n,opts.extra);
    const cut=points[points.length-1];
    const number=String(n+1).padStart(2,'0');
    const group=new T.Group();
    group.name='stem-'+number;
    group.userData={index:n,number,slot,bend,path:points,socket:points[0],tie:opts.base?null:tie,cut};
    const xyz=[],rgb=[],indices=[];
    function vertex(p,c,light=1) {
      xyz.push(p.x,p.y,p.z);
      rgb.push(c.r*light,c.g*light,c.b*light);
      return xyz.length/3-1;
    }
    const distances=[0];
    for(let i=1;i<points.length;i++)
      distances.push(distances[i-1]+rest[i].distanceTo(rest[i-1]));
    const length=distances[distances.length-1];
    const phase=n*2.39996;
    const sides=opts.coarse?12:24;
    const size=min(radius*.083,3.43+.21*sin(1.99*n));
    const tip=color(n<16?0x65755b:0x677968),foot=color(green[n%green.length]);
    let axis=outward.clone().normalize().negate();
    // Bind the leaf and section frame to the head, including its roll.
    // The fallback transports +X by the shortest arc from the local face.
    const basis=opts.orientation || new T.Quaternion().setFromUnitVectors(vec(0,0,1),outward);
    const normal=vec(1,0,0).applyQuaternion(basis);
    const tangent=vec(),section=vec();
    const binormal=vec();
    const q=new T.Quaternion();
    const vector=vec(),p=vec();
    const angle=.25+.12*cos(n*3);
    const fullCut=!opts.base && cut.distanceToSquared(footPoint)<1e-6;
    for(let i=0;i<points.length;i++){
      const dist=distances[i];
      const radial=points[i];
      if(i){
        const dir=rest[min(i+1,rest.length-1)].clone().sub(rest[i-1]);
        if(dir.lengthSq()>1e-8){
          dir.normalize();
          normal.applyQuaternion(q.setFromUnitVectors(axis,dir));
          axis=dir;
        }
      }
      tangent.copy(axis);section.copy(normal);
      if(i&&points!==rest){
        tangent.subVectors(points[min(i+1,points.length-1)],points[i-1]);
        if(tangent.lengthSq()>1e-8){
          tangent.normalize();
          section.applyQuaternion(q.setFromUnitVectors(axis,tangent));
        }else tangent.copy(axis);
      }
      binormal.crossVectors(tangent,section);
      const mature=clamp(dist/220);
      const tint=tip.clone().lerp(foot,mature);
      // Darken the narrow tied area and brighten the stem emerging below.
      const occlusion=opts.base ? .89 : 1-.19*Math.exp(-(((radial.y-225)/84)**2));
      const r=size*(.72+.25*mature);
      const bevel=fullCut?clamp((dist-length+14)/14):0;
      for(let k=0;k<sides;k++){
        const a=k*TAU/sides;
        vector.copy(section).multiplyScalar(cos(a)).addScaledVector(binormal,sin(a));
        p.copy(radial).addScaledVector(vector,r);
        p.addScaledVector(tangent,r*bevel*angle*cos(a+phase));
        const j=vertex(p,tint,occlusion);
        if(i){
          const next=k+1===sides?j+1-sides:j+1;
          indices.push(j-sides,next-sides,j,j,next-sides,next);
        }
      }
    }
    // Seal both ends without internal surface detail.
    const last=(points.length-1)*sides;
    const top=vertex(points[0],tip);
    const centre=vertex(cut,color(0x9ba485));
    for(let k=0;k<sides;k++){
      const next=(k+1)%sides;
      indices.push(top,next,k,centre,last+k,last+next);
    }

    // Leave air between flower heads. A few flat leaves per stem share a
    // single quiet gradient across the entire blade, without vein detail.
    if(opts.leaves!==false && length>radius*.38){
      const x=vec(1,0,0).applyQuaternion(basis);
      const y=vec(0,1,0).applyQuaternion(basis);
      const count=n%3===2?1:2,rows=opts.coarse?9:16;
      for(let b=0;b<count;b++){
        const a=phase+2.35*b;
        const aim=x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a));
        const side=vec().crossVectors(outward,aim).applyAxisAngle(aim,.35*sin(a));
        const arc=min(length,radius*(.38+.13*b));
        const start=distances.findIndex(h=>h>=arc);
        const along=(arc-distances[start-1])/(distances[start]-distances[start-1]);
        const root=points[start-1].clone().lerp(points[start],along);
        const span=radius*(1.04+.23*sin(37*a)+.09*cos(n*5));
        const dark=color(0x516451),light=color(b?0x82927b:0x8b9d84);
        for(let j=0;j<=rows;j++){
          const t=j/rows;
          const centre=root.clone().addScaledVector(aim,span*t)
            .addScaledVector(outward,.18*span*sin(t*PI*.67)).addScaledVector(side,.13*span*sin(PI*t));
          const width=span*.19*Math.pow(max(0,sin(t*PI)),.86);
          const tint=dark.clone().lerp(light,t);
          // Share a single vertex at each tapered tip. A collapsed two-point
          // row would leave a zero-area triangle and an undefined normal.
          if(j===0 || j===rows){
            const tip=vertex(centre,tint);
            if(j)indices.push(tip-2,tip-1,tip);
          }else{
            vertex(p.copy(centre).addScaledVector(side,-width),tint);
            const h=vertex(p.copy(centre).addScaledVector(side,width),tint);
            if(j===1)indices.push(h,h-1,h-2);
            else indices.push(h-3,h-2,h,h,h-1,h-3);
          }
        }
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const mesh=new T.Mesh(geometry,material);
    mesh.name=group.name+'-sweep';
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData={crimsonStem:n,slot,tubeSides:sides};
    group.add(mesh);
    return group;
  }
  function dispose(group) {
    group?.traverse(node=>{if(node.isMesh)node.geometry.dispose()});
  }
  window.crimsonStems={build,path,plan,dispose,bendAngle};
})();
