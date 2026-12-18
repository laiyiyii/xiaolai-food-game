// ============ 做菜 + 图鉴 ============
let cookedDishes = new Set();   // 已做成的菜品 id
let allDishesDone = false;      // 是否集齐全部 8 道菜（彩蛋）
let bentoStock = { jiaozi: 0, tofu: 0, tangyuan: 0 };   // 便当库存（饺子/豆腐/汤圆）
let encyclopediaOpen = false;   // 图鉴是否打开（Tab 切换）
let cookState = 'none';         // 'none' / 'select' / 'missing' / 'game' / 'done'
let cookDish = null;            // 当前做的菜品 id
let cookStepIndex = 0;          // 当前步骤（0 起）
let cookOptions = [];           // 当前步骤打乱后的选项
let cookMissing = [];           // 缺少的食材名
let cookMessage = '';           // 提示信息（选错等）
let cookMessageFrames = 0;

// ============ 图鉴（古籍食谱） ============
const ENC_COLORS = {
  frame: '#3a2a1e',      // 木框
  frameHi: '#5a4230',    // 木框高光
  page: '#efe2c2',       // 书页
  pageDark: '#e0d0a8',   // 书页暗部
  ink: '#3a2a1e',        // 墨色文字
  inkDim: '#7a6a52',     // 次要文字
  seal: '#b8403a',       // 朱红
  gold: '#d8b060',       // 金色
  lockedBg: '#2a211b'    // 未解锁底色
};
const ENC_WIN = { x: 24, y: 20, w: 592, h: 440 };
const ENC_SPINE_X = 320;            // 书脊（画布中心）
const ENC_CIRCLES = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
let encCursor = 0;                  // 图鉴选中卡片索引 0..7
let encCardRects = [];              // 卡片命中矩形（鼠标）
let encTintCanvas = null;           // 剪影/染色离屏画布

// 玩家是否靠近灶台（仅餐桌场景）
function getNearbyStove() {
  if (currentScene !== STOVE.scene) return false;
  const M = 24;
  return rectCollide(player.x, player.y, player.size, player.size,
    STOVE.x - M, STOVE.y - M, STOVE.size + M * 2, STOVE.size + M * 2);
}

// 打开做菜界面（选择菜品）
function openCooking() {
  cookState = 'select';
  cookDish = null;
  cookStepIndex = 0;
  cookMessage = '';
}

function closeCooking() {
  cookState = 'none';
  cookDish = null;
  cookOptions = [];
  cookMessage = '';
}

// Tab 切换图鉴
function handleTab() {
  if (gameState !== 'playing' || menuState !== 'none' || cookState !== 'none' || currentDialogue !== null || battleState !== 'none' ||
      bossIntroStage !== 'none' || endingPhase !== 'none' || riddleActive) return;
  encyclopediaOpen = !encyclopediaOpen;
  if (encyclopediaOpen) {
    encCursor = 0;
    clearKeys();
  }
}

// 做菜界面的数字键处理
function handleCookingKey(e) {
  const num = Number(e.key);
  if (!Number.isInteger(num) || num < 1) return;
  if (cookState === 'select') {
    const ids = Object.keys(DISHES);
    if (num <= ids.length) selectDish(ids[num - 1]);
  } else if (cookState === 'game') {
    if (num <= cookOptions.length) checkStep(cookOptions[num - 1]);
  }
}

// 做菜界面 Esc
function handleCookingEscape() {
  if (cookState === 'missing') {
    cookState = 'select';   // 缺少食材 → 返回选菜
  } else {
    closeCooking();
  }
}

// 选择菜品：检查食材
function selectDish(dishId) {
  const dish = DISHES[dishId];
  const missing = dish.ingredients.filter((id) => !collectedIngredients.has(id));
  if (missing.length > 0) {
    cookMissing = missing.map((id) => getIngredientName(id));
    cookState = 'missing';
    return;
  }
  startDish(dishId);
}

function startDish(dishId) {
  cookDish = dishId;
  cookStepIndex = 0;
  cookState = 'game';
  setupStep();
}

