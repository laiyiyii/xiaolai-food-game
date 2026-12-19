// ============ 通关房间互动展板 ============
// 三块展板：A* 寻路演示 / 三系克制图 / 存档结构。展板位置与小地图在 data.js。
let exhibitOpen = false;      // 展示面板是否打开
let currentExhibit = null;    // 当前打开的展板

// 展板 1（A* 寻路）演示状态
let ex1Start = { tx: 0, ty: 0 };
let ex1Goal = { tx: 11, ty: 7 };
let ex1Path = null;
let ex1Reveal = 0;            // 已逐格显示的路径格数
let ex1Frames = 0;            // 动画计时帧

function getNearbyExhibit() {
  if (currentScene !== 'gallery') return null;
  const M = 24;
  for (const b of EXHIBITS) {
    if (rectCollide(player.x, player.y, player.size, player.size, b.x - M, b.y - M, b.size + M * 2, b.size + M * 2)) return b;
  }
  return null;
}

function tryInteractExhibit() {
  if (currentScene !== 'gallery') return false;
  const b = getNearbyExhibit();
  if (!b) return false;
  openExhibit(b);
  return true;
}

function openExhibit(b) {
  exhibitOpen = true;
  currentExhibit = b;
  if (b.id === 'astar') exhibitAstarDemo();
}

function closeExhibit() {
  exhibitOpen = false;
  currentExhibit = null;
}

function exhibitAstarDemo() {
  ex1Path = findPath(ex1Start.tx * TILE, ex1Start.ty * TILE, ex1Goal.tx * TILE, ex1Goal.ty * TILE, EXHIBIT_MAP);
  ex1Reveal = 0;
  ex1Frames = 0;
}

function exhibitRandomize() {
  const w = EXHIBIT_MAP[0].length, h = EXHIBIT_MAP.length;
  for (let guard = 0; guard < 2000; guard++) {
    const sx = Math.floor(Math.random() * w), sy = Math.floor(Math.random() * h);
    const gx = Math.floor(Math.random() * w), gy = Math.floor(Math.random() * h);
    if (EXHIBIT_MAP[sy][sx] !== '.' || EXHIBIT_MAP[gy][gx] !== '.') continue;
    const p = findPath(sx * TILE, sy * TILE, gx * TILE, gy * TILE, EXHIBIT_MAP);
    if (p && p.length > 1) {
      ex1Start = { tx: sx, ty: sy };
      ex1Goal = { tx: gx, ty: gy };
      exhibitAstarDemo();
      return;
    }
  }
}

// 展板面板按键：Enter 重新演示 / R 随机换点（Esc 在 menu.js 里统一关闭）
window.addEventListener('keydown', (e) => {
  if (!exhibitOpen) return;
  if (e.repeat) return;
  if (e.key === 'Enter') {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (currentExhibit && currentExhibit.id === 'astar') exhibitAstarDemo();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    if (currentExhibit && currentExhibit.id === 'astar') exhibitRandomize();
  }
});

// ============ 绘制场景中的三块标牌 ============
function drawExhibits() {
  if (currentScene !== 'gallery') return;
  for (const b of EXHIBITS) {
    drawSprite('objects/signpost', b.x, b.y, b.size, b.size, '#8a6f4d');
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(b.name).width;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(b.x + b.size / 2 - w / 2 - 4, b.y + b.size + 2, w + 8, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(b.name, b.x + b.size / 2, b.y + b.size + 14);
    ctx.textAlign = 'start';
  }
}

// ============ 绘制展示面板 ============
function drawExhibitPanel() {
  if (!exhibitOpen || !currentExhibit) return;
  const P = { x: 80, y: 40, w: 480, h: 400 };
  ctx.fillStyle = MENU_COLORS.windowBg;
  ctx.fillRect(P.x, P.y, P.w, P.h);
  ctx.strokeStyle = MENU_COLORS.goldDim;
  ctx.lineWidth = 4;
  ctx.strokeRect(P.x - 2, P.y - 2, P.w + 4, P.h + 4);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(P.x, P.y, P.w, P.h);

  ctx.textAlign = 'center';
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textGold;
  ctx.fillText(currentExhibit.name, P.x + P.w / 2, P.y + 30);
  ctx.textAlign = 'start';

  if (currentExhibit.id === 'astar') drawExhibitAstar(P);
  else if (currentExhibit.id === 'types') drawExhibitTypes(P);
  else if (currentExhibit.id === 'save') drawExhibitSave(P);

  ctx.textAlign = 'center';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  const hint = (currentExhibit.id === 'astar') ? 'Enter 演示　R 随机换点　Esc 关闭' : 'Esc 关闭';
  ctx.fillText(hint, P.x + P.w / 2, P.y + P.h - 14);
  ctx.textAlign = 'start';
}

function drawExhibitAstar(P) {
  const cell = 24;
  const map = EXHIBIT_MAP;
  const mw = map[0].length * cell;
  const mh = map.length * cell;
  const mx = P.x + (P.w - mw) / 2;
  const my = P.y + 52;

  for (let ty = 0; ty < map.length; ty++) {
    for (let tx = 0; tx < map[ty].length; tx++) {
      const x = mx + tx * cell, y = my + ty * cell;
      ctx.fillStyle = MENU_COLORS.listBg;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cell, cell);
      if (map[ty][tx] === '#') {
        ctx.fillStyle = '#3a2f24';
        ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
      }
    }
  }

  // 起点（绿）/ 终点（红）
  drawEx1Cell(mx, my, ex1Start.tx, ex1Start.ty, cell, MENU_COLORS.green);
  drawEx1Cell(mx, my, ex1Goal.tx, ex1Goal.ty, cell, '#ff6b6b');

  // 路径逐格显示（约 80ms 一格）
  ex1Frames++;
  if (ex1Frames >= 5 && ex1Path && ex1Reveal < ex1Path.length) { ex1Frames = 0; ex1Reveal++; }
  if (ex1Path) {
    for (let i = 0; i < ex1Reveal && i < ex1Path.length; i++) {
      const p = ex1Path[i];
      ctx.fillStyle = MENU_COLORS.textGold;
      ctx.fillRect(mx + p.x * cell + 6, my + p.y * cell + 6, cell - 12, cell - 12);
    }
  }

  ctx.textAlign = 'center';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  if (ex1Path) {
    ctx.fillStyle = MENU_COLORS.text;
    ctx.fillText('路径长度：' + (ex1Path.length - 1) + ' 步；用曼哈顿距离做启发函数', P.x + P.w / 2, my + mh + 20);
  } else {
    ctx.fillStyle = '#ff9999';
    ctx.fillText('无路径', P.x + P.w / 2, my + mh + 20);
  }
  ctx.textAlign = 'start';
}

