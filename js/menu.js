// ============ 菜单系统（单窗口 + 标签页 + 列表 + 详情） ============
// menuState：'none'（关闭）/ 'main'（Esc 主菜单）/ 'load'（标题界面读取存档）
let menuState = 'none';
let menuIndex = 0;            // 标题“读取存档”页光标（0 自动档 / 1 手动档）

// 标签页状态（7 项：状态 / 物品 / 食材 / 任务 / 存档 / 读取 / 系统）
const MENU_TABS = ['状态', '物品', '食材', '任务', '存档', '读取', '系统'];
// 标签 id（与 MENU_TABS 顺序一一对应；按 id 定位标签，避免新增标签后数字序号错位）
const MENU_TAB_IDS = ['status', 'items', 'ingredients', 'quests', 'save', 'load', 'system'];
let menuTab = 0;              // 当前标签
let menuCursor = [0, 0, 0, 0, 0, 0, 0];  // 每个标签的光标
let menuScroll = [0, 0, 0, 0, 0, 0, 0];  // 每个标签的滚动偏移
let loadTabInit = false;      // 读取页是否已做过“默认停在最近存档”的初始化
let menuConfirm = null;       // 二次确认 { text, onYes }
let menuConfirmIndex = 0;     // 0 是 / 1 否
let menuBottomNote = '';      // 底部临时结果
let menuHpDisplay = 0;        // 状态页平滑血条

// 鼠标命中矩形
let menuTabRects = [];
let menuListRects = [];
let menuLoadRects = [];

// toast 提示
let toastText = '';
let toastFrames = 0;

// ============ 配色与几何 ============
const MENU_COLORS = {
  windowBg: 'rgba(27, 21, 18, 0.92)',
  gold: '#c9a15a',
  goldDim: '#6b5a3a',
  text: '#e8e2d4',
  textDim: '#8a8170',
  textGold: '#e8c877',
  listBg: '#231c17',
  listSelected: '#4a3a24',
  hpBarBg: '#3a2f24',
  hpBarFill: '#d44b3a',
  green: '#7dff9a',
  gray: '#6a6357',
  white: '#ffffff',
  hpText: '#ff9999',
  iconText: '#1b1512',
  backdrop: 'rgba(0, 0, 0, 0.55)',
  overlay: 'rgba(0, 0, 0, 0.5)',
  loadOverlay: 'rgba(0, 0, 0, 0.6)',
  toastBg: 'rgba(0, 0, 0, 0.85)'
};

// 存档/读取页专用配色
const SAVE_COLORS = {
  slotBg: '#2a211b',
  slotSelected: '#3d2f22',
  selectedBorder: '#d8b060',
  text: '#f0e6d0',
  textDim: '#a89880',
  emptyText: '#6a5e50',
  hpBar: '#c8503f',
  autoTag: '#3f6a5c',
  broken: '#c8503f'
};

const MENU_WINDOW = { x: 40, y: 30, w: 560, h: 420 };
const MENU_LIST = { x: 56, y: 84, w: 210, rowH: 30, maxRows: 9 };
const MENU_DETAILS = { x: 282, y: 78, w: 302, h: 302 };
const MENU_BOTTOM = { x: 56, y: 388, w: 528, h: 48 };
const SLOT_LIST = { x: 56, y: 78, w: 528, rowH: 50, gap: 2 };   // 存档/读取页槽位列表几何

function showToast(text) {
  toastText = text;
  toastFrames = 120;
}

// ============ 打开 / 返回 ============
function openMainMenu() {
  menuState = 'main';
  menuTab = 0;
  menuConfirm = null;
  menuConfirmIndex = 0;
  menuBottomNote = '';
  menuHpDisplay = player.hp;
  loadTabInit = false;
  clearKeys();
}

function openLoadMenu() {
  menuState = 'load';
  menuIndex = 0;
}

function startConfirm(text, onYes) {
  menuConfirm = { text, onYes };
  menuConfirmIndex = 0;
}

// 通关房间：Esc 先处理离开确认（有确认框则取消，否则弹出）
function handleGalleryEscape() {
  if (menuConfirm) { menuConfirm = null; return; }
  confirmLeaveGallery();
}

function handleEscape() {
  if (menuConfirm) { menuConfirm = null; return; }
  // 标题界面：读取页 Esc 关闭
  if (gameState === 'title') {
    if (menuState === 'load') menuState = 'none';
    return;
  }
  if (menuState === 'none') {
    if (currentDialogue === null) {
      clearKeys();
      openMainMenu();
    }
    return;
  }
  menuState = 'none';   // 关闭菜单回游戏
}

