// ============ NPC 数据（按场景配置） ============
// 每个 NPC：id / name / color / x / y / size / dialogue（起始对话节点 id）
// dialogueAfterQuest：接受任务后改用的对话节点（仅外婆需要）
const NPCS = {
  kitchen: [
    { id: 'grandma', name: '外婆', color: '#3498db', sprite: 'characters/grandma_down', x: 200, y: 120, size: 32, dialogue: 'start', dialogueAfterQuest: 'afterQuest' }
  ],
  market: [
    { id: 'wangshu', name: '王叔', color: '#e67e22', sprite: 'characters/wangshu_down', x: 120, y: 200, size: 32, dialogue: 'wangshu' },
    { id: 'lishen', name: '李婶', color: '#9b59b6', sprite: 'characters/lishen_down', x: 300, y: 150, size: 32, dialogue: 'lishen' },
    { id: 'storyteller', name: '说书爷爷', color: '#f1c40f', sprite: 'characters/storyteller_down', x: 480, y: 240, size: 32, dialogue: 'storyteller' }
  ],
  table: [
    { id: 'grandma_table', name: '外婆', color: '#3498db', sprite: 'characters/grandma_down', x: 200, y: 160, size: 32, dialogue: 'grandma_table' }
  ],
  garden: [
    { id: 'agui', name: '阿桂', color: '#7cb342', sprite: 'characters/agui_down', x: 300, y: 180, size: 32, quest: 'agui_flowers' },
    { id: 'weiaola', name: '薇奥拉', color: '#c87ab8', sprite: 'characters/weiaola_right', x: 352, y: 384, size: 32, spriteH: 48, bobPhase: 0, cameo: 'weiaola' },
    { id: 'ailin', name: '艾琳', color: '#e8b04a', sprite: 'characters/ailin_left', x: 432, y: 384, size: 32, spriteH: 48, bobPhase: Math.PI, cameo: 'ailin' }
  ],
  fair: [
    { id: 'xiaodou', name: '小豆', color: '#e8a33d', sprite: 'characters/xiaodou_down', x: 180, y: 180, size: 32, quest: 'xiaodou_riddle' },
    { id: 'laoyiren', name: '老艺人', color: '#9b59b6', sprite: 'characters/laoyiren_down', x: 420, y: 220, size: 32, quest: 'laoyiren_chat' }
  ],
  pavilion: [
    { id: 'laoxuejiu', name: '老学究', color: '#8d6e63', sprite: 'characters/laoxuejiu_down', x: 300, y: 180, size: 32, quest: 'laoxuejiu_chat' }
  ],
  riverside: [
    { id: 'laozhou', name: '老周', color: '#4a90d9', sprite: 'characters/laozhou_down', x: 280, y: 220, size: 32, quest: 'laozhou_paddle' },
    { id: 'dahaiyuan', name: '大海原', color: '#3f7fb0', sprite: 'characters/dahaiyuan_right', x: 288, y: 320, size: 32, spriteH: 48, cameo: 'dahaiyuan' }
  ],
  gallery: [
    { id: 'xiaoshe', name: '小设', color: '#e67e22', sprite: 'characters/xiaoshe_down', x: 96, y: 64, size: 32, spriteH: 48, dialogue: 'gallery_she_1' },
    { id: 'xiaojin', name: '小径', color: '#27ae60', sprite: 'characters/xiaojin_down', x: 192, y: 64, size: 32, spriteH: 48, dialogue: 'gallery_jin_1' },
    { id: 'xiaodang', name: '小档', color: '#2980b9', sprite: 'characters/xiaodang_down', x: 288, y: 64, size: 32, spriteH: 48, dialogue: 'gallery_dang_1' },
    { id: 'xiaoce', name: '小测', color: '#8e44ad', sprite: 'characters/xiaoce_down', x: 384, y: 64, size: 32, spriteH: 48, dialogue: 'gallery_ce_1' },
    { id: 'zhizuoren', name: '制作人', color: '#c0392b', sprite: 'characters/zhizuoren_down', x: 480, y: 64, size: 32, spriteH: 48, dialogue: 'gallery_maker_1' }
  ]
};

// ============ 食材数据（22 种，仅名称和颜色，掉落由精怪决定） ============
const INGREDIENTS = {
  flour:        { id: 'flour', name: '面粉', color: '#ecf0f1' },
  pork:         { id: 'pork', name: '猪肉', color: '#e74c3c' },
  cabbage:      { id: 'cabbage', name: '白菜', color: '#2ecc71' },
  ginger:       { id: 'ginger', name: '生姜', color: '#e6b800' },
  scallion:     { id: 'scallion', name: '大葱', color: '#27ae60' },
  soybean:      { id: 'soybean', name: '黄豆', color: '#f1c40f' },
  brine:        { id: 'brine', name: '卤水', color: '#3498db' },
  springwater:  { id: 'springwater', name: '山泉水', color: '#5dade2' },
  glutinous:    { id: 'glutinous', name: '糯米粉', color: '#bdc3c7' },
  blacksesame:  { id: 'blacksesame', name: '黑芝麻', color: '#2c3e50' },
  sugar:        { id: 'sugar', name: '白糖', color: '#ffffff' },
  lard:         { id: 'lard', name: '猪油', color: '#f5e6d3' },
  nuomi:        { id: 'nuomi', name: '糯米', color: '#f7f3e8' },
  zongye:       { id: 'zongye', name: '粽叶', color: '#2e7d32' },
  hongzao:      { id: 'hongzao', name: '红枣', color: '#a4282c' },
  lianrong:     { id: 'lianrong', name: '莲蓉', color: '#e8c39e' },
  xiandanhuang: { id: 'xiandanhuang', name: '咸蛋黄', color: '#e0861a' },
  aicao:        { id: 'aicao', name: '艾草', color: '#5a7d3a' },
  hongdou:      { id: 'hongdou', name: '红豆', color: '#a52a2a' },
  huasheng:     { id: 'huasheng', name: '花生', color: '#c8905a' },
  shanzha:      { id: 'shanzha', name: '山楂', color: '#d9262c' },
  bingtang:     { id: 'bingtang', name: '冰糖', color: '#e8f0f2' }
};

