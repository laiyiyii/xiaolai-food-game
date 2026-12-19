// ============ 存档（数据层） ============
const SAVE_VERSION = 2;                 // 存档版本（v2：新增 playTimeSec / autoReason，手动槽 5 个）
const SAVE_KEY = 'food_game_save';      // 自动存档 key（保持原 key 不变）
const SLOT_COUNT = 5;                   // 手动存档槽位数量
const SLOT_KEYS = [                     // 手动槽 key：food_game_slot_1 ~ food_game_slot_5
  'food_game_slot_1',
  'food_game_slot_2',
  'food_game_slot_3',
  'food_game_slot_4',
  'food_game_slot_5'
];
const LEGACY_MANUAL_KEY = 'food_game_save_manual';   // 旧版手动存档 key（迁移用，保留不删）
const MANUAL_SAVE_KEY = SLOT_KEYS[0];                // 兼容旧菜单：手动存档/读取手动存档暂时指向 slot_1

// ============ 通关结局全局记录（独立于所有存档槽，只增不减） ============
const META_KEY = 'food_game_meta';

// 读取全局记录；缺失或损坏时返回空记录，不抛异常
function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { version: 1, endings: [] };
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { version: 1, endings: [] };
    const endings = Array.isArray(data.endings)
      ? data.endings.filter((x) => x === 'reunion' || x === 'guard')
      : [];
    return { version: 1, endings: endings };
  } catch (e) {
    return { version: 1, endings: [] };
  }
}

function getUnlockedEndings() {
  return loadMeta().endings;
}

// 把某个结局加入全局记录；已存在则返回 false（不重复），只增不减
function unlockEnding(type) {
  if (type !== 'reunion' && type !== 'guard') return false;
  const meta = loadMeta();
  if (meta.endings.indexOf(type) >= 0) return false;
  meta.endings.push(type);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(meta));
    return true;
  } catch (e) {
    return false;
  }
}

// 运行期状态（随存档读写）
let playTimeSec = 0;        // 累计游戏秒数
let autoReason = '';        // 最近一次自动存档的原因

// 槽位编号（1~5）转 key；非法编号返回 null
function slotKey(n) {
  if (typeof n !== 'number' || !isFinite(n) || Math.floor(n) !== n) return null;
  if (n < 1 || n > SLOT_COUNT) return null;
  return SLOT_KEYS[n - 1];
}

// 兼容：传字符串 key 或槽位编号都能解析成 localStorage key
function resolveSaveKey(key) {
  if (typeof key === 'number') return slotKey(key);
  if (typeof key === 'string' && key !== '') return key;
  return null;
}

// 构建存档对象（统一带 version 字段，方便以后扩展）
function buildSave(reason) {
  return {
    version: SAVE_VERSION,
    currentScene: currentScene,
    playerX: player.x,
    playerY: player.y,
    hp: player.hp,
    maxHp: player.maxHp,
    questAccepted: questAccepted,
    unlockedNpcs: Array.from(unlockedNpcs),
    collectedIngredients: Array.from(collectedIngredients),
    cookedDishes: Array.from(cookedDishes),
    bentoStock: { jiaozi: (bentoStock.jiaozi || 0), tofu: (bentoStock.tofu || 0), tangyuan: (bentoStock.tangyuan || 0) },
    bossDefeated: bossDefeated,
    ending: ending,
    bossIntroDone: bossIntroDone,
    questState: { ...questState },
    questProgress: { ...questProgress },
    allDishesDone: allDishesDone,
    cameoTutorialDone: cameoTutorialDone,
    playTimeSec: Math.max(0, Math.floor(playTimeSec || 0)),
    autoReason: (typeof reason === 'string') ? reason : '',
    savedAt: Date.now()
  };
}

// 自动保存（接受任务 / 切换场景 / 做成菜 / 战斗胜利 等，传入触发原因）
function saveGame(reason) {
  if (inGallery) return false;   // 通关房间不写存档
  try {
    const data = buildSave(reason || autoReason || '自动存档');
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    autoReason = data.autoReason;
    return true;
  } catch (e) {
    // 隐私模式等无法写入时忽略，不影响游戏
    return false;
  }
}

