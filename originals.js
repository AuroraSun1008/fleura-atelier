// Original frontispieces. Coordinates follow the actual cutouts, including
// the spaces between blooms. Radii are in thousandths of the plate width.
(() => {
  'use strict';
  const covers = [];
  function register(id, title, english, style, tone, shape, vase, paper, ribbon, observed, lesson, marks) {
    window.fleuraMarks[id] = {
      ...marks, lightGain:.68, file:id, mask:'assets/render-masks/'+id+'.png', fitted:true
    };
    const work = {
      id, example:true, style, tone, size:'大型', shape, observed, lesson,
      data:{title, vase, paper, version:2, ribbon, elevation:9, angle:0}
    };
    const layers=work.data.layers={};
    const {outer,lining}=marks;
    for(const part of window.vessels3D?.parts(vase,ribbon)||[]){
      if(part.id.startsWith('paper-'))layers[part.id]={color:outer};
      if(part.id.startsWith('lining-'))layers[part.id]={color:lining};
    }
    window.extraStudies.push(work);
    covers.push(work);
    window.fleuraLocale?.add({[title]:english});
  }

  register('cinder','余烬之舞','Ember Waltz','视觉系','明艳','不对称式','noir','apricot','#d58161',
    '左上方一朵虞美人挑起整束花，两枝酒红马蹄莲向右舒展。纸扇收在花面下方，露出铜色的缎带。',
    '用最高的一朵虞美人定下起点，向右逐枝降低花头。把两枝马蹄莲插在后侧，留出一道能透光的空隙。',{
      outer:'#602938',lining:'#883e36',
      pose(stem,i){
        stem.y+=25;
        if(stem.id==='purple-calla'){
          stem.dye='#63132b';
          stem.roll=i===1?-25:-48;
          stem.size*=1.22;
        }else if(stem.id==='poppy'){
          stem.dye=['#ee4836','#d8322c','#ed5940'][i%3];
          stem.size*=.90;
        }
      },
      zone:[510,585,650,580,505],
      blooms:[
        ['poppy',254,118,194],['purple-calla',678,194,107],['purple-calla',739,279,93],
        ['berries',84,295,80],['poppy',446,286,160],['poppy',874,399,119],
        ['poppy',203,409,189],['poppy',626,481,153],['berries',791,579,82],
        ['poppy',422,561,178]
      ],
      wrap:[['左侧折纸',235,637,167],['右侧折纸',602,651,166],['蝴蝶结',415,756,158],
        ['左飘带',259,887,92],['右飘带',614,883,121],['束脚',416,898,90]]
    });

  register('nocturne','蓝色时刻','Blue Hour','经典优雅','浅色','不对称式','ivory','linen','#8493cd',
    '蓝鸢尾从低处向上翻卷。白郁金香垂在左侧，右边两穗飞燕草之间留着一线天光。',
    '先斜插两枝高低不同的飞燕草。让三朵鸢尾朝向不同方向，沿左边补上白郁金香，最后用长叶勾一道弧。',{
      outer:'#d7d8e2',lining:'#fff7f2',
      pose(stem){
        if(stem.id==='iris')stem.tilt-=10;
        if(stem.id==='white-tulip')stem.roll=43;
        if(stem.id==='delphinium')stem.roll=-23;
      },
      zone:[607,681,718,612,568],
      blooms:[
        ['delphinium',689,177,126],['delphinium',831,268,97],
        ['iris',319,236,183],['white-tulip',103,353,91],['white-tulip',248,447,102],
        ['white-tulip',80,471,83],['iris',636,402,211],['white-tulip',98,597,82],
        ['iris',460,587,205]
      ],
      wrap:[['左侧折纸',254,705,146],['右侧折纸',599,685,164],['蝴蝶结',457,798,118],
        ['左飘带',365,851,65],['右飘带',646,909,147],['束脚',410,933,92]]
    });

  register('solstice','夏至来信','Dear Summer','自然花园','明艳','自然式','sage','linen','#465024',
    '杏色郁金香探出格纹纸，浅黄水仙与小雏菊错落其间。几颗黄金球高过花面，像夏至傍晚还没落下的太阳。',
    '让一枝郁金香越过左边的纸沿，再用水仙搭起松散的三角形。把小雏菊分成几簇，藏在大花之间。',{
      outer:'#adac79',lining:'#fff0c2',
      pose(stem,i){
        stem.x=450+.9*(stem.x-450);
        if(stem.id==='tulip'){
          stem.dye='#fab25b';
          if(i===12)stem.roll=64;
        }
        if(stem.id==='daffodil')stem.dye='#ffe7a0';
      },
      zone:[442,537,584,569,430],
      blooms:[
        ['eucalyptus',207,115,112],['daffodil',472,107,122],['craspedia',612,87,32],
        ['tulip',714,166,97],['eucalyptus',876,215,100],['daisy',138,188,98],
        ['tulip',357,211,102],['craspedia',214,257,37],['daisy',654,252,93],
        ['daffodil',881,340,99],['daffodil',524,319,120],['daisy',351,350,70],
        ['tulip',124,383,128],['tulip',696,384,106],['craspedia',865,408,34],
        ['daisy',920,449,71],['daffodil',348,467,121],['tulip',570,483,87],
        ['daffodil',752,527,119],['daisy',470,526,65]
      ],
      wrap:[['左侧折纸',284,606,163],['右侧折纸',655,621,152],['蝴蝶结',472,744,160],
        ['左飘带',321,890,76],['右飘带',602,888,75],['束脚',463,901,101]]
    });

  register('cherie','莓果心事','Chérie','梦幻浪漫','明艳','心形','blush','linen','#ca5372',
    '浅粉与覆盆子红的芍药交叠成心形，奶白色素馨从右侧一路垂到心尖。',
    '先确定双峰和心尖的位置，再用浅色芍药填满左边。把香豌豆藏进花缝，顺着右边的曲线绕上素馨。',{
      outer:'#efbfb1',lining:'#fee0cb',
      pose(stem,i){
        stem.y+=32;
        if(stem.id==='peony'){
          stem.dye={1:'#f8c6bb',2:'#c82758',4:'#e9919e',7:'#f3b4b6',8:'#d33561',12:'#e13b62'}[i];
          stem.size*=.92;
        }else{
          stem.z+=78;
        }
      },
      zone:[500,738,887,690,464],
      blooms:[
        ['lilac-pea',196,127,71],['peony',289,244,187],['peony',710,226,181],
        ['lilac-pea',806,289,71],['peony',542,353,165],['jasmine',907,382,73],
        ['lilac-pea',116,393,87],['peony',282,477,161],['peony',759,471,161],
        ['lilac-pea',577,509,76],['jasmine',814,591,87],['lilac-pea',257,661,69],
        ['peony',470,668,203],['jasmine',627,775,89]
      ],
      wrap:[['左后衬纸',101,181,112],['右后衬纸',878,165,112],['左面纸',177,689,178],
        ['右面纸',788,707,179],['束脚',470,926,110]]
    });

  window.fleuraCovers = covers;
})();