// ============ 食材详情（菜单“食材”页用，仅写用途与口感） ============
const INGREDIENT_INFO = {
  flour:       { name: '面粉', color: '#ecf0f1', icon: 'items/ing_mianfen', use: '饺子', desc: '磨细的麦粉，用来和面做饺子皮，口感筋道。' },
  pork:        { name: '猪肉', color: '#e74c3c', icon: 'items/ing_zhurou', use: '饺子', desc: '肥瘦相间的鲜肉，剁成馅后鲜香多汁。' },
  cabbage:     { name: '白菜', color: '#2ecc71', icon: 'items/ing_baicai', use: '饺子', desc: '脆嫩清甜的白菜，切碎拌馅格外爽口。' },
  ginger:      { name: '生姜', color: '#e6b800', icon: 'items/ing_shengjiang', use: '饺子', desc: '辛香去腥，让肉馅更香。' },
  scallion:    { name: '大葱', color: '#27ae60', icon: 'items/ing_dacong', use: '饺子', desc: '清香微辣，拌进馅里提香。' },
  soybean:     { name: '黄豆', color: '#f1c40f', icon: 'items/ing_huangdou', use: '豆腐', desc: '圆润饱满，磨成豆浆后浓香顺滑。' },
  brine:       { name: '卤水', color: '#3498db', icon: 'items/ing_lushui', use: '豆腐', desc: '点豆腐的关键，能让豆浆凝结成块。' },
  springwater: { name: '山泉水', color: '#5dade2', icon: 'items/ing_shanquanshui', use: '豆腐', desc: '清冽甘甜，煮出的豆浆更香。' },
  glutinous:   { name: '糯米粉', color: '#bdc3c7', icon: 'items/ing_nuomifen', use: '汤圆', desc: '细腻绵软的糯米粉，是汤圆外皮的主料。' },
  blacksesame: { name: '黑芝麻', color: '#2c3e50', icon: 'items/ing_heizhima', use: '汤圆', desc: '炒香后磨成馅，香甜流沙。' },
  sugar:       { name: '白糖', color: '#ffffff', icon: 'items/ing_baitang', use: '汤圆', desc: '甜味来源，让馅料更香甜。' },
  lard:        { name: '猪油', color: '#f5e6d3', icon: 'items/ing_zhuyou', use: '汤圆', desc: '香滑的油脂，让芝麻馅更润口。' },
  nuomi:        { name: '糯米', color: '#f7f3e8', icon: 'items/ing_nuomi', use: '粽子', desc: '粘性强的稻米，蒸熟后软糯，常用来做粽子和年糕。' },
  zongye:       { name: '粽叶', color: '#2e7d32', icon: 'items/ing_zongye', use: '粽子', desc: '多用箬叶或芦苇叶，清香，用来包裹粽子。' },
  hongzao:      { name: '红枣', color: '#a4282c', icon: 'items/ing_hongzao', use: '粽子、腊八粥', desc: '枣的成熟干制品，味甜，常用于粥、粽子和糕点。' },
  lianrong:     { name: '莲蓉', color: '#e8c39e', icon: 'items/ing_lianrong', use: '月饼', desc: '莲子煮烂磨成的细腻馅料，清甜，是月饼的经典馅料。' },
  xiandanhuang: { name: '咸蛋黄', color: '#e0861a', icon: 'items/ing_xiandanhuang', use: '月饼', desc: '咸鸭蛋的蛋黄，油润咸香，常搭配在月饼里。' },
  aicao:        { name: '艾草', color: '#5a7d3a', icon: 'items/ing_aicao', use: '青团', desc: '带清香的草，江南清明前后会用它的汁揉进面里做青团。' },
  hongdou:      { name: '红豆', color: '#a52a2a', icon: 'items/ing_hongdou', use: '青团、腊八粥', desc: '煮后绵软，是豆沙、粥和糕点的常用原料。' },
  huasheng:     { name: '花生', color: '#c8905a', icon: 'items/ing_huasheng', use: '腊八粥', desc: '果实长在壳里，香脆，可炒可煮，也能熬粥。' },
  shanzha:      { name: '山楂', color: '#d9262c', icon: 'items/ing_shanzha', use: '糖葫芦', desc: '红色小果，味酸，常裹糖做成糖葫芦。' },
  bingtang:     { name: '冰糖', color: '#e8f0f2', icon: 'items/ing_bingtang', use: '糖葫芦', desc: '白糖结晶而成的块状糖，甜味清爽，熬糖和煮粥都常用。' }
};

