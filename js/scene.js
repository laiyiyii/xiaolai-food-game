// ============ 场景数据 ============
// 每个场景：id / name（左上角显示）/ color（背景色）/ exits（该场景可通往的出口）
const SCENES = {
  kitchen: { id: 'kitchen', name: '厨房', color: '#2e4a2e', exits: { right: 'market', top: 'garden' } },
  market:  { id: 'market',  name: '集市', color: '#4a3a2e', exits: { left: 'kitchen', right: 'table', top: 'field', bottom: 'fair' } },
  table:   { id: 'table',   name: '餐桌', color: '#2e3a4a', exits: { left: 'market' } },
  field:   { id: 'field',   name: '田野', color: '#4a5a3a', exits: { bottom: 'market', right: 'riverside' } },
  garden:  { id: 'garden',  name: '花园', color: '#3a5a3a', exits: { bottom: 'kitchen', right: 'pavilion' } },
  fair:    { id: 'fair',    name: '庙会', color: '#5a3a2e', exits: { top: 'market' } },
  pavilion:{ id: 'pavilion', name: '凉亭', color: '#3a4a3a', exits: { left: 'garden' } },
  riverside:{ id: 'riverside', name: '河边', color: '#3a5a6e', exits: { left: 'field' } },
  gallery:  { id: 'gallery',  name: '通关房间', color: '#6a5a3a', exits: {} }
};

// ============ 出口参数 ============
const EXIT_HEIGHT = 96;    // 出口高度（画在画布边缘中间）
const EXIT_INSET = 40;     // 进入新场景后，玩家距入口边缘的像素数（避免反复切换）
const EXIT_THICKNESS = 16; // 出口触发区域的厚度

// 当前场景 id，初始在厨房
let currentScene = 'kitchen';

// 获取当前场景的所有出口（含方向、目标场景、触发矩形）
function getExits() {
  const top = (CANVAS_HEIGHT - EXIT_HEIGHT) / 2;
  const left = (CANVAS_WIDTH - EXIT_HEIGHT) / 2;   // 上/下出口的水平起点
  const scene = SCENES[currentScene];
  const exits = [];
  if (scene.exits.right) {
    exits.push({
      side: 'right',
      target: scene.exits.right,
      rect: { x: CANVAS_WIDTH - EXIT_THICKNESS, y: top, w: EXIT_THICKNESS, h: EXIT_HEIGHT }
    });
  }
  if (scene.exits.left) {
    exits.push({
      side: 'left',
      target: scene.exits.left,
      rect: { x: 0, y: top, w: EXIT_THICKNESS, h: EXIT_HEIGHT }
    });
  }
  if (scene.exits.top) {
    exits.push({
      side: 'top',
      target: scene.exits.top,
      rect: { x: left, y: 0, w: EXIT_HEIGHT, h: EXIT_THICKNESS }
    });
  }
  if (scene.exits.bottom) {
    exits.push({
      side: 'bottom',
      target: scene.exits.bottom,
      rect: { x: left, y: CANVAS_HEIGHT - EXIT_THICKNESS, w: EXIT_HEIGHT, h: EXIT_THICKNESS }
    });
  }
  return exits;
}

// 进入新场景：entrySide 表示玩家从哪一侧进来（'left' 或 'right'）
function enterScene(newSceneId, entrySide) {
  currentScene = newSceneId;
  // 玩家出现在对应入口内侧 40 像素处（避免来回反复切换）
  if (entrySide === 'left') {
    player.x = EXIT_INSET;
  } else if (entrySide === 'right') {
    player.x = CANVAS_WIDTH - player.size - EXIT_INSET;
  } else if (entrySide === 'top') {
    player.x = (CANVAS_WIDTH - player.size) / 2;
    player.y = EXIT_INSET;
  } else if (entrySide === 'bottom') {
    player.x = (CANVAS_WIDTH - player.size) / 2;
    player.y = CANVAS_HEIGHT - player.size - EXIT_INSET;
  }
  // 若与障碍/阻挡物重叠，就近挪到可走位置
  nudgePlayerToWalkable();
  const sceneName = (SCENES[newSceneId] && SCENES[newSceneId].name) || newSceneId;
  saveGame('切换场景：' + sceneName);   // 切换场景后自动保存
}

