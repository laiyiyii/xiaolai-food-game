// ============ 冒烟测试 ============
// 每个测试都重新 createGame()，保证测试之间互不影响。
'use strict';

const { test } = require('node:test');
const assert = require('node:assert');
const { createGame } = require('./harness');

// 关键函数清单（跨模块抽样，确保核心系统都装载成功）
const KEY_FUNCTIONS = [
  // 存档
  'saveGame', 'loadSave', 'saveToSlot', 'loadFromSlot', 'deleteSlot',
  'getSlotSummary', 'formatPlayTime', 'migrateSave', 'applySave', 'resetToDefaults', 'getLatestSave',
  'loadMeta', 'unlockEnding', 'getUnlockedEndings',
  // 场景
  'enterScene', 'checkExits', 'isWalkable', 'drawScene',
  // 寻路
  'findPath', 'isTileWalkable', 'isMapWalkable',
  // 战斗
  'startBattle', 'fleeBattle', 'endBattle', 'chooseSkill', 'answerQuiz',
  // 任务
  'acceptQuest', 'completeQuest', 'interactQuestTarget',
  // 对话
  'startDialogue', 'endDialogue', 'handleInteract', 'wrapText',
  // 做菜 / 图鉴
  'openCooking', 'finishDish', 'drawEncyclopedia', 'drawCooking',
  // 菜单
  'openMainMenu', 'openSaveScreen', 'switchTabById', 'slotListMode', 'drawSlotList', 'handleSlotConfirm',
  // 精怪
  'updateEnemies', 'syncEnemies',
  // 标题 / 结局
  'gotoTitle', 'startNewGame', 'drawTitle', 'getEndingLayout',
  // 通关房间
  'enterGallery', 'leaveGallery', 'getTitleItems', 'titleGalleryUnlocked', 'getGalleryExitRect',
  'openExhibit', 'closeExhibit', 'drawExhibits', 'drawExhibitPanel', 'getNearbyExhibit',
  // 资源 / 玩家
  'drawSprite', 'getNearbyNpc'
];

test('所有脚本加载不报错', () => {
  const game = createGame();
  // 能读到最后一个模块定义的函数，说明全部脚本都成功执行
  assert.strictEqual(game.run('typeof gameLoop'), 'function');
  assert.strictEqual(game.run('typeof drawTitle'), 'function');
});

test('关键函数存在', () => {
  const game = createGame();
  for (const name of KEY_FUNCTIONS) {
    assert.strictEqual(game.run('typeof ' + name), 'function', '函数缺失: ' + name);
  }
});

test('初始状态正确', () => {
  const game = createGame();
  assert.strictEqual(game.run('currentScene'), 'kitchen');
  assert.strictEqual(game.run('player.hp'), 100);
  assert.strictEqual(game.run('questAccepted'), false);
});
