// Each work has a centre light, an outer shade and a light-text flag.
// Colours follow the petals, vessel and ribbon together, including the
// negative space inside open arrangements and the ends of long ties.
window.letterPalettes = Object.freeze({
  // Fleura's original film
  cinder:    ['#653c47', '#180f20', true],
  nocturne:  ['#f4f7ff', '#b3bfd9', false],
  solstice:  ['#fff8e0', '#d4dfb9', false],
  cherie:    ['#814155', '#35101f', true],

  // The first six letters and two archive bouquets
  'sample-0': ['#264548', '#0b191d', true],  // 把喜欢说出口
  'sample-1': ['#fff6e9', '#dbc1bc', false], // 把话说轻一点
  'sample-2': ['#e4eef8', '#acc3d8', false], // 一束日光
  'sample-3': ['#383d78', '#080a28', true],  // 一起看月亮
  'sample-4': ['#f5f5e7', '#c0cdbb', false],  // 新的一页
  'sample-5': ['#fff2ea', '#e6baca', false], // 生日花信
  'sample-6': ['#f6ebed', '#b8a8c1', false], // 暮色如约
  'sample-7': ['#415a73', '#101e32', true],  // 把晴天寄给你

  // Arrangements, hand-tied bouquets and studio studies
  'study-1':  ['#f6f1eb', '#c3cdcf', false], // 绯红与初雪
  'study-2':  ['#456b60', '#102822', true],  // 薄荷心事
  'study-3':  ['#faf0d8', '#dac5aa', false], // 柠檬与琥珀
  'study-4':  ['#415b54', '#192d2d', true],  // 玉阶听荷
  'study-5':  ['#654453', '#311e28', true],  // 粉雾轻纱
  'study-6':  ['#f4e7ed', '#c7bbd0', false], // 暮紫垂星
  'study-7':  ['#53554c', '#222622', true],  // 三枝清风
  'study-8':  ['#445675', '#161d37', true],  // 冰蓝夜曲
  'autumn':   ['#50374c', '#22151e', true],  // 秋染烟霞
  'brilliant': ['#f3eff1', '#b6b2c6', false], // 月光来信
  'blue-orange': ['#edf2f4', '#bbccda', false], // 橙光入蓝
  'spring':   ['#3b5652', '#142725', true],  // 日暖花庭
  'love':     ['#ffece1', '#e4c4b4', false], // 一半心动
  'fall-sky': ['#f4eddf', '#d5c4ae', false], // 秋日晴空
  'dome':     ['#f9ede8', '#d8bfc0', false], // 绯色圆舞
  'foam':     ['#57546a', '#211f32', true],  // 雪绒垂兰

  // 华枝春满. The opening pair shows two angles of the same piece.
  'anna-1':  ['#53434c', '#271e2a', true],  // 锦匣垂兰
  'anna-2':  ['#624a53', '#30212b', true],  // 粉云双穗
  'anna-3':  ['#233e39', '#081617', true],  // 莓果春舞
  'anna-4':  ['#60494a', '#2e2127', true],  // 兰影轻纱
  'anna-5':  ['#f6f3ec', '#bfd3d7', false], // 晴枝含露
  'anna-6':  ['#d8e4e8', '#aebed0', false], // 粉雪缀珠
  'anna-7':  ['#3d4364', '#191e36', true],  // 彩瓣星屑
  'anna-8':  ['#4d5b65', '#202b36', true],  // 薄霜粉蕊
  'anna-9':  ['#604040', '#331b25', true],  // 杏黄莓露
  'anna-10': ['#59465b', '#241e2d', true],  // 蝶停粉雾
  'anna-11': ['#f3dfce', '#d8b7a1', false], // 蜜橘晴窗
  'anna-12': ['#394c5a', '#13232f', true],  // 月白流苏
  'anna-13': ['#f2e8f1', '#c5bdd6', false], // 紫星粉雪
  'anna-14': ['#314c3c', '#142420', true],  // 春光满盏
  'anna-15': ['#624e56', '#36252c', true],  // 粉雾栖兰
  'anna-16': ['#ebe3ed', '#cbbdd2', false], // 桃蕊迎春
  'anna-17': ['#633646', '#301523', true],  // 胭脂月白
  'anna-18': ['#e4edf4', '#b8c5de', false], // 糖霜花雨
  'anna-19': ['#3e5754', '#172a2b', true],  // 蜜桃初晴
  'anna-20': ['#52485e', '#272132', true],  // 蕾丝晨露
  'anna-21': ['#f7e4df', '#e1baaf', false], // 杏雨春枝
  'anna-22': ['#393758', '#141228', true],  // 霓彩星河
  'anna-23': ['#2f4e43', '#0d211f', true],  // 墨绿鎏金
  'anna-24': ['#41575b', '#192c31', true],  // 青柠蜜雪
  'anna-25': ['#dce8e5', '#afc5c5', false], // 绢粉初晴
  'anna-26': ['#365553', '#0d2327', true],  // 夏日跳舞
  'anna-27': ['#67474b', '#2f2024', true],  // 桃云垂雪
  'anna-28': ['#453e59', '#1b172e', true],  // 金铃紫星
  'anna-29': ['#fff1e8', '#dec6c9', false], // 野径拾光
  'anna-30': ['#e4edf0', '#b2c3d3', false], // 蝶入兰庭
  'anna-31': ['#484e48', '#1d2927', true],  // 晨雾长笺
  'anna-32': ['#f8eadd', '#d9c2ae', false], // 晴窗五色
  'anna-33': ['#354257', '#101e2f', true],  // 月下金枝
  'anna-34': ['#f4f0df', '#c1d2cd', false], // 海盐杏桃
  'anna-35': ['#3f5448', '#162c26', true],  // 夏野花笺
  'anna-36': ['#5b3544', '#26141d', true]   // 珠露芍华
});
