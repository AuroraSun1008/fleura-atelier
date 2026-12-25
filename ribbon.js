// Silk follows a tilted ellipse around the binding. Split by depth at the two tangents.
(() => {
  const planes=['silk-back','silk-front'].map(id=>document.getElementById(id).getContext('2d'));
  const {sin,cos,PI}=Math;
  const colors=[
    ['#721526','#dd5c51','#ffb894'],['#93555b','#dca5a3','#fff0dd'],
    ['#c38719','#ffdf69','#fff7db'],['#585d97','#b8c5f4','#fff'],
    ['#ac9e83','#eee4cf','#fffef2'],['#81133f','#d85479','#ffb4c5'],
    ['#423947','#736a7c','#d3cad9'],['#5b958c','#b6decc','#effff2'],
    ['#b1a582','#f1e4c6','#fffdf1']
  ];
  let W,H,scale;
  window.drawSilk=(time,id,amount,energy,tilt,box)=>{
    if(W!==innerWidth||H!==innerHeight){
      W=innerWidth;H=innerHeight;scale=Math.min(1.6,devicePixelRatio);
      for(const c of planes){
        c.canvas.width=Math.round(W*scale);c.canvas.height=Math.round(H*scale);
        c.setTransform(scale,0,0,scale,0,0);
      }
    }
    for(const c of planes)c.clearRect(0,0,W,H);
    if(amount<.01)return;
    const end=id===colors.length-1;
    const size=end?Math.min(W*.52,H*.92):Math.min(W*(W<=H?.42:.184),box.width*.77);
    const radius=size*(1+.68*energy+.042*sin(time*.96));
    const x0=end?W/2:box.x+box.width*.5;
    // Encircle the folded paper below the four anemones on the first letter.
    const y0=end?H*.745:box.y+box.height*(id===0?.508+.017*sin(time*.75):.414+.049*sin(time*.75));
    const angle=end?.028*sin(time):.138+.127*sin(time*.76)+.24*energy+tilt*.035;
    const anim=time*1.2+energy*2.6;
    const [low,high,shine]=colors[id];
    function point(t){
      const cs=cos(t),sn=sin(t);
      const x=radius*cs;
      const y=radius*((end?.111:.152)*sn+.051*sin(3*t-anim)+.02*sin(4*t+anim));
      const twist=.5+.5*sin(t*3-anim+.5);
      const thick=Math.min(10,size*.034)*(.23+.77*twist)*(.92+.17*sn);
      const lean=sin(2*t+anim)*1.25;
      const d=x0+x*cos(angle)-y*sin(angle),h=y0+y*cos(angle)+x*sin(angle);
      let dx=thick*(lean*.32+.2*cs),dy=thick*(.82+.14*sn);
      return [d-dx,h-dy,d+dx,h+dy];
    }
    for(const [plane,ctx] of planes.entries()){
      const front=plane===1;
      const start=front?0:PI,finish=start+PI;
      // A single loop crosses the near side in a shallow arc. Vary the
      // twist instead of clipping a gap across the face of the bouquet.
      {
        const list=[];
        for(let i=0;i<=85;i++)list.push(point(start+(finish-start)*i/85));
        function outline(f,g){
          ctx.beginPath();
          for(let i=0;i<list.length;i++){
            const [a,b,c,d]=list[i];
            ctx.lineTo(a+(c-a)*f,b+(d-b)*f);
          }
          for(let i=list.length-1;i>=0;i--){
            const [a,b,c,d]=list[i];
            ctx.lineTo(a+(c-a)*g,b+(d-b)*g);
          }
          ctx.closePath();
        }
        ctx.globalAlpha=amount*(front?.84:.75);
        const gradient=ctx.createLinearGradient(x0-radius,y0,x0+radius,y0);
        gradient.addColorStop(0,low);
        for(let i=1;i<13;i++){
          let v=i/13+.026*sin(anim+i);
          gradient.addColorStop(v,[high,shine,high,low][i%4]);
        }
        gradient.addColorStop(1,low);ctx.fillStyle=gradient;
        outline(0,1);ctx.fill();
        ctx.globalAlpha=amount*.34;ctx.fillStyle=shine;outline(0,.11);ctx.fill();
        ctx.globalAlpha=amount*.38;ctx.fillStyle=low;outline(.77,1);ctx.fill();
      }
    }
  };
})();