// 迁移 / 校验存档数据：旧版本（v1）自动补字段，无法修复的数据返回 null
function migrateSave(input) {
  let data = input;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch (e) { return null; }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;

  // 关键字段缺失或类型错误：视为损坏，不能读取
  if (typeof data.playerX !== 'number' || !isFinite(data.playerX)) return null;
  if (typeof data.playerY !== 'number' || !isFinite(data.playerY)) return null;
  if (typeof data.questAccepted !== 'boolean') return null;
  if (!Array.isArray(data.unlockedNpcs) || !Array.isArray(data.collectedIngredients)) return null;

  // 非法场景回退到厨房
  const scene = (typeof data.currentScene === 'string' && SCENES[data.currentScene]) ? data.currentScene : 'kitchen';

  // 玩家坐标钳制在画布内，避免异常坐标导致玩家跑出屏幕
  const px = Math.max(0, Math.min(CANVAS_WIDTH - PLAYER_SIZE, data.playerX));
  const py = Math.max(0, Math.min(CANVAS_HEIGHT - PLAYER_SIZE, data.playerY));

  // 血量：缺失用默认值，越界钳制
  const maxHp = (typeof data.maxHp === 'number' && isFinite(data.maxHp) && data.maxHp > 0) ? data.maxHp : 100;
  let hp = (typeof data.hp === 'number' && isFinite(data.hp)) ? data.hp : maxHp;
  hp = Math.max(0, Math.min(maxHp, Math.floor(hp)));

  // 列表类字段：过滤非字符串项
  const toStringList = (arr) => arr.filter((x) => typeof x === 'string');
  const unlockedNpcs = toStringList(data.unlockedNpcs);
  const collectedIngredients = toStringList(data.collectedIngredients);
  const cookedDishes = Array.isArray(data.cookedDishes) ? toStringList(data.cookedDishes) : [];

  // 便当库存：逐项校验为非负整数
  const bs = (data.bentoStock && typeof data.bentoStock === 'object' && !Array.isArray(data.bentoStock)) ? data.bentoStock : {};
  const countOf = (v) => (typeof v === 'number' && isFinite(v) && v > 0) ? Math.floor(v) : 0;
  const bentoStock = { jiaozi: countOf(bs.jiaozi), tofu: countOf(bs.tofu), tangyuan: countOf(bs.tangyuan) };

  // 任务状态：只保留合法取值
  const questState = {};
  if (data.questState && typeof data.questState === 'object' && !Array.isArray(data.questState)) {
    for (const id of Object.keys(data.questState)) {
      const st = data.questState[id];
      if (st === 'active' || st === 'done') questState[id] = st;
    }
  }

  // 任务进度：按任务类型逐项校验，避免缺字段导致后续读取报错
  const questProgress = {};
  if (data.questProgress && typeof data.questProgress === 'object' && !Array.isArray(data.questProgress)) {
    for (const id of Object.keys(data.questProgress)) {
      const p = data.questProgress[id];
      if (!p || typeof p !== 'object' || Array.isArray(p)) continue;
      const q = (typeof QUESTS !== 'undefined' && QUESTS[id]) ? QUESTS[id] : null;
      if (q && q.type === 'help') {
        const done = Array.isArray(p.done)
          ? p.done.filter((i) => typeof i === 'number' && isFinite(i) && i >= 0).map((i) => Math.floor(i))
          : [];
        questProgress[id] = { done: done };
      } else if (q && q.type === 'riddle') {
        questProgress[id] = { index: countOf(p.index), correct: countOf(p.correct) };
      } else {
        questProgress[id] = {};
      }
    }
  }

  // v1 → v2 新增字段
  let playTime = (typeof data.playTimeSec === 'number' && isFinite(data.playTimeSec) && data.playTimeSec >= 0) ? data.playTimeSec : 0;
  playTime = Math.floor(playTime);
  const savedAt = (typeof data.savedAt === 'number' && isFinite(data.savedAt) && data.savedAt > 0) ? data.savedAt : 0;
  const reason = (typeof data.autoReason === 'string') ? data.autoReason : '';

  return {
    version: SAVE_VERSION,
    currentScene: scene,
    playerX: px,
    playerY: py,
    hp: hp,
    maxHp: maxHp,
    questAccepted: data.questAccepted,
    unlockedNpcs: unlockedNpcs,
    collectedIngredients: collectedIngredients,
    cookedDishes: cookedDishes,
    bentoStock: bentoStock,
    bossDefeated: (typeof data.bossDefeated === 'boolean') ? data.bossDefeated : false,
    ending: (typeof data.ending === 'string') ? data.ending : '',
    bossIntroDone: (typeof data.bossIntroDone === 'boolean') ? data.bossIntroDone : false,
    questState: questState,
    questProgress: questProgress,
    allDishesDone: (typeof data.allDishesDone === 'boolean') ? data.allDishesDone : false,
    cameoTutorialDone: (typeof data.cameoTutorialDone === 'boolean') ? data.cameoTutorialDone : false,
    playTimeSec: playTime,
    autoReason: reason,
    savedAt: savedAt
  };
}

