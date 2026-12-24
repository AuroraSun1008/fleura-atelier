// Measurements on the 975 px-wide inspection view of the 1044 x 1552 artwork.
// Each entry has a stable index, including the partly hidden heads at the rim.
(() => {
 // The same flower is cupped to a different extent on each branch.
 // Flower centres and full radii in the inspection view. The fitted rim
 // overlaps the next row, with wide faces staggered around the two focal blooms.
 const cups=[72,52,58,73,33,18,14,16,0,31,64,24,46,64,40,4,24,24,9,0];
 const crown=[
   [491,132,81],[716,226,82],[223,248,92],[687,310,78],[787,326,94],
   [154,416,108],[844,439,99],[351,205,129],[467,307,130],[620,392,111],
   [362,438,104],[216,546,126],[765,603,102],[654,613,107],[500,699,111],
   [511,525,126],[607,179,123],[248,350,123],[720,497,116],[348,612,130]
 ];
 const heads=[
 // bounding box, visible centre, reference family, closest library colour, pose, description
 [445,65,566,180,507,100,'bud','red-bud',11,49,73,'在顶端两朵花之间插入小花，收起外瓣，花心向上。'],
 [674,178,788,285,745,208,'cup','red-cup',42,29,-61,'将右上方的小花向外转，放在最高的银莲花后面。'],
 [141,184,277,303,204,210,'bud','red-bud',-23,46,137,'左上缘留一朵小花，花面仰起，顺着纸角向外。'],
 [646,259,760,361,704,287,'bud','red-bud',9,35,-42,'让这朵小花收得最紧，在银莲花右侧露出花心。'],
 [743,235,874,395,816,307,'dark','red-layers',42,20,-121,'右侧花面斜向右上，外缘顺着纸角。'],
 [59,342,211,528,130,403,'open','orange-red',-38,27,34,'花面向左上展开，靠近左侧银莲花。'],
 [791,370,926,553,877,430,'open','orange-red',55,17,-68,'靠右侧插，露出更多外瓣，让藤叶垂到侧面。'],
 [255,104,482,274,354,152,'dark','red-cup',-19,47,182,'上方的花面斜向左上，比 09 号略低一层。'],
 [335,194,601,425,486,270,'open','orange-red',6,17,-14,'上方主花保持盛开，花心朝前，稍稍仰起。'],
 [542,326,714,487,627,386,'cup','red-open',11,26,85,'用半收的花面过渡两朵主花和右侧银莲花。'],
 [294,378,455,510,372,418,'cup','red-bud',-17,20,98,'把外瓣向内收，正面偏左，填在两朵主花之间。'],
 [103,444,304,664,179,525,'dark','red-layers',-36,25,127,'向左转出外侧弧线，靠近左下的银莲花。'],
 [712,546,859,714,793,642,'dark','red-cup',38,-15,26,'右下缘的花面朝右下，让藤叶轻轻掩住外缘。'],
 [591,563,744,717,683,627,'bud','vermilion-bud',25,7,-82,'花冠收紧，放在下方主花右侧。'],
 [416,637,607,801,522,700,'cup','red-bud',13,-7,65,'把下方的花收成杯形，靠近纸襟的最低点。'],
 [388,423,627,642,523,524,'open','red-open',4,-1,0,'下方主花接近正面，留出浅绿色花心。'],
 [490,80,728,264,612,187,'poppy','anemone-half',8,-14,-24,'把上方银莲花略向下转，宽瓣微微收起。'],
 [125,248,342,442,250,360,'poppy','anemone-side',23,-17,53,'左侧银莲花朝向束心，左边的宽瓣向外展开。'],
 [637,377,854,600,734,504,'poppy','anemone-front',-18,-6,-69,'让右侧银莲花向左转，外瓣朝藤叶舒展。'],
 [209,525,466,750,348,640,'poppy','anemone-front',6,-3,18,'左下方银莲花开得最舒展。花心朝前，外缘贴近纸襟。']
 ].map(([l,t,r,b,eyeX,eyeY,family,sprite,yaw,tilt,roll,note],n)=>({
    l,t,r,b,eyeX,eyeY,family,sprite,yaw,tilt,roll,note,n,cup:cups[n],number:String(n+1).padStart(2,'0'),
    name:(n<16?'洋牡丹':'银莲花')+' '+String(n+1).padStart(2,'0'),
    label:n>=16?'红银莲花':'绯红洋牡丹'
 }));
 const x=v=>v*1000/975,y=v=>x(v)*1044/1552;
 const leaves=[[641,86,73],[762,177,51],[806,451,99],[821,726,155]];
 const blooms=[...leaves.map(([a,b,c])=>['olive',x(a),y(b),x(c),'菝葜藤叶']),
   ...heads.map(o=>[o.n>=16?'red-anemone':'red-ranunculus',x(crown[o.n][0]),y(crown[o.n][1]),x(crown[o.n][2]),o.label,o.sprite])];
 const order=[0,1,2,5,4,6,3,12,14,11,7,9,10,8,13,15,16,17,18,19];
 const mark=window.fleuraMarks['sample-0']={blooms,wrap:[['象牙色包纸',x(485),y(810),287],['红色欧根纱蝴蝶结',x(474),y(927),198]],zone:[380,488,592,496,362]};
 // Estimated depth in the tied bunch, in the same units as the stem paths.
 // The visible face is projected back to the measured x/y after changing depth.
 const depth=[-86,-93,-68,-32,-65,-50,-46,-57,14,-18,-23,2,-3,47,60,85,40,42,79,94];
 function register(s,i,f){
   const [id,u,v,r]=blooms[i],o=heads[i-4],z=o?depth[o.n]:[-88,-82,86,105][i];
   const perspective=9*Math.PI/180;
   const yaw=o?.yaw??s.yaw,tilt=o?.tilt??s.tilt,roll=o?.roll??s.roll;
   Object.assign(s,{x:450+(u-500)*.565,y:450+(30+v*.84-450-z*Math.sin(perspective))/Math.cos(perspective),
     size:r*.565/f.r,z,yaw,tilt,roll,baseYaw:yaw,baseTilt:tilt,baseRoll:roll});
   if(o){s.crimsonIndex=o.n;s.cup=o.cup}else s.crimsonPart=i;
 }
 window.crimsonMap={heads,order,depth,register,mark};
 const letter=window.floralLetters[0];
 letter.observed='十六朵绯红洋牡丹，杯形与舒展的花面交错。四朵黑心红银莲花在上、左、右和左下方围出一个不规则的菱形。藤叶从右侧垂出。';
 letter.lesson='先把外圈的小花向内收，再用第 09 和 16 朵洋牡丹抬起中心。把 17 至 20 号银莲花的黑色花心彼此错开。把包纸的前襟折成浅 V 形，在花脚上方系好半透明的红色纱结。';
})();