// ============ 食材精怪数据（12 只，出现在田野） ============
// unlockBy：和哪个 NPC 对话后出现；ingredient：掉落哪种食材；x/y：出生位置（像素）
// type：硬质 hard / 鲜嫩 tender / 粉类 powder；hp / atk：战斗数值
const ENEMIES = [
  { id: 'flour', name: '面粉精', color: '#ecf0f1', sprite: 'monsters/mianfen', ingredient: 'flour', unlockBy: 'wangshu', x: 32, y: 32, size: 24, type: 'tender', hp: 18, atk: 6 },
  { id: 'pork', name: '猪肉精', color: '#e74c3c', sprite: 'monsters/zhurou', ingredient: 'pork', unlockBy: 'wangshu', x: 96, y: 32, size: 24, type: 'tender', hp: 20, atk: 7 },
  { id: 'cabbage', name: '白菜精', color: '#2ecc71', sprite: 'monsters/baicai', ingredient: 'cabbage', unlockBy: 'wangshu', x: 160, y: 64, size: 24, type: 'hard', hp: 26, atk: 4 },
  { id: 'ginger', name: '生姜精', color: '#e6b800', sprite: 'monsters/shengjiang', ingredient: 'ginger', unlockBy: 'wangshu', x: 224, y: 64, size: 24, type: 'hard', hp: 24, atk: 4 },
  { id: 'scallion', name: '大葱精', color: '#27ae60', sprite: 'monsters/dacong', ingredient: 'scallion', unlockBy: 'wangshu', x: 320, y: 64, size: 24, type: 'hard', hp: 22, atk: 5 },
  { id: 'soybean', name: '黄豆精', color: '#f1c40f', sprite: 'monsters/huangdou', ingredient: 'soybean', unlockBy: 'lishen', x: 448, y: 96, size: 24, type: 'tender', hp: 20, atk: 5 },
  { id: 'brine', name: '卤水精', color: '#3498db', sprite: 'monsters/lushui', ingredient: 'brine', unlockBy: 'lishen', x: 544, y: 96, size: 24, type: 'powder', hp: 20, atk: 5 },
  { id: 'springwater', name: '山泉精', color: '#5dade2', sprite: 'monsters/shanquanshui', ingredient: 'springwater', unlockBy: 'lishen', x: 64, y: 160, size: 24, type: 'powder', hp: 20, atk: 4 },
  { id: 'glutinous', name: '糯米粉精', color: '#bdc3c7', sprite: 'monsters/nuomifen', ingredient: 'glutinous', unlockBy: 'storyteller', x: 160, y: 224, size: 24, type: 'powder', hp: 22, atk: 5 },
  { id: 'blacksesame', name: '黑芝麻精', color: '#2c3e50', sprite: 'monsters/heizhima', ingredient: 'blacksesame', unlockBy: 'storyteller', x: 352, y: 224, size: 24, type: 'hard', hp: 24, atk: 5 },
  { id: 'sugar', name: '白糖精', color: '#ffffff', sprite: 'monsters/baitang', ingredient: 'sugar', unlockBy: 'storyteller', x: 480, y: 288, size: 24, type: 'powder', hp: 18, atk: 4 },
  { id: 'lard', name: '猪油精', color: '#f5e6d3', sprite: 'monsters/zhuyou', ingredient: 'lard', unlockBy: 'storyteller', x: 544, y: 320, size: 24, type: 'tender', hp: 22, atk: 6 }
];

// ============ 战斗技能数据 ============
const SKILLS = {
  chop:   { id: 'chop',   name: '切', power: 10, strongAgainst: 'hard' },
  stir:   { id: 'stir',   name: '炒', power: 10, strongAgainst: 'tender' },
  steam:  { id: 'steam',  name: '蒸', power: 10, strongAgainst: 'powder' },
  defend: { id: 'defend', name: '防御', power: 0, strongAgainst: null },
  serve:  { id: 'serve',  name: '上菜', power: 35, strongAgainst: null },
  quiz:   { id: 'quiz',   name: '问答', power: 30, strongAgainst: null }
};

// 精怪类型名
function enemyTypeName(type) {
  return { hard: '硬质', tender: '鲜嫩', powder: '粉类' }[type] || type;
}

// ============ Boss 数据 ============
const BOSS = {
  id: 'boss',
  name: '馋嘴怪',
  color: '#c0392b',
  sprite: 'monsters/boss_xianzuiguai',
  size: 40,
  hp: 150,
  atk: 12,
  atkPerPhase: 4,          // 每进一个阶段 atk 增加 4
  // 三个阶段：按血量比例切换类型（硬质 / 鲜嫩 / 粉类）
  phases: [
    { ratio: 2 / 3, type: 'hard' },    // > 66%
    { ratio: 1 / 3, type: 'tender' },  // 33% ~ 66%
    { ratio: 0, type: 'powder' }       // < 33%
  ]
};

