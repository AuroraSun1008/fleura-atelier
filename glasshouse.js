// Painted beds are registered to the source panoramas, not to the viewport.
// The camera projects their hit areas with the same lens as the scenery.
window.glasshouse = (() => {
  'use strict';
  const views=[
    [720,'阳光花径'],[1040,'向日葵与百合'],[1320,'鸢尾花台'],
    [1585,'柠檬树下'],[1860,'兰花与马蹄莲'],[2150,'玫瑰拱门'],
    [2450,'紫藤花架'],[2745,'玫瑰花台'],[116,'芍药花台'],[368,'蓝色花境']
  ];
  fleuraLocale.add({
    '走进花房':'Enter the glasshouse', '花房入口':'Glasshouse', '回到花房':'Back to the glasshouse',
    '环顾花房':'Look around the glasshouse', '点触花朵，查看花名':'Tap a bloom to explore',
    '阳光花径':'The sunlit aisle','向日葵与百合':'Sunflowers & lilies','鸢尾花台':'The iris bench',
    '柠檬树下':'Under the lemon tree','兰花与马蹄莲':'Orchids & callas','玫瑰拱门':'The rose arch',
    '紫藤花架':'The wisteria canopy','玫瑰花台':'The rose stand','芍药花台':'The peony bench',
    '蓝色花境':'The blue border','花房图鉴':'Field notes','重新载入花房':'Reload the glasshouse'
  });
  // Centre and extent in each 2172 x 724 view. A few large beds share a
  // label with a second, smaller pot farther down the aisle.
  const garden=[
    ['white-rose',169,191,288,144],['peony',174,392,320,271],
    ['delphinium',462,250,296,292],['hydrangea',474,493,295,215],
    ['bougainvillea',760,78,445,151],['daisy',678,384,208,107],
    ['tulip',685,514,190,124],['fern',710,299,121,82],
    ['pink-hydrangea',841,303,134,103],['pink-hydrangea',834,371,98,61],
    ['white-rose',940,335,66,68],['fern',826,446,126,80],
    ['pink-hydrangea',1328,311,158,103],['daisy',1262,381,95,70],
    ['lavender',1355,426,174,89],['fern',1425,495,127,108],
    ['sunflower',1513,237,173,133],['white-rose',1615,71,362,138],
    ['lily',1754,252,351,196],['poppy',1688,440,411,213],
    ['iris',2025,354,242,327],['fern',1840,634,173,119],
    ['white-rose',2025,43,188,84]
  ];
  const arch=[
    ['garden-rose',125,343,197,200],['lemon',237,208,170,132],
    ['cosmos',158,578,258,161],['dahlia',354,486,248,190],
    ['orchid',557,281,237,128],['calla',746,272,158,156],
    ['fern',702,525,151,102],['pink-rose',938,102,237,126],
    ['pink-rose',862,295,100,179],['pink-rose',1253,157,117,195],
    ['orange',1360,303,151,153],['fern',1262,431,149,107],
    ['wisteria',1680,132,423,196],['pink-hydrangea',1594,348,334,174],
    ['anemone',1455,497,234,134],['daffodil',1764,444,223,129],
    ['daffodil',1889,505,213,125],['rose',1993,231,299,216]
  ];
  const k=480/724;
  const species=Object.keys(glasshouseFlora);
  const beds=[garden,arch].flatMap((half,i)=>half.map(([id,x,y,w,h])=>({
    id, plant:glasshouseFlora[id], index:species.indexOf(id)+1,
    x:x*k+1440*i,y:y*k,w:w*k,h:h*k
  })));
  function load(){
    return Promise.all(['garden','arch'].map(async side=>{
      const image=new Image();
      image.src='assets/spring/glass-'+side+'.webp';
      await image.decode();
      return image;
    }));
  }
  return {views,beds,load};
})();