// ============ 标签列表与光标 ============
function getMenuTabList(tab) {
  if (tab === 0) {
    return [
      { label: '小莱' },
      { label: '当前任务' },
      { label: '所在位置' }
    ];
  }
  if (tab === 1) {
    return Object.keys(BENTO).map((id) => ({
      id,
      label: ITEM_INFO[id].name + ' ×' + (bentoStock[id] || 0),
      disabled: !(bentoStock[id] > 0)
    }));
  }
  if (tab === 2) {
    return Object.keys(INGREDIENTS).map((id) => ({
      id,
      label: collectedIngredients.has(id) ? INGREDIENT_INFO[id].name : '？？？',
      disabled: !collectedIngredients.has(id)
    }));
  }
  if (tab === 3) {
    return Object.keys(QUESTS).map((id) => {
      const q = QUESTS[id];
      return { id: id, label: q.name + '（' + questStatusText(id) + '）' };
    });
  }
  if (tab === 4 || tab === 5) {
    return getSlotRows();   // 存档页 / 读取页：自动档 + 5 个手动槽
  }
  return [
    { id: 'resume', label: '回到游戏' },
    { id: 'newgame', label: '新游戏' },
    { id: 'title', label: '回到标题' }
  ];
}

function switchTab(t) {
  menuTab = ((t % MENU_TABS.length) + MENU_TABS.length) % MENU_TABS.length;
  menuConfirm = null;
  menuConfirmIndex = 0;
  menuBottomNote = '';
  // 首次进入读取页：默认停在最近（savedAt 最大）的存档上
  if (currentTabId() === 'load' && !loadTabInit) {
    loadTabInit = true;
    menuCursor[tabIndexById('load')] = latestSlotIndex();
  }
  updateScroll();
}

// 按 id 定位标签（避免用数字序号，新增标签后序号会错位）
function tabIndexById(id) {
  return MENU_TAB_IDS.indexOf(id);
}
function switchTabById(id) {
  const i = tabIndexById(id);
  if (i >= 0) switchTab(i);
}
function currentTabId() {
  return MENU_TAB_IDS[menuTab];
}
// 当前标签对应的槽位模式：'save' / 'load' / null（非槽位页）
function slotListMode() {
  const id = currentTabId();
  return (id === 'save' || id === 'load') ? id : null;
}

function setMenuCursor(i) {
  const len = getMenuTabList(menuTab).length;
  if (len === 0) return;
  if (i < 0) i = 0;
  if (i >= len) i = len - 1;
  menuCursor[menuTab] = i;
  updateScroll();
  menuBottomNote = '';
}

function moveMenuCursor(delta) {
  setMenuCursor(menuCursor[menuTab] + delta);
}

function updateScroll() {
  const len = getMenuTabList(menuTab).length;
  const max = Math.max(0, len - MENU_LIST.maxRows);
  let s = menuScroll[menuTab];
  s = Math.max(0, Math.min(s, max));
  const c = menuCursor[menuTab];
  if (c < s) s = c;
  if (c >= s + MENU_LIST.maxRows) s = c - MENU_LIST.maxRows + 1;
  menuScroll[menuTab] = s;
}

// ============ 存档/读取页槽位辅助 ============
function slotIndexLabel(slot) {
  return (slot === null) ? '自动' : ((slot < 10 ? '0' : '') + slot);
}

function getSlotRows() {
  const rows = [{ key: SAVE_KEY, slot: null }];
  for (let n = 1; n <= SLOT_COUNT; n++) {
    rows.push({ key: SLOT_KEYS[n - 1], slot: n });
  }
  return rows;
}

function latestSlotIndex() {
  let best = 0, bestTime = -1;
  const rows = getSlotRows();
  for (let i = 0; i < rows.length; i++) {
    const s = getSlotSummary(rows[i].key);
    if (!s.empty && s.savedAt > bestTime) { bestTime = s.savedAt; best = i; }
  }
  return best;
}

// 第一个空的手动槽（第 0 项是自动档，跳过）；没有空槽时停在第一个手动槽
function firstFreeManualSlotIndex() {
  const rows = getSlotRows();
  for (let i = 1; i < rows.length; i++) {
    const s = getSlotSummary(rows[i].key);
    if (s.empty && !s.broken) return i;
  }
  return 1;
}

// 打开菜单并切到“存档”标签（保存模式），光标默认在第一个空的手动槽
function openSaveScreen() {
  openMainMenu();
  switchTabById('save');
  setMenuCursor(firstFreeManualSlotIndex());
}

// 槽位页光标移动：读取页跳过空/损坏槽，存档页自由移动
function moveSlotCursor(delta) {
  const len = getMenuTabList(menuTab).length;
  if (len <= 0) return;
  const i = menuCursor[menuTab];
  if (slotListMode() !== 'load') {
    setMenuCursor((((i + delta) % len) + len) % len);
    return;
  }
  for (let s = 1; s <= len; s++) {
    const t = (((i + delta * s) % len) + len) % len;
    if (!getSlotSummary(getSlotRows()[t].key).empty) { setMenuCursor(t); return; }
  }
}

