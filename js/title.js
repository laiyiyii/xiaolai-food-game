// ============ 标题界面 ============
// 每次打开 index.html 都先进入标题界面（gameState = 'title'）
let gameState = 'title';          // 'title'（标题）/ 'playing'（游戏中）
let titleMode = 'menu';           // 'menu' / 'help' / 'confirmNew'
let titleIndex = 0;               // 标题菜单当前高亮项
let titleConfirmIndex = 0;        // 确认框按钮索引
let titleFrames = 0;              // 动画帧计数（星点闪烁、标题浮动）
let titleButtonRects = [];        // 标题菜单按钮矩形（鼠标命中）
let titleConfirmRects = [];       // 确认框按钮矩形

// 标题界面配色
const TITLE_COLORS = {
  bgTop: '#3a1f1a',       // 渐变上（暖褐）
  bgBottom: '#1f130f',    // 渐变下
  borderGold: '#d8b060',  // 回纹边框金
  titleGold: '#ffd76e',   // 标题金
  titleShadow: '#2a150e', // 标题深褐阴影
  subtitle: '#e8dcc0',    // 副标题米色
  seal: '#b8403a',        // 朱红印章
  sealText: '#ffffff',    // 印章白字
  panel: 'rgba(43, 28, 22, 0.82)',   // 半透明深褐面板
  panelBorder: '#d8b060', // 面板金边
  itemText: '#e8e6f0',    // 菜单文字
  itemDisabled: '#8a7a6a',// 禁用文字
  petal: '#f0a8c0',       // 花瓣（深）
  petalLight: '#f8c8d8',  // 花瓣（浅）
  wood: '#6b4a2f'         // 案台木色
};

// 标题菜单项（含条件项“通关房间”，两个结局都解锁后显示）
function titleGalleryUnlocked() {
  const u = getUnlockedEndings();
  return u.indexOf('reunion') >= 0 && u.indexOf('guard') >= 0;
}
function getTitleItems() {
  const items = [
    { id: 'newgame', label: '开始游戏' },
    { id: 'continue', label: '继续游戏' }
  ];
  if (titleGalleryUnlocked()) items.push({ id: 'gallery', label: '通关房间', gold: true });
  items.push({ id: 'help', label: '操作说明' });
  return items;
}
const TITLE_FONT = '"Press Start 2P", "Microsoft YaHei", monospace';
const TITLE_SLOT_RETURN = { x: 250, y: 402, w: 140, h: 32 };   // 选择存档界面“返回”按钮

// 预生成背景粒子与光晕（避免每帧新建对象）
const titlePetals = [];      // 桃花花瓣（30）
for (let i = 0; i < 30; i++) {
  titlePetals.push({
    x: Math.random() * CANVAS_WIDTH,
    y: Math.random() * CANVAS_HEIGHT,
    phase: Math.random() * Math.PI * 2,
    speed: 0.35 + Math.random() * 0.75,
    swayAmp: 8 + Math.random() * 14,
    swaySpeed: 0.012 + Math.random() * 0.02,
    light: Math.random() < 0.5
  });
}

const titleLanterns = [];    // 顶部灯笼串（9 串）
for (let i = 0; i < 9; i++) {
  titleLanterns.push({ phase: Math.random() * Math.PI * 2 });
}

const TITLE_DISH_IDS = Object.keys(DISHES);            // 8 道菜品 id（预生成）
const titleDishPhases = TITLE_DISH_IDS.map(() => Math.random() * Math.PI * 2);

const titleSteam = [];       // 菜品上方的热气粒子
for (let i = 0; i < TITLE_DISH_IDS.length; i++) {
  for (let k = 0; k < 3; k++) {
    titleSteam.push({ dish: i, k: k, off: Math.random(), speed: 0.5 + Math.random() * 0.5, drift: Math.random() * 6.28 });
  }
}

// ---- 存档状态判断 ----
function hasAutoSave() { return !!loadSave(SAVE_KEY); }
function titleContinueEnabled() { return !!getLatestSave(); }

