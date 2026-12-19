// ============ 绘制 ============
let tutorialHintFrames = 0;   // 新手引导提示剩余帧数（0 = 不显示）
let gameNow = 0;              // 当前帧时间戳（毫秒，供彩蛋 NPC 跳跃动画使用）

function draw() {
  // 标题界面
  if (gameState === 'title') {
    drawTitle();
    if (menuState !== 'none') drawMenu();   // 从标题进入读取页等菜单覆盖
    drawToast();
    return;
  }
  // 绘制场景（背景色 + 左上角场景名 + 出口）
  drawScene();

  // 绘制玩家 / NPC / 精怪（按底边 y 从小到大排序）
  drawCharacters();
  drawExhibits();   // 通关房间展板
  drawDebug();
  drawStove();
  drawRestPoint();
  drawQuestTargets();
  drawNearbyHint();
  drawHud();
  drawTutorialHint();
  if (currentDialogue !== null) drawDialogue();
  if (bossChoiceActive) drawBossChoice();

  // 各种界面（菜单 / 图鉴 / 做菜）
  if (menuState !== 'none') drawMenu();
  else if (encyclopediaOpen) drawEncyclopedia();
  else if (cookState !== 'none') drawCooking();
  else if (riddleActive) drawRiddle();
  else if (battleState !== 'none') drawBattle();
  else if (bossIntroStage === 'hint') drawBossIntro();
  else if (endingPhase !== 'none') drawEndingShow();
  // 通关房间：离开确认框
  if (inGallery && menuConfirm) drawConfirmPanel();
  // 展板面板
  if (exhibitOpen) drawExhibitPanel();
  // 提示（存档成功 / 读取成功等）
  drawToast();
}

// 右上角显示"食材 x/总数"
function drawHud() {
  const total = getTotalIngredientCount();
  const text = '食材 ' + collectedIngredients.size + '/' + total;
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(text).width;
  const x = CANVAS_WIDTH - w - 16;
  const y = 30;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 6, y - 15, w + 12, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, x, y);
}

// 新手引导提示（新游戏开局显示，约 3 秒后淡出）
function drawTutorialHint() {
  if (tutorialHintFrames <= 0) return;
  const remaining = tutorialHintFrames;
  tutorialHintFrames--;
  const fade = Math.min(1, remaining / 60);   // 最后约 1 秒淡出
  const text = TUTORIAL_HINT;
  ctx.font = '15px "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width;
  const y = CANVAS_HEIGHT - 44;
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(CANVAS_WIDTH / 2 - w / 2 - 12, y - 18, w + 24, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, CANVAS_WIDTH / 2, y);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'start';
}

// 按底边 y 从小到大绘制玩家 / NPC / 精怪（人走到 NPC 后面时不会被盖住）
function drawCharacters() {
  const chars = [];
  chars.push({
    bottom: player.y + player.size,
    draw: () => drawSprite('characters/xiaolai_' + player.facing, player.x, player.y, player.size, player.size, player.color)
  });
  for (const npc of getNpcs()) {
    chars.push({ bottom: npc.y + npc.size, draw: () => drawNpcEntity(npc) });
  }
  if (currentScene === 'field') {
    for (const a of enemies) {
      chars.push({ bottom: a.y + a.data.size, draw: () => drawEnemyEntity(a) });
    }
  }
  chars.sort((a, b) => a.bottom - b.bottom);
  for (const c of chars) c.draw();
}

// ============ 游戏时长统计 ============
let playTimeLastTs = null;

// 只有正常游玩状态才累计游戏时间（菜单 / 标题 / 对话 / 战斗 / 结局 / 做菜 / 图鉴 / 灯谜 都不计）
function isPlayTimeCounting() {
  return gameState === 'playing' && !inGallery && menuState === 'none' && !encyclopediaOpen && cookState === 'none' &&
         battleState === 'none' && bossIntroStage === 'none' && endingPhase === 'none' && !riddleActive &&
         currentDialogue === null;
}

// 按真实时间累计 playTimeSec；单帧增量限制在 0.1 秒内，避免切换标签页后暴涨
function updatePlayTime(now) {
  if (typeof now !== 'number') {
    now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  }
  if (playTimeLastTs === null) { playTimeLastTs = now; return; }
  let dt = (now - playTimeLastTs) / 1000;
  playTimeLastTs = now;
  if (!(dt > 0)) return;
  if (dt > 0.1) dt = 0.1;
  if (!isPlayTimeCounting()) return;
  playTimeSec += dt;
}

// ============ 游戏主循环 ============
function gameLoop(now) {
  gameNow = (typeof now === 'number') ? now : Date.now();   // 供彩蛋 NPC 跳跃动画使用
  updatePlayTime(now);   // 按真实时间累计游戏时长（仅在正常游玩状态）

  // 图片资源未加载完成前，先显示“加载中”
  if (!isAssetsReady()) {
    drawLoadingScreen();
    requestAnimationFrame(gameLoop);
    return;
  }

  if (gameState === 'playing' && menuState === 'none' && !(inGallery && menuConfirm) && !exhibitOpen && !encyclopediaOpen && cookState === 'none' && battleState === 'none' &&
      bossIntroStage === 'none' && endingPhase === 'none' && !riddleActive) {
    update();
    updateEnemies();      // 精怪状态机
    checkBattleTrigger(); // 碰到精怪进入战斗
  }
  updateBossIntro();      // Boss 剧情提示推进（非提示阶段立即返回）
  draw();                 // 每帧都绘制

  // 请求下一帧，形成循环
  requestAnimationFrame(gameLoop);
}

// 启动游戏循环
gameLoop();