// ============ 存档槽位文字 ============
function slotLabel(key, prefix) {
  const data = loadSave(key);
  if (!data) return prefix + '：无存档';
  const scene = SCENES[data.currentScene].name;
  const time = data.savedAt ? formatTime(data.savedAt) : '时间未知';
  return prefix + '：' + scene + ' 食材' + data.collectedIngredients.length + '/' + getTotalIngredientCount() +
         ' HP' + data.hp + ' ' + time;
}

function formatTime(ts) {
  const d = new Date(ts);
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  return pad(d.getMonth() + 1) + '/' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// 槽位日期格式化：MM-DD HH:mm
function formatDate(ts) {
  if (!ts) return '--';
  const d = new Date(ts);
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

// ============ 确认与执行 ============
function handleMainConfirm() {
  const list = getMenuTabList(menuTab);
  const item = list[menuCursor[menuTab]];
  if (!item) return;

  if (menuTab === 1) {
    useMenuItem(item.id);
    return;
  }
  if (slotListMode() === 'save') { handleSlotConfirm('save'); return; }
  if (slotListMode() === 'load') { handleSlotConfirm('load'); return; }
  if (menuTab === 6) {
    if (item.id === 'resume') {
      menuState = 'none';
    } else if (item.id === 'newgame') {
      startConfirm('确定开始新游戏？当前进度会被覆盖。', () => {
        resetToDefaults();
        enemies = [];
        fleeCooldown = 0;
        menuState = 'none';
        showToast('已开始新游戏');
      });
    } else if (item.id === 'title') {
      // 回到标题：只关闭菜单并切回标题，不保存、不清档、不重置任何存档数据
      startConfirm('回到标题？', () => {
        gotoTitle();
      });
    }
  }
}

function useMenuItem(id) {
  const b = BENTO[id];
  const info = ITEM_INFO[id];
  if (!b || !info) return;
  if (player.hp >= player.maxHp) {
    menuBottomNote = '血量已满！';
    showToast('血量已满');
    return;
  }
  if (!bentoStock[id] || bentoStock[id] <= 0) {
    menuBottomNote = '没有' + info.name + '了！';
    return;
  }
  bentoStock[id]--;
  player.hp = Math.min(player.maxHp, player.hp + b.heal);
  saveGame('使用道具：' + info.name);
  menuBottomNote = '使用了' + info.name + '，回复 ' + b.heal + ' 点血量。';
  showToast('使用' + info.name + '，回复 ' + b.heal + ' 点血量');
}

// 存档/读取页：Enter 确认
function handleSlotConfirm(mode) {
  const rows = getSlotRows();
  const row = rows[menuCursor[menuTab]];
  if (!row) return;
  const summary = getSlotSummary(row.key);

  if (mode === 'save') {
    if (row.slot === null) { showToast('自动存档不能手动覆盖'); return; }
    if (summary.empty && !summary.broken) {
      if (saveToSlot(row.slot, '手动存档')) showToast('存档成功');
      return;
    }
    startConfirm('覆盖这个存档吗？', () => {
      if (saveToSlot(row.slot, '手动存档')) showToast('存档成功');
    });
    return;
  }

  // 读取：空槽 / 损坏不可选，这里再兜底一次
  if (summary.empty) return;
  const data = loadSave(row.key);
  if (!data) return;
  startConfirm('读取这个存档？当前未保存的进度会丢失', () => {
    applySave(data);
    menuState = 'none';
    startPlaying();
    showToast('读取成功');
  });
}

// 存档/读取页：X 删除选中的手动槽
function handleDeleteSlot() {
  const row = getSlotRows()[menuCursor[menuTab]];
  if (!row) return;
  if (row.slot === null) { showToast('自动存档不能删除'); return; }
  if (getSlotSummary(row.key).empty) { showToast('该槽位为空'); return; }
  startConfirm('删除这个存档吗？', () => {
    if (deleteSlot(row.slot)) showToast('存档已删除');
  });
}

function confirmLoad(key) {
  const data = loadSave(key);
  if (!data) return;   // 空槽不能读取
  startConfirm('读取此存档？', () => {
    applySave(data);
    startPlaying();
    showToast('读取成功');
  });
}

// ============ 键盘 ============
function isLeftKey(e) { return e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft'; }
function isRightKey(e) { return e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight'; }

function handleMainKey(e) {
  const k = e.key;
  const slotPage = !!slotListMode();
  if (k === 'q' || k === 'Q' || k === 'ArrowLeft') { e.preventDefault(); switchTab(menuTab - 1); }
  else if (k === 'e' || k === 'E' || k === 'ArrowRight') { e.preventDefault(); switchTab(menuTab + 1); }
  else if (k === 'w' || k === 'W' || k === 'ArrowUp') {
    e.preventDefault();
    if (slotPage) moveSlotCursor(-1); else moveMenuCursor(-1);
  }
  else if (k === 's' || k === 'S' || k === 'ArrowDown') {
    e.preventDefault();
    if (slotPage) moveSlotCursor(1); else moveMenuCursor(1);
  }
  else if (k === 'x' || k === 'X') {
    if (slotPage) { e.preventDefault(); handleDeleteSlot(); }
  }
  else if (k === 'Enter') { e.preventDefault(); handleMainConfirm(); }
}

function handleLoadKey(e) {
  const k = e.key;
  if (k === 'w' || k === 'W' || k === 'ArrowUp') { e.preventDefault(); menuIndex = (menuIndex + 1) % 2; }
  else if (k === 's' || k === 'S' || k === 'ArrowDown') { e.preventDefault(); menuIndex = (menuIndex + 1) % 2; }
  else if (k === 'Enter') { e.preventDefault(); handleLoadConfirm(); }
}

function handleLoadConfirm() {
  const key = (menuIndex === 0) ? SAVE_KEY : MANUAL_SAVE_KEY;
  confirmLoad(key);
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault();
    // 做菜 / 图鉴 / 战斗 / Boss 剧情 / 结局时，Esc 交给对应模块处理，不弹主菜单
    if (cookState !== 'none' || encyclopediaOpen || battleState !== 'none' ||
        bossIntroStage !== 'none' || endingPhase !== 'none' || riddleActive || bossChoiceActive) return;
    if (exhibitOpen) { closeExhibit(); return; }         // 展板面板打开时 Esc 关闭面板
    if (inGallery) { handleGalleryEscape(); return; }   // 通关房间：Esc 走离开确认
    handleEscape();
    return;
  }
  // 通关房间：离开确认框按键（左右切换、Enter 确认）
  if (inGallery && menuConfirm) {
    if (isLeftKey(e) || isRightKey(e)) { e.preventDefault(); menuConfirmIndex = 1 - menuConfirmIndex; }
    else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      const onYes = menuConfirm.onYes;
      menuConfirm = null;
      onYes();
    }
    return;
  }
  if (menuState === 'none') return;
  if (e.repeat) return;

  if (menuConfirm) {
    if (isLeftKey(e) || isRightKey(e)) { e.preventDefault(); menuConfirmIndex = 1 - menuConfirmIndex; }
    else if (e.key === 'Enter') {
      e.preventDefault();
      // 阻止同一个 Enter 事件继续传给 title.js：否则确认“回到标题”后 gotoTitle() 已把
      // gameState 切成 title，title.js 会把这个 Enter 当作标题“开始游戏”再触发一次确认。
      e.stopImmediatePropagation();
      const onYes = menuConfirm.onYes;
      menuConfirm = null;
      onYes();
    }
    return;
  }

  if (menuState === 'load') { handleLoadKey(e); return; }
  handleMainKey(e);
});

function getCanvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

function hitRect(r, pos) {
  return pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h;
}

window.addEventListener('mousemove', (e) => {
  if (menuState === 'none') return;
  if (menuConfirm) return;
  const pos = getCanvasPos(e);
  if (menuState === 'load') {
    for (const lr of menuLoadRects) {
      if (hitRect(lr.rect, pos)) { menuIndex = lr.index; break; }
    }
    return;
  }
  for (let i = 0; i < menuTabRects.length; i++) {
    if (hitRect(menuTabRects[i], pos)) { if (menuTab !== i) switchTab(i); return; }
  }
  for (const lr of menuListRects) {
    if (hitRect(lr.rect, pos)) { if (menuCursor[menuTab] !== lr.index) setMenuCursor(lr.index); return; }
  }
});

window.addEventListener('click', (e) => {
  if (menuState === 'none') return;
  if (menuConfirm) return;
  const pos = getCanvasPos(e);
  if (menuState === 'load') {
    for (const lr of menuLoadRects) {
      if (hitRect(lr.rect, pos)) { menuIndex = lr.index; handleLoadConfirm(); break; }
    }
    return;
  }
  for (let i = 0; i < menuTabRects.length; i++) {
    if (hitRect(menuTabRects[i], pos)) { switchTab(i); return; }
  }
  for (const lr of menuListRects) {
    if (hitRect(lr.rect, pos)) { setMenuCursor(lr.index); return; }
  }
});

// ============ 绘制 ============
function drawMenu() {
  if (menuState === 'load') { drawLoadOverlay(); return; }
  if (menuState === 'main') drawMainMenu();
}

function drawMainMenu() {
  // 平滑血条
  menuHpDisplay += (player.hp - menuHpDisplay) * 0.2;
  if (Math.abs(player.hp - menuHpDisplay) < 0.1) menuHpDisplay = player.hp;

  // 游戏画面压暗 55%
  ctx.fillStyle = MENU_COLORS.backdrop;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawMenuWindow();
  drawTabs();
  const slotMode = slotListMode();
  if (slotMode) {
    // 存档/读取页：列表占满窗口，隐藏详情栏与底部栏
    drawSlotList(slotMode);
  } else {
    drawMenuListArea();
    drawMenuDetails();
    drawMenuBottom();
  }
  drawMenuKeyHints();
  if (menuConfirm) drawConfirmPanel();
}

function drawMenuWindow() {
  const w = MENU_WINDOW;
  ctx.fillStyle = MENU_COLORS.windowBg;
  ctx.fillRect(w.x, w.y, w.w, w.h);
  ctx.strokeStyle = MENU_COLORS.goldDim;
  ctx.lineWidth = 4;
  ctx.strokeRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(w.x, w.y, w.w, w.h);
  // 四角小方块
  ctx.fillStyle = MENU_COLORS.gold;
  const s = 6;
  ctx.fillRect(w.x, w.y, s, s);
  ctx.fillRect(w.x + w.w - s, w.y, s, s);
  ctx.fillRect(w.x, w.y + w.h - s, s, s);
  ctx.fillRect(w.x + w.w - s, w.y + w.h - s, s, s);
}

function drawTabs() {
  menuTabRects = [];
  const n = MENU_TABS.length;
  const tabW = Math.floor(MENU_WINDOW.w / n);   // 标签宽度按窗口均分
  const y = MENU_WINDOW.y;
  const h = 36;
  for (let i = 0; i < n; i++) {
    const x = MENU_WINDOW.x + i * tabW;
    menuTabRects.push({ x, y, w: tabW, h });
    const active = (i === menuTab);
    ctx.font = 'bold 17px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? MENU_COLORS.textGold : MENU_COLORS.textDim;
    ctx.fillText(MENU_TABS[i], x + tabW / 2, y + 24);
    if (active) {
      ctx.fillStyle = MENU_COLORS.gold;
      ctx.fillRect(x + 10, y + 30, tabW - 20, 3);
    }
  }
  ctx.textAlign = 'start';
}

function drawMenuListArea() {
  const L = MENU_LIST;
  const list = getMenuTabList(menuTab);
  const offset = menuScroll[menuTab];
  const cursor = menuCursor[menuTab];
  menuListRects = [];

  ctx.fillStyle = MENU_COLORS.listBg;
  ctx.fillRect(L.x, L.y - 4, L.w, L.maxRows * L.rowH + 8);

  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.gold;
  ctx.textAlign = 'center';
  if (offset > 0) ctx.fillText('▲', L.x + L.w / 2, L.y - 10);
  if (offset + L.maxRows < list.length) ctx.fillText('▼', L.x + L.w / 2, L.y - 4 + L.maxRows * L.rowH + 16);
  ctx.textAlign = 'start';

  const end = Math.min(list.length, offset + L.maxRows);
  for (let i = offset; i < end; i++) {
    const ry = L.y + (i - offset) * L.rowH;
    const rect = { x: L.x, y: ry, w: L.w, h: L.rowH };
    menuListRects.push({ rect, index: i });
    const row = list[i];
    const selected = (i === cursor);
    if (selected) {
      ctx.fillStyle = MENU_COLORS.listSelected;
      ctx.fillRect(L.x, ry, L.w, L.rowH);
    }
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = row.disabled ? MENU_COLORS.gray : (selected ? MENU_COLORS.textGold : MENU_COLORS.text);
    const label = (selected ? '▶ ' : '') + row.label;
    ctx.fillText(label, L.x + 12, ry + 21);
  }
}

function drawMenuDetails() {
  if (menuTab === 0) drawStatusDetails();
  else if (menuTab === 1) drawItemDetails();
  else if (menuTab === 2) drawIngredientDetails();
  else if (menuTab === 3) drawQuestDetails();
  else if (menuTab === 6) drawSystemDetails();
  // 存档(4) / 读取(5) 页无详情栏
}

function drawStatusDetails() {
  const D = MENU_DETAILS;
  const ax = D.x + 8, ay = D.y + 8;
  ctx.fillStyle = player.color;
  ctx.fillRect(ax, ay, 64, 64);
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.white;
  ctx.textAlign = 'center';
  ctx.fillText('莱', ax + 32, ay + 44);
  ctx.textAlign = 'start';

  const tx = ax + 84;
  ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText('小莱', tx, ay + 26);
  if (allDishesDone) {
    const nameW = ctx.measureText('小莱').width;
    ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = MENU_COLORS.gold;
    ctx.fillText('· 小厨神', tx + nameW + 6, ay + 26);
  }
  drawMenuHpBar(tx, ay + 36, 110, 12, menuHpDisplay, player.maxHp);
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.hpText;
  ctx.fillText('HP ' + player.hp + '/' + player.maxHp, tx + 116, ay + 46);

  const rows = [
    ['当前场景', SCENES[currentScene].name],
    ['任务状态', questAccepted ? '已接受' : '未接受'],
    ['已做成菜品', cookedDishes.size + ' / ' + Object.keys(DISHES).length]
  ];
  let yy = D.y + 92;
  for (const r of rows) {
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = MENU_COLORS.textDim;
    ctx.fillText(r[0], D.x + 12, yy);
    ctx.fillStyle = MENU_COLORS.text;
    ctx.fillText(r[1], D.x + 110, yy);
    yy += 30;
  }
}

function drawMenuHpBar(x, y, w, h, hp, maxHp) {
  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  ctx.fillStyle = MENU_COLORS.hpBarBg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = MENU_COLORS.hpBarFill;
  ctx.fillRect(x, y, Math.round(w * ratio), h);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawItemDetails() {
  const list = getMenuTabList(1);
  const row = list[menuCursor[1]];
  if (!row) return;
  const info = ITEM_INFO[row.id];
  const qty = bentoStock[row.id] || 0;
  const D = MENU_DETAILS;

  const ix = D.x + 8, iy = D.y + 8;
  drawSprite(info.icon, ix, iy, 64, 64, info.color);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(ix, iy, 64, 64);

  const tx = ix + 84;
  ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText(info.name, tx, iy + 24);
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  ctx.fillText('持有数量：' + qty, tx, iy + 46);
  ctx.fillStyle = MENU_COLORS.green;
  ctx.fillText(info.use, tx, iy + 68);
}

function drawIngredientDetails() {
  const list = getMenuTabList(2);
  const row = list[menuCursor[2]];
  if (!row) return;
  const info = INGREDIENT_INFO[row.id];
  const collected = collectedIngredients.has(row.id);
  const D = MENU_DETAILS;

  if (!collected) {
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = MENU_COLORS.textDim;
    ctx.fillText('尚未获得', D.x + 12, D.y + 30);
    return;
  }

  const ix = D.x + 8, iy = D.y + 8;
  drawSprite(info.icon, ix, iy, 64, 64, info.color);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(ix, iy, 64, 64);

  const tx = ix + 84;
  ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText(info.name, tx, iy + 24);
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  ctx.fillText('数量：1', tx, iy + 46);
  ctx.fillText('用途菜品：' + info.use, tx, iy + 68);

  const enemy = ENEMIES.find((e) => e.ingredient === row.id);
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText('掉落自：' + (enemy ? enemy.name : '——'), tx, iy + 92);

  ctx.fillStyle = MENU_COLORS.text;
  const lines = wrapText(info.desc, D.w - 24);
  let yy = D.y + 134;
  for (const line of lines) {
    ctx.fillText(line, D.x + 12, yy);
    yy += 22;
  }
}

// 存档/读取页的详情栏已取消，改用 drawSlotList 绘制整页槽位列表

function drawSystemDetails() {
  const list = getMenuTabList(6);
  const row = list[menuCursor[6]];
  if (!row) return;
  const D = MENU_DETAILS;
  const texts = {
    resume: '关闭菜单，返回游戏继续探索。',
    newgame: '重新开始游戏，清空自动存档，保留手动存档。',
    title: '关闭菜单并回到标题界面。'
  };
  ctx.font = '15px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  const lines = wrapText(texts[row.id] || '', D.w - 24);
  let yy = D.y + 14;
  for (const line of lines) {
    ctx.fillText(line, D.x + 12, yy);
    yy += 24;
  }
}

function drawQuestDetails() {
  const list = getMenuTabList(3);
  const row = list[menuCursor[3]];
  if (!row) return;
  const q = QUESTS[row.id];
  const D = MENU_DETAILS;

  ctx.font = 'bold 19px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText(q.name, D.x + 12, D.y + 26);

  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  ctx.fillText('类型：' + questTypeText(q.type), D.x + 12, D.y + 52);
  ctx.fillText('状态：' + questStatusText(q.id), D.x + 12, D.y + 74);
  ctx.fillStyle = MENU_COLORS.green;
  ctx.fillText('奖励：' + q.reward.map(getIngredientName).join('、'), D.x + 12, D.y + 96);

  ctx.fillStyle = MENU_COLORS.text;
  let yy = D.y + 132;
  for (const line of wrapText(q.desc, D.w - 24)) {
    ctx.fillText(line, D.x + 12, yy);
    yy += 20;
  }

  if (q.type === 'help' && questStatus(q.id) === 'active') {
    const p = questProgress[q.id];
    const done = (p && p.done) ? p.done.length : 0;
    ctx.fillStyle = MENU_COLORS.textGold;
    ctx.fillText('进度：' + done + ' / ' + q.count, D.x + 12, yy + 8);
  }
}

function getMenuBottomText() {
  if (menuBottomNote) return menuBottomNote;
  const list = getMenuTabList(menuTab);
  const row = list[menuCursor[menuTab]];
  if (menuTab === 1 && row) return ITEM_INFO[row.id].desc;
  if (menuTab === 2 && row) {
    if (!collectedIngredients.has(row.id)) return '尚未获得';
    return INGREDIENT_INFO[row.id].desc;
  }
  if (menuTab === 3 && row) return '查看任务的详细说明、进度与奖励。';
  if (menuTab === 6 && row) {
    if (row.id === 'resume') return '关闭菜单，返回游戏。';
    if (row.id === 'newgame') return '重新开始（只清空自动存档）。';
    return '关闭菜单并回到标题界面。';
  }
  if (menuTab === 0) return '小莱的当前状态一览。';
  return '';
}

function drawMenuBottom() {
  const B = MENU_BOTTOM;
  ctx.fillStyle = MENU_COLORS.listBg;
  ctx.fillRect(B.x, B.y, B.w, B.h);
  ctx.strokeStyle = MENU_COLORS.goldDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(B.x, B.y, B.w, B.h);

  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  const lines = wrapText(getMenuBottomText(), B.w - 24);
  let yy = B.y + 20;
  let n = 0;
  for (const line of lines) {
    if (n >= 2) break;
    ctx.fillText(line, B.x + 12, yy);
    yy += 20;
    n++;
  }
}

function drawMenuKeyHints() {
  const slotPage = !!slotListMode();
  const text = slotPage ? 'Q/E 切页　W/S 选择　Enter 确认　X 删除　Esc 关闭'
                        : 'Q/E 切页　W/S 选择　Enter 确认　Esc 关闭';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  const w = ctx.measureText(text).width;
  ctx.fillText(text, MENU_WINDOW.x + MENU_WINDOW.w - 16 - w, MENU_WINDOW.y + MENU_WINDOW.h - 8);
}

function drawConfirmPanel() {
  ctx.fillStyle = MENU_COLORS.overlay;
  ctx.fillRect(MENU_WINDOW.x, MENU_WINDOW.y, MENU_WINDOW.w, MENU_WINDOW.h);

  const p = { x: 170, y: 185, w: 300, h: 120 };
  ctx.fillStyle = MENU_COLORS.windowBg;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x, p.y, p.w, p.h);

  ctx.font = '15px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.textAlign = 'center';
  const lines = wrapText(menuConfirm.text, p.w - 32);
  let yy = p.y + 26;
  for (const line of lines) {
    ctx.fillText(line, p.x + p.w / 2, yy);
    yy += 22;
  }

  const btnW = 90, btnH = 30, gap = 20;
  const totalW = btnW * 2 + gap;
  const x0 = p.x + (p.w - totalW) / 2;
  const by = p.y + p.h - 44;
  for (let i = 0; i < 2; i++) {
    const bx = x0 + i * (btnW + gap);
    const sel = (i === menuConfirmIndex);
    ctx.fillStyle = sel ? MENU_COLORS.listSelected : MENU_COLORS.listBg;
    ctx.fillRect(bx, by, btnW, btnH);
    ctx.strokeStyle = sel ? MENU_COLORS.gold : MENU_COLORS.goldDim;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, btnW, btnH);
    ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = sel ? MENU_COLORS.textGold : MENU_COLORS.text;
    ctx.fillText((sel ? '▶ ' : '') + (i === 0 ? '是' : '否'), bx + btnW / 2, by + 21);
  }
  ctx.textAlign = 'start';
}