// ============ 问答题库 ============
const QUIZ = [
  { question: '相传饺子是谁发明的？', options: ['张仲景', '刘安', '孔子'], answer: 0 },
  { question: '相传豆腐是谁做出来的？', options: ['张仲景', '刘安', '扁鹊'], answer: 1 },
  { question: '相传元宵节吃汤圆象征什么？', options: ['长寿', '团圆', '富贵'], answer: 1 },
  { question: '相传张仲景最早用面皮包什么？', options: ['牛肉', '羊肉和药材', '猪肉'], answer: 1 },
  { question: '相传豆腐是刘安在做什么时做出来的？', options: ['炼丹', '煮饭', '耕地'], answer: 0 },
  { question: '饺子最早的样子像什么？', options: ['元宝', '月亮', '耳朵'], answer: 2 },
  { question: '相传豆腐是用什么做的？', options: ['面粉和水', '豆浆和石膏', '米和盐'], answer: 1 },
  { question: '汤圆圆圆的样子寓意什么？', options: ['长命百岁', '步步高升', '团团圆圆'], answer: 2 }
];

// ============ 结局数据 ============
const ENDINGS = {
  reunion: {
    id: 'reunion',
    name: '团圆',
    pages: [
      '你邀馋嘴怪坐下，端上饺子、豆腐和汤圆。它愣住了，眼眶渐渐湿润。',
      '原来它只是想尝尝团圆的味道。那一晚，你们围坐在一起，吃得热热闹闹。',
      '从此，馋嘴怪成了家人，每到节日都会回来一起吃团圆饭。'
    ]
  },
  guard: {
    id: 'guard',
    name: '守护',
    pages: [
      '你摇了摇头，送馋嘴怪出门。它回头望你一眼，默默消失在夜色里。',
      '你没有责怪它，只是收好食谱，把灶火生得更旺。',
      '从此，你守护着这份味道，也守护着每个想团圆的人。'
    ]
  }
};

// 获取当前场景的 NPC 列表
function getNpcs() {
  return NPCS[currentScene] || [];
}

// 统计食材总数（用于右上角"食材 x/总数"）
function getTotalIngredientCount() {
  return Object.keys(INGREDIENTS).length;
}

// ============ 菜品（菜谱）数据 ============
// 每个菜品：id / name / region（地区）/ intro（介绍，含"相传"）/ ingredients（所需食材 id）/ steps（正确步骤顺序）
const DISHES = {
  jiaozi: {
    id: 'jiaozi',
    name: '饺子',
    region: '北方',
    icon: 'dishes/dish_jiaozi',
    color: '#e8d8b8',
    intro: '相传是医圣张仲景发明的，最早用面皮包羊肉和药材，形似耳朵，后来演变成今天的饺子。',
    ingredients: ['flour', 'pork', 'cabbage', 'ginger', 'scallion'],
    steps: ['和面', '调馅', '包制', '煮熟']
  },
  tofu: {
    id: 'tofu',
    name: '豆腐',
    region: '淮南',
    icon: 'dishes/dish_doufu',
    color: '#f0ead6',
    intro: '相传是淮南王刘安在炼丹时偶然做出来的，豆浆遇到石膏凝成了嫩滑的豆腐。',
    ingredients: ['soybean', 'brine', 'springwater'],
    steps: ['泡豆', '磨浆', '煮浆', '点卤', '压制']
  },
  tangyuan: {
    id: 'tangyuan',
    name: '汤圆',
    region: '各地',
    icon: 'dishes/dish_tangyuan',
    color: '#ffffff',
    intro: '相传元宵节吃汤圆，圆圆的汤圆象征团团圆圆、和和美美。',
    ingredients: ['glutinous', 'blacksesame', 'sugar', 'lard'],
    steps: ['备馅', '和粉', '包制', '煮熟']
  },
  zongzi: {
    id: 'zongzi',
    name: '粽子',
    region: '端午，各地',
    icon: 'dishes/dish_zongzi',
    color: '#6b8e23',
    intro: '端午节的传统食品，用粽叶包裹糯米和馅料蒸煮而成，相传与纪念屈原有关。',
    ingredients: ['nuomi', 'zongye', 'hongzao'],
    steps: ['泡米', '洗叶', '包裹', '捆扎', '蒸煮']
  },
  yuebing: {
    id: 'yuebing',
    name: '月饼',
    region: '中秋，各地',
    icon: 'dishes/dish_yuebing',
    color: '#c8913a',
    intro: '中秋节应节食品，圆圆的象征团圆。',
    ingredients: ['flour', 'lianrong', 'xiandanhuang'],
    steps: ['和皮', '包馅', '压模', '烘烤']
  },
  qingtuan: {
    id: 'qingtuan',
    name: '青团',
    region: '清明，江南',
    icon: 'dishes/dish_qingtuan',
    color: '#7cb342',
    intro: '江南清明前后的传统点心，用艾草汁染成青绿色。',
    ingredients: ['glutinous', 'aicao', 'hongdou'],
    steps: ['煮艾草', '和面', '包馅', '蒸熟']
  },
  labazhou: {
    id: 'labazhou',
    name: '腊八粥',
    region: '腊八，许多地方',
    icon: 'dishes/dish_labazhou',
    color: '#8b5a2b',
    intro: '农历腊月初八有喝腊八粥的习俗。',
    ingredients: ['hongdou', 'huasheng', 'hongzao'],
    steps: ['泡豆', '淘洗', '大火煮沸', '小火慢熬']
  },
  tanghulu: {
    id: 'tanghulu',
    name: '糖葫芦',
    region: '冬季，北方',
    icon: 'dishes/dish_tanghulu',
    color: '#d9262c',
    intro: '用竹签串起山楂裹上糖壳，是冬天庙会常见的小吃。',
    ingredients: ['shanzha', 'bingtang'],
    steps: ['洗串', '熬糖', '裹糖', '冷却']
  }
};

