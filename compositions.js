// Additional interpretations and the progressive geometry of a table centerpiece.
(() => {
  const work=(id,title,vase,paper,ribbon,rows,elevation=9)=>({
    version:2,title,vase,paper,ribbon,angle:0,elevation,
    stems:rows.map(([species,x,y,z,size,yaw=0,tilt=10,roll=0,crystals=0,opening=0],i)=>({
      id:species,x,y,z,size,yaw,tilt,roll,crystals,opening,seed:i*347+32,
      uid:id+'-'+i,slot:(x-450)/360,flip:false
    }))
  });
  const extras=window.extraStudies=[];
  function add(id,name,author,slug,style,tone,size,shape,vase,paper,ribbon,observed,lesson,rows){
    extras.push({id,example:true,style,tone,size,shape,author,source:'https://v.douyin.com/'+slug+'/',observed,lesson,
      data:work(id,name,vase,paper,ribbon,rows)});
  }
  add('autumn','秋染烟霞','均均思密达','h1SdcJ6ppqE','新中式','明艳','大型','不对称式','plum','linen','#a12b42',
    '作者标注大菊。正面能看到四朵较大的粉紫、粉白菊花，玫红小花疑似康乃馨。金橙色细叶品种难以确定，这里用金色羽蕨表现。灰紫色大瓶有浅金花叶纹。',
    '先让一朵紫菊略低于其余花头，遮住一小段瓶口。三朵大菊分放左上、左前和右侧。最后把金色细枝向两侧斜放，别盖住瓶身的纹饰。',[
    ['gold-fern',185,254,-115,1.24,-24,8,55],['gold-fern',552,153,-145,1.18,4,8,-24],
    ['gold-fern',694,273,-64,1.17,17,4,-57],['gold-fern',653,389,52,1.1,29,0,-74],
    ['gold-fern',239,420,47,1.15,-13,2,72],['gold-fern',292,215,-114,1.02,-19,8,35],
    ['carnation',526,209,-92,.91,15,18],['carnation',631,179,-107,.91,25,14],
    ['carnation',612,261,-48,.96,12],['carnation',208,294,-32,.91,-42],
    ['carnation',655,436,-18,.75,27],['carnation',294,439,-6,.79,-23],
    ['purple-mum',355,209,-5,1.09,-16,13],['pink-mum',303,346,84,.99,-33,14],
    ['lisianthus',468,278,66,.96,17],['pink-mum',569,347,95,1.09,20,18],
    ['purple-mum',418,421,164,1,2,-9]]);
  add('brilliant','月光来信','BlessYou-Flora','0xWSVyG-oGg','视觉系','浅色','小型','圆形','polka','snow','#302833',
    '白重瓣百合的外瓣散贴透明水钻，细长绿叶探出纸边。黑色内纸、白底黑点外纸和黑缎带让白花更醒目。',
    '先把三朵百合放成松散的倒三角，花面分别向两边偏转。选一枝试试「点缀」和「满钻」，从侧面检查水钻是否在外层花瓣上。',[
    ['grass',307,185,-122,.86,-6,7,15],['grass',580,172,-127,.82,5,8,-32],
    ['double-lily',331,247,-32,1.28,-18,17,-12,2],['double-lily',550,255,0,1.23,18,12,5,2],
    ['double-lily',445,382,114,1.21,0,22,18,1]]);
  add('blue-orange','橙光入蓝','田野插花记','t41lyMVhSGk','自然花园','明艳','中型','自然式','goblet','sky','#8196bb',
    '黑色高足花器里，蓝、白长穗在后，白色小球花和橙色小花偏低。蓝穗像飞燕草，白色花序像剑兰，橙色品种不确定。',
    '先插最高的蓝穗，再用白色长花序铺开宽度。把白色小花放在中下部，最后分三组加入橙色。试着逐枝移除橙花，观察冷暖重心。',[
    ['delphinium',437,136,-136,1.22],['delphinium',666,199,-99,1.22,22,9,-24],
    ['delphinium',262,214,-74,1.1,-18,13,22],['gladiolus',370,216,-61,1.07,-8,9,15],
    ['gladiolus',530,211,-36,1.02,11,13,-10],['gladiolus',613,301,-14,.95,24,14,-32],
    ['gladiolus',280,323,1,1.1,-22,19,30],['delphinium',400,309,27,1.12,-11],
    ['delphinium',519,369,32,1.1,11,16,-11],['hydrangea',432,444,71,.88],
    ['white-hydrangea',302,416,68,.52,-30],['white-hydrangea',591,381,83,.47,30],
    ['white-hydrangea',484,362,113,.47],['white-hydrangea',505,487,129,.45],
    ['orange-cosmos',373,344,134,.74,-15],['orange-cosmos',442,294,104,.64],
    ['orange-cosmos',524,414,134,.7,13],['orange-cosmos',350,457,139,.73,-16],
    ['orange-cosmos',586,454,98,.64,30],['orange-cosmos',422,415,166,.67]]);
  add('spring','日暖花庭','田野插花记','Hj9Xrm7I-2Q','自然花园','明艳','中型','圆形','moon','apricot','#dc928d',
    '多组示范中的一组用暖粉色菊状花、黄色小花和深绿分枝围出圆形。粉色花像非洲菊，这里用粉色大丽花和波斯菊代替。',
    '让深绿色叶子先伸出轮廓，再把粉色主花错开成三角形。用小一号的黄花补空，留两枝小花高出花面。',[
    ['fern',293,271,-104,1.24,-12,8,33],['fern',544,168,-101,1.1,24,8,-11],['olive',663,344,-51,1.26,24,11,-37],
    ['dahlia',437,214,-81,.83,-11],['dahlia',282,314,-3,.85,-23],['chrysanthemum',547,276,-13,.91,12],
    ['orange-cosmos',369,294,-29,.93],['chrysanthemum',255,413,34,.85,-29],
    ['chrysanthemum',470,359,28,.9],['dahlia',599,366,72,.86,29],['dahlia',378,407,88,.91,-12],
    ['cosmos',478,451,103,.94],['fern',337,470,141,.86,-3,0,83]]);
  const love=[
    ['olive',225,302,-97,1.02,-25,6,45],['grass',625,173,-106,.97,24,4,-36],['olive',660,285,-87,.98,25,5,-39],
    ['gypsophila',527,207,-83,1.1,18],['delphinium',314,214,-70,.84,-9,10,16]
  ];
  for(let i=0;i<23;i++){
    const a=i*2.4,r=Math.sqrt((i+.2)/23),x=221*r*Math.cos(a),y=129*r*Math.sin(a);
    love.push([[5,14,21].includes(i)?'chrysanthemum':x+y*.47<0?'rose':i%2?'lisianthus':'white-rose',
      450+x,283+y,155-180*r*r,.74+(i%4)*.048,x*.18,11-y*.13,i*29]);
  }
  add('love','一半心动','绿袖子 Green sleeves','_IZ69banwyI','梦幻浪漫','明艳','大型','圆形','kraft','blush','#a12b42',
    '宽张的牛皮纸里，深粉色小玫瑰与浅粉、奶白色团花分区，少量黄色圆花和细叶打破色块。浅色品种仅凭图片难以确定。',
    '沿一条斜线把深浅花色分开。最亮的黄色花头只留几个，用它们引导视线从左到右。包装上缘向外打开，别压住两侧的花。',love);
  add('fall-sky','秋日晴空','田野插花记','81ZkombZ9hw','新中式','明艳','中型','不对称式','goblet','linen','#412325',
    '黑色高足瓶上，中央蓝色花团像绣球，两侧是橙红色六瓣花，金色细枝向左上方延伸。橙花像六出花，练习中用橙色波斯菊替代。',
    '蓝花排成上窄下宽的一组。左侧橙花稍多，右侧留一朵探出边缘。用一长一短的金色枝叶把左右两边连起来。',[
    ['gold-fern',345,160,-134,1.17,-14,12,19],['gold-fern',252,251,-103,1.21,-26,18,55],
    ['gold-fern',638,242,-77,1.22,15,12,-44],['gold-fern',691,340,-55,1,13,8,-70],
    ['hydrangea',532,182,-62,.58,12],['hydrangea',490,279,-42,.86],['hydrangea',424,398,51,1.16],
    ['hydrangea',526,405,55,.76,12],['gold-fern',320,426,-12,.9,-17,4,78],
    ['orange-cosmos',309,269,36,1,-27],['orange-cosmos',331,352,92,1.1,-3],
    ['orange-cosmos',259,369,45,.91,-31],['orange-cosmos',351,438,121,.92,-11],
    ['orange-cosmos',620,357,36,1.08,23],['orange-cosmos',676,298,34,.85,31],['orange-cosmos',564,448,98,.84,18]]);
  const rows=[['rose',450,263,0,1.14,0,82]];
  const ring=(n,offset,r,y,size,tilt,types)=>{
    for(let j=0;j<n;j++){
      const a=offset+360*j/n,b=a*Math.PI/180;
      rows.push([types[j%types.length],450+r*Math.sin(b),y,r*Math.cos(b),size,a,tilt,-a*.17]);
    }
  };
  ring(4,0,204,495,1.04,6,['rose']);
  const stages=window.domeStages=[];
  const stage=()=>stages.push(work('dome','绯色圆舞','goblet','linen','#a12b42',rows,21));
  stage();ring(4,45,204,495,1.04,5,['lisianthus']);ring(8,0,150,349,.96,43,['lisianthus','rose']);stage();
  ring(8,22.5,197,430,.81,24,['carnation','lisianthus','rose','lisianthus']);
  ring(4,45,87,286,.69,58,['lisianthus','carnation']);stage();
  ring(4,28,233,427,.74,14,['olive','gypsophila']);
  ring(3,55,182,293,.62,42,['cosmos']);stage();
  extras.push({id:'dome',data:stages[3],example:true,author:'拂苏花艺·花伍APP',source:'https://v.douyin.com/1J8066Mf70s/',
    style:'经典优雅',tone:'深色',size:'大型',shape:'半球形',
    observed:'高脚杯中先用红玫瑰定点，穿插粉色洋桔梗和其他大小不同的花，再用细枝和小花松开边缘。',
    lesson:'到「插花指导」的「半球桌花」里逐步载入。先看俯视的四边定位，再转到正面看花头能否连成柔和的弧。'});

  // The first five snapshots share the bare stand. Stable stem IDs preserve
  // each bloom's geometry as the next group of flowers is added.
  const foam = window.foamStages = [], white = [];
  const bare = window.vessels3D?.parts('snow-lace').map(part=>part.id) || [];
  function nest(additions, finish=false) {
    white.push(...additions);
    const data=work('foam','雪绒垂兰','snow-lace','sage','#fff4df',white,finish?7:13);
    data.layers=finish ? {bow:{scale:120}} : Object.fromEntries(bare.map(id=>[id,{hidden:true}]));
    foam.push(data);
  }
  nest([
    ['white-lisianthus',246,305,-36,1.24,-57,8,24],['white-lisianthus',662,327,-44,1.22,54,13,-23],
    ['white-lisianthus',295,226,-106,1.09,-41,27,12],['white-lisianthus',596,206,-105,1.16,39,32,-8],
    ['white-lisianthus',297,376,89,1.23,-42,-7,15],['white-lisianthus',606,371,98,1.2,36,-10,-28],
    ['white-lisianthus',398,284,-163,1.17,-148,17,9],['white-lisianthus',529,298,-169,1.23,143,16,-4]
  ]);
  nest([
    ['white-rose',566,184,-12,.98,34,29],['white-rose',347,249,9,1.18,-34,12,14,0,1],
    ['white-rose',449,246,89,1.16,-6,11,-13,0,2],['white-rose',551,278,51,1.18,34,9,29,0,1],
    ['white-rose',454,163,-69,1.05,2,49,0,0,1],['white-rose',349,319,-102,1.09,-89,5],
    ['white-rose',375,347,159,1.1,-16,-14,-11,0,2],['white-rose',509,357,143,1.13,14,-7,17,0,1],
    ['white-rose',579,296,-103,1.12,103,12,0,0,1]
  ]);
  nest([
    ['white-stock',361,172,-78,.95,-20,7,26],['white-stock',498,180,18,.93,16,11,-17],
    ['white-stock',641,249,-28,.85,22,4,-36],['white-stock',269,310,57,.91,-17,8,51],
    ['white-stock',412,247,-112,.93,-17,6,-19]
  ]);
  nest([
    ['open-tulip',446,365,209,1.11,-7,-17,12],['white-orchid',545,292,182,1.18,17,-4,-12],
    ['white-orchid',358,269,140,1.06,-19,2,14]
  ]);
  nest([
    ['white-mist',279,373,122,.83,-12,-12,59],['white-mist',614,370,136,.91,16,2,-65],
    ['white-mist',405,195,25,.67,-23,5,18],['white-mist',455,380,73,.81,4,0,68],
    ['white-mist',632,281,82,.78,28,9,-33],['white-feather',254,239,-48,.93,-22,5,38],
    ['white-feather',642,315,43,.94,8,4,-49],['white-feather',358,367,95,.75,-7,4,81]
  ]);
  nest([
    ['white-orchid',410,443,235,1.27,-12,0,11],['white-orchid',466,515,226,1.2,7,-10,-12],
    ['white-orchid',426,592,192,1.11,-9,-14,6]
  ],true);
  extras.push({id:'foam',data:foam[5],example:true,author:'阳逻花店，与花有关的张老板',source:'https://v.douyin.com/z8n8S7DtBQo/',
    style:'梦幻浪漫',tone:'浅色',size:'大型',shape:'垂坠式',
    observed:'束腰花泥座上，奶白玫瑰紧靠着多头白花，细花穗探出顶部。白蝴蝶兰从花面垂到纸腰，两串珍珠顺着缎带落下。练习用白洋桔梗、白紫罗兰、翻瓣白郁金香和雪雾枝近似画面中未标明的花材。',
    lesson:'到「插花指导」里打开「花泥花束」，分六步练习。最后把前排三朵蝴蝶兰错开，让最下面一朵搭在缎带结上，回头检查纸边有没有压住花瓣。'});
})();