// 槽位列表（存档页 mode='save' / 读取页 mode='load' 共用）
function drawSlotList(mode) {
  const L = SLOT_LIST;
  const rows = getSlotRows();
  const cursor = menuCursor[menuTab];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const ry = L.y + i * (L.rowH + L.gap);
    const selected = (i === cursor);
    const summary = getSlotSummary(row.key);
    const empty = summary.empty;
    const broken = !!summary.broken;

    // 背景
    ctx.fillStyle = selected ? SAVE_COLORS.slotSelected : SAVE_COLORS.slotBg;
    ctx.fillRect(L.x, ry, L.w, L.rowH);
    // 边框
    ctx.strokeStyle = selected ? SAVE_COLORS.selectedBorder : MENU_COLORS.goldDim;
    ctx.lineWidth = selected ? 2 : 1;
    ctx.strokeRect(L.x, ry, L.w, L.rowH);

    // 左侧 ▶
    if (selected) {
      ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = SAVE_COLORS.text;
      ctx.textAlign = 'center';
      ctx.fillText('▶', L.x + 13, ry + 28);
    }

    // 槽位编号
    ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = (row.slot === null) ? SAVE_COLORS.autoTag : SAVE_COLORS.text;
    ctx.fillText(slotIndexLabel(row.slot), L.x + 42, ry + 28);

    // 空 / 损坏
    if (empty) {
      ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = broken ? SAVE_COLORS.broken : SAVE_COLORS.emptyText;
      ctx.fillText(broken ? '存档损坏' : '— 无存档 —', L.x + L.w / 2, ry + 29);
      continue;
    }

    // 32×32 小莱头像
    const ax = L.x + 62, ay = ry + 9;
    drawSprite('characters/xiaolai_down', ax, ay, 32, 32, '#e74c3c');
    ctx.strokeStyle = MENU_COLORS.goldDim;
    ctx.lineWidth = 1;
    ctx.strokeRect(ax, ay, 32, 32);

    // 中：第一行 名字 + 场景
    const tx = ax + 32 + 12;
    ctx.textAlign = 'start';
    ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = SAVE_COLORS.text;
    ctx.fillText('小莱　' + summary.sceneName, tx, ry + 22);

    // 中：第二行 小血条 + HP/食材/菜
    const barW = 64, barH = 10, by = ry + 30;
    const ratio = summary.maxHp > 0 ? Math.max(0, Math.min(1, summary.hp / summary.maxHp)) : 0;
    ctx.fillStyle = MENU_COLORS.hpBarBg;
    ctx.fillRect(tx, by, barW, barH);
    ctx.fillStyle = SAVE_COLORS.hpBar;
    ctx.fillRect(tx, by, Math.round(barW * ratio), barH);
    ctx.strokeStyle = MENU_COLORS.goldDim;
    ctx.lineWidth = 1;
    ctx.strokeRect(tx, by, barW, barH);
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = SAVE_COLORS.textDim;
    const stats = 'HP ' + summary.hp + '/' + summary.maxHp +
                  '　食材 ' + summary.ingredientCount + '/' + getTotalIngredientCount() +
                  '　菜 ' + summary.dishCount + '/' + Object.keys(DISHES).length;
    ctx.fillText(stats, tx + barW + 8, by + 10);

    // 右：第一行时间、第二行日期（自动档末尾附触发原因）
    ctx.textAlign = 'right';
    const rxx = L.x + L.w - 16;
    ctx.font = 'bold 14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = SAVE_COLORS.text;
    ctx.fillText(formatPlayTime(summary.playTimeSec), rxx, ry + 22);

    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = SAVE_COLORS.textDim;
    const dateText = formatDate(summary.savedAt);
    if (row.slot === null && summary.autoReason) {
      ctx.font = '11px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = SAVE_COLORS.emptyText;
      const reason = summary.autoReason;
      const reasonW = ctx.measureText(reason).width;
      ctx.fillText(reason, rxx, ry + 40);
      ctx.font = '12px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = SAVE_COLORS.textDim;
      ctx.fillText(dateText, rxx - reasonW - 10, ry + 40);
    } else {
      ctx.fillText(dateText, rxx, ry + 40);
    }
  }
  ctx.textAlign = 'start';
}

