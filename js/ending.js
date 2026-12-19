// ============ 结局画面（showEnding） ============
const ENDING_COLORS = {
  reunionTop: '#5a2f1e',    // 团圆背景暖橙渐变（上）
  reunionBottom: '#2a160e', // 团圆背景（下）
  guardTop: '#e0783a',      // 守护黄昏渐变（上）
  guardBottom: '#2a1e4a',   // 守护黄昏渐变（下）
  text: '#e8dcc0',          // 旁白文字
  name: '#ffd76e',          // 结局名金色
  nameShadow: '#2a150e',    // 结局名阴影
  hint: '#8a85a0',          // 提示小字
  glow: 'rgba(255, 180, 90, 0.22)', // 光晕
  petal: '#f0a8c0',         // 花瓣
  petalLight: '#f8c8d8',
  firefly: '#f8e8a0',       // 萤火虫
  grass: '#4a5a3a',
  path: '#c9a15a'
};

const ENDING_PAGES = {
  reunion: [
    '那天晚上，餐桌上多了一双筷子，一只馋嘴怪，笑声比灯笼还暖。',
    '原来所谓团圆，不只是一家人，而是愿意为谁多添一副碗筷。',
    '家传的食谱补全了，新的一页，写的是一起吃饭的人。'
  ],
  guard: [
    '馋嘴怪把食谱留下，悄悄走进了暮色，临走前回头看了一眼。',
    '后来厨房的窗台上，总会多出几颗不知谁放的野果。',
    '家里的味道守住了，而那份善意，也被悄悄记在了心里。'
  ]
};

const ENDING_FADE_FRAMES = 48;   // 0.8 秒（约 60fps）

let endingType = '';          // 'reunion' / 'guard'
let endingStage = 'fadeout';  // 'fadeout' / 'fadein' / 'pages'
let endingStageFrames = 0;    // 当前阶段已用帧数
let endingPage = 0;           // 旁白页 0..2
let endingNameAlpha = 0;      // 结局名淡入进度
let endingFrame = 0;          // 总帧计数（动画用）

// 预生成粒子（避免每帧新建对象）
const endingPetals = [];
for (let i = 0; i < 16; i++) endingPetals.push({ x: Math.random() * 640, y: Math.random() * 480, phase: Math.random() * 6.28, speed: 0.4 + Math.random() * 0.6, sway: 8 + Math.random() * 10, light: Math.random() < 0.5 });

const endingFireflies = [];
for (let i = 0; i < 20; i++) endingFireflies.push({ x: Math.random() * 640, y: 180 + Math.random() * 240, phase: Math.random() * 6.28 });

const endingSteam = [];
for (let i = 0; i < 12; i++) endingSteam.push({ x: 250 + Math.random() * 140, phase: Math.random(), speed: 0.5 + Math.random() * 0.5 });

const endingLanternPhases = [];
for (let i = 0; i < 7; i++) endingLanternPhases.push(Math.random() * 6.28);

// ============ 结局画面布局 ============
const ENDING_CONTENT_BOTTOM = 330;   // 内容区底边（下方为对话框 y=344..464）
const ENDING_BOSS_SIZE = 64;         // 馋嘴怪原始尺寸
const ENDING_BOSS_MAX_X = Math.min(600, CANVAS_WIDTH - ENDING_BOSS_SIZE);  // 右移上限：x≤600 且不出画面

// 返回各元素矩形 { id, x, y, w, h }（矩形即实际绘制范围，底边对齐）
function getEndingLayout(type) {
  if (type === 'reunion') {
    return [
      { id: 'table',   x: 256, y: 140, w: 128, h: 64 },   // 桌子（中间偏上）
      { id: 'xiaolai', x: 200, y: 232, w: 32,  h: 48 },   // 小莱（左，原始 32×48）
      { id: 'grandma', x: 408, y: 248, w: 32,  h: 32 },   // 外婆（右，原始 32×32）
      { id: 'boss',    x: 288, y: 216, w: 64,  h: 64 }    // 馋嘴怪（前，原始 64×64）
    ];
  }
  // guard：馋嘴怪在右侧远处，每帧向右约 0.2 像素，移动范围受限
  const bossX = Math.min(430 + endingFrame * 0.2, ENDING_BOSS_MAX_X);
  return [
    { id: 'xiaolai', x: 110, y: 272, w: 32, h: 48 },
    { id: 'grandma', x: 150, y: 288, w: 32, h: 32 },
    { id: 'boss',    x: bossX, y: 256, w: 64, h: 64 }
  ];
}