function setupStep() {
  cookOptions = shuffle(DISHES[cookDish].steps.slice());
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 检查所选步骤是否正确
function checkStep(choice) {
  const dish = DISHES[cookDish];
  if (choice === dish.steps[cookStepIndex]) {
    cookStepIndex++;
    if (cookStepIndex >= dish.steps.length) {
      finishDish();
    } else {
      setupStep();
    }
  } else {
    cookMessage = '顺序不对，再想想！';
    cookMessageFrames = 60;
  }
}

function finishDish() {
  cookedDishes.add(cookDish);
  // 每做成一道菜，额外获得 2 份对应便当（无便当的选修菜只记录已做成）
  const b = BENTO[cookDish];
  if (b) {
    bentoStock[cookDish] = (bentoStock[cookDish] || 0) + 2;
  }
  // 集齐 8 道菜（彩蛋）
  if (cookedDishes.size >= Object.keys(DISHES).length) {
    allDishesDone = true;
  }
  cookState = 'done';
  const dishName = (DISHES[cookDish] && DISHES[cookDish].name) || cookDish;
  saveGame('做成菜：' + dishName);   // 做成品 + 便当库存写入自动存档
  if (b) {
    showToast('获得 2 份' + b.name + '（已存入背包）');
  }
}

// 图鉴：卡片移动（2 列 4 行网格）
function moveEncyclopediaCursor(dx, dy) {
  const cols = 2, rows = Math.ceil(Object.keys(DISHES).length / cols);
  let col = encCursor % cols, row = Math.floor(encCursor / cols);
  col = Math.max(0, Math.min(cols - 1, col + dx));
  row = Math.max(0, Math.min(rows - 1, row + dy));
  encCursor = row * cols + col;
}

function handleEncyclopediaKey(e) {
  const k = e.key;
  if (k === 'w' || k === 'W' || k === 'ArrowUp') { e.preventDefault(); moveEncyclopediaCursor(0, -1); }
  else if (k === 's' || k === 'S' || k === 'ArrowDown') { e.preventDefault(); moveEncyclopediaCursor(0, 1); }
  else if (k === 'a' || k === 'A' || k === 'ArrowLeft') { e.preventDefault(); moveEncyclopediaCursor(-1, 0); }
  else if (k === 'd' || k === 'D' || k === 'ArrowRight') { e.preventDefault(); moveEncyclopediaCursor(1, 0); }
}

// 键盘监听（Tab + 图鉴移动/关闭 + 做菜数字键 + 做菜 Esc）
window.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    e.preventDefault();   // 阻止浏览器默认行为
    handleTab();
    return;
  }
  if (encyclopediaOpen) {
    if (e.key === 'Escape') { e.preventDefault(); encyclopediaOpen = false; return; }
    handleEncyclopediaKey(e);
    return;
  }
  if (e.key === 'Escape') {
    if (cookState !== 'none') { e.preventDefault(); handleCookingEscape(); return; }
    return;
  }
  if (cookState !== 'none') {
    e.preventDefault();
    handleCookingKey(e);
  }
});

// 图鉴：鼠标悬停 / 点击选卡片
window.addEventListener('mousemove', (e) => {
  if (!encyclopediaOpen) return;
  const pos = getCanvasPos(e);
  for (let i = 0; i < encCardRects.length; i++) {
    if (hitRect(encCardRects[i], pos)) { encCursor = i; break; }
  }
});

window.addEventListener('click', (e) => {
  if (!encyclopediaOpen) return;
  const pos = getCanvasPos(e);
  for (let i = 0; i < encCardRects.length; i++) {
    if (hitRect(encCardRects[i], pos)) { encCursor = i; break; }
  }
});

// ---- 绘制 ----
function drawStove() {
  if (currentScene !== STOVE.scene) return;
  // 灶台图片（加载失败退回原色块）
  drawSprite('objects/stove', STOVE.x, STOVE.y, STOVE.size, STOVE.size, '#8a6f4d');
  // 标签
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  const w = ctx.measureText('灶台').width;
  ctx.fillText('灶台', STOVE.x + STOVE.size / 2 - w / 2, STOVE.y - 4);
}