function endingLabel() {
  const unlocked = getUnlockedEndings();   // 每次重新读取 meta，不使用缓存旧值
  if (unlocked.length === 0) return '';
  const reunion = (ENDINGS.reunion && ENDINGS.reunion.name) || '团圆';
  const guard = (ENDINGS.guard && ENDINGS.guard.name) || '守护';
  const hasReunion = unlocked.indexOf('reunion') >= 0;
  const hasGuard = unlocked.indexOf('guard') >= 0;
  if (hasReunion && hasGuard) return '已达成结局：' + reunion + ' · ' + guard + '（2/2）';
  if (hasReunion) return '已达成结局：' + reunion + '（1/2）';
  return '已达成结局：' + guard + '（1/2）';
}

function isTitleItemEnabled(i) {
  const item = getTitleItems()[i];
  if (!item) return true;
  if (item.id === 'continue') return titleContinueEnabled();   // 继续游戏：无存档时置灰
  return true;
}

// ---- 进入标题 / 开始游戏 ----
function gotoTitle() {
  gameState = 'title';
  titleMode = 'menu';
  titleIndex = 0;
  titleConfirmIndex = 0;
  menuState = 'none';
  currentDialogue = null;
  currentNpcId = null;
  encyclopediaOpen = false;
  cookState = 'none';
  battleState = 'none';
  endingPhase = 'none';
  bossIntroStage = 'none';
  bossIntroPending = false;
  clearKeys();
}

function startPlaying() {
  gameState = 'playing';
  titleMode = 'menu';
  menuState = 'none';
  clearKeys();
}

function startNewGame() {
  resetToDefaults();      // 只清自动存档，保留手动存档
  enemies = [];
  fleeCooldown = 0;
  startPlaying();
  showToast('已开始新游戏');
}

// ---- 标题菜单交互 ----
function titleMove(delta) {
  const items = getTitleItems();
  for (let k = 0; k < items.length; k++) {
    titleIndex = (titleIndex + delta + items.length) % items.length;
    if (isTitleItemEnabled(titleIndex)) return;
  }
}

function handleTitleConfirm() {
  if (titleMode === 'menu') {
    const item = getTitleItems()[titleIndex];
    if (!item) return;
    if (item.id === 'newgame') {                       // 开始游戏
      if (hasAutoSave()) {
        titleMode = 'confirmNew';
        titleConfirmIndex = 0;
      } else {
        startNewGame();
      }
    } else if (item.id === 'continue') {               // 继续游戏
      if (!titleContinueEnabled()) { showToast('没有可读取的存档'); return; }
      openTitleLoadSlots();
    } else if (item.id === 'gallery') {                // 通关房间
      enterGallery();
    } else if (item.id === 'help') {                   // 操作说明
      titleMode = 'help';
    }
  } else if (titleMode === 'confirmNew') {
    if (titleConfirmIndex === 0) startNewGame();
    else titleMode = 'menu';
  } else if (titleMode === 'help') {
    titleMode = 'menu';
  }
}

// ---- 继续游戏：选择存档 ----
function openTitleLoadSlots() {
  titleMode = 'loadSlots';
  switchTabById('load');           // 复用菜单读取页（drawSlotList / moveSlotCursor，按 id 定位）
  menuCursor[tabIndexById('load')] = latestSlotIndex();
  clearKeys();
}

function titleLoadSelected() {
  const row = getSlotRows()[menuCursor[tabIndexById('load')]];
  if (!row) return;
  const data = loadSave(row.key);
  if (!data) return;
  applySave(data);
  startPlaying();
  showToast('读取成功');
}