// ============ 灶台（餐桌场景） ============
const STOVE = { scene: 'table', x: 420, y: 300, size: 48 };

// 根据食材 id 查名字
function getIngredientName(id) {
  const ing = INGREDIENTS[id];
  return ing ? ing.name : id;
}

// ============ 休息点（厨房热汤，靠近按 E 回满血） ============
const REST_POINT = { scene: 'kitchen', name: '热汤', color: '#d35400', x: 480, y: 120, size: 32 };

// 新手引导提示（新游戏开局显示，读档不显示）
const TUTORIAL_HINT = 'WASD 移动　E 对话';

// ============ 场景装饰物（按场景配置） ============
// 每项：{ id, img, x, y, blocking, w=1, h=1 }
// x/y 为瓦片坐标（列/行）；w/h 为尺寸（瓦片数）。
// blocking=true 时加碰撞框（取图片下半部分）；false 只绘制。
// 绘制顺序按底边 y 从小到大；出口前后 64 像素（2 格）内不放任何物件。
const OBJECT_COLORS = {
  shelf: '#9a6b3a', barrel: '#8a5a2b', crate: '#b08d57', jar: '#7a9a8a',
  stall: '#c0392b', stall_ring: '#d06b2a', signpost: '#8a6f4d',
  lantern_string: '#e8a33d', lantern: '#e8a33d', dining_table: '#9a6b3a',
  bench: '#9a7b4a', scarecrow: '#c9a15a', haystack: '#d8b85a', bush: '#2e7d32',
  flower_yellow: '#e8d84a', flower_red: '#d8403a', flower_pink: '#e89ac0',
  fence: '#9a6b3a', well: '#8a8a8a', peach_tree: '#4a7d3a', pavilion: '#8a6f4d',
  puppet_stage: '#c0392b', swing: '#9a7b4a', seesaw: '#9a7b4a', pinwheel: '#e8a33d',
  boat: '#8a5a2b', reeds: '#7a9a3a', lotus: '#e88ac0', flower_pot: '#b8860b'
};