function drawCooking() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';

  if (cookState === 'select') {
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.fillText('做菜', CANVAS_WIDTH / 2, 82);
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('选择要做的菜（按数字键）', CANVAS_WIDTH / 2, 116);

    const ids = Object.keys(DISHES);
    let y = 150;
    for (let i = 0; i < ids.length; i++) {
      const dish = DISHES[ids[i]];
      const missing = dish.ingredients.filter((id) => !collectedIngredients.has(id));
      ctx.fillStyle = missing.length === 0 ? '#7dff9a' : '#ffffff';
      ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.fillText((i + 1) + '. ' + dish.name + '（' + dish.ingredients.map(getIngredientName).join('、') + '）', CANVAS_WIDTH / 2, y);
      y += 36;
    }
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.fillText('绿色表示食材已齐', CANVAS_WIDTH / 2, y + 6);
  } else if (cookState === 'missing') {
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText('缺少食材', CANVAS_WIDTH / 2, 160);
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillText('还缺：' + cookMissing.join('、'), CANVAS_WIDTH / 2, 210);
    ctx.fillStyle = '#aaaaaa';
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillText('按 Esc 返回', CANVAS_WIDTH / 2, 260);
  } else if (cookState === 'game') {
    const dish = DISHES[cookDish];
    ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
    ctx.fillText(dish.name + ' · 第 ' + (cookStepIndex + 1) + ' 步 / 共 ' + dish.steps.length + ' 步', CANVAS_WIDTH / 2, 120);
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillText('按正确顺序选择步骤（按数字键）：', CANVAS_WIDTH / 2, 170);
    let y = 210;
    for (let i = 0; i < cookOptions.length; i++) {
      ctx.fillText((i + 1) + '. ' + cookOptions[i], CANVAS_WIDTH / 2, y);
      y += 34;
    }
    if (cookMessageFrames > 0) {
      cookMessageFrames--;
      ctx.fillStyle = '#ff6666';
      ctx.font = '15px "Microsoft YaHei", sans-serif';
      ctx.fillText(cookMessage, CANVAS_WIDTH / 2, y + 6);
    }
  } else if (cookState === 'done') {
    ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#7dff9a';
    ctx.fillText('做成了：' + DISHES[cookDish].name, CANVAS_WIDTH / 2, 180);
    const b = BENTO[cookDish];
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    if (b) {
      ctx.fillText('获得 2 份' + b.name + '（回 ' + b.heal + '），已存入背包', CANVAS_WIDTH / 2, 224);
    }
    ctx.fillText('已解锁图鉴，按 Esc 返回', CANVAS_WIDTH / 2, 250);
  }
  ctx.textAlign = 'start';
}

function drawEncyclopedia() {
  // 压暗游戏画面
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const W = ENC_WIN;
  const sx = ENC_SPINE_X;

  // 木框
  ctx.fillStyle = ENC_COLORS.frame;
  ctx.fillRect(W.x, W.y, W.w, W.h);
  ctx.strokeStyle = ENC_COLORS.frameHi;
  ctx.lineWidth = 4;
  ctx.strokeRect(W.x + 4, W.y + 4, W.w - 8, W.h - 8);

  // 左右两页（书页）
  ctx.fillStyle = ENC_COLORS.page;
  ctx.fillRect(W.x + 12, W.y + 12, sx - (W.x + 12), W.h - 24);   // 左页
  ctx.fillRect(sx, W.y + 12, (W.x + W.w - 12) - sx, W.h - 24);   // 右页

  // 纸张细微纹理（细横线）
  drawEncTexture(W.x + 12, W.y + 12, sx - (W.x + 12), W.h - 24);
  drawEncTexture(sx, W.y + 12, (W.x + W.w - 12) - sx, W.h - 24);

  // 书脊（阴影 + 竖线）
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fillRect(sx + 1, W.y + 12, 5, W.h - 24);
  ctx.strokeStyle = ENC_COLORS.frameHi;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, W.y + 12);
  ctx.lineTo(sx, W.y + W.h - 12);
  ctx.stroke();

  // 金色细线（外框内侧）
  ctx.strokeStyle = ENC_COLORS.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(W.x + 2, W.y + 2, W.w - 4, W.h - 4);

  // 四角金色小装饰
  drawEncCorners();

  // 左页 + 右页内容
  drawEncyclopediaLeft();
  drawEncyclopediaRight();

  ctx.textAlign = 'start';
}

