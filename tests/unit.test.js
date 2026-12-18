'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

function mockEnemy(type, hp) {
  return { id: 'test', name: '测试精怪', hp: hp || 100, atk: 10, type: type, size: 24, sprite: 'monsters/mianfen', color: '#ffffff', ingredient: 'flour' };
}
function startMockBattle(g, enemy) {
  g.run('window.__e = { data: ' + JSON.stringify(enemy) + ' }; startBattle(window.__e);');
}

// ============ 一、战斗 ============
test('战斗·克制：克制技能伤害为 1.5 倍', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));   // chop 克制 hard
  g.run('chooseSkill("chop")');           // 10 * 1.5 = 15
  assert.strictEqual(g.run('battleEnemyHp'), 85);
});

test('战斗·不克制：不克制技能造成基础伤害', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));
  g.run('chooseSkill("stir")');           // 10
  assert.strictEqual(g.run('battleEnemyHp'), 90);
});

test('战斗·防御：防御使受到的伤害减半', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));  // atk 10
  g.run('player.hp = 100; chooseSkill("defend"); advanceBattle();');
  assert.strictEqual(g.run('player.hp'), 95);
});

test('战斗·血量下限：血量不会低于 0', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));  // atk 10
  g.run('player.hp = 3; chooseSkill("stir"); advanceBattle();');
  assert.strictEqual(g.run('player.hp'), 0);
});

test('战斗·上菜：固定 35 伤害且 Boss 跳过下一回合', () => {
  const g = createGame();
  g.run('cookedDishes = new Set(["jiaozi"])');
  g.run('startBattle({ data: BOSS })');   // Boss hp 150
  g.run('chooseSkill("serve")');
  assert.strictEqual(g.run('battleEnemyHp'), 115);
  assert.strictEqual(g.run('enemySkipNext'), true);
  g.run('player.hp = 100; advanceBattle();');
  assert.strictEqual(g.run('player.hp'), 100);
  assert.strictEqual(g.run('enemySkipNext'), false);
});

test('战斗·问答：答对造成 30 点伤害', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));
  g.run('chooseSkill("quiz")');
  const answer = g.run('quizQuestion.answer');
  g.run('answerQuiz(' + answer + ')');
  assert.strictEqual(g.run('battleEnemyHp'), 70);
});

test('战斗·问答：答错自伤 5 点', () => {
  const g = createGame();
  startMockBattle(g, mockEnemy('hard'));
  g.run('player.hp = 20; chooseSkill("quiz")');
  const q = g.run('quizQuestion');
  const wrong = (q.answer + 1) % q.options.length;
  g.run('answerQuiz(' + wrong + ')');
  assert.strictEqual(g.run('player.hp'), 15);
});

test('战斗·Boss阶段：血量 100/99/50/49 的边界', () => {
  const g = createGame();
  assert.strictEqual(g.run('getBossPhaseIndex(100)'), 1);
  assert.strictEqual(g.run('getBossPhaseIndex(99)'), 1);
  assert.strictEqual(g.run('getBossPhaseIndex(50)'), 2);
  assert.strictEqual(g.run('getBossPhaseIndex(49)'), 2);
});

test('战斗·上菜次数：用完后不能再使用', () => {
  const g = createGame();
  g.run('cookedDishes = new Set(["jiaozi","tofu","tangyuan"])');
  startMockBattle(g, mockEnemy('hard', 200));
  assert.strictEqual(g.run('serveUsesLeft'), 3);
  for (let i = 0; i < 3; i++) { g.run('chooseSkill("serve")'); g.run('battleState = "player_turn"'); }
  assert.strictEqual(g.run('serveUsesLeft'), 0);
  assert.strictEqual(g.run('battleEnemyHp'), 95);
  g.run('chooseSkill("serve")');
  assert.strictEqual(g.run('battleEnemyHp'), 95);
});
test('Boss·回归：读档后 bossIntroDone=true 仍能触发剧情', () => {
  const g = createGame();
  const save = {
    version: 2, currentScene: 'table', playerX: 100, playerY: 100,
    hp: 100, maxHp: 100, questAccepted: true,
    unlockedNpcs: [], collectedIngredients: [],
    cookedDishes: ['jiaozi', 'tofu', 'tangyuan'],
    bentoStock: { jiaozi: 0, tofu: 0, tangyuan: 0 },
    bossDefeated: false, ending: '', bossIntroDone: true,
    questState: {}, questProgress: {}, allDishesDone: false,
    playTimeSec: 0, autoReason: '', savedAt: Date.now()
  };
  g.run('applySave(' + JSON.stringify(save) + ')');
  g.run('checkBossTrigger()');
  assert.strictEqual(g.run('bossIntroTriggered'), true);
  assert.strictEqual(g.run('bossIntroPending'), true);
});