// 检测玩家是否走到出口并切换（在 update 末尾调用）
function checkExits() {
  // 通关房间：下方出口回到标题（不切换场景）
  if (currentScene === 'gallery') { checkGalleryExit(); return; }
  for (const exit of getExits()) {
    if (rectCollide(player.x, player.y, player.size, player.size, exit.rect.x, exit.rect.y, exit.rect.w, exit.rect.h)) {
      // 未接受任务时不能去集市（提示由 drawExit 显示）
      if (exit.target === 'market' && !questAccepted) {
        return;
      }
      // 出口方向取反，就是进入新场景的方向
      const entrySide = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[exit.side];
      enterScene(exit.target, entrySide);
      return;
    }
  }
}

// ============ 绘制场景（背景 + 场景名 + 出口） ============
function drawScene() {
  const scene = SCENES[currentScene];

  // 背景：田野 / 新场景用瓦片地图，其余铺地板
  if (currentScene === 'field') {
    drawField();
  } else if (SCENE_MAPS[currentScene]) {
    drawSceneMap(currentScene);
  } else {
    drawFloor(currentScene);
  }

  // 装饰物（按底边 y 从小到大排序绘制）
  drawSceneObjects();

  // 左上角场景名
  ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(scene.name, 16, 32);

  // 出口
  for (const exit of getExits()) {
    drawExit(exit);
  }
  if (currentScene === 'gallery') drawGalleryExit();
}

function drawExit(exit) {
  // 出口区域（半透明白色，方便看出出口位置）
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(exit.rect.x, exit.rect.y, exit.rect.w, exit.rect.h);

  // 未接受任务且要去集市时，玩家站到出口上就提示
  if (exit.target === 'market' && !questAccepted &&
      rectCollide(player.x, player.y, player.size, player.size, exit.rect.x, exit.rect.y, exit.rect.w, exit.rect.h)) {
    const text = '先和外婆聊聊吧';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    const w = ctx.measureText(text).width;
    let hx = exit.rect.x + exit.rect.w / 2 - w / 2;
    hx = Math.max(8, Math.min(CANVAS_WIDTH - w - 8, hx));   // 夹在画布内
    const hy = exit.rect.y - 10;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(hx - 6, hy - 15, w + 12, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, hx, hy);
  }
}

// ============ 田野瓦片地图 ============
// 20×15，每格 32 像素：. 草地（可走）、T 树木、S 石头、P 水塘（障碍）
const FIELD_MAP = [
  'TTTTTTTTTTTTTTTTTTTT',
  'T..................T',
  'T..................T',
  'T..PP.......SS.....T',
  'T..PP.......SS.....T',
  'T..................T',
  'T...................',
  'T......TT...........',
  'T......TT...........',
  'T..................T',
  'T..SS.........PP...T',
  'T..SS.........PP...T',
  'T..................T',
  'T..................T',
  'TTTTTTTT....TTTTTTTT'
];