const OBJECTS = {
  kitchen: [
    { id: 'shelf1', img: 'objects/shelf', x: 2, y: 2, w: 1, h: 2, blocking: true },
    { id: 'shelf2', img: 'objects/shelf', x: 17, y: 2, w: 1, h: 2, blocking: true },
    { id: 'barrel1', img: 'objects/barrel', x: 4, y: 8, blocking: true },
    { id: 'barrel2', img: 'objects/barrel', x: 16, y: 8, blocking: true },
    { id: 'crate1', img: 'objects/crate', x: 10, y: 9, blocking: true },
    { id: 'jar1', img: 'objects/jar', x: 11, y: 4, blocking: false },
    { id: 'jar2', img: 'objects/jar', x: 12, y: 4, blocking: false },
    { id: 'jar3', img: 'objects/jar', x: 11, y: 5, blocking: false }
  ],
  market: [
    { id: 'stall', img: 'objects/stall', x: 9, y: 7, w: 2, h: 2, blocking: true },
    { id: 'stall_ring', img: 'objects/stall_ring', x: 14, y: 9, w: 2, h: 2, blocking: true },
    { id: 'lantern_string', img: 'objects/lantern_string', x: 9, y: 6, w: 3, h: 1, blocking: false },
    { id: 'barrel1', img: 'objects/barrel', x: 4, y: 9, blocking: true },
    { id: 'barrel2', img: 'objects/barrel', x: 3, y: 9, blocking: true },
    { id: 'barrel3', img: 'objects/barrel', x: 2, y: 10, blocking: true },
    { id: 'crate1', img: 'objects/crate', x: 12, y: 11, blocking: true },
    { id: 'crate2', img: 'objects/crate', x: 13, y: 11, blocking: true },
    { id: 'crate3', img: 'objects/crate', x: 12, y: 12, blocking: true },
    { id: 'crate4', img: 'objects/crate', x: 13, y: 12, blocking: true },
    { id: 'signpost', img: 'objects/signpost', x: 6, y: 9, blocking: true }
  ],
  table: [
    { id: 'dining_table', img: 'objects/dining_table', x: 9, y: 7, w: 2, h: 1, blocking: true },
    { id: 'lantern1', img: 'objects/lantern', x: 4, y: 7, blocking: false },
    { id: 'lantern2', img: 'objects/lantern', x: 15, y: 7, blocking: false },
    { id: 'bench', img: 'objects/bench', x: 9, y: 11, w: 2, h: 1, blocking: true },
    // 上方墙：3 架子 + 4 坛子 + 横挂灯笼串（不阻挡）
    { id: 'shelf1', img: 'objects/shelf', x: 3, y: 0, w: 1, h: 2, blocking: true },
    { id: 'shelf2', img: 'objects/shelf', x: 9, y: 0, w: 1, h: 2, blocking: true },
    { id: 'shelf3', img: 'objects/shelf', x: 15, y: 0, w: 1, h: 2, blocking: true },
    { id: 'jar1', img: 'objects/jar', x: 4, y: 0, blocking: false },
    { id: 'jar2', img: 'objects/jar', x: 5, y: 0, blocking: false },
    { id: 'jar3', img: 'objects/jar', x: 10, y: 0, blocking: false },
    { id: 'jar4', img: 'objects/jar', x: 11, y: 0, blocking: false },
    { id: 'lantern_string1', img: 'objects/lantern_string', x: 1, y: 0, w: 2, h: 1, blocking: false },
    { id: 'lantern_string2', img: 'objects/lantern_string', x: 6, y: 0, w: 3, h: 1, blocking: false },
    { id: 'lantern_string3', img: 'objects/lantern_string', x: 12, y: 0, w: 3, h: 1, blocking: false },
    { id: 'lantern_string4', img: 'objects/lantern_string', x: 16, y: 0, w: 3, h: 1, blocking: false },
    // 四角：2 桶 + 2 箱
    { id: 'barrel1', img: 'objects/barrel', x: 1, y: 1, blocking: true },
    { id: 'crate1', img: 'objects/crate', x: 18, y: 1, blocking: true },
    { id: 'barrel2', img: 'objects/barrel', x: 1, y: 13, blocking: true },
    { id: 'crate2', img: 'objects/crate', x: 18, y: 13, blocking: true },
    // 下方墙：2 长椅 + 3 花盆
    { id: 'bench2', img: 'objects/bench', x: 4, y: 13, w: 2, h: 1, blocking: true },
    { id: 'bench3', img: 'objects/bench', x: 14, y: 13, w: 2, h: 1, blocking: true },
    { id: 'flower_pot1', img: 'objects/flower_pot', x: 7, y: 13, blocking: false },
    { id: 'flower_pot2', img: 'objects/flower_pot', x: 8, y: 13, blocking: false },
    { id: 'flower_pot3', img: 'objects/flower_pot', x: 12, y: 13, blocking: false },
    // 墙边：左右各 1 灯笼
    { id: 'lantern3', img: 'objects/lantern', x: 1, y: 3, blocking: false },
    { id: 'lantern4', img: 'objects/lantern', x: 18, y: 3, blocking: false }
  ],
  field: [
    { id: 'scarecrow', img: 'objects/scarecrow', x: 10, y: 5, w: 1, h: 2, blocking: true },
    { id: 'haystack1', img: 'objects/haystack', x: 5, y: 5, w: 2, h: 2, blocking: true },
    { id: 'haystack2', img: 'objects/haystack', x: 15, y: 5, w: 2, h: 2, blocking: true },
    { id: 'haystack3', img: 'objects/haystack', x: 9, y: 9, w: 2, h: 2, blocking: true },
    { id: 'signpost', img: 'objects/signpost', x: 2, y: 6, blocking: true },
    { id: 'bush1', img: 'objects/bush', x: 13, y: 5, blocking: true },
    { id: 'bush2', img: 'objects/bush', x: 14, y: 5, blocking: true },
    { id: 'bush3', img: 'objects/bush', x: 13, y: 9, blocking: true },
    { id: 'bush4', img: 'objects/bush', x: 14, y: 9, blocking: true },
    { id: 'flower_yellow1', img: 'objects/flower_yellow', x: 7, y: 3, blocking: false },
    { id: 'flower_yellow2', img: 'objects/flower_yellow', x: 8, y: 3, blocking: false },
    { id: 'flower_yellow3', img: 'objects/flower_yellow', x: 7, y: 4, blocking: false },
    { id: 'flower_yellow4', img: 'objects/flower_yellow', x: 8, y: 4, blocking: false },
    { id: 'flower_yellow5', img: 'objects/flower_yellow', x: 7, y: 5, blocking: false },
    { id: 'flower_yellow6', img: 'objects/flower_yellow', x: 8, y: 5, blocking: false }
  ],
  garden: [
    { id: 'flower_red1', img: 'objects/flower_red', x: 2, y: 3, blocking: false },
    { id: 'flower_red2', img: 'objects/flower_red', x: 3, y: 3, blocking: false },
    { id: 'flower_red3', img: 'objects/flower_red', x: 2, y: 4, blocking: false },
    { id: 'flower_red4', img: 'objects/flower_red', x: 3, y: 4, blocking: false },
    { id: 'flower_red5', img: 'objects/flower_red', x: 2, y: 5, blocking: false },
    { id: 'flower_red6', img: 'objects/flower_red', x: 3, y: 5, blocking: false },
    { id: 'flower_yellow1', img: 'objects/flower_yellow', x: 5, y: 6, blocking: false },
    { id: 'flower_yellow2', img: 'objects/flower_yellow', x: 6, y: 6, blocking: false },
    { id: 'flower_yellow3', img: 'objects/flower_yellow', x: 5, y: 7, blocking: false },
    { id: 'flower_yellow4', img: 'objects/flower_yellow', x: 6, y: 7, blocking: false },
    { id: 'flower_yellow5', img: 'objects/flower_yellow', x: 5, y: 8, blocking: false },
    { id: 'flower_yellow6', img: 'objects/flower_yellow', x: 6, y: 8, blocking: false },
    { id: 'flower_pink1', img: 'objects/flower_pink', x: 12, y: 3, blocking: false },
    { id: 'flower_pink2', img: 'objects/flower_pink', x: 13, y: 3, blocking: false },
    { id: 'flower_pink3', img: 'objects/flower_pink', x: 12, y: 4, blocking: false },
    { id: 'flower_pink4', img: 'objects/flower_pink', x: 13, y: 4, blocking: false },
    { id: 'flower_pink5', img: 'objects/flower_pink', x: 12, y: 5, blocking: false },
    { id: 'flower_pink6', img: 'objects/flower_pink', x: 13, y: 5, blocking: false },
    { id: 'bush1', img: 'objects/bush', x: 1, y: 2, blocking: true },
    { id: 'bush2', img: 'objects/bush', x: 1, y: 5, blocking: true },
    { id: 'bush3', img: 'objects/bush', x: 1, y: 11, blocking: true },
    { id: 'bush4', img: 'objects/bush', x: 16, y: 2, blocking: true },
    { id: 'bush5', img: 'objects/bush', x: 16, y: 6, blocking: true },
    { id: 'bush6', img: 'objects/bush', x: 16, y: 11, blocking: true },
    { id: 'fence', img: 'objects/fence', x: 6, y: 11, w: 3, h: 1, blocking: true },
    { id: 'well', img: 'objects/well', x: 14, y: 10, blocking: true },
    { id: 'bench1', img: 'objects/bench', x: 12, y: 9, w: 2, h: 1, blocking: true },
    { id: 'bench2', img: 'objects/bench', x: 4, y: 11, w: 2, h: 1, blocking: true },
    { id: 'peach_tree1', img: 'objects/peach_tree', x: 2, y: 8, w: 2, h: 2, blocking: true },
    { id: 'peach_tree2', img: 'objects/peach_tree', x: 14, y: 8, w: 2, h: 2, blocking: true },
    { id: 'peach_tree3', img: 'objects/peach_tree', x: 6, y: 2, w: 2, h: 2, blocking: true },
    { id: 'flower_pot_fallen1', img: 'objects/flower_pot_fallen', x: 4, y: 4, blocking: false },
    { id: 'flower_pot_fallen2', img: 'objects/flower_pot_fallen', x: 10, y: 4, blocking: false },
    { id: 'flower_pot_fallen3', img: 'objects/flower_pot_fallen', x: 7, y: 8, blocking: false }
  ],
  pavilion: [
    { id: 'pavilion', img: 'objects/pavilion', x: 8, y: 2, w: 4, h: 3, blocking: true },
    { id: 'bench1', img: 'objects/bench', x: 4, y: 8, w: 2, h: 1, blocking: true },
    { id: 'bench2', img: 'objects/bench', x: 14, y: 8, w: 2, h: 1, blocking: true },
    { id: 'lantern1', img: 'objects/lantern', x: 3, y: 3, blocking: false },
    { id: 'lantern2', img: 'objects/lantern', x: 16, y: 3, blocking: false },
    { id: 'peach_tree1', img: 'objects/peach_tree', x: 3, y: 7, w: 2, h: 2, blocking: true },
    { id: 'peach_tree2', img: 'objects/peach_tree', x: 16, y: 7, w: 2, h: 2, blocking: true },
    { id: 'flower_pot1', img: 'objects/flower_pot', x: 7, y: 2, blocking: false },
    { id: 'flower_pot2', img: 'objects/flower_pot', x: 13, y: 2, blocking: false }
  ],
  fair: [
    { id: 'lantern_string1', img: 'objects/lantern_string', x: 6, y: 2, w: 3, h: 1, blocking: false },
    { id: 'lantern_string2', img: 'objects/lantern_string', x: 11, y: 2, w: 3, h: 1, blocking: false },
    { id: 'lantern_string3', img: 'objects/lantern_string', x: 16, y: 2, w: 3, h: 1, blocking: false },
    { id: 'puppet_stage', img: 'objects/puppet_stage', x: 8, y: 5, w: 2, h: 2, blocking: true },
    { id: 'swing', img: 'objects/swing', x: 3, y: 7, w: 2, h: 2, blocking: true },
    { id: 'seesaw', img: 'objects/seesaw', x: 16, y: 7, w: 2, h: 1, blocking: true },
    { id: 'pinwheel1', img: 'objects/pinwheel', x: 2, y: 4, blocking: false },
    { id: 'pinwheel2', img: 'objects/pinwheel', x: 3, y: 4, blocking: false },
    { id: 'pinwheel3', img: 'objects/pinwheel', x: 15, y: 4, blocking: false },
    { id: 'pinwheel4', img: 'objects/pinwheel', x: 16, y: 4, blocking: false },
    { id: 'stall_ring', img: 'objects/stall_ring', x: 13, y: 9, w: 2, h: 2, blocking: true },
    { id: 'barrel1', img: 'objects/barrel', x: 6, y: 10, blocking: true },
    { id: 'barrel2', img: 'objects/barrel', x: 7, y: 10, blocking: true },
    { id: 'crate1', img: 'objects/crate', x: 6, y: 12, blocking: true },
    { id: 'crate2', img: 'objects/crate', x: 7, y: 12, blocking: true },
    { id: 'bench1', img: 'objects/bench', x: 3, y: 11, w: 2, h: 1, blocking: true },
    { id: 'bench2', img: 'objects/bench', x: 14, y: 11, w: 2, h: 1, blocking: true }
  ],
  riverside: [
    { id: 'boat', img: 'objects/boat', x: 9, y: 5, w: 2, h: 2, blocking: true },
    { id: 'reeds1', img: 'objects/reeds', x: 5, y: 3, blocking: false },
    { id: 'reeds2', img: 'objects/reeds', x: 6, y: 3, blocking: false },
    { id: 'reeds3', img: 'objects/reeds', x: 5, y: 4, blocking: false },
    { id: 'reeds4', img: 'objects/reeds', x: 6, y: 4, blocking: false },
    { id: 'reeds5', img: 'objects/reeds', x: 5, y: 9, blocking: false },
    { id: 'reeds6', img: 'objects/reeds', x: 6, y: 9, blocking: false },
    { id: 'lotus1', img: 'objects/lotus', x: 11, y: 5, blocking: false },
    { id: 'lotus2', img: 'objects/lotus', x: 14, y: 5, blocking: false },
    { id: 'lotus3', img: 'objects/lotus', x: 11, y: 9, blocking: false },
    { id: 'lotus4', img: 'objects/lotus', x: 15, y: 9, blocking: false },
    { id: 'lotus5', img: 'objects/lotus', x: 13, y: 12, blocking: false },
    { id: 'barrel1', img: 'objects/barrel', x: 4, y: 5, blocking: true },
    { id: 'barrel2', img: 'objects/barrel', x: 4, y: 6, blocking: true },
    { id: 'crate1', img: 'objects/crate', x: 5, y: 5, blocking: true },
    { id: 'crate2', img: 'objects/crate', x: 5, y: 6, blocking: true },
    { id: 'signpost', img: 'objects/signpost', x: 4, y: 9, blocking: true }
  ],
  gallery: [
    // 上方灯笼串（挂在墙上，不阻挡）
    { id: 'lantern1', img: 'objects/lantern_string', x: 2, y: 0, w: 3, h: 1, blocking: false },
    { id: 'lantern2', img: 'objects/lantern_string', x: 8, y: 0, w: 3, h: 1, blocking: false },
    { id: 'lantern3', img: 'objects/lantern_string', x: 14, y: 0, w: 3, h: 1, blocking: false },
    // 沿左右墙书架（阻挡）
    { id: 'shelf1', img: 'objects/shelf', x: 1, y: 1, w: 1, h: 2, blocking: true },
    { id: 'shelf2', img: 'objects/shelf', x: 1, y: 5, w: 1, h: 2, blocking: true },
    { id: 'shelf3', img: 'objects/shelf', x: 1, y: 9, w: 1, h: 2, blocking: true },
    { id: 'shelf4', img: 'objects/shelf', x: 18, y: 1, w: 1, h: 2, blocking: true },
    { id: 'shelf5', img: 'objects/shelf', x: 18, y: 5, w: 1, h: 2, blocking: true },
    { id: 'shelf6', img: 'objects/shelf', x: 18, y: 9, w: 1, h: 2, blocking: true },
    // 桃树 2 棵（左右下角，阻挡）
    { id: 'peach_tree1', img: 'objects/peach_tree', x: 2, y: 11, w: 2, h: 2, blocking: true },
    { id: 'peach_tree2', img: 'objects/peach_tree', x: 16, y: 11, w: 2, h: 2, blocking: true },
    // 长椅 2 个（左右，阻挡）
    { id: 'bench1', img: 'objects/bench', x: 5, y: 12, w: 2, h: 1, blocking: true },
    { id: 'bench2', img: 'objects/bench', x: 13, y: 12, w: 2, h: 1, blocking: true },
    // 花盆 4 个（下方左右各 2，不阻挡）
    { id: 'flower_pot1', img: 'objects/flower_pot', x: 6, y: 13, blocking: false },
    { id: 'flower_pot2', img: 'objects/flower_pot', x: 7, y: 13, blocking: false },
    { id: 'flower_pot3', img: 'objects/flower_pot', x: 12, y: 13, blocking: false },
    { id: 'flower_pot4', img: 'objects/flower_pot', x: 13, y: 13, blocking: false }
  ]
};

