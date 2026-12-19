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

const GRANDMA_TABLE = { id: 'grandma_table', name: '外婆', sprite: 'characters/grandma_down', x: 200, y: 160, size: 32, dialogue: 'grandma_table' };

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
function bossSave(bossDefeated) {
  return {
    version: 2, currentScene: 'table', playerX: 100, playerY: 100,
    hp: 100, maxHp: 100, questAccepted: true,
    unlockedNpcs: [], collectedIngredients: [],
    cookedDishes: ['jiaozi', 'tofu', 'tangyuan'],
    bentoStock: { jiaozi: 0, tofu: 0, tangyuan: 0 },
    bossDefeated: bossDefeated, ending: '', bossIntroDone: true,
    questState: {}, questProgress: {}, allDishesDone: false,
    playTimeSec: 0, autoReason: '', savedAt: Date.now()
  };
}

test('Boss·回归：读档后（三道菜做成且未击败）外婆进入 boss_prep', () => {
  const g = createGame();
  g.run('applySave(' + JSON.stringify(bossSave(false)) + ')');
  g.run('window.__npc = ' + JSON.stringify(GRANDMA_TABLE) + '; startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'boss_prep_1');
});

test('Boss·回归：bossDefeated=true 不进入 boss_prep', () => {
  const g = createGame();
  g.run('applySave(' + JSON.stringify(bossSave(true)) + ')');
  g.run('window.__npc = ' + JSON.stringify(GRANDMA_TABLE) + '; startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'grandma_table');
});

test('Boss·新流程：只做成两道菜不触发', () => {
  const g = createGame();
  g.run('cookedDishes.clear(); cookedDishes.add("jiaozi"); cookedDishes.add("tofu"); bossDefeated = false; currentScene = "table";');
  g.run('window.__npc = ' + JSON.stringify(GRANDMA_TABLE) + '; startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'grandma_table');
});

test('Boss·新流程：选再等一下不进入战斗且可再次触发', () => {
  const g = createGame();
  g.run('cookedDishes.clear(); cookedDishes.add("jiaozi"); cookedDishes.add("tofu"); cookedDishes.add("tangyuan"); bossDefeated = false;');
  g.run('currentDialogue = DIALOGUES["boss_prep_4"]; currentNpcId = "grandma_table";');
  g.run('chooseOption(1)');
  assert.strictEqual(g.run('currentDialogue'), null);
  assert.strictEqual(g.run('battleState'), 'none');
  g.run('window.__npc = ' + JSON.stringify(GRANDMA_TABLE) + '; startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'boss_prep_1');
});

test('Boss·战后：胜利后进入战后对话', () => {
  const g = createGame();
  g.run('startBattle({ data: BOSS })');
  g.run('endBattle("victory")');
  assert.strictEqual(g.run('currentDialogue.id'), 'boss_after_1');
});

test('Boss·战后：选择邀请进入邀请短对话并记录内存变量', () => {
  const g = createGame();
  g.run('bossChoiceActive = true; bossChoiceCursor = 0;');
  g.run('confirmBossChoice()');
  assert.strictEqual(g.run('bossChoiceActive'), false);
  assert.strictEqual(g.run('endingChoice'), 'reunion');
  assert.strictEqual(g.run('currentDialogue.id'), 'boss_invite_1');
});

test('结局·showEnding：两种 type 都不抛异常', () => {
  const g = createGame();
  assert.doesNotThrow(() => g.run('showEnding("reunion")'));
  assert.doesNotThrow(() => g.run('showEnding("guard")'));
});

test('结局·finish：ending 正确写入且自动存档 bossDefeated=true', () => {
  const g = createGame();
  g.run('showEnding("reunion")');
  g.run('endingFinish()');
  assert.strictEqual(g.run('ending'), 'reunion');
  assert.strictEqual(g.run('bossDefeated'), true);
  assert.strictEqual(g.run('gameState'), 'title');
  assert.strictEqual(g.run('loadSave(SAVE_KEY).ending'), 'reunion');
  assert.strictEqual(g.run('loadSave(SAVE_KEY).bossDefeated'), true);
});

test('结局·布局：reunion/guard 元素均在内容区内且不与对话框相交，馋嘴怪为 64×64', () => {
  const g = createGame();
  const box = g.run('DIALOG_BOX');
  for (const type of ['reunion', 'guard']) {
    g.run('endingFrame = 0;');
    const layout = g.run('getEndingLayout("' + type + '")');
    for (const el of layout) {
      assert.ok(el.x >= 0 && el.y >= 0, type + ' ' + el.id + ' 左上角越界');
      assert.ok(el.x + el.w <= 640, type + ' ' + el.id + ' 右越界');
      assert.ok(el.y + el.h <= 330, type + ' ' + el.id + ' 下越界');
      const overlap = !(el.x + el.w <= box.x || el.x >= box.x + box.width ||
                        el.y + el.h <= box.y || el.y >= box.y + box.height);
      assert.ok(!overlap, type + ' ' + el.id + ' 与对话框相交');
      if (el.id === 'boss') {
        assert.strictEqual(el.w, 64);
        assert.strictEqual(el.h, 64);
      }
    }
  }
  // guard：馋嘴怪右移后仍不出画面且 x≤600
  g.run('endingFrame = 100000;');
  const guardBoss = g.run('getEndingLayout("guard")').find((el) => el.id === 'boss');
  assert.ok(guardBoss.x + guardBoss.w <= 640, '馋嘴怪右移后越界');
  assert.ok(guardBoss.x <= 600, '馋嘴怪 x 超过 600');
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

test('寻路·自定义地图：展板小地图路径每格可走且长度为最短', () => {
  const g = createGame();
  const map = ['.....', '##.##', '##.##', '.....', '.....'];
  const path = g.run('findPath(0, 0, 0, 128, ' + JSON.stringify(map) + ')');
  // (0,0)->(0,4)：墙 cols 0-1/3-4 rows 1-2，唯一缺口 col 2，最短 9 节点
  assert.ok(path, '应有路径');
  for (const p of path) {
    assert.strictEqual(g.run('isMapWalkable(' + JSON.stringify(map) + ', ' + p.x + ', ' + p.y + ')'), true, '路径上有不可走格');
  }
  assert.strictEqual(path.length, 9);
});

test('寻路·无路径：起点终点被隔断返回 null 且不报错', () => {
  const g = createGame();
  const map = ['.....', '#####', '.....', '.....', '.....'];
  const path = g.run('findPath(0, 0, 0, 128, ' + JSON.stringify(map) + ')');
  assert.strictEqual(path, null);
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

test('菜单·存档屏：openSaveScreen 切到存档标签，读取入口切到读取标签', () => {
  const g = createGame();
  g.run('openSaveScreen()');
  assert.strictEqual(g.run('currentTabId()'), 'save');
  assert.strictEqual(g.run('slotListMode()'), 'save');
  assert.strictEqual(g.run('menuState'), 'main');
  // 光标默认在第一个空的手动槽（第 0 项为自动档，第一个手动槽 index 1）
  assert.strictEqual(g.run('menuCursor[tabIndexById("save")]'), 1);
  // 读取入口（标题“继续游戏”）切到读取标签，槽位模式为 load
  g.run('openTitleLoadSlots()');
  assert.strictEqual(g.run('currentTabId()'), 'load');
  assert.strictEqual(g.run('slotListMode()'), 'load');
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

function cameoNpc(id, cameo) {
  return { id: id, cameo: cameo };
}

test('彩蛋·闲聊序号：连续 5 次不同，第 6 次回到第 1 段', () => {
  const g = createGame();
  g.run('cameoTutorialDone = true; cameoChatIndex = 0; dahaiyuanChatIndex = 0;');
  const sig = [];
  for (let i = 0; i < 6; i++) {
    g.run('window.__npc = ' + JSON.stringify(cameoNpc('weiaola', 'weiaola')) + '; startDialogue(window.__npc);');
    sig.push(g.run('currentDialogue.id'));
    g.run('while (currentDialogue !== null) { if (currentDialogue.next) { currentDialogue = DIALOGUES[currentDialogue.next]; showNode(); } else { endDialogue(); } }');
  }
  assert.strictEqual(new Set(sig.slice(0, 5)).size, 5, '前 5 次应各不相同: ' + sig.join(','));
  assert.strictEqual(sig[5], sig[0], '第 6 次应回到第 1 段');
});

test('彩蛋·大海原：连续 5 次不同，第 6 次回到第 1 段', () => {
  const g = createGame();
  g.run('cameoTutorialDone = true; cameoChatIndex = 0; dahaiyuanChatIndex = 0;');
  const sig = [];
  for (let i = 0; i < 6; i++) {
    g.run('window.__npc = ' + JSON.stringify(cameoNpc('dahaiyuan', 'dahaiyuan')) + '; startDialogue(window.__npc);');
    sig.push(g.run('currentDialogue.id'));
    g.run('while (currentDialogue !== null) { if (currentDialogue.next) { currentDialogue = DIALOGUES[currentDialogue.next]; showNode(); } else { endDialogue(); } }');
  }
  assert.strictEqual(new Set(sig.slice(0, 5)).size, 5, '前 5 次应各不相同: ' + sig.join(','));
  assert.strictEqual(sig[5], sig[0], '第 6 次应回到第 1 段');
});

test('彩蛋·存档：cameoTutorialDone 往返一致且旧档默认 false', () => {
  const g = createGame();
  g.run('cameoTutorialDone = true; saveGame("测试");');
  assert.strictEqual(g.run('loadSave(SAVE_KEY).cameoTutorialDone'), true);
  const m = g.run('migrateSave({ currentScene: "kitchen", playerX: 1, playerY: 1, questAccepted: true, unlockedNpcs: [], collectedIngredients: [] })');
  assert.strictEqual(m.cameoTutorialDone, false);
});

test('彩蛋·教程：完成后对话进入闲聊而非教程', () => {
  const g = createGame();
  g.run('cameoTutorialDone = false;');
  g.run('window.__npc = ' + JSON.stringify(cameoNpc('weiaola', 'weiaola')) + '; startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'cameo_tut_1');
  g.run('endDialogue();');
  g.run('cameoTutorialDone = true;');
  g.run('startDialogue(window.__npc);');
  assert.strictEqual(g.run('currentDialogue.id'), 'cameo_wa_1_1');
});

// ============ 结局记录（全局 meta，独立于存档槽） ============
test('结局记录·解锁：先 reunion 后 guard，getUnlockedEndings 同时包含两个', () => {
  const g = createGame();
  g.run('unlockEnding("reunion"); unlockEnding("guard");');
  const e = g.run('getUnlockedEndings()');
  assert.ok(e.indexOf('reunion') >= 0 && e.indexOf('guard') >= 0);
});

test('结局记录·去重：重复解锁同一结局不产生重复项', () => {
  const g = createGame();
  g.run('unlockEnding("reunion"); unlockEnding("reunion");');
  assert.strictEqual(g.run('getUnlockedEndings().length'), 1);
});

test('结局记录·损坏：food_game_meta 损坏时 loadMeta 返回空且不抛异常', () => {
  const g = createGame();
  g.run('localStorage.setItem("food_game_meta", "{broken")');
  const m = g.run('loadMeta()');
  assert.strictEqual(m.version, 1);
  assert.ok(Array.isArray(m.endings) && m.endings.length === 0);
});

test('结局记录·隔离：新游戏 / resetToDefaults / 删除手动槽不改变 meta', () => {
  const g = createGame();
  g.run('unlockEnding("reunion"); unlockEnding("guard");');
  g.run('startNewGame(); resetToDefaults();');
  for (let n = 1; n <= 5; n++) g.run('deleteSlot(' + n + ')');
  const e = g.run('getUnlockedEndings()');
  assert.ok(e.indexOf('reunion') >= 0 && e.indexOf('guard') >= 0);
  assert.strictEqual(e.length, 2);
});

test('结局记录·兼容旧存档：读取 ending=guard 的存档后 meta 出现 guard', () => {
  const g = createGame();
  const save = {
    version: 2, currentScene: 'table', playerX: 100, playerY: 100,
    hp: 100, maxHp: 100, questAccepted: true,
    unlockedNpcs: [], collectedIngredients: [], cookedDishes: [],
    bentoStock: { jiaozi: 0, tofu: 0, tangyuan: 0 },
    bossDefeated: true, ending: 'guard', bossIntroDone: true,
    questState: {}, questProgress: {}, allDishesDone: false,
    playTimeSec: 0, autoReason: '', savedAt: Date.now()
  };
  g.run('applySave(' + JSON.stringify(save) + ')');
  assert.ok(g.run('getUnlockedEndings().indexOf("guard")') >= 0);
});

// ============ 通关房间 ============
test('通关房间·入口：未解锁或只解锁一个结局时标题不含通关房间', () => {
  const g = createGame();
  assert.ok(!g.run('getTitleItems().some((it) => it.id === "gallery")'), '未解锁时不应有通关房间');
  g.run('unlockEnding("reunion")');
  assert.ok(!g.run('getTitleItems().some((it) => it.id === "gallery")'), '只解锁一个时不应有通关房间');
});

test('通关房间·入口：两个结局解锁后显示且新游戏后仍显示', () => {
  const g = createGame();
  g.run('unlockEnding("reunion"); unlockEnding("guard");');
  assert.ok(g.run('getTitleItems().some((it) => it.id === "gallery")'), '两个结局解锁后应有通关房间');
  g.run('startNewGame()');
  assert.ok(g.run('getTitleItems().some((it) => it.id === "gallery")'), '新游戏后仍应有通关房间');
});

test('通关房间·回归：进出不改变自动存档与手动槽', () => {
  const g = createGame();
  g.run('player.hp = 77; currentScene = "kitchen"; saveGame("测试自动");');
  g.run('player.hp = 55; saveToSlot(1, "测试手动");');
  const autoBefore = g.run('localStorage.getItem(SAVE_KEY)');
  const slotBefore = g.run('localStorage.getItem(SLOT_KEYS[0])');
  g.run('enterGallery()');
  g.run('leaveGallery()');
  assert.strictEqual(g.run('localStorage.getItem(SAVE_KEY)'), autoBefore);
  assert.strictEqual(g.run('localStorage.getItem(SLOT_KEYS[0])'), slotBefore);
});