// ============ 新场景瓦片地图（20×15，数据驱动） ============
// 字符：'.' 为默认地面；'T' 树、'S' 石头、'P' 水 与田野障碍一致（不可走）。
// 其余字符由各场景 tiles 映射到地面图块（均可走）。
const SCENE_MAPS = {
  garden: {
    tiles: {
      '.': { key: 'tiles/grass', color: '#4a5a3a' },
      '=': { key: 'tiles/path', color: '#c9a15a' },
      'T': { key: 'tiles/tree', color: '#2e5a2e' },
      'S': { key: 'tiles/stone', color: '#8a8a8a' },
      'P': { key: 'tiles/pond', color: '#2e6a9e' }
    },
    map: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.........==.........',
      '.........==.........',
      '.........===========',
      '.........==.........',
      '.........==.........',
      '.........==.........',
      '.........==.........',
      '.........==.........',
      '.........==.........',
      '.........==.........'
    ]
  },
  pavilion: {
    tiles: {
      '.': { key: 'tiles/floor_stone', color: '#8a8a86' },
      'T': { key: 'tiles/tree', color: '#2e5a2e' },
      'S': { key: 'tiles/stone', color: '#8a8a8a' },
      'P': { key: 'tiles/pond', color: '#2e6a9e' }
    },
    map: [
      '....................',
      '....................',
      '....................',
      '....................',
      '.....S........S.....',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....S........S.....',
      '....................',
      '....................',
      '....................'
    ]
  },
  fair: {
    tiles: {
      '.': { key: 'tiles/plaza', color: '#b5a68c' },
      'T': { key: 'tiles/tree', color: '#2e5a2e' },
      'S': { key: 'tiles/stone', color: '#8a8a8a' },
      'P': { key: 'tiles/pond', color: '#2e6a9e' }
    },
    map: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................'
    ]
  },
  riverside: {
    tiles: {
      '.': { key: 'tiles/grass', color: '#4a5a3a' },
      '~': { key: 'tiles/sand', color: '#e8d8a0' },
      'D': { key: 'tiles/floor_dock', color: '#9a7b4a' },
      'P': { key: 'tiles/pond', color: '#2e6a9e' },
      'T': { key: 'tiles/tree', color: '#2e5a2e' },
      'S': { key: 'tiles/stone', color: '#8a8a8a' }
    },
    map: [
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~DDDDDPPPPPPP',
      '.......~DDDDDPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP',
      '.......~~~PPPPPPPPPP'
    ]
  },
  gallery: {
    tiles: {
      '.': { key: 'tiles/plaza', color: '#b5a68c' },
      '#': { key: 'tiles/floor_stone', color: '#8a8a86' }
    },
    map: [
      '####################',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '########....########'
    ]
  }
};

// 障碍物字符（与田野一致）：T 树 / S 石头 / P 水
function isSceneSolidChar(ch) {
  return ch === 'T' || ch === 'S' || ch === 'P' || ch === '#';
}

// 绘制新场景瓦片地图
function drawSceneMap(sceneId) {
  const def = SCENE_MAPS[sceneId];
  if (!def) return;
  for (let ty = 0; ty < 15; ty++) {
    for (let tx = 0; tx < 20; tx++) {
      const ch = def.map[ty][tx];
      const tile = def.tiles[ch] || def.tiles['.'];
      drawSprite(tile.key, tx * 32, ty * 32, 32, 32, tile.color);
    }
  }
}

// 物件底边 y（绘制排序用）
function objBottom(o) {
  return o.y * 32 + (o.h || 1) * 32;
}

// 从图片 key 取基础名（如 objects/shelf -> shelf）
function objBase(img) {
  return img.split('/').pop();
}

// 绘制当前场景的装饰物（按底边 y 从小到大排序）
function drawSceneObjects() {
  const objs = OBJECTS[currentScene];
  if (!objs) return;
  const sorted = objs.slice().sort((a, b) => objBottom(a) - objBottom(b));
  for (const o of sorted) {
    const pw = (o.w || 1) * 32;
    const ph = (o.h || 1) * 32;
    const color = OBJECT_COLORS[objBase(o.img)] || '#8a8a8a';
    drawSprite(o.img, o.x * 32, o.y * 32, pw, ph, color);
  }
}

// 装饰物阻挡检测（碰撞框取图片下半部分）
function isObjectBlocked(x, y, w, h) {
  const objs = OBJECTS[currentScene];
  if (!objs) return false;
  for (const o of objs) {
    if (!o.blocking) continue;
    const pw = (o.w || 1) * 32;
    const ph = (o.h || 1) * 32;
    const bx = o.x * 32;
    const by = o.y * 32 + ph / 2;   // 下半部分
    if (rectCollide(x, y, w, h, bx, by, pw, ph / 2)) return true;
  }
  return false;
}

// 通关房间展板阻挡（32×32 碰撞物件，仅 gallery 场景）
function isExhibitBlocked(x, y, w, h) {
  if (currentScene !== 'gallery') return false;
  for (const b of EXHIBITS) {
    if (rectCollide(x, y, w, h, b.x, b.y, b.size, b.size)) return true;
  }
  return false;
}