if (window.fleuraLocale) {
  const {add,zh}=window.fleuraLocale;
  add({
    '夜深了，裙摆上还留着一点火光。':'A little fire lingers in the hem of your dress.',
    '天还没黑，月亮先到了。':'The moon came out before the streetlights.',
    '把一年里最长的白昼折进信封。':'I folded the longest day of the year into an envelope.',
    '轻轻解开缎带，花里藏着一颗心。':'Untie the ribbon to find a heart among the petals.',
    '这颗心，刚好藏得下你。':'A heart just big enough for you.',
    '左上方一朵虞美人挑起整束花，两枝酒红马蹄莲向右舒展。纸扇收在花面下方，露出铜色的缎带。':'One poppy lifts the left edge. Two burgundy callas lean right above pleated paper and copper satin.',
    '用最高的一朵虞美人定下起点，向右逐枝降低花头。把两枝马蹄莲插在后侧，留出一道能透光的空隙。':'Start with the tallest poppy and step down to the right. Tuck the callas behind it, leaving a sliver of light between them.',
    '蓝鸢尾从低处向上翻卷。白郁金香垂在左侧，右边两穗飞燕草之间留着一线天光。':'Blue irises curl upward from the base. White tulips dip to the left, with a sliver of sky between two spires of delphinium on the right.',
    '先斜插两枝高低不同的飞燕草。让三朵鸢尾朝向不同方向，沿左边补上白郁金香，最后用长叶勾一道弧。':'Angle two delphiniums at different heights. Turn the irises three ways, tuck white tulips into the left edge and arc a long leaf overhead.',
    '杏色郁金香探出格纹纸，浅黄水仙与小雏菊错落其间。几颗黄金球高过花面，像夏至傍晚还没落下的太阳。':'Apricot tulips spill over gingham paper among pale daffodils and daisies. Golden billy buttons hover above them like the late solstice sun.',
    '让一枝郁金香越过左边的纸沿，再用水仙搭起松散的三角形。把小雏菊分成几簇，藏在大花之间。':'Let one tulip spill over the left edge. Set the daffodils in a loose triangle and nestle small clusters of daisies in the gaps.',
    '浅粉与覆盆子红的芍药交叠成心形，奶白色素馨从右侧一路垂到心尖。':'Blush and raspberry peonies overlap in a heart. A trail of ivory jasmine follows the right edge down to the point.',
    '先确定双峰和心尖的位置，再用浅色芍药填满左边。把香豌豆藏进花缝，顺着右边的曲线绕上素馨。':'Mark both curves and the point of the heart. Fill the left with blush peonies, tuck sweet peas into the gaps and trail jasmine along the right.'
  });
  zh({
    'ONE':'再跳','LAST':'最后','waltz.':'一支舞。',
    'STAY':'再等一等，','UNTIL':'等天色','blue hour.':'染上蓝。',
    'THE':'今天，','LONGEST':'白昼','day.':'最长。',
    'WITH':'吻你，','LOVE,':'我的','Chérie.':'心上人。',
    'Scarlet poppies · calla lilies · red berries':'朱红虞美人、马蹄莲、红果枝',
    'Blue irises · ivory tulips · delphinium':'蓝鸢尾、白郁金香、飞燕草',
    'Daffodils · apricot tulips · daisies':'水仙、杏色郁金香、雏菊',
    'Peonies · sweet peas · star jasmine':'芍药、香豌豆、素馨',
    'A night of dancing':'一场舞会','A long walk home':'散步回家的路上','A summer reunion':'夏日重逢','A love letter':'一封情书',
    '“I missed a step when you smiled.”':'“你一笑，我就跳错了一步。”',
    '“Let’s take the long way home.”':'“今天绕远一点回家吧。”',
    '“There’s still sun on the kitchen table.”':'“厨房的桌上还有阳光呢。”',
    '“You always keep the ribbon.”':'“我知道，你总会把缎带留下。”'
  });
}