function drawLoadOverlay() {
  ctx.fillStyle = MENU_COLORS.loadOverlay;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const p = { x: 110, y: 90, w: 420, h: 300 };
  ctx.fillStyle = MENU_COLORS.windowBg;
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.strokeStyle = MENU_COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x, p.y, p.w, p.h);

  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.text;
  ctx.fillText('读取存档', p.x + p.w / 2, p.y + 40);
  ctx.textAlign = 'start';

  const rows = [
    { key: SAVE_KEY, label: slotLabel(SAVE_KEY, '自动存档') },
    { key: MANUAL_SAVE_KEY, label: slotLabel(MANUAL_SAVE_KEY, '手动存档') }
  ];
  menuLoadRects = [];
  let yy = p.y + 66;
  for (let i = 0; i < rows.length; i++) {
    const rect = { x: p.x + 20, y: yy, w: p.w - 40, h: 60 };
    menuLoadRects.push({ rect, index: i });
    const sel = (i === menuIndex);
    ctx.fillStyle = sel ? MENU_COLORS.listSelected : MENU_COLORS.listBg;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = sel ? MENU_COLORS.gold : MENU_COLORS.goldDim;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = sel ? MENU_COLORS.textGold : MENU_COLORS.text;
    const label = (sel ? '▶ ' : '') + rows[i].label;
    ctx.fillText(fitText(label, rect.w - 30), rect.x + 12, rect.y + 24);
    yy += 72;
  }

  ctx.textAlign = 'center';
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = MENU_COLORS.textDim;
  ctx.fillText('W/S 选择　Enter 读取　Esc 返回', p.x + p.w / 2, p.y + p.h - 14);
  ctx.textAlign = 'start';

  if (menuConfirm) drawConfirmPanel();
}

function fitText(text, maxWidth) {
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) {
    t = t.slice(0, -1);
  }
  return t + '…';
}

// toast 提示（存档成功 / 读取成功等）
function drawToast() {
  if (toastFrames <= 0) return;
  toastFrames--;
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(toastText).width;
  const x = CANVAS_WIDTH / 2 - w / 2 - 12;
  const y = CANVAS_HEIGHT - 70;
  ctx.fillStyle = MENU_COLORS.toastBg;
  ctx.fillRect(x, y - 20, w + 24, 32);
  ctx.fillStyle = MENU_COLORS.white;
  ctx.textAlign = 'center';
  ctx.fillText(toastText, CANVAS_WIDTH / 2, y);
  ctx.textAlign = 'start';
}

// ---- 启动 ----
// 启动流程统一交给标题界面（js/title.js）：gameState 默认 'title'，每次打开都先进标题