function drawEx1Cell(mx, my, tx, ty, cell, color) {
  ctx.fillStyle = color;
  ctx.fillRect(mx + tx * cell + 2, my + ty * cell + 2, cell - 4, cell - 4);
}

function drawExhibitTypes(P) {
  const cx = P.x + P.w / 2;
  const cy = P.y + P.h / 2 + 16;
  const R = 92;
  const cr = 40;
  const items = [
    { skill: SKILLS.chop, angle: -Math.PI / 2 },
    { skill: SKILLS.stir, angle: Math.PI / 6 },
    { skill: SKILLS.steam, angle: (5 * Math.PI) / 6 }
  ];
  const centers = items.map((it) => ({ x: cx + Math.cos(it.angle) * R, y: cy + Math.sin(it.angle) * R }));

  // 箭头首尾相连（切→炒→蒸→切）
  for (let i = 0; i < 3; i++) drawExArrow(centers[i], centers[(i + 1) % 3], cr, MENU_COLORS.gold);

  // 圆形 + 名称 + 克制对象类型
  for (let i = 0; i < 3; i++) {
    const c = centers[i];
    const sk = items[i].skill;
    ctx.beginPath();
    ctx.arc(c.x, c.y, cr, 0, Math.PI * 2);
    ctx.fillStyle = MENU_COLORS.listSelected;
    ctx.fill();
    ctx.strokeStyle = MENU_COLORS.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = MENU_COLORS.textGold;
    ctx.fillText(sk.name, c.x, c.y + 8);
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = MENU_COLORS.text;
    ctx.fillText('克 ' + enemyTypeName(sk.strongAgainst), c.x, c.y + 28);
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textGold;
  ctx.fillText('克制 ×1.5', cx, cy);
  ctx.textAlign = 'start';
}

function drawExArrow(a, b, cr, color) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d === 0) return;
  const ux = dx / d, uy = dy / d;
  const sx = a.x + ux * cr, sy = a.y + uy * cr;
  const ex = b.x - ux * cr, ey = b.y - uy * cr;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  const ang = Math.atan2(uy, ux);
  const ah = 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - ah * Math.cos(ang - 0.5), ey - ah * Math.sin(ang - 0.5));
  ctx.lineTo(ex - ah * Math.cos(ang + 0.5), ey - ah * Math.sin(ang + 0.5));
  ctx.closePath();
  ctx.fill();
}

function drawExhibitSave(P) {
  const data = buildSave('通关房间预览');
  const arrLen = {
    unlockedNpcs: data.unlockedNpcs.length,
    collectedIngredients: data.collectedIngredients.length,
    cookedDishes: data.cookedDishes.length,
    questState: Object.keys(data.questState).length,
    questProgress: Object.keys(data.questProgress).length
  };
  const fields = [
    ['version', data.version],
    ['currentScene', data.currentScene],
    ['hp', data.hp],
    ['maxHp', data.maxHp],
    ['playTimeSec', data.playTimeSec],
    ['ending', data.ending],
    ['questAccepted', data.questAccepted],
    ['bossDefeated', data.bossDefeated],
    ['allDishesDone', data.allDishesDone],
    ['unlockedNpcs', '[项]'],
    ['collectedIngredients', '[项]'],
    ['cookedDishes', '[项]'],
    ['questState', '[项]'],
    ['questProgress', '[项]']
  ];

  ctx.textAlign = 'center';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  ctx.fillText('这是游戏实时生成的存档结构', P.x + P.w / 2, P.y + 52);
  ctx.textAlign = 'start';

  let y = P.y + 84;
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  for (const [key, val] of fields) {
    ctx.fillStyle = MENU_COLORS.textGold;
    ctx.fillText(key, P.x + 56, y);
    ctx.fillStyle = MENU_COLORS.text;
    let v;
    if (arrLen[key] !== undefined) v = '[' + arrLen[key] + ' 项]';
    else if (typeof val === 'string') v = "'" + val + "'";
    else v = String(val);
    ctx.fillText(': ' + v, P.x + 250, y);
    y += 20;
  }
}


