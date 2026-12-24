// Place the current cuts in a 900-unit frontal frame. Coordinates here are
// independent of the camera and of the previously selected composition.
(() => {
  'use strict';
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const sprays=new Set(['delphinium','lavender','gladiolus','white-stock','white-mist','gypsophila']);
  const golden=Math.PI*(3-Math.sqrt(5));

  // Work in a unit silhouette first; head sizes and the vessel determine
  // the actual footprint. Even a pair gets a distinct gesture in each style.
  function silhouette(n,style){
    const airy=style==='meadow',tiered=style==='tiers';
    if(n===1)return [airy?[.42,-.25]:tiered?[-.08,-.56]:[0,0]];
    if(n===2)return airy?[[-.88,.44],[.89,-.89]]:tiered?[[-.53,-.91],[.53,.83]]:[[-.82,-.16],[.82,.22]];
    if(n===3)return airy?[[-1,.22],[.05,.66],[.79,-1]]:tiered?[[0,-1],[-.85,.65],[.85,.65]]:[[0,-.82],[-.79,.44],[.79,.45]];
    if(tiered){
      const rows=Math.max(2,Math.round(Math.sqrt(n*1.05))),points=[];
      let used=0;
      for(let j=0;j<rows;j++){
        const t=j/(rows-1);
        const count=Math.round(n*(j+1)/rows-.6*Math.sin(Math.PI*(j+1)/rows))-used;
        const width=count===1?0:.55+.33*t;
        for(let k=0;k<count;k++){
          const x=count===1?0:width*(2*k/(count-1)-1);
          points.push([x+.05*Math.sin(j*3+1),(2*t-1)*(n<6 ? .67 : .91)-.1*x*x+.05*Math.sin(k*2+j)]);
        }
        used+=count;
      }
      return points;
    }
    const points=Array.from({length:n},(_,i)=>{
      const a=golden*i+(airy?1.1:2.25),r=Math.sqrt(i/(n-1));
      return [r*Math.cos(a),r*Math.sin(a)];
    });
    // Balance the spiral, then draw the meadow's leading edge up to the
    // right. Its lower left cluster counterbalances the taller sprays.
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const centre=values=>(Math.min(...values)+Math.max(...values))/2;
    const cx=centre(xs),cy=centre(ys);
    return points.map(([u,v])=>{
      const x=u-cx,y=v-cy;
      return airy?[1.23*x-.03,.59*y-.76*x]:[x,y+.18*x*x];
    });
  }

  window.layoutStems=function layoutStems(data,style='round'){
    const spatial=data.version===2,airy=style==='meadow',tiered=style==='tiers';
    const vessel=window.vessels3D?.items.find(v=>v.id===data.vase);
    const wrapped=spatial&&vessel?.kind==='包装';
    const mouth=818-(vessel?.mouthY??230);
    const n=data.stems.length,shape=silhouette(n,style);
    const cuts=data.stems.map((stem,i)=>{
      const info=window.flora3D?.items.find(f=>f.id===stem.id);
      const size=stem.size??clamp(Math.sqrt(15/n),.53,1);
      const r=(info?.r??70)*size;
      const leaf=info?.kind==='枝叶',spray=leaf||sprays.has(stem.id);
      const priority=leaf?3:spray?2:info?.kind==='配花'?1:0;
      return {i,stem,size,r,spray,rank:priority-r/350};
    });
    const area=Math.sqrt(cuts.reduce((a,b)=>a+b.r*b.r,0));
    const halfW=clamp(area*1.28-46,82,wrapped?249:300);
    const halfH=clamp(area*(tiered?1.1:.96)-33,96,wrapped?140:179);
    const middle=wrapped?260:mouth*.535;
    // Put the focal flowers near the viewer. Leave long foliage on the
    // shoulders and in the upper contour, with room for its terminal leaves.
    const edge=([x,y])=>Math.hypot(x,y*.84)-.48*y;
    const slots=shape.sort((a,b)=>edge(a)-edge(b));
    cuts.sort((a,b)=>a.rank-b.rank).forEach((p,i)=>{
      const [u,v]=slots[i];
      p.x=p.anchorX=u*halfW;
      p.y=p.anchorY=middle+v*halfH;
    });
    // Relax collisions without losing the chosen silhouette. Taller tiers
    // can spread sideways but keep their distinct heights.
    const spacing=Math.min(airy?1:tiered ? .9 :.83,260/Math.max(1,area));
    for(let pass=0;pass<12;pass++){
      for(let i=0;i<n;i++){
        const a=cuts[i];
        for(let j=0;j<i;j++){
          const b=cuts[j],dx=a.x-b.x,dy=a.y-b.y;
          const d=Math.hypot(dx,dy)||.01;
          const push=Math.max(0,(a.r+b.r)*spacing/d-1)*.4;
          const sx=dx*push,sy=dy*push*(tiered ? .48 : 1);
          a.x+=sx;b.x-=sx;
          a.y+=sy;b.y-=sy;
        }
      }
      for(const p of cuts){
        p.x=clamp(.9*p.x+.1*p.anchorX,p.r-397,397-p.r);
        p.y=clamp(.9*p.y+.1*p.anchorY,p.r*1.45+18,wrapped?375:mouth-p.r-34-Math.abs(p.x)*.34);
      }
    }
    const stems=cuts.sort((a,b)=>a.i-b.i).map(({stem,size,x,y,r,spray},i)=>{
      const phase=golden*i;
      const z=clamp((y-middle)*.77+42*Math.sin(phase)+(spray?-50:17),-175,170);
      const factor=Math.min(1,(414-r)/(Math.hypot(x,z)||1));
      const dx=x*factor,dz=z*factor;
      const pose={...stem,size,x:Math.round(450+dx),y:Math.round(y),slot:clamp(dx/295,-1,1)};
      if(!spatial)return pose;
      return {...pose,z:Math.round(dz),yaw:Math.round(dx*.135+7*Math.sin(phase)),
        tilt:Math.round(11-dz*.075+5*Math.sin(phase)-(/tulip$/.test(stem.id)?10:0)),
        roll:Math.round((spray?-dx*.15:-dx*.04)+11*Math.sin(phase+.2))};
    });
    return spatial?{...data,stems,angle:0,elevation:10}:{...data,stems};
  };
})();