// 判断某个像素矩形是否可走（田野 / 新场景瓦片障碍 + 装饰物阻挡）
function isWalkable(x, y, w, h) {
  const isField = (currentScene === 'field');
  if (isField || SCENE_MAPS[currentScene]) {
    const map = isField ? FIELD_MAP : SCENE_MAPS[currentScene].map;
    const tx1 = Math.floor(x / 32);
    const ty1 = Math.floor(y / 32);
    const tx2 = Math.floor((x + w - 1) / 32);
    const ty2 = Math.floor((y + h - 1) / 32);
    for (let ty = ty1; ty <= ty2; ty++) {
      for (let tx = tx1; tx <= tx2; tx++) {
        if (tx < 0 || ty < 0 || tx >= 20 || ty >= 15) return false;
        const ch = map[ty][tx];
        const solid = isField ? (ch !== '.') : isSceneSolidChar(ch);
        if (solid) return false;
      }
    }
  }
  if (isObjectBlocked(x, y, w, h)) return false;
  if (isExhibitBlocked(x, y, w, h)) return false;
  return true;
}

// 进入场景后，若玩家与障碍/阻挡物重叠，就近挪到可走位置（避免卡死）
function nudgePlayerToWalkable() {
  if (isWalkable(player.x, player.y, player.size, player.size)) return;
  const S = player.size;
  for (let r = 1; r <= 10; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = player.x + dx * 32;
        const ny = player.y + dy * 32;
        if (nx < 0 || ny < 0 || nx > CANVAS_WIDTH - S || ny > CANVAS_HEIGHT - S) continue;
        if (isWalkable(nx, ny, S, S)) {
          player.x = nx;
          player.y = ny;
          return;
        }
      }
    }
  }
}

// 铺地板瓦片（厨房 / 集市 / 餐桌）
function drawFloor(sceneId) {
  const key = { kitchen: 'tiles/floor_kitchen', market: 'tiles/floor_market', table: 'tiles/floor_table' }[sceneId];
  const color = SCENES[sceneId].color;
  for (let ty = 0; ty < 15; ty++) {
    for (let tx = 0; tx < 20; tx++) {
      drawSprite(key, tx * 32, ty * 32, 32, 32, color);
    }
  }
}

// 绘制田野瓦片地图
function drawField() {
  for (let ty = 0; ty < 15; ty++) {
    for (let tx = 0; tx < 20; tx++) {
      const ch = FIELD_MAP[ty][tx];
      const x = tx * 32, y = ty * 32;
      if (ch === '.') drawSprite('tiles/grass', x, y, 32, 32, '#4a5a3a');
      else if (ch === 'T') drawSprite('tiles/tree', x, y, 32, 32, '#2e5a2e');
      else if (ch === 'S') drawSprite('tiles/stone', x, y, 32, 32, '#8a8a8a');
      else drawSprite('tiles/pond', x, y, 32, 32, '#2e6a9e');
    }
  }
}

// ============ 通关房间（gallery，从标题进入，不读写存档） ============
let inGallery = false;   // 是否在通关房间（不计游戏时间、不触发存档）

function enterGallery() {
  inGallery = true;
  currentScene = 'gallery';
  player.x = (CANVAS_WIDTH - player.size) / 2;
  player.y = CANVAS_HEIGHT - player.size - EXIT_INSET;   // 从下方入口进入
  player.facing = 'up';
  enemies = [];
  currentDialogue = null;
  currentNpcId = null;
  menuConfirm = null;
  startPlaying();
}

function leaveGallery() {
  inGallery = false;
  menuConfirm = null;
  gotoTitle();
}

function confirmLeaveGallery() {
  if (menuConfirm) return;
  startConfirm('回到标题？', leaveGallery);
}

function getGalleryExitRect() {
  return { x: (CANVAS_WIDTH - EXIT_HEIGHT) / 2, y: CANVAS_HEIGHT - EXIT_THICKNESS, w: EXIT_HEIGHT, h: EXIT_THICKNESS };
}

function checkGalleryExit() {
  if (menuConfirm) return;
  const r = getGalleryExitRect();
  if (rectCollide(player.x, player.y, player.size, player.size, r.x, r.y, r.w, r.h)) {
    confirmLeaveGallery();
  }
}

function drawGalleryExit() {
  const r = getGalleryExitRect();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.textAlign = 'center';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(r.x - 40, r.y - 20, r.w + 80, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('回到标题', r.x + r.w / 2, r.y - 8);
  ctx.textAlign = 'start';
}