test('Boss·回归：bossDefeated=true 不触发剧情', () => {
  const g = createGame();
  const save = {
    version: 2, currentScene: 'table', playerX: 100, playerY: 100,
    hp: 100, maxHp: 100, questAccepted: true,
    unlockedNpcs: [], collectedIngredients: [],
    cookedDishes: ['jiaozi', 'tofu', 'tangyuan'],
    bentoStock: { jiaozi: 0, tofu: 0, tangyuan: 0 },
    bossDefeated: true, ending: 'reunion', bossIntroDone: false,
    questState: {}, questProgress: {}, allDishesDone: false,
    playTimeSec: 0, autoReason: '', savedAt: Date.now()
  };
  g.run('applySave(' + JSON.stringify(save) + ')');
  g.run('checkBossTrigger()');
  assert.strictEqual(g.run('bossIntroTriggered'), false);
  assert.strictEqual(g.run('bossIntroPending'), false);
});

// ============ 二、A* 寻路 ============
test('寻路·起点即终点：返回单节点路径', () => {
  const g = createGame();
  const path = g.run('findPath(32, 32, 32, 32)');
  assert.strictEqual(path.length, 1);
  assert.strictEqual(path[0].x, 1);
  assert.strictEqual(path[0].y, 1);
});

test('寻路·不可达：目标为障碍返回 null', () => {
  const g = createGame();
  assert.strictEqual(g.run('findPath(32, 32, 0, 0)'), null);
});

test('寻路·绕障：能绕过水塘到达目标', () => {
  const g = createGame();
  const path = g.run('findPath(64, 128, 160, 128)');  // (2,4)->(5,4)，中间水塘 (3,4)(4,4)
  assert.ok(path && path.length > 4, '应绕行而非直穿');
  for (const p of path) {
    assert.strictEqual(g.run('isTileWalkable(' + p.x + ',' + p.y + ')'), true, '路径上有不可走格');
    assert.ok(!(p.x === 3 && p.y === 4) && !(p.x === 4 && p.y === 4), '路径不应经过水塘');
  }
});

test('寻路·每格可走：长路径每一格都可走', () => {
  const g = createGame();
  const path = g.run('findPath(32, 32, 576, 416)');  // (1,1)->(18,13)
  assert.ok(path && path.length > 0);
  for (const p of path) assert.strictEqual(g.run('isTileWalkable(' + p.x + ',' + p.y + ')'), true);
});

test('寻路·最短：5×5 手写地图路径长度等于最短', () => {
  const g = createGame();
  g.run([
    'for (let i = 0; i < FIELD_MAP.length; i++) FIELD_MAP[i] = "TTTTTTTTTTTTTTTTTTTT";',
    'FIELD_MAP[0] = "..#..";',
    'FIELD_MAP[1] = "..#..";',
    'FIELD_MAP[2] = "..#..";',
    'FIELD_MAP[3] = "..#..";',
    'FIELD_MAP[4] = ".....";'
  ].join(' '));
  const path = g.run('findPath(0, 0, 128, 0)');  // (0,0)->(4,0)，最短 13 节点
  assert.ok(path, '应有路径');
  assert.strictEqual(path.length, 13);
});

// ============ 三、存档 ============
test('存档·一致：保存后读取数据一致', () => {
  const g = createGame();
  g.run('player.hp = 42; currentScene = "market"; collectedIngredients.clear(); collectedIngredients.add("flour");');
  g.run('saveGame("测试")');
  const raw = JSON.parse(g.run('localStorage.getItem(SAVE_KEY)'));
  assert.strictEqual(raw.version, 2);
  const data = g.run('loadSave(SAVE_KEY)');
  assert.strictEqual(data.hp, 42);
  assert.strictEqual(data.currentScene, 'market');
  assert.ok(data.collectedIngredients.includes('flour'));
});

test('存档·迁移：旧版本缺字段有默认值', () => {
  const g = createGame();
  const old = { version: 1, currentScene: 'kitchen', playerX: 100, playerY: 100, hp: 80, maxHp: 100, questAccepted: true, unlockedNpcs: [], collectedIngredients: [], savedAt: 123 };
  const m = g.run('migrateSave(' + JSON.stringify(old) + ')');
  assert.strictEqual(m.version, 2);
  assert.ok(Array.isArray(m.cookedDishes) && m.cookedDishes.length === 0);
  assert.strictEqual(m.bentoStock.jiaozi, 0);
  assert.strictEqual(m.bentoStock.tofu, 0);
  assert.strictEqual(m.bentoStock.tangyuan, 0);
  assert.strictEqual(m.bossDefeated, false);
  assert.strictEqual(m.ending, '');
  assert.strictEqual(m.bossIntroDone, false);
  assert.strictEqual(Object.keys(m.questState).length, 0);
  assert.strictEqual(Object.keys(m.questProgress).length, 0);
  assert.strictEqual(m.allDishesDone, false);
  assert.strictEqual(m.playTimeSec, 0);
  assert.strictEqual(m.autoReason, '');
});