function titleSlotRects() {
  const L = SLOT_LIST;
  const rects = [];
  for (let i = 0; i < getSlotRows().length; i++) {
    rects.push({ rect: { x: L.x, y: L.y + i * (L.rowH + L.gap), w: L.w, h: L.rowH }, index: i });
  }
  return rects;
}
// ---- 键盘 ----
window.addEventListener('keydown', (e) => {
  if (gameState !== 'title') return;
  if (menuState !== 'none') return;   // 读取页等菜单覆盖时交给 menu.js
  if (e.key === 'Escape') {
    e.preventDefault();
    if (titleMode === 'loadSlots') { titleMode = 'menu'; return; }
    if (titleMode === 'help' || titleMode === 'confirmNew') titleMode = 'menu';
    return;
  }
  if (e.repeat) return;
  if (titleMode === 'menu') {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { e.preventDefault(); titleMove(-1); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { e.preventDefault(); titleMove(1); }
    else if (e.key === 'Enter') { e.preventDefault(); handleTitleConfirm(); }
  } else if (titleMode === 'loadSlots') {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') { e.preventDefault(); moveSlotCursor(-1); }
    else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { e.preventDefault(); moveSlotCursor(1); }
    else if (e.key === 'Enter') { e.preventDefault(); titleLoadSelected(); }
  } else if (titleMode === 'confirmNew') {
    if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp' ||
        e.key === 's' || e.key === 'S' || e.key === 'ArrowDown' ||
        e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D' ||
        e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      titleConfirmIndex = 1 - titleConfirmIndex;
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleTitleConfirm();
    }
  } else if (titleMode === 'help') {
    if (e.key === 'Enter') { e.preventDefault(); titleMode = 'menu'; }
  }
});

// ---- 鼠标 ----
function hitTitleRect(r, pos) {
  return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'title' || menuState !== 'none') return;
  const pos = getCanvasPos(e);
  if (titleMode === 'menu') {
    for (let i = 0; i < titleButtonRects.length; i++) {
      if (hitTitleRect(titleButtonRects[i], pos) && isTitleItemEnabled(i)) { titleIndex = i; break; }
    }
  } else if (titleMode === 'loadSlots') {
    for (const sr of titleSlotRects()) {
      if (hitTitleRect(sr.rect, pos)) {
        const row = getSlotRows()[sr.index];
        if (!getSlotSummary(row.key).empty) menuCursor[tabIndexById('load')] = sr.index;
        break;
      }
    }
  } else if (titleMode === 'confirmNew') {
    for (let i = 0; i < titleConfirmRects.length; i++) {
      if (hitTitleRect(titleConfirmRects[i], pos)) { titleConfirmIndex = i; break; }
    }
  }
});