// 读取并校验存档；无存档、解析失败或字段缺失都返回 null
function loadSave(key) {
  try {
    const k = resolveSaveKey(key);
    if (!k) return null;
    const raw = localStorage.getItem(k);
    if (!raw) return null;
    return migrateSave(raw);
  } catch (e) {
    return null;
  }
}

// 读取自动存档
function loadAuto() {
  return loadSave(SAVE_KEY);
}

// 手动存档到槽位 n（1~5），reason 默认“手动存档”
function saveToSlot(n, reason) {
  const key = slotKey(n);
  if (!key) return false;
  try {
    localStorage.setItem(key, JSON.stringify(buildSave(reason || '手动存档')));
    return true;
  } catch (e) {
    return false;
  }
}

// 读取槽位 n（1~5）：返回校验后的存档数据；空槽或损坏返回 null
function loadFromSlot(n) {
  const key = slotKey(n);
  if (!key) return null;
  return loadSave(key);
}

// 删除槽位 n（1~5）
function deleteSlot(n) {
  const key = slotKey(n);
  if (!key) return false;
  try {
    localStorage.removeItem(key);
    return true;
  } catch (e) {
    return false;
  }
}

// 槽位摘要：空槽返回 { empty: true }，损坏返回 { empty: true, broken: true }
function getSlotSummary(key) {
  try {
    const k = resolveSaveKey(key);
    if (!k) return { empty: true };
    const raw = localStorage.getItem(k);
    if (!raw) return { empty: true };
    let data = null;
    try {
      data = migrateSave(raw);
    } catch (e) {
      data = null;
    }
    if (!data) return { empty: true, broken: true };
    return {
      empty: false,
      scene: data.currentScene,
      sceneName: (SCENES[data.currentScene] && SCENES[data.currentScene].name) || data.currentScene,
      hp: data.hp,
      maxHp: data.maxHp,
      ingredientCount: data.collectedIngredients.length,
      dishCount: data.cookedDishes.length,
      playTimeSec: data.playTimeSec,
      savedAt: data.savedAt,
      autoReason: data.autoReason
    };
  } catch (e) {
    return { empty: true };
  }
}