test('存档·异常：损坏/类型错误/非法场景不抛异常', () => {
  const g = createGame();
  g.run('localStorage.setItem(SAVE_KEY, "{broken")');
  assert.strictEqual(g.run('loadSave(SAVE_KEY)'), null);
  assert.strictEqual(g.run('migrateSave({ currentScene: "kitchen", playerX: 1, playerY: 1, questAccepted: "yes", unlockedNpcs: [], collectedIngredients: [] })'), null);
  const m = g.run('migrateSave({ currentScene: "不存在", playerX: 1, playerY: 1, questAccepted: true, unlockedNpcs: [], collectedIngredients: [] })');
  assert.strictEqual(m.currentScene, 'kitchen');
});

test('存档·手动槽：5 个手动槽互不影响', () => {
  const g = createGame();
  for (let n = 1; n <= 5; n++) g.run('player.hp = ' + (n * 10) + '; saveToSlot(' + n + ', "手动")');
  for (let n = 1; n <= 5; n++) assert.strictEqual(g.run('loadFromSlot(' + n + ').hp'), n * 10);
  g.run('deleteSlot(3)');
  assert.strictEqual(g.run('loadFromSlot(3)'), null);
  assert.strictEqual(g.run('loadFromSlot(2).hp'), 20);
  assert.strictEqual(g.run('loadFromSlot(4).hp'), 40);
});

test('存档·隔离：手动存档不覆盖自动存档', () => {
  const g = createGame();
  g.run('player.hp = 100; saveGame("自动存档");');
  g.run('player.hp = 50; saveToSlot(1, "手动存档");');
  assert.strictEqual(g.run('loadAuto().hp'), 100);
  assert.strictEqual(g.run('loadFromSlot(1).hp'), 50);
});

test('存档·回归：回到标题不修改自动存档', () => {
  const g = createGame();
  g.run('player.hp = 88; currentScene = "market"; saveGame("自动存档");');
  g.run('gotoTitle()');
  const data = g.run('loadAuto()');
  assert.strictEqual(data.hp, 88);
  assert.strictEqual(data.currentScene, 'market');
  assert.strictEqual(data.autoReason, '自动存档');
});
// ============ 四、任务 ============
test('任务·状态迁移：none→active→done', () => {
  const g = createGame();
  assert.strictEqual(g.run('questStatus("agui_flowers")'), 'none');
  g.run('acceptQuest("agui_flowers")');
  assert.strictEqual(g.run('questStatus("agui_flowers")'), 'active');
  g.run('completeQuest("agui_flowers")');
  assert.strictEqual(g.run('questStatus("agui_flowers")'), 'done');
});

test('任务·奖励一次：重复完成不重复发奖励', () => {
  const g = createGame();
  g.run('collectedIngredients.clear(); acceptQuest("agui_flowers"); completeQuest("agui_flowers");');
  assert.strictEqual(g.run('collectedIngredients.size'), 2);
  g.run('completeQuest("agui_flowers")');
  assert.strictEqual(g.run('collectedIngredients.size'), 2);
});

test('任务·回归：每个 _complete 节点带 questComplete 动作', () => {
  const g = createGame();
  const dialogues = g.run('DIALOGUES');
  let found = 0;
  for (const nodeId in dialogues) {
    if (nodeId.endsWith('_complete')) {
      found++;
      const questId = nodeId.slice(2, -('_complete').length);
      assert.strictEqual(dialogues[nodeId].action, 'questComplete:' + questId, nodeId + ' 缺少 questComplete 动作');
    }
  }
  assert.ok(found >= 3, '至少应有 3 个 _complete 节点');
});

test('任务·灯谜：答对 2 题才过关', () => {
  const g = createGame();
  g.run('acceptQuest("xiaodou_riddle"); riddleQuest = "xiaodou_riddle"; riddleIndex = 0; riddleCorrect = 0; riddleCursor = 0; riddleActive = true;');
  g.run('riddleCursor = 0; answerRiddle();');
  g.run('riddleCursor = 0; answerRiddle();');
  g.run('riddleCursor = 1; answerRiddle();');
  assert.strictEqual(g.run('questStatus("xiaodou_riddle")'), 'done');
  assert.ok(g.run('collectedIngredients.has("huasheng")') && g.run('collectedIngredients.has("hongdou")'));
});

test('任务·灯谜：答对不足 2 题不过关', () => {
  const g = createGame();
  g.run('acceptQuest("xiaodou_riddle"); riddleQuest = "xiaodou_riddle"; riddleIndex = 0; riddleCorrect = 0; riddleCursor = 0; riddleActive = true;');
  g.run('riddleCursor = 0; answerRiddle();');
  g.run('riddleCursor = 1; answerRiddle();');
  g.run('riddleCursor = 1; answerRiddle();');
  assert.strictEqual(g.run('questStatus("xiaodou_riddle")'), 'active');
});