// ============ 通关房间互动展板（位置/尺寸与小地图） ============
// 三块展板站成一排，位于中间空地；size 为 32×32 碰撞物件
const EXHIBITS = [
  { id: 'astar', name: 'A* 寻路', x: 256, y: 224, size: 32 },
  { id: 'types', name: '三系克制', x: 320, y: 224, size: 32 },
  { id: 'save',  name: '存档结构', x: 384, y: 224, size: 32 }
];

// 展板 1 的小地图（12×8）：'#' 障碍、'.' 空地，中间一道带缺口的高墙需要绕行
const EXHIBIT_MAP = [
  '............',
  '............',
  '####..######',
  '####..######',
  '............',
  '............',
  '............',
  '............'
];

// ============ 料理便当（做成菜后获得，背包中使用回血） ============
const BENTO = {
  jiaozi:   { dish: 'jiaozi', name: '饺子便当', heal: 40 },
  tofu:     { dish: 'tofu', name: '豆腐便当', heal: 30 },
  tangyuan: { dish: 'tangyuan', name: '汤圆便当', heal: 50 }
};

// ============ 便当详情（菜单“物品”页用） ============
const ITEM_INFO = {
  jiaozi:   { name: '饺子便当', color: '#e8d8b8', icon: 'items/bento_jiaozi', use: '回复 40 点血量', desc: '外皮筋道、馅料鲜美的饺子，吃完能回复不少体力。' },
  tofu:     { name: '豆腐便当', color: '#f0ead6', icon: 'items/bento_tofu', use: '回复 30 点血量', desc: '嫩滑清香的豆腐，清淡又爽口。' },
  tangyuan: { name: '汤圆便当', color: '#ffffff', icon: 'items/bento_tangyuan', use: '回复 50 点血量', desc: '软糯香甜的汤圆，吃下暖到心里。' }
};
