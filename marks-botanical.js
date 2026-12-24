// Portrait coordinates are thousandths of each axis. Bloom radii are in thousandths of the width.
// Five lower edge samples run from left to right. Sprigs and blooms run from back to front.
Object.assign(window.fleuraMarks ||= {}, {
  'blue-orange': {
    zone: [688, 796, 760, 788, 712],
    blooms: [
      ['gladiolus',157,249,60], ['gladiolus',523,102,107], ['gladiolus',791,205,129],
      ['gladiolus',891,405,80], ['delphinium',197,166,113], ['delphinium',300,100,126],
      ['delphinium',354,260,143], ['delphinium',437,378,119], ['delphinium',150,357,106],
      ['delphinium',106,550,79], ['delphinium',727,115,134], ['delphinium',789,249,119],
      ['delphinium',849,308,101], ['delphinium',799,469,124], ['delphinium',900,552,64],
      ['gladiolus',199,321,60], ['gladiolus',94,463,60], ['gladiolus',466,168,67],
      ['gladiolus',614,161,74], ['gladiolus',539,327,61], ['gladiolus',647,374,103],
      ['gladiolus',891,458,67], ['gladiolus',634,497,97], ['gladiolus',521,240,120],
      ['hydrangea',816,676,133], ['hydrangea',430,706,93], ['hydrangea',243,683,157],
      ['white-hydrangea',650,685,149], ['white-hydrangea',754,640,86], ['white-scabiosa',753,304,51],
      ['white-scabiosa',789,399,44], ['white-scabiosa',829,552,49], ['white-scabiosa',901,610,41],
      ['white-scabiosa',260,394,63], ['white-scabiosa',193,463,41], ['white-scabiosa',193,532,41],
      ['white-scabiosa',399,482,41], ['white-scabiosa',469,463,50], ['white-scabiosa',520,510,47],
      ['white-scabiosa',497,614,56], ['orange-cosmos',93,617,60], ['orange-cosmos',281,484,70],
      ['orange-cosmos',349,537,63], ['orange-cosmos',220,569,64], ['orange-cosmos',430,549,73],
      ['orange-cosmos',573,567,69], ['orange-cosmos',381,620,64]
    ]
  },
  'fall-sky': {
    zone: [656, 790, 792, 760, 715],
    blooms: [
      ['gold-fern',363,101,113], ['gold-fern',460,112,137], ['gold-fern',607,146,166],
      ['gold-fern',743,172,136], ['gold-fern',164,267,116], ['gold-fern',124,345,119],
      ['gold-fern',823,492,147], ['gold-fern',871,640,107], ['olive',184,180,77],
      ['olive',831,298,81], ['olive',99,465,81], ['olive',116,642,86],
      ['olive',701,764,91], ['orange-cosmos',734,196,61], ['orange-cosmos',576,250,44],
      ['orange-cosmos',609,276,33], ['orange-cosmos',771,415,49], ['hydrangea',470,299,124],
      ['hydrangea',571,409,137], ['hydrangea',444,560,134], ['hydrangea',333,696,144],
      ['hydrangea',443,702,133], ['orange-cosmos',237,200,71], ['orange-cosmos',343,202,87],
      ['orange-cosmos',246,301,60], ['orange-cosmos',279,347,57], ['orange-cosmos',186,452,61],
      ['orange-cosmos',107,530,69], ['orange-cosmos',154,650,45], ['orange-cosmos',727,323,70],
      ['orange-cosmos',879,369,57], ['orange-cosmos',816,522,76], ['orange-cosmos',787,654,70],
      ['orange-cosmos',629,570,74], ['orange-cosmos',619,638,51], ['orange-cosmos',634,702,86],
      ['orange-cosmos',219,398,77], ['orange-cosmos',361,378,81], ['orange-cosmos',297,484,100],
      ['gold-fern',203,598,77], ['gold-fern',726,515,117], ['gold-fern',737,665,83]
    ]
  },
  'spring': {
    zone: [675, 769, 700, 747, 722],
    blooms: [
      ['fern',459,74,83], ['fern',767,191,80], ['fern',903,240,91],
      ['fern',330,164,74], ['fern',70,418,74], ['fern',211,718,103],
      ['fern',336,714,69], ['fern',944,536,69], ['fern',856,712,126],
      ['olive',154,318,99], ['olive',211,185,126], ['olive',614,192,86],
      ['olive',114,610,97], ['chrysanthemum',534,82,20], ['chrysanthemum',524,26,14],
      ['chrysanthemum',791,101,16], ['chrysanthemum',889,156,20], ['blush-dahlia',413,155,46],
      ['blush-dahlia',497,173,71], ['blush-dahlia',190,610,43], ['blush-dahlia',239,492,29],
      ['blush-dahlia',34,415,26], ['chrysanthemum',260,390,40], ['chrysanthemum',340,330,46],
      ['chrysanthemum',376,383,41], ['chrysanthemum',311,417,50], ['chrysanthemum',669,469,41],
      ['chrysanthemum',611,489,51], ['chrysanthemum',774,519,46], ['chrysanthemum',719,521,49],
      ['chrysanthemum',734,569,39], ['chrysanthemum',751,624,47], ['chrysanthemum',510,636,41],
      ['chrysanthemum',477,686,50], ['chrysanthemum',561,665,50], ['orange-cosmos',653,104,84],
      ['orange-cosmos',267,665,64], ['orange-cosmos',901,559,79], ['blush-dahlia',301,251,101],
      ['blush-dahlia',883,392,119], ['blush-dahlia',170,470,116], ['blush-dahlia',677,639,89],
      ['dahlia',564,333,161], ['dahlia',419,534,166], ['cosmos',231,337,89],
      ['cosmos',790,439,113]
    ]
  },
});