// 左页：菜品目录
function drawEncyclopediaLeft() {
  const cx = 172;   // 左页内容中心
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENC_COLORS.ink;
  ctx.fillText('食谱', cx, 52);
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENC_COLORS.inkDim;
  ctx.fillText('已收录 ' + cookedDishes.size + '/8', cx, 74);

  const ids = Object.keys(DISHES);
  encCardRects = [];
  const cardW = 112, cardH = 78, gapX = 16, gapY = 8;
  const x0 = 52, y0 = 90;
  for (let i = 0; i < ids.length; i++) {
    const col = i % 2, row = Math.floor(i / 2);
    const x = x0 + col * (cardW + gapX);
    const y = y0 + row * (cardH + gapY);
    encCardRects.push({ x, y, w: cardW, h: cardH });
    drawEncyclopediaCard(ids[i], x, y, cardW, cardH, i === encCursor);
  }

  // 集齐 8 道菜：页脚金色横幅
  if (allDishesDone) {
    drawEncGoldBanner('集齐 8 道菜', cx, 436);
  }
  ctx.textAlign = 'start';
}

function drawEncyclopediaCard(id, x, y, w, h, selected) {
  const dish = DISHES[id];
  const unlocked = cookedDishes.has(id);

  ctx.fillStyle = unlocked ? ENC_COLORS.pageDark : ENC_COLORS.lockedBg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? ENC_COLORS.seal : ENC_COLORS.inkDim;
  ctx.lineWidth = selected ? 2 : 1;
  ctx.strokeRect(x, y, w, h);

  // 图标：已做成彩色，未做成黑色剪影
  const isz = 32;
  const ix = x + (w - isz) / 2, iy = y + 8;
  drawTintedSprite(dish.icon, ix, iy, isz, isz, dish.color, unlocked ? null : '#0d0d0d');

  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
  if (unlocked) {
    ctx.fillStyle = ENC_COLORS.ink;
    ctx.fillText(dish.name, x + w / 2, y + 62);
  } else {
    ctx.fillStyle = ENC_COLORS.inkDim;
    ctx.fillText('？？？', x + w / 2, y + 62);
  }

  // 已解锁印章（右上角小朱红方块）
  if (unlocked) {
    ctx.fillStyle = ENC_COLORS.seal;
    ctx.fillRect(x + w - 14, y + 4, 10, 10);
  }
  ctx.textAlign = 'start';
}

// 右页：选中菜品详情
function drawEncyclopediaRight() {
  const dish = DISHES[Object.keys(DISHES)[encCursor]];
  if (!dish) return;
  const unlocked = cookedDishes.has(dish.id);
  const rx = 344, rw = 248;

  ctx.textAlign = 'start';
  let y = 40;

  // 1. 菜名 + 地区朱红印章
  ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENC_COLORS.ink;
  ctx.fillText(dish.name, rx, y + 18);
  drawEncRegionSeal(dish.region, rx + rw - 52, y);
  y += 56;

  // 2. 简介
  drawEncLabel('简介', rx, y); y += 18;
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  if (unlocked) {
    ctx.fillStyle = ENC_COLORS.ink;
    for (const line of wrapText(dish.intro, rw)) { ctx.fillText(line, rx, y); y += 20; }
  } else {
    ctx.fillStyle = ENC_COLORS.inkDim;
    ctx.fillText('？？？', rx, y); y += 20;
  }
  y += 8;

  // 3. 所需食材
  drawEncLabel('所需食材', rx, y); y += 18;
  y = drawEncIngredients(dish.ingredients, rx, rw, y);
  y += 10;

  // 4. 做法
  drawEncLabel('做法', rx, y); y += 18;
  if (unlocked) {
    drawEncSteps(dish.steps, rx, rw, y);
  } else {
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = ENC_COLORS.inkDim;
    ctx.fillText('？？？', rx, y);
  }

  // 页脚提示（未解锁）
  if (!unlocked) {
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = ENC_COLORS.inkDim;
    ctx.fillText('集齐食材后，到餐桌灶台烹饪即可解锁', rx, 432);
  }
}

function drawEncLabel(text, x, y) {
  ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENC_COLORS.seal;
  ctx.fillText(text, x, y);
}