window.addEventListener('click', (e) => {
  if (gameState !== 'title' || menuState !== 'none') return;
  const pos = getCanvasPos(e);
  if (titleMode === 'menu') {
    for (let i = 0; i < titleButtonRects.length; i++) {
      if (hitTitleRect(titleButtonRects[i], pos) && isTitleItemEnabled(i)) { titleIndex = i; handleTitleConfirm(); break; }
    }
  } else if (titleMode === 'loadSlots') {
    if (hitTitleRect(TITLE_SLOT_RETURN, pos)) { titleMode = 'menu'; return; }
    for (const sr of titleSlotRects()) {
      if (hitTitleRect(sr.rect, pos)) {
        const row = getSlotRows()[sr.index];
        if (!getSlotSummary(row.key).empty) { menuCursor[tabIndexById('load')] = sr.index; titleLoadSelected(); }
        break;
      }
    }
  } else if (titleMode === 'confirmNew') {
    for (let i = 0; i < titleConfirmRects.length; i++) {
      if (hitTitleRect(titleConfirmRects[i], pos)) { titleConfirmIndex = i; handleTitleConfirm(); break; }
    }
  }
});
// ---- 绘制 ----
function drawTitle() {
  titleFrames++;

  // 背景：暖褐垂直渐变
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  g.addColorStop(0, TITLE_COLORS.bgTop);
  g.addColorStop(1, TITLE_COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 顶部灯笼串 + 光晕
  drawLanterns();

  // 飘落桃花花瓣
  drawPetals();

  // 底部案台 + 菜品 + 热气
  drawDishCounter();

  // 金色回纹边框
  drawMeanderBorder();

  // 标题 + 印章 + 副标题
  drawTitleText();

  // 菜单 / 操作说明 / 确认框 / 选择存档
  drawTitleMenu();

  // 版本号 + 已通关提示（选择存档界面不画，避免与列表重叠）
  if (titleMode !== 'loadSlots') {
    const cx = CANVAS_WIDTH / 2;
    ctx.textAlign = 'center';
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = TITLE_COLORS.itemDisabled;
    ctx.fillText('v1.0', cx, CANVAS_HEIGHT - 6);
    const label = endingLabel();
    if (label) {
      ctx.font = '13px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = TITLE_COLORS.titleGold;
      ctx.fillText(label, cx, 358);
    }
    ctx.textAlign = 'start';
  }
}

function drawTitleMenu() {
  const cx = CANVAS_WIDTH / 2;
  titleButtonRects = [];
  titleConfirmRects = [];

  if (titleMode === 'menu') {
    const items = getTitleItems();
    const itemW = 260, itemH = 34, gap = 8;
    const startY = 168;
    // 半透明深褐面板 + 金色细边框
    const panelW = 300, panelX = cx - panelW / 2;
    const panelY = startY - 14;
    const panelH = items.length * itemH + (items.length - 1) * gap + 28;
    ctx.fillStyle = TITLE_COLORS.panel;
    ctx.fillRect(panelX, panelY, panelW, panelH);
    ctx.strokeStyle = TITLE_COLORS.panelBorder;
    ctx.lineWidth = 1;
    ctx.strokeRect(panelX, panelY, panelW, panelH);

    for (let i = 0; i < items.length; i++) {
      const rect = { x: cx - itemW / 2, y: startY + i * (itemH + gap), w: itemW, h: itemH };
      titleButtonRects.push(rect);
      drawTitleItem(i, rect);
    }
    if (!titleContinueEnabled()) {
      ctx.textAlign = 'center';
      ctx.font = '12px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = TITLE_COLORS.itemDisabled;
      ctx.fillText('没有可读取的存档', cx, startY + items.length * (itemH + gap) + 14);
      ctx.textAlign = 'start';
    }
  } else if (titleMode === 'help') {
    drawTitleHelp();
  } else if (titleMode === 'confirmNew') {
    drawTitleConfirm();
  } else if (titleMode === 'loadSlots') {
    drawTitleLoadSlots();
  }
}

function drawTitleItem(i, rect) {
  const item = getTitleItems()[i];
  if (!item) return;
  const disabled = !isTitleItemEnabled(i);
  const selected = (i === titleIndex) && !disabled;
  ctx.fillStyle = selected ? 'rgba(96, 64, 40, 0.9)' : 'rgba(52, 36, 28, 0.6)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = selected ? TITLE_COLORS.panelBorder : 'rgba(120, 96, 72, 0.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  const label = (selected ? '▶ ' : '') + item.label;
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = item.gold ? TITLE_COLORS.titleGold : (disabled ? TITLE_COLORS.itemDisabled : (selected ? TITLE_COLORS.titleGold : TITLE_COLORS.itemText));
  ctx.fillText(label, rect.x + 16, rect.y + 24);
}

function drawTitleHelp() {
  const cx = CANVAS_WIDTH / 2;
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.titleGold;
  ctx.fillText('操作说明', cx, 200);
  ctx.textAlign = 'start';
  const rows = [
    ['移动', 'WASD / 方向键'],
    ['加速', '按住 Shift'],
    ['对话 / 交互', 'E'],
    ['图鉴', 'Tab'],
    ['菜单', 'Esc']
  ];
  let y = 242;
  for (const r of rows) {
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = TITLE_COLORS.itemDisabled;
    ctx.fillText(r[0], cx - 140, y);
    ctx.fillStyle = TITLE_COLORS.titleGold;
    ctx.fillText(r[1], cx + 20, y);
    y += 34;
  }
  ctx.textAlign = 'center';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.itemDisabled;
  ctx.fillText('按 Esc 返回标题', cx, y + 12);
  ctx.textAlign = 'start';
}
function drawTitleConfirm() {
  const cx = CANVAS_WIDTH / 2;
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.itemText;
  ctx.fillText('会清空自动存档，确定吗？', cx, 250);
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.itemDisabled;
  ctx.fillText('（手动存档槽位全部保留）', cx, 282);

  const buttons = ['确认', '取消'];
  const btnW = 130, btnH = 36, gap = 24;
  const totalW = btnW * 2 + gap;
  const x0 = cx - totalW / 2;
  const y = 306;
  for (let i = 0; i < buttons.length; i++) {
    const bx = x0 + i * (btnW + gap);
    const rect = { x: bx, y: y, w: btnW, h: btnH };
    titleConfirmRects.push(rect);
    const sel = (i === titleConfirmIndex);
    ctx.fillStyle = sel ? 'rgba(96, 64, 40, 0.9)' : 'rgba(52, 36, 28, 0.7)';
    ctx.fillRect(bx, y, btnW, btnH);
    ctx.strokeStyle = sel ? TITLE_COLORS.panelBorder : 'rgba(120, 96, 72, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, y, btnW, btnH);
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = sel ? TITLE_COLORS.titleGold : TITLE_COLORS.itemText;
    ctx.fillText((sel ? '▶ ' : '') + buttons[i], bx + btnW / 2, y + 24);
  }
  ctx.fillStyle = TITLE_COLORS.itemDisabled;
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillText('按 Esc 返回', cx, y + 58);
  ctx.textAlign = 'start';
}

function drawTitleLoadSlots() {
  // 半透明深褐底板（不再用纯黑）
  ctx.fillStyle = 'rgba(43, 28, 22, 0.8)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 标题
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.titleGold;
  ctx.fillText('选择存档', CANVAS_WIDTH / 2, 62);
  ctx.textAlign = 'start';

  // 复用菜单槽位列表（读取模式）
  drawSlotList('load');

  // 返回按钮
  const b = TITLE_SLOT_RETURN;
  ctx.fillStyle = 'rgba(52, 36, 28, 0.85)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = TITLE_COLORS.panelBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.textAlign = 'center';
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.itemText;
  ctx.fillText('返回', b.x + b.w / 2, b.y + 23);
  ctx.textAlign = 'start';

  // 操作提示
  ctx.textAlign = 'center';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.itemDisabled;
  ctx.fillText('W/S 选择　Enter 读取　Esc 返回', CANVAS_WIDTH / 2, b.y + b.h + 18);
  ctx.textAlign = 'start';
}

// 金色回纹边框（2×2 小方块，距边 12 像素）
function drawMeanderBorder() {
  drawDashedBorder(12, 12, CANVAS_WIDTH - 12, CANVAS_HEIGHT - 12, 0);
  drawDashedBorder(16, 16, CANVAS_WIDTH - 16, CANVAS_HEIGHT - 16, 3);
}

function drawDashedBorder(x0, y0, x1, y1, off) {
  const s = 2, step = 6;
  ctx.fillStyle = TITLE_COLORS.borderGold;
  for (let x = x0 + off; x < x1 - s; x += step) {
    ctx.fillRect(x, y0, s, s);
    ctx.fillRect(x, y1 - s, s, s);
  }
  for (let y = y0 + step + off; y < y1 - step - s; y += step) {
    ctx.fillRect(x0, y, s, s);
    ctx.fillRect(x1 - s, y, s, s);
  }
}

// 顶部灯笼串 + 光晕
function drawLanterns() {
  const spacing = 72, topY = 16;
  for (let i = 0; i < titleLanterns.length; i++) {
    const L = titleLanterns[i];
    const sway = Math.sin(titleFrames * 0.03 + L.phase) * 2;
    const x = i * spacing + sway;
    // 光晕（半透明橙，呼吸）
    const gx = x + 36, gy = topY + 44;
    const gr = 16 + Math.sin(titleFrames * 0.05 + L.phase) * 3;
    ctx.fillStyle = 'rgba(255, 150, 60, 0.2)';
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
    // 灯笼串
    drawSprite('objects/lantern_string', x, topY, 72, 40, '#c0392b');
  }
}

// 飘落桃花花瓣（3×3 粉色小方块）
function drawPetals() {
  const s = 3;
  for (const p of titlePetals) {
    p.y += p.speed;
    const x = p.x + Math.sin(titleFrames * p.swaySpeed + p.phase) * p.swayAmp;
    if (p.y > CANVAS_HEIGHT + 4) { p.y = -4; p.x = Math.random() * CANVAS_WIDTH; }
    ctx.fillStyle = p.light ? TITLE_COLORS.petalLight : TITLE_COLORS.petal;
    ctx.fillRect(Math.floor(x), Math.floor(p.y), s, s);
  }
}

function titleDishCenterX(i) {
  const spacing = (CANVAS_WIDTH - 60) / TITLE_DISH_IDS.length;
  return 30 + i * spacing + spacing / 2;
}

// 底部案台 + 8 道菜品图标 + 热气
function drawDishCounter() {
  const groundY = CANVAS_HEIGHT - 22;
  // 木色案台
  ctx.fillStyle = TITLE_COLORS.wood;
  ctx.fillRect(0, groundY, CANVAS_WIDTH, 22);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.16)';
  ctx.fillRect(0, groundY, CANVAS_WIDTH, 2);

  // 菜品图标（上下轻微浮动，错开相位）
  for (let i = 0; i < TITLE_DISH_IDS.length; i++) {
    const dish = DISHES[TITLE_DISH_IDS[i]];
    const cx = titleDishCenterX(i);
    const bob = Math.sin(titleFrames * 0.03 + titleDishPhases[i]) * 3;
    const isz = 34;
    drawSprite(dish.icon, cx - isz / 2, groundY - isz - 4 + bob, isz, isz, dish.color);
  }

  // 热气（预生成粒子，缓缓上升并淡出）
  for (const st of titleSteam) {
    const cx = titleDishCenterX(st.dish);
    const t = (st.off + titleFrames * 0.004 * st.speed) % 1;
    const y = groundY - 10 - t * 26;
    const alpha = (1 - t) * 0.45;
    const x = cx + (st.k - 1) * 9 + Math.sin(titleFrames * 0.02 + st.drift) * 2;
    ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(3) + ')';
    ctx.fillRect(Math.floor(x), Math.floor(y), 3, 3);
  }
}

// 标题（金色大字 + 深褐阴影 + 副标题 + 印章）
function drawTitleText() {
  const cx = CANVAS_WIDTH / 2;
  const bob = Math.sin(titleFrames * 0.03) * 5;
  const titleY = 88 + bob;
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px ' + TITLE_FONT;
  ctx.fillStyle = TITLE_COLORS.titleShadow;
  ctx.fillText('小莱寻味记', cx + 3, titleY + 4);
  ctx.fillStyle = TITLE_COLORS.titleGold;
  ctx.fillText('小莱寻味记', cx, titleY);

  // 副标题
  ctx.font = '15px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = TITLE_COLORS.subtitle;
  ctx.fillText('中国传统美食文化探索', cx, titleY + 38);

  // 右下角朱红印章（“味”）
  drawTitleSeal(cx + 150, titleY - 28);
  ctx.textAlign = 'start';
}

function drawTitleSeal(x, y) {
  const size = 40;
  ctx.fillStyle = TITLE_COLORS.seal;
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
  ctx.fillStyle = TITLE_COLORS.sealText;
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('味', x + size / 2, y + 29);
  ctx.textAlign = 'start';
}