// 按布局矩形以原始尺寸绘制角色（底边对齐，不缩放）
function drawLayoutSprite(layout, id, key, color) {
  const e = layout.find((el) => el.id === id);
  if (!e) return;
  drawSprite(key, e.x, e.y, e.w, e.h, color);
}

function showEnding(type) {
  endingType = type;
  endingPhase = 'show';
  endingStage = 'fadeout';
  endingStageFrames = 0;
  endingPage = 0;
  endingNameAlpha = 0;
  endingFrame = 0;
}

function endingFinish() {
  ending = endingType;   // 记录结局，写入存档的 ending 字段沿用原值
  bossDefeated = true;
  unlockEnding(endingType);   // 达成结局写入全局记录（只增不减，跨存档/新游戏保留）
  saveGame('通关结局');
  gotoTitle();
}

// 缩放绘制精灵（用于放大/缩小的场景物件）
function drawEndingSprite(key, x, y, w, h, color) {
  const img = IMAGES[key];
  ctx.imageSmoothingEnabled = false;
  if (img && img.complete && img.naturalWidth > 0) ctx.drawImage(img, x, y, w, h);
  else { ctx.fillStyle = color || '#888'; ctx.fillRect(x, y, w, h); }
}

function drawEndingShow() {
  if (endingPhase !== 'show') return;
  endingFrame++;

  if (endingStage === 'fadeout') {
    endingStageFrames++;
    if (endingStageFrames >= ENDING_FADE_FRAMES) { endingStage = 'fadein'; endingStageFrames = 0; }
    ctx.fillStyle = 'rgba(0, 0, 0, ' + (endingStageFrames / ENDING_FADE_FRAMES).toFixed(3) + ')';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    return;
  }

  if (endingStage === 'fadein') {
    endingStageFrames++;
    if (endingStageFrames >= ENDING_FADE_FRAMES) { endingStage = 'pages'; endingStageFrames = 0; }
  }

  if (endingType === 'reunion') drawReunionScene();
  else drawGuardScene();

  if (endingStage === 'fadein') {
    ctx.fillStyle = 'rgba(0, 0, 0, ' + (1 - endingStageFrames / ENDING_FADE_FRAMES).toFixed(3) + ')';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  } else {
    drawEndingDialogue();
    if (endingPage >= 2) {
      if (endingNameAlpha < 1) endingNameAlpha = Math.min(1, endingNameAlpha + 0.03);
      drawEndingName();
    }
  }
}
function drawReunionScene() {
  // 暖橙渐变背景
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, ENDING_COLORS.reunionTop);
  g.addColorStop(1, ENDING_COLORS.reunionBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 墙边柔和光晕（呼吸）
  for (let i = 0; i < 4; i++) {
    const gx = 70 + i * 166;
    const gy = 130 + Math.sin(endingFrame * 0.02 + i) * 6;
    const gr = 88 + Math.sin(endingFrame * 0.03 + i * 2) * 10;
    ctx.fillStyle = ENDING_COLORS.glow;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 上方灯笼串：轻轻摇摆 + 光晕呼吸
  for (let i = 0; i < endingLanternPhases.length; i++) {
    const lx = i * 90 + Math.sin(endingFrame * 0.03 + endingLanternPhases[i]) * 3;
    const ly = 26;
    const lr = 14 + Math.sin(endingFrame * 0.05 + endingLanternPhases[i]) * 3;
    ctx.fillStyle = 'rgba(255, 150, 60, 0.2)';
    ctx.beginPath();
    ctx.arc(lx + 18, ly + 26, lr, 0, Math.PI * 2);
    ctx.fill();
    drawSprite('objects/lantern_string', lx, ly, 36, 28, '#e8a33d');
  }

  const layout = getEndingLayout('reunion');
  const table = layout.find((el) => el.id === 'table');

  // 桌面（物件，放大 2 倍）
  drawEndingSprite('objects/dining_table', table.x, table.y, table.w, table.h, '#9a6b3a');

  // 桌上 8 道菜图标
  const ids = Object.keys(DISHES);
  for (let i = 0; i < ids.length; i++) {
    const dx = table.x + 4 + (i % 4) * 28;
    const dy = table.y + 14 + Math.floor(i / 4) * 20;
    drawSprite(DISHES[ids[i]].icon, dx, dy, 24, 24, DISHES[ids[i]].color);
  }

  // 热气（从桌面缓缓上升并淡出）
  for (const st of endingSteam) {
    const t = (st.phase + endingFrame * 0.004 * st.speed) % 1;
    ctx.fillStyle = 'rgba(255, 255, 255, ' + ((1 - t) * 0.4).toFixed(3) + ')';
    ctx.fillRect(Math.floor(st.x), Math.floor(table.y - 2 - t * 30), 3, 3);
  }

  // 角色围绕桌子，面朝桌子（原始尺寸，不缩放）
  drawLayoutSprite(layout, 'xiaolai', 'characters/xiaolai_right', '#e74c3c');
  drawLayoutSprite(layout, 'grandma', 'characters/grandma_left', '#3498db');
  drawLayoutSprite(layout, 'boss', 'monsters/boss_xianzuiguai', '#c0392b');

  // 窗外飘落花瓣
  for (const p of endingPetals) {
    p.y += p.speed;
    const px = p.x + Math.sin(endingFrame * 0.02 + p.phase) * p.sway;
    if (p.y > 480) { p.y = -4; p.x = Math.random() * 640; }
    ctx.fillStyle = p.light ? ENDING_COLORS.petalLight : ENDING_COLORS.petal;
    ctx.fillRect(Math.floor(px), Math.floor(p.y), 3, 3);
  }
}

function drawGuardScene() {
  // 黄昏渐变（橙红 → 深紫）
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, ENDING_COLORS.guardTop);
  g.addColorStop(1, ENDING_COLORS.guardBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 下方草地 + 泥路
  ctx.fillStyle = ENDING_COLORS.grass;
  ctx.fillRect(0, 380, CANVAS_WIDTH, 60);
  ctx.fillStyle = ENDING_COLORS.path;
  ctx.fillRect(0, 428, CANVAS_WIDTH, 52);

  // 萤火虫（淡黄色小方块飘动）
  for (const f of endingFireflies) {
    const fx = f.x + Math.cos(endingFrame * 0.015 + f.phase) * 14;
    const fy = f.y + Math.sin(endingFrame * 0.02 + f.phase) * 22;
    const tw = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(endingFrame * 0.05 + f.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = ENDING_COLORS.firefly;
    ctx.fillRect(Math.floor(fx), Math.floor(fy), 3, 3);
  }
  ctx.globalAlpha = 1;

  const layout = getEndingLayout('guard');

  // 左侧：小莱和外婆并排，面朝右（原始尺寸）
  drawLayoutSprite(layout, 'xiaolai', 'characters/xiaolai_right', '#e74c3c');
  drawLayoutSprite(layout, 'grandma', 'characters/grandma_right', '#3498db');

  // 右侧远处：馋嘴怪（原始 64×64），缓缓往右走远
  drawLayoutSprite(layout, 'boss', 'monsters/boss_xianzuiguai', '#c0392b');
}

function drawEndingDialogue() {
  const box = DIALOG_BOX;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x, box.y, box.width, box.height);

  const textX = box.x + box.padding;
  const maxWidth = box.width - box.padding * 2;
  let baseline = box.y + box.padding + 8;

  ctx.font = 'italic 16px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENDING_COLORS.text;
  for (const line of wrapText(ENDING_PAGES[endingType][endingPage], maxWidth)) {
    ctx.fillText(line, textX, baseline + 16);
    baseline += 24;
  }
}

function drawEndingName() {
  const name = '结局 · ' + ENDINGS[endingType].name;
  ctx.save();
  ctx.globalAlpha = endingNameAlpha;
  ctx.textAlign = 'right';
  ctx.font = 'bold 30px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENDING_COLORS.nameShadow;
  ctx.fillText(name, CANVAS_WIDTH - 26, 432);
  ctx.fillStyle = ENDING_COLORS.name;
  ctx.fillText(name, CANVAS_WIDTH - 28, 430);
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENDING_COLORS.hint;
  ctx.fillText('按 Enter 返回标题', CANVAS_WIDTH - 28, 458);
  ctx.restore();
}

// 结局按键：E 翻页，Enter 返回标题
window.addEventListener('keydown', (e) => {
  if (endingPhase !== 'show') return;
  if (e.repeat) return;
  if (endingStage !== 'pages') return;
  const k = e.key;
  if (k === 'e' || k === 'E') {
    e.preventDefault();
    if (endingPage < 2) endingPage++;
  } else if (k === 'Enter') {
    e.preventDefault();
    if (endingPage >= 2) endingFinish();
  }
});