// 游戏时长格式化：H:MM:SS
function formatPlayTime(sec) {
  let s = Math.floor(Number(sec));
  if (!isFinite(s) || s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  return h + ':' + pad(m) + ':' + pad(r);
}

// 启动迁移：旧版手动存档（food_game_save_manual）→ slot_1
// 仅当 slot_1 为空时迁移；迁移后保留原 key 不删除
function migrateLegacyManualSave() {
  try {
    if (localStorage.getItem(SLOT_KEYS[0])) return false;   // slot_1 已有数据，不覆盖
    const raw = localStorage.getItem(LEGACY_MANUAL_KEY);
    if (!raw) return false;
    const data = migrateSave(raw);
    if (!data) return false;
    if (!data.autoReason) data.autoReason = '旧版手动存档（已迁移）';
    localStorage.setItem(SLOT_KEYS[0], JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

// 把存档数据应用到游戏状态（逐项兜底，避免损坏数据导致白屏）
function applySave(data) {
  if (!data || typeof data !== 'object') return;
  currentScene = (typeof data.currentScene === 'string' && SCENES[data.currentScene]) ? data.currentScene : 'kitchen';
  player.x = (typeof data.playerX === 'number' && isFinite(data.playerX)) ? data.playerX : (CANVAS_WIDTH - PLAYER_SIZE) / 2;
  player.y = (typeof data.playerY === 'number' && isFinite(data.playerY)) ? data.playerY : (CANVAS_HEIGHT - PLAYER_SIZE) / 2;
  player.maxHp = (typeof data.maxHp === 'number' && isFinite(data.maxHp) && data.maxHp > 0) ? data.maxHp : 100;
  player.hp = (typeof data.hp === 'number' && isFinite(data.hp)) ? Math.max(0, Math.min(player.maxHp, data.hp)) : player.maxHp;
  questAccepted = !!data.questAccepted;
  unlockedNpcs.clear();
  if (Array.isArray(data.unlockedNpcs)) {
    for (const id of data.unlockedNpcs) if (typeof id === 'string') unlockedNpcs.add(id);
  }
  collectedIngredients.clear();
  if (Array.isArray(data.collectedIngredients)) {
    for (const id of data.collectedIngredients) if (typeof id === 'string') collectedIngredients.add(id);
  }
  cookedDishes.clear();
  if (Array.isArray(data.cookedDishes)) {
    for (const id of data.cookedDishes) if (typeof id === 'string') cookedDishes.add(id);
  }
  bentoStock = {
    jiaozi: (data.bentoStock && data.bentoStock.jiaozi) || 0,
    tofu: (data.bentoStock && data.bentoStock.tofu) || 0,
    tangyuan: (data.bentoStock && data.bentoStock.tangyuan) || 0
  };
  bossDefeated = !!data.bossDefeated;
  ending = (typeof data.ending === 'string') ? data.ending : '';
  bossIntroDone = !!data.bossIntroDone;
  tutorialHintFrames = 0;       // 读档不显示新手引导提示
  allDishesDone = !!data.allDishesDone;
  cameoTutorialDone = !!data.cameoTutorialDone;
  questState = (data.questState && typeof data.questState === 'object' && !Array.isArray(data.questState)) ? data.questState : {};
  questProgress = (data.questProgress && typeof data.questProgress === 'object' && !Array.isArray(data.questProgress)) ? data.questProgress : {};
  // 读档后游戏时间继续累加
  playTimeSec = (typeof data.playTimeSec === 'number' && isFinite(data.playTimeSec) && data.playTimeSec >= 0) ? data.playTimeSec : 0;
  autoReason = (typeof data.autoReason === 'string') ? data.autoReason : '';
  resetRiddleTransient();
  // 兼容旧存档：把存档里已通关的结局合并进全局记录（只增不减）
  if (data.ending === 'reunion' || data.ending === 'guard') unlockEnding(data.ending);
}

// 新游戏：回到默认状态，只清自动存档（保留手动存档槽位），游戏时间清零
function resetToDefaults() {
  currentScene = 'kitchen';
  player.x = (CANVAS_WIDTH - PLAYER_SIZE) / 2;
  player.y = (CANVAS_HEIGHT - PLAYER_SIZE) / 2;
  player.hp = 100;
  player.maxHp = 100;
  questAccepted = false;
  unlockedNpcs.clear();
  collectedIngredients.clear();
  cookedDishes.clear();
  bentoStock = { jiaozi: 0, tofu: 0, tangyuan: 0 };
  bossDefeated = false;
  ending = '';
  bossIntroDone = false;
  allDishesDone = false;
  cameoTutorialDone = false;
  playTimeSec = 0;
  autoReason = '';
  tutorialHintFrames = 180;   // 新游戏开局显示新手引导提示（约 3 秒后淡出）
  resetQuests();
  clearSave(SAVE_KEY);
}

function clearSave(key) {
  const k = resolveSaveKey(key);
  if (!k) return;
  try {
    localStorage.removeItem(k);
  } catch (e) {}
}

// 兼容旧菜单：手动存档暂时写入 slot_1（不覆盖自动存档）
function saveManual() {
  return saveToSlot(1, '手动存档');
}

// 取最近一次存档（自动存档 + 5 个手动槽位中 savedAt 最大的那个）
function getLatestSave() {
  let best = null;
  const keys = [SAVE_KEY].concat(SLOT_KEYS);
  for (const key of keys) {
    const data = loadSave(key);
    if (!data) continue;
    if (!best || data.savedAt > best.savedAt) best = data;
  }
  return best;
}

// 启动时自动迁移旧版手动存档（food_game_save_manual → slot_1，保留原 key）
migrateLegacyManualSave();

// 菜单系统（状态机、绘制、交互）已移到 js/menu.js