function drawEncRegionSeal(region, x, y) {
  const size = 52;
  ctx.fillStyle = ENC_COLORS.seal;
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);

  const parts = region.split('，');
  ctx.fillStyle = '#f7ecc8';
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
  const lineH = 16;
  const startY = y + (size - parts.length * lineH) / 2 + 11;
  for (let i = 0; i < parts.length; i++) {
    ctx.fillText(parts[i], x + size / 2, startY + i * lineH);
  }
  ctx.textAlign = 'start';
}

function drawEncIngredients(ingredients, rx, rw, y) {
  const cardW = 78, cardH = 44, gapX = 6, gapY = 6, cols = 3;
  for (let i = 0; i < ingredients.length; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    drawEncIngredientCard(ingredients[i], rx + col * (cardW + gapX), y + row * (cardH + gapY), cardW, cardH);
  }
  const rows = Math.ceil(ingredients.length / cols);
  return y + rows * cardH + (rows - 1) * gapY;
}

function drawEncIngredientCard(id, x, y, w, h) {
  const info = INGREDIENT_INFO[id];
  const collected = collectedIngredients.has(id);
  ctx.fillStyle = ENC_COLORS.pageDark;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = ENC_COLORS.inkDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  const isz = 22;
  const ix = x + (w - isz) / 2, iy = y + 3;
  drawTintedSprite(info.icon, ix, iy, isz, isz, info.color, collected ? null : '#9a958a');

  ctx.textAlign = 'center';
  ctx.font = '11px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = collected ? ENC_COLORS.ink : ENC_COLORS.inkDim;
  ctx.fillText(info.name, x + w / 2, y + 39);
  ctx.textAlign = 'start';
}

function drawEncSteps(steps, rx, rw, y) {
  const cols = 3, colW = Math.floor(rw / cols);
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = ENC_COLORS.ink;
  for (let i = 0; i < steps.length; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    ctx.fillText(ENC_CIRCLES[i] + steps[i], rx + col * colW, y + row * 22 + 15);
  }
}

// 木框四角金色小装饰
function drawEncCorners() {
  const W = ENC_WIN, s = 8;
  ctx.fillStyle = ENC_COLORS.gold;
  ctx.fillRect(W.x, W.y, s, s);
  ctx.fillRect(W.x + W.w - s, W.y, s, s);
  ctx.fillRect(W.x, W.y + W.h - s, s, s);
  ctx.fillRect(W.x + W.w - s, W.y + W.h - s, s, s);
}

// 纸张细微纹理（细横线）
function drawEncTexture(x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
  for (let ly = y + 4; ly < y + h; ly += 6) {
    ctx.fillRect(x, ly, w, 1);
  }
  ctx.restore();
}

function drawEncGoldBanner(text, cx, y) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
  const tw = ctx.measureText(text).width;
  const bw = tw + 26, bh = 20;
  ctx.fillStyle = ENC_COLORS.gold;
  ctx.fillRect(cx - bw / 2, y, bw, bh);
  ctx.fillStyle = '#2a1f12';
  ctx.fillText(text, cx, y + 15);
  ctx.textAlign = 'start';
}

// 绘制图标（可选染成剪影/灰色）：tint 为空则正常彩色，否则用 source-in 染成 tint 色
function drawTintedSprite(key, x, y, w, h, fallback, tint) {
  if (!encTintCanvas) {
    encTintCanvas = document.createElement('canvas');
    encTintCanvas.width = 64;
    encTintCanvas.height = 64;
  }
  const sc = encTintCanvas.getContext('2d');
  sc.clearRect(0, 0, 64, 64);
  sc.imageSmoothingEnabled = false;
  const img = IMAGES[key];
  if (img && img.complete && img.naturalWidth > 0) {
    const scale = Math.min(64 / img.naturalWidth, 64 / img.naturalHeight);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    sc.drawImage(img, (64 - dw) / 2, (64 - dh) / 2, dw, dh);
  } else {
    sc.fillStyle = fallback || '#888';
    sc.fillRect(0, 0, 64, 64);
  }
  if (tint) {
    sc.globalCompositeOperation = 'source-in';
    sc.fillStyle = tint;
    sc.fillRect(0, 0, 64, 64);
    sc.globalCompositeOperation = 'source-over';
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(encTintCanvas, x, y, w, h);
}


