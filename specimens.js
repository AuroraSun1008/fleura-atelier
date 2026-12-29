// A specimen is a complete, independent flower. The species atlas supplies
// pixels. Position measurements only determine its placement in an arrangement.
(() => {
  const alpha = [
    [/菝葜/, 'smilax'], [/白色羽状枝/, 'plume'], [/绿复叶|碎花枝|深绿叶/, 'ruscus'],
    [/浅粉褶瓣花/, 'peach-carnation'], [/淡粉重瓣花/, 'garden-blush'],
    [/帝王花/, 'protea'], [/花烛|粉掌|红掌/, 'pink-anthurium'],
    [/文心兰.*苞/, 'orchid-bud'], [/文心兰/, 'gold-oncidium'],
    [/浅蓝兰花|蓝色蝴蝶兰/, 'ice-orchid'], [/橙.*兰花|褐.*大花蕙兰/, 'amber-cymbidium'],
    [/黄绿.*蕙兰|绿斑.*蕙兰/, 'lime-cymbidium'], [/黄.*兰花|黄.*大花蕙兰/, 'yellow-cymbidium'],
    [/白.*斑唇兰|白色大花蕙兰|白色兰花|黄心白兰/, 'ivory-cymbidium'],
    [/玫红.*兰花|深粉.*兰|紫红.*蕙兰|玫红.*蕙兰/, 'rose-cymbidium'],
    [/斑唇.*兰|大花蕙兰|粉白条纹兰花/, 'pink-cymbidium'],
    [/粉.*蝴蝶兰|浅粉兰花/, 'striped-phalaenopsis'],
    [/铁线莲/, 'clematis'], [/粉.*绣球/, 'pink-hydrangea'], [/淡?蓝色?小花/, 'sky-floret'],
    [/冰蓝马蹄莲/, 'blue-calla'], [/玫.*马蹄莲/, 'pink-calla'],
    [/浅蓝.*非洲菊|蓝染非洲菊|青.*非洲菊/, 'ice-gerbera'], [/粉.*非洲菊/, 'pink-gerbera'],
    [/紫.*小菊|紫色雏菊/, 'lavender-daisy'], [/粉.*小菊|粉.*雏菊/, 'pink-daisy'],
    [/千日红|红.*球.*花|地榆/, 'wine-globe'], [/星形.*花|星芹|星形苞片/, 'pink-astrantia'],
    [/蜡花|蜡梅状/, 'waxflower'], [/小苍兰/, 'white-freesia'],
    [/粉.*落新妇|粉色细穗/, 'pink-astilbe'], [/落新妇|白色细花穗/, 'white-astilbe'],
    [/粉.*剑兰/, 'pink-gladiolus'], [/黄.*剑兰/, 'gold-gladiolus'],
    [/粉.*紫罗兰/, 'pink-stock'], [/淡紫.*花穗|浅?紫色?紫罗兰/, 'purple-stock'],
    [/白.*六出花/, 'spot-lily'], [/蓝.*六出花/, 'ice-lily'], [/粉.*六出花/, 'salmon-lily'],
    [/杏粉康乃馨|米粉色康乃馨|浅粉.*康乃馨/, 'peach-carnation'],
    [/香槟.*玫瑰|杏.*玫瑰|蜜桃色玫瑰/, 'caramel'], [/金黄.*玫瑰/, 'gold-rose'],
    [/黄色.*玫瑰/, 'canary-rose'], [/粉.*圆苞|粉.*玫瑰花苞|芍药花苞/, 'bud-blush'],
    [/粉.*多头玫瑰|粉.*小玫瑰/, 'spray-blush'], [/粉.*杯形玫瑰/, 'pink-cup'],
    [/浅粉.*玫瑰|花园玫瑰/, 'garden-blush'], [/粉.*洋牡丹/,'pink-buttercup'],
    [/奶黄.*重瓣花|黄.*洋牡丹|黄色.*重瓣花/, 'lemon-buttercup'],
    [/粉色大菊/, 'blush-pompon']
  ];
  const red = ['red-cup','red-open','red-bud','red-layers','orange-red','vermilion-bud'];
  const anemone = ['anemone-front','anemone-side','anemone-half'];
  function sprite(f, i=0) {
    if(f.sprite)return f.sprite;
    if(window.petalArt?.arrivals.has(f.id))return;
    const n=f.label||'';
    if(f.id==='red-ranunculus')return red[i%red.length];
    if(f.id==='red-anemone')return anemone[i%anemone.length];
    if(f.id==='open-tulip'||/翻瓣.*郁金香|缀珠白花|杯[形状].*花/.test(n)){
      if(/粉边|红边|红白|粉白/.test(n))return 'rose-edge';
      if(/紫白|紫边|条纹/.test(n))return 'amethyst-edge';
      if(/黄心白|黄蕊白/.test(n))return 'white-up';
      if(/蓝/.test(n))return 'ice-up';
      if(/紫/.test(n))return 'violet-up';
      if(/绿/.test(n))return 'mint-up';
      if(/杏|橙/.test(n))return 'coral-up';
      if(/粉|玫红/.test(n))return 'pink-up';
      if(/黄/.test(n))return 'sun-up';
      return 'white-up';
    }
    return alpha.find(([pattern])=>pattern.test(n))?.[1]||'';
  }
  function species(t){
    const n=t.label||'',s=t.sprite;
    if(t.wrap)return '';
    if(/花烛|粉掌/.test(n))return '花烛';
    if(/文心兰/.test(n))return '文心兰';
    if(/斑唇|蕙兰/.test(n))return '大花蕙兰';
    if(/蝴蝶兰/.test(n))return '蝴蝶兰';
    if(/帝王花/.test(n))return '帝王花';
    if(/郁金香/.test(n))return '郁金香';
    if(/铁线莲/.test(n))return '铁线莲';
    if(/洋牡丹/.test(n))return '洋牡丹';
    if(/银莲花/.test(n))return '银莲花';
    if(/落新妇/.test(n))return '落新妇';
    if(/玫瑰/.test(n))return '玫瑰';
    if(/菊/.test(n))return /非洲/.test(n)?'非洲菊':'菊花';
    if(/马蹄莲/.test(n))return '马蹄莲';
    return n;
  }
  const clues={
    帝王花:'银白的绒状花盘外有一圈粉尖苞片。先定它的高度，再安排周围小花。',
    花烛:'心形佛焰苞中突起一根肉穗。转到斜侧面，让叶脉的高光显出来。',
    大花蕙兰:'狭长花被片围着斑点唇瓣。花头略微错开，让每一朵都露出唇瓣。',
    蝴蝶兰:'两枚宽阔的侧瓣像蝶翼，唇瓣在正中下方。沿下垂弧线逐朵降低。',
    文心兰:'黄色小花下方有一片裙摆形的大唇瓣。用几朵拉出疏密变化。',
    洋牡丹:'一圈圈薄瓣向花心收紧。把半开的花苞放在外围，盛开的花面朝前。',
    银莲花:'黑色花心周围有一圈细花药，外层是几枚宽瓣。保留完整的深色花心。',
    郁金香:'先找六片宽花被和中央的花药，翻瓣时让边缘向外弯，花心露出来。',
    菊花:'细长的舌状花密集地向内卷曲。让外缘与邻花轻轻搭接。',
    玫瑰:'外瓣从中心向外螺旋展开。把紧的花苞和开足的花面错开。',
    铁线莲:'星状花被包围一簇凸起的花丝。比圆形主花稍高一点，留出尖端。',
    马蹄莲:'单片佛焰苞卷成喇叭口，尖端略向外翻。把开口转向观者。',
    落新妇:'细小花朵组成渐细的羽状花序。让柔软的末梢沿花束外缘伸展。',
    非洲菊:'宽扁的圆形花盘周围有放射排列的舌状花。让花面朝向可见方向。'
  };
  function info(t){
    const n=species(t);
    if(t.wrap)return /珍珠|水钻/.test(t.label)?'贴在外瓣的受光面，避开正中的花蕊。':'顺着花面的外缘收拢，注意折痕与花头的距离。';
    const uncertain=/状|碎花|小花$|重瓣花$|配花|圆苞|团花|球形|花材|星形|卷瓣花苞|花序|斑唇粉兰|似/.test(t.label);
    const plant=flora3D.items.find(f=>f.id===t.id);
    const clue=clues[n]||(plant.kind==='枝叶'?'沿着枝叶自然的伸展方向放置，避免盖住主花。':plant.kind==='主花'?'先定花心的位置和高度，给最外一圈花瓣留出空间。':'让小花从主花之间探出，保留花心的朝向。');
    return (uncertain?'品种待确认。':'')+clue;
  }
  const catalog=[
    ["smilax","olive","菝葜藤叶"],
    ["plume","white-mist","白色羽状枝"],
    ["ruscus","olive","假叶树枝"],
    ["protea","pink-mum","帝王花"],
    ["pink-anthurium","calla","粉花烛"],
    ["pink-cymbidium","orchid","斑唇大花蕙兰"],
    ["striped-phalaenopsis","orchid","粉纹蝴蝶兰"],
    ["rose-cymbidium","orchid","玫红大花蕙兰"],
    ["ivory-cymbidium","white-orchid","象牙白大花蕙兰"],
    ["lime-cymbidium","orchid","黄绿大花蕙兰"],
    ["gold-oncidium","orchid","金黄文心兰"],
    ["blush-pompon","pink-mum","浅粉乒乓菊"],
    ["garden-blush","pink-rose","英式花园玫瑰"],
    ["spray-blush","pink-rose","浅粉多头玫瑰"],
    ["bud-blush","peony","粉芍药花苞"],
    ["caramel","white-rose","香槟玫瑰"],
    ["gold-rose","rose","金色花园玫瑰"],
    ["canary-rose","ranunculus","鹅黄多头玫瑰"],
    ["pink-cup","pink-rose","粉色杯形玫瑰"],
    ["pink-buttercup","ranunculus","浅粉洋牡丹"],
    ["lemon-buttercup","ranunculus","奶黄洋牡丹"],
    ["clematis","iris","淡紫铁线莲"],
    ["ice-gerbera","white-gerbera","冰蓝非洲菊"],
    ["pink-gerbera","white-gerbera","樱粉非洲菊"],
    ["pink-astrantia","pink-scabiosa","粉大星芹"],
    ["wine-globe","pink-scabiosa","千日红"],
    ["pink-daisy","daisy","粉色雏菊"],
    ["lavender-daisy","daisy","淡紫小菊"],
    ["blue-calla","calla","冰蓝马蹄莲"],
    ["pink-calla","purple-calla","玫粉马蹄莲"],
    ["white-up","open-tulip","奶白翻瓣郁金香"],
    ["pink-up","open-tulip","浅粉翻瓣郁金香"],
    ["sun-up","open-tulip","明黄翻瓣郁金香"],
    ["violet-up","open-tulip","淡紫翻瓣郁金香"],
    ["ice-up","open-tulip","冰蓝翻瓣郁金香"],
    ["mint-up","open-tulip","薄荷绿翻瓣郁金香"],
    ["rose-edge","open-tulip","粉边翻瓣郁金香"],
    ["amethyst-edge","open-tulip","紫纹翻瓣郁金香"],
    ["coral-up","open-tulip","珊瑚翻瓣郁金香"],
    ["red-cup","red-ranunculus","酒红洋牡丹"],
    ["red-open","red-ranunculus","绯红洋牡丹"],
    ["red-bud","red-ranunculus","红洋牡丹苞"],
    ["anemone-front","red-anemone","红银莲花·正面"],
    ["anemone-side","red-anemone","红银莲花·侧面"],
    ["red-layers","red-ranunculus","深红洋牡丹"],
    ["orange-red","red-ranunculus","朱红洋牡丹"],
    ["anemone-half","red-anemone","红银莲花·半开"],
    ["vermilion-bud","red-ranunculus","绯红洋牡丹苞"],
    ["peach-carnation","carnation","香槟康乃馨"],
    ["pink-stock","white-stock","粉紫罗兰"],
    ["purple-stock","white-stock","淡紫紫罗兰"],
    ["white-astilbe","white-mist","白落新妇"],
    ["pink-astilbe","white-mist","粉落新妇"],
    ["waxflower","gypsophila","粉澳洲蜡花"],
    ["white-freesia","white-lisianthus","白小苍兰"],
    ["pink-gladiolus","gladiolus","粉剑兰"],
    ["gold-gladiolus","gladiolus","淡黄剑兰"],
    ["spot-lily","cream-lily","白六出花"],
    ["ice-lily","cream-lily","浅蓝六出花"],
    ["salmon-lily","pink-nerine","粉六出花"],
    ["amber-cymbidium","orchid","橙褐大花蕙兰"],
    ["ice-orchid","white-orchid","浅蓝蝴蝶兰"],
    ["yellow-cymbidium","orchid","黄大花蕙兰"],
    ["orchid-bud","orchid","文心兰花苞"],
    ["pink-hydrangea","lilac-hydrangea","浅粉绣球"],
    ["sky-floret","hydrangea","浅蓝绣球小花"]
  ].map(([sprite,id,name])=>({sprite,id,name}));
  window.specimens={catalog,sprite,species,info,
    path:t=>t.sprite?'assets/specimens/'+t.sprite+'.webp':'assets/heads/'+t.id+'.webp'};
})();
