// ============ 回合制战斗 ============
let battleState = 'none';     // none / player_turn / resolution / enemy_turn / victory / defeat
let battleEnemy = null;       // 当前战斗的精怪对象
let battleEnemyHp = 0;        // 敌人当前 HP
let battleMessage = '';       // 当前消息
let playerDefending = false;  // 本回合是否防御
let fleeCooldown = 0;         // 逃跑冷却（帧）

// Boss 存档字段
let bossDefeated = false;     // 是否已击败 Boss
let ending = '';              // 结局（'' / reunion / guard）
let bossIntroDone = false;    // Boss 剧情是否已触发（写入存档）
let bossIntroTriggered = false;  // 本次游戏内 Boss 剧情是否已触发（仅内存，不写入存档）

// Boss 相关状态
let battleIsBoss = false;     // 当前战斗是否是 Boss 战
let battleBossPhase = 0;      // Boss 当前阶段（0/1/2）
let enemySkipNext = false;    // 敌人下一回合是否跳过攻击
let serveUsesLeft = 0;        // 上菜剩余次数
let quizUsesLeft = 0;         // 问答剩余次数
let quizQuestion = null;      // 当前问答题目

// Boss 剧情流程
let bossIntroPending = false; // 外婆对话结束后进入提示
let bossIntroStage = 'none';  // none / hint
let bossIntroFrames = 0;

// 结局流程
let endingPhase = 'none';     // none / choice / pages
let endingPage = 0;

// ============ 战斗界面：菜单 / 打字机 / 动画 ============
let battleMenuLayer = 'root';   // root / attack / cook / item（quiz 由 quizQuestion 决定）
let battleMenuIndex = 0;        // 当前光标所在按钮
let battleTextChars = 0;        // 打字机已显示字数
let battleTextShownMsg = '';    // 上次同步的完整消息（判断追加/新消息）
let battleTypeTimer = 0;        // 打字机计时
let battleEnemyHitFrames = 0;   // 敌人受击闪烁/抖动剩余帧
let battleScreenShakeFrames = 0;// 我方受击画面抖动剩余帧
let battleFloaters = [];        // 伤害飘字
let battleEnemyHpDisplay = 0;   // 敌人血条平滑显示值
let battlePlayerHpDisplay = 0;  // 我方血条平滑显示值

// 碰到精怪触发战斗
function checkBattleTrigger() {
  if (fleeCooldown > 0) { fleeCooldown--; return; }   // 逃跑冷却中不触发
  if (currentScene !== 'field') return;
  for (const a of enemies) {
    if (rectCollide(player.x, player.y, player.size, player.size, a.x, a.y, a.data.size, a.data.size)) {
      startBattle(a);
      return;
    }
  }
}

// Boss 剧情触发（三道菜都做成后回到餐桌）
function checkBossTrigger() {
  if (bossDefeated || bossIntroTriggered) return;   // 不再依赖存档字段 bossIntroDone
  if (currentScene !== 'table') return;
  if (!(cookedDishes.has('jiaozi') && cookedDishes.has('tofu') && cookedDishes.has('tangyuan'))) return;
  bossIntroTriggered = true;
  bossIntroDone = true;
  bossIntroPending = true;
  currentNpcId = 'grandma_table';
  currentDialogue = DIALOGUES['boss_intro'];
  saveGame('触发 Boss 剧情');
}

// Boss 剧情提示阶段推进
function updateBossIntro() {
  if (bossIntroStage !== 'hint') return;
  bossIntroFrames--;
  if (bossIntroFrames <= 0) {
    bossIntroStage = 'none';
    startBossBattle();
  }
}

function startBossBattle() {
  startBattle({ data: BOSS });
}

// Boss 阶段索引（按血量比例）
function getBossPhaseIndex(hp) {
  const ratio = hp / BOSS.hp;
  for (let i = 0; i < BOSS.phases.length; i++) {
    if (ratio > BOSS.phases[i].ratio) return i;
  }
  return BOSS.phases.length - 1;
}

// 当前敌人类型（Boss 按当前阶段）
function currentEnemyType() {
  return battleIsBoss ? BOSS.phases[battleBossPhase].type : battleEnemy.data.type;
}

function startBattle(enemy) {
  battleState = 'player_turn';
  battleEnemy = enemy;
  battleIsBoss = (enemy.data.id === 'boss');
  battleEnemyHp = enemy.data.hp;
  battleBossPhase = 0;
  enemySkipNext = false;
  playerDefending = false;
  serveUsesLeft = Math.min(cookedDishes.size, 3);
  quizUsesLeft = 3;
  quizQuestion = null;
  battleMessage = enemy.data.name + ' 挡住了去路！';
  battleMenuLayer = 'root';
  battleMenuIndex = 0;
  battleTextChars = 0;
  battleTextShownMsg = '';
  battleTypeTimer = 0;
  battleEnemyHitFrames = 0;
  battleScreenShakeFrames = 0;
  battleFloaters = [];
  battleEnemyHpDisplay = enemy.data.hp;
  battlePlayerHpDisplay = player.hp;
  clearKeys();
}

// 玩家选择技能
function chooseSkill(skillId) {
  if (battleState !== 'player_turn') return;
  if (skillId === 'defend') {
    playerDefending = true;
    battleMessage = '你摆好架势，准备防御！';
    battleState = 'resolution';
    return;
  }
  if (skillId === 'serve') {
    if (serveUsesLeft <= 0) { battleMessage = '已经没有做好的菜了！'; return; }
    serveUsesLeft--;
    enemySkipNext = true;
    battleEnemyHp -= 35;
    spawnEnemyDamage('-35', false);
    battleEnemyHitFrames = 18;
    battleMessage = '你端上一道好菜，' + battleEnemy.data.name + ' 被吸引，受到 35 点伤害，下一回合不攻击！';
    afterPlayerDamage();
    return;
  }
  if (skillId === 'quiz') {
    if (quizUsesLeft <= 0) { battleMessage = '问答次数用完了！'; return; }
    quizUsesLeft--;
    quizQuestion = QUIZ[Math.floor(Math.random() * QUIZ.length)];
    battleMessage = '请答题：' + quizQuestion.question + '（答对造成 30 伤害，答错你受 5 点伤害。）';
    battleMenuLayer = 'quiz';
    battleMenuIndex = 0;
    return;
  }
  const skill = SKILLS[skillId];
  const strong = skill.strongAgainst === currentEnemyType();
  let dmg = strong ? Math.round(skill.power * 1.5) : skill.power;   // 克制 1.5 倍
  battleEnemyHp -= dmg;
  spawnEnemyDamage('-' + dmg, strong);
  battleEnemyHitFrames = 18;
  battleMessage = '你使用「' + skill.name + '」，造成 ' + dmg + ' 点伤害' + (strong ? '（克制！）' : '');
  afterPlayerDamage();
}

// 玩家造成伤害后的公共结算（Boss 阶段切换 / 胜负判断）
function afterPlayerDamage() {
  if (battleIsBoss) {
    const np = getBossPhaseIndex(battleEnemyHp);
    if (np !== battleBossPhase) {
      battleBossPhase = np;
      battleMessage += '【' + battleEnemy.data.name + ' 进入第 ' + (np + 1) + ' 阶段！】';
    }
  }
  if (battleEnemyHp <= 0) {
    battleEnemyHp = 0;
    battleState = 'victory';
    battleMessage += '，' + battleEnemy.data.name + ' 被打败了！';
    player.hp = Math.min(player.maxHp, player.hp + 8);   // 战后恢复 8 点血
    battleMessage += ' 战后恢复 8 点血量。';
  } else {
    battleState = 'resolution';
  }
}

// 问答答题
function answerQuiz(optionIndex) {
  if (!quizQuestion) return;
  const q = quizQuestion;
  quizQuestion = null;
  if (optionIndex === q.answer) {
    battleEnemyHp -= 30;
    spawnEnemyDamage('-30', false);
    battleEnemyHitFrames = 18;
    battleMessage = '答对了！造成 30 点伤害';
    afterPlayerDamage();
  } else {
    player.hp -= 5;
    battleScreenShakeFrames = 10;
    if (player.hp <= 0) player.hp = 0;
    battleMessage = '答错了……你受到 5 点伤害';
    if (player.hp <= 0) {
      battleState = 'defeat';
      battleMessage += '，你倒下了……';
    } else {
      battleState = 'resolution';
    }
  }
}

// Enter 推进：结算 → 敌人回合 → 下一回合 / 结束
function advanceBattle() {
  if (battleState === 'resolution') {
    battleState = 'enemy_turn';
    enemyAttack();
  } else if (battleState === 'enemy_turn') {
    if (player.hp <= 0) {
      battleState = 'defeat';
      battleMessage = '你被打败了……';
    } else {
      battleState = 'player_turn';
      playerDefending = false;
      battleMenuLayer = 'root';
      battleMenuIndex = 0;
    }
  } else if (battleState === 'victory') {
    endBattle('victory');
  } else if (battleState === 'defeat') {
    endBattle('defeat');
  }
}

function enemyAttack() {
  const enemy = battleEnemy.data;
  if (enemySkipNext) {
    enemySkipNext = false;
    battleMessage = enemy.name + ' 被美食吸引，这一回合没有攻击。';
    return;
  }
  let dmg = battleIsBoss ? (BOSS.atk + battleBossPhase * BOSS.atkPerPhase) : enemy.atk;
  if (playerDefending) dmg = Math.max(1, Math.round(dmg / 2));   // 防御减半
  player.hp -= dmg;
  battleScreenShakeFrames = 10;
  battleMessage = enemy.name + ' 发动攻击，造成 ' + dmg + ' 点伤害' + (playerDefending ? '（防御减半）' : '');
  if (player.hp <= 0) player.hp = 0;
}

function fleeBattle() {
  if (battleState !== 'player_turn') return;
  if (battleIsBoss) {
    battleMessage = '逃不掉！';   // Boss 不可逃跑
    return;
  }
  endBattle('flee');
  fleeCooldown = 180;   // 逃跑后 3 秒内不再触发
}

function endBattle(result) {
  const enemy = battleEnemy;
  const wasBoss = battleIsBoss;
  battleState = 'none';
  battleEnemy = null;
  battleIsBoss = false;
  playerDefending = false;
  enemySkipNext = false;
  quizQuestion = null;
  battleMenuLayer = 'root';
  battleMenuIndex = 0;
  battleTextChars = 0;
  battleTextShownMsg = '';
  battleEnemyHitFrames = 0;
  battleScreenShakeFrames = 0;
  battleFloaters = [];

  if (result === 'victory') {
    if (wasBoss) {
      // Boss 胜利：进入结局选择（先不存档，结局完成后才存）
      endingPhase = 'choice';
      endingPage = 0;
      return;
    }
    // 胜利掉落对应食材（不重复掉落）
    collectedIngredients.add(enemy.data.ingredient);
    enemies = enemies.filter((x) => x !== enemy);
    saveGame('战斗胜利');
  } else if (result === 'defeat') {
    if (wasBoss) {
      bossIntroDone = false;      // Boss 状态重置，可再次触发
      bossIntroTriggered = false; // 内存标记一并重置
    }
    // 失败：回厨房并回满血
    currentScene = 'kitchen';
    player.x = (CANVAS_WIDTH - player.size) / 2;
    player.y = (CANVAS_HEIGHT - player.size) / 2;
    player.hp = player.maxHp;
    enemies = [];
    saveGame('战斗失败');
  }
}

// 战斗按键
window.addEventListener('keydown', (e) => {
  if (battleState === 'none') return;
  if (e.repeat) return;
  const k = e.key;

  if (battleState === 'player_turn') {
    if (k === 'w' || k === 'W' || k === 'ArrowUp') { e.preventDefault(); moveBattleCursor(0, -1); }
    else if (k === 's' || k === 'S' || k === 'ArrowDown') { e.preventDefault(); moveBattleCursor(0, 1); }
    else if (k === 'a' || k === 'A' || k === 'ArrowLeft') { e.preventDefault(); moveBattleCursor(-1, 0); }
    else if (k === 'd' || k === 'D' || k === 'ArrowRight') { e.preventDefault(); moveBattleCursor(1, 0); }
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); handleBattleConfirm(); }
    else if (k === 'Escape') { e.preventDefault(); handleBattleBack(); }
    return;
  }

  // 结算 / 敌人回合 / 胜负：先补全文字，再推进
  if (k === 'Enter' || k === ' ') {
    e.preventDefault();
    if (battleTextChars < battleMessage.length) {
      battleTextChars = battleMessage.length;
    } else {
      advanceBattle();
    }
  }
});

// ============ 战斗菜单（光标选择） ============
function getBattleMenuList() {
  if (quizQuestion) {
    return {
      cols: 1,
      rows: quizQuestion.options.length,
      items: quizQuestion.options.map((o) => ({ label: o, disabled: false }))
    };
  }
  if (battleMenuLayer === 'attack') {
    const type = currentEnemyType();
    return {
      cols: 3,
      rows: 1,
      items: ['chop', 'stir', 'steam'].map((id) => {
        const s = SKILLS[id];
        const strong = s.strongAgainst === type;
        return { label: s.name + (strong ? '★' : ''), disabled: false };
      })
    };
  }
  if (battleMenuLayer === 'cook') {
    return {
      cols: 2,
      rows: 1,
      items: [
        { label: '上菜(' + serveUsesLeft + ')', disabled: serveUsesLeft <= 0 },
        { label: '问答(' + quizUsesLeft + ')', disabled: quizUsesLeft <= 0 }
      ]
    };
  }
  if (battleMenuLayer === 'item') {
    const ids = Object.keys(BENTO);
    return {
      cols: 3,
      rows: 1,
      items: ids.map((id) => ({
        id,
        label: BENTO[id].name + ' x' + (bentoStock[id] || 0),
        disabled: !(bentoStock[id] > 0)
      }))
    };
  }
  // 第一层：攻击 / 料理 / 道具 / 防御 / 逃跑
  return {
    cols: 3,
    rows: 2,
    items: [
      { label: '攻击', disabled: false },
      { label: '料理', disabled: false },
      { label: '道具', disabled: false },
      { label: '防御', disabled: false },
      { label: '逃跑', disabled: false }
    ]
  };
}

function firstEnabledIndex(list) {
  for (let i = 0; i < list.items.length; i++) {
    if (!list.items[i].disabled) return i;
  }
  return 0;
}

function moveBattleCursor(dx, dy) {
  const list = getBattleMenuList();
  if (list.items.length === 0) return;
  const cols = list.cols;
  const rows = list.rows;
  let row = Math.floor(battleMenuIndex / cols);
  let col = battleMenuIndex % cols;
  row = Math.max(0, Math.min(rows - 1, row + dy));
  col = Math.max(0, Math.min(cols - 1, col + dx));
  let ni = row * cols + col;
  if (ni >= list.items.length) ni = list.items.length - 1;
  // 跳过不可用项，继续沿同一方向寻找
  let guard = 0;
  while (guard < list.items.length && list.items[ni].disabled) {
    row += dy;
    col += dx;
    if (row < 0 || row >= rows || col < 0 || col >= cols) break;
    const cand = row * cols + col;
    if (cand >= list.items.length) break;
    ni = cand;
    guard++;
  }
  if (ni >= 0 && ni < list.items.length && !list.items[ni].disabled) {
    battleMenuIndex = ni;
  }
}

function handleBattleConfirm() {
  if (battleState !== 'player_turn') return;
  if (quizQuestion) { answerQuiz(battleMenuIndex); return; }

  if (battleMenuLayer === 'root') {
    const idx = battleMenuIndex;
    if (idx === 0) { battleMenuLayer = 'attack'; battleMenuIndex = 0; }
    else if (idx === 1) { battleMenuLayer = 'cook'; battleMenuIndex = firstEnabledIndex(getBattleMenuList()); }
    else if (idx === 2) { battleMenuLayer = 'item'; battleMenuIndex = firstEnabledIndex(getBattleMenuList()); }
    else if (idx === 3) { chooseSkill('defend'); }
    else if (idx === 4) { fleeBattle(); }
    return;
  }
  if (battleMenuLayer === 'attack') {
    const ids = ['chop', 'stir', 'steam'];
    if (ids[battleMenuIndex]) chooseSkill(ids[battleMenuIndex]);
    return;
  }
  if (battleMenuLayer === 'cook') {
    if (battleMenuIndex === 0) chooseSkill('serve');
    else if (battleMenuIndex === 1) chooseSkill('quiz');
    return;
  }
  if (battleMenuLayer === 'item') {
    const ids = Object.keys(BENTO);
    if (ids[battleMenuIndex]) useBentoInBattle(ids[battleMenuIndex]);
    return;
  }
}

function handleBattleBack() {
  if (battleState !== 'player_turn') return;
  if (quizQuestion) {
    quizQuestion = null;
    battleMessage = '你收起了问题。';
    battleMenuLayer = 'cook';
    battleMenuIndex = firstEnabledIndex(getBattleMenuList());
    return;
  }
  if (battleMenuLayer === 'root') return;   // 第一层 Esc 不返回（也不弹主菜单）
  battleMenuLayer = 'root';
  battleMenuIndex = 0;
}

function useBentoInBattle(id) {
  const b = BENTO[id];
  if (!b) return;
  if (player.hp >= player.maxHp) {
    battleMessage = '血量已满！';
    return;
  }
  if (!bentoStock[id] || bentoStock[id] <= 0) {
    battleMessage = '没有' + b.name + '了！';
    return;
  }
  bentoStock[id]--;
  player.hp = Math.min(player.maxHp, player.hp + b.heal);
  battleMessage = '你使用了' + b.name + '，回复 ' + b.heal + ' 点血量。';
  battleState = 'resolution';   // 使用便当算一个回合
  battleMenuLayer = 'root';
  battleMenuIndex = 0;
}

function spawnEnemyDamage(text, crit) {
  battleFloaters.push({
    x: CANVAS_WIDTH / 2 + (Math.random() * 40 - 20),
    y: 74,
    text: text,
    crit: !!crit,
    life: 45,
    maxLife: 45
  });
}

// ============ 战斗界面动画与绘制 ============
function updateBattleVisuals() {
  // 打字机：消息变化时判断是“追加”还是“新消息”
  if (battleMessage !== battleTextShownMsg) {
    if (battleTextShownMsg && battleMessage.indexOf(battleTextShownMsg) === 0) {
      // 追加内容，保留已显示字数
    } else {
      battleTextChars = 0;
    }
    battleTextShownMsg = battleMessage;
  }
  battleTypeTimer++;
  if (battleTypeTimer % 2 === 0 && battleTextChars < battleMessage.length) {
    battleTextChars++;
  }

  if (battleEnemyHitFrames > 0) battleEnemyHitFrames--;
  if (battleScreenShakeFrames > 0) battleScreenShakeFrames--;

  // 血条平滑缩减
  battleEnemyHpDisplay += (battleEnemyHp - battleEnemyHpDisplay) * 0.15;
  battlePlayerHpDisplay += (player.hp - battlePlayerHpDisplay) * 0.15;
  if (Math.abs(battleEnemyHp - battleEnemyHpDisplay) < 0.05) battleEnemyHpDisplay = battleEnemyHp;
  if (Math.abs(player.hp - battlePlayerHpDisplay) < 0.05) battlePlayerHpDisplay = player.hp;

  // 飘字上升淡出
  for (let i = battleFloaters.length - 1; i >= 0; i--) {
    const f = battleFloaters[i];
    f.y -= 0.8;
    f.life--;
    if (f.life <= 0) battleFloaters.splice(i, 1);
  }
}

function drawBattle() {
  updateBattleVisuals();

  ctx.save();
  // 我方受击：画面轻微抖动
  if (battleScreenShakeFrames > 0) {
    ctx.translate(Math.round(Math.random() * 6 - 3), Math.round(Math.random() * 4 - 2));
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.88)';
  ctx.fillRect(-8, -8, CANVAS_WIDTH + 16, CANVAS_HEIGHT + 16);

  const enemy = battleEnemy.data;
  const enemyType = currentEnemyType();

  drawBattleEnemy(enemy, enemyType);
  drawBattleFloaters();
  drawBattleTextBox();
  drawBattlePlayerHp();
  drawBattleCommands(enemyType);

  ctx.restore();
}

function drawBattleEnemy(enemy, enemyType) {
  const cx = CANVAS_WIDTH / 2;
  ctx.textAlign = 'center';

  // 名字 / 类型 / Boss 阶段
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  const phaseLabel = battleIsBoss ? ' · 第' + (battleBossPhase + 1) + '阶段' : '';
  ctx.fillText(enemy.name + '（' + enemyTypeName(enemyType) + '）' + phaseLabel, cx, 36);

  // 血条
  const barW = 220, barH = 12;
  drawSmoothHpBar(cx - barW / 2, 46, barW, barH, battleEnemyHpDisplay, enemy.hp, '#e74c3c');
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('HP ' + battleEnemyHp + '/' + enemy.hp, cx, 74);

  // 敌人本体：图片（受击时左右抖动）
  const size = Math.max(48, enemy.size * 1.6);
  let shakeX = 0;
  if (battleEnemyHitFrames > 0) {
    shakeX = Math.round(Math.sin(battleEnemyHitFrames * 0.7) * 7);
  }
  const ex = cx - size / 2 + shakeX;
  const ey = 92;
  // 敌人图片（加载失败退回原色块）
  drawSprite(enemy.sprite, ex, ey, size, size, enemy.color);

  // 受击闪烁：白色叠加
  if (battleEnemyHitFrames > 0 && Math.floor(battleEnemyHitFrames / 2) % 2 === 0) {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ex, ey, size, size);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'start';
}

function drawBattleFloaters() {
  ctx.textAlign = 'center';
  for (const f of battleFloaters) {
    const alpha = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = alpha;
    if (f.crit) {
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#ffd700';
      ctx.fillText('暴击', f.x, f.y - 16);
    }
    ctx.font = (f.crit ? 'bold 22px' : 'bold 18px') + ' "Microsoft YaHei", sans-serif';
    ctx.fillStyle = f.crit ? '#ffd700' : '#ffffff';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'start';
}

function drawBattleTextBox() {
  const box = { x: 32, y: 205, w: CANVAS_WIDTH - 64, h: 116 };
  ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // 白色像素边框
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x + 1, box.y + 1, box.w - 2, box.h - 2);

  ctx.textAlign = 'start';
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  const shown = battleMessage.slice(0, battleTextChars);
  const lines = wrapText(shown || ' ', box.w - 32);
  let ty = box.y + 22;
  for (const line of lines) {
    if (ty > box.y + box.h - 14) break;
    ctx.fillText(line, box.x + 16, ty);
    ty += 24;
  }

  // 右下角提示
  let hint = '';
  if (battleState === 'resolution' || battleState === 'enemy_turn') {
    hint = (battleTextChars < battleMessage.length) ? '按 Enter 显示完整' : '按 Enter 继续';
  } else if (battleState === 'victory' || battleState === 'defeat') {
    hint = (battleTextChars < battleMessage.length) ? '按 Enter 显示完整' : '按 Enter 结束';
  }
  if (hint) {
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fillText(hint, box.x + box.w - 16 - ctx.measureText(hint).width, box.y + box.h - 10);
  }
}

function drawBattlePlayerHp() {
  const x = 32, y = 330;
  ctx.textAlign = 'start';
  ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('小莱', x, y + 12);
  const barX = x + 48, barW = 180, barH = 14;
  drawSmoothHpBar(barX, y, barW, barH, battlePlayerHpDisplay, player.maxHp, '#e74c3c');
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ff9999';
  ctx.fillText('HP ' + player.hp + '/' + player.maxHp, barX + barW + 8, y + 12);
}

function drawSmoothHpBar(x, y, w, h, hpDisplay, maxHp, fillColor) {
  const ratio = Math.max(0, Math.min(1, hpDisplay / maxHp));
  ctx.fillStyle = '#3a3a4a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x, y, Math.round(w * ratio), h);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawBattleCommands(enemyType) {
  const list = getBattleMenuList();
  const area = { x: 32, y: 360, w: CANVAS_WIDTH - 64, h: 104 };
  const cols = list.cols;
  const rows = list.rows;
  const gap = 10;
  const padX = 16;
  const btnH = 42;
  const btnW = Math.floor((area.w - padX * 2 - gap * (cols - 1)) / cols);
  const gridH = rows * btnH + (rows - 1) * gap;
  const startY = area.y + Math.floor((area.h - gridH) / 2);

  // 子层提示
  if (battleMenuLayer === 'attack') {
    ctx.textAlign = 'center';
    ctx.font = '13px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.fillText('敌人类型：' + enemyTypeName(enemyType) + '（★ 表示克制）', CANVAS_WIDTH / 2, area.y - 10);
    ctx.textAlign = 'start';
  } else if (battleMenuLayer === 'cook' || battleMenuLayer === 'item' || quizQuestion) {
    ctx.textAlign = 'center';
    ctx.font = '12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText('Enter 确认 · Esc 返回', CANVAS_WIDTH / 2, area.y - 10);
    ctx.textAlign = 'start';
  }

  for (let i = 0; i < list.items.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const bx = area.x + padX + col * (btnW + gap);
    const by = startY + row * (btnH + gap);
    drawBattleButton(bx, by, btnW, btnH, i, list.items[i]);
  }
}

function drawBattleButton(x, y, w, h, index, item) {
  const selected = (index === battleMenuIndex) && !item.disabled;
  ctx.fillStyle = selected ? '#3a3a5a' : '#22223a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? '#ffd700' : '#555577';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  ctx.textAlign = 'start';
  ctx.font = '15px "Microsoft YaHei", sans-serif';
  const labelY = y + 28;
  if (selected) {
    ctx.fillStyle = '#ff4444';
    ctx.fillText('▶', x + 10, labelY);
    ctx.fillStyle = item.disabled ? '#666666' : '#ffd700';
    ctx.fillText(item.label, x + 30, labelY);
  } else {
    ctx.fillStyle = item.disabled ? '#666666' : '#ffffff';
    ctx.fillText(item.label, x + 12, labelY);
  }
}

// 绘制 Boss 剧情提示
function drawBossIntro() {
  if (bossIntroStage !== 'hint') return;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('食谱被抢走了！', CANVAS_WIDTH / 2, 200);
  ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillText('馋嘴怪 出现了……', CANVAS_WIDTH / 2, 250);
  ctx.textAlign = 'start';
}

// 选择结局
function chooseEnding(endId) {
  ending = endId;
  endingPage = 0;
  endingPhase = 'pages';
}

// 结束结局流程
function finishEnding() {
  endingPhase = 'none';
  bossDefeated = true;
  saveGame('通关结局');
  gotoTitle();   // 结局后回到标题界面，不再回到游戏里
}

// 绘制结局
function drawEnding() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';

  if (endingPhase === 'choice') {
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillText('馋嘴怪说：', CANVAS_WIDTH / 2, 120);
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillText('“我只是……太孤单了，想尝尝团圆的味道。”', CANVAS_WIDTH / 2, 170);
    ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
    ctx.fillText('你的选择：', CANVAS_WIDTH / 2, 230);
    ctx.font = '16px "Microsoft YaHei", sans-serif';
    ctx.fillText('1. 一起吃团圆饭（结局：团圆）', CANVAS_WIDTH / 2, 280);
    ctx.fillText('2. 让它离开（结局：守护）', CANVAS_WIDTH / 2, 320);
  } else if (endingPhase === 'pages') {
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    ctx.fillText('结局 · ' + ENDINGS[ending].name, CANVAS_WIDTH / 2, 80);
    ctx.font = '17px "Microsoft YaHei", sans-serif';
    const lines = wrapText(ENDINGS[ending].pages[endingPage], CANVAS_WIDTH - 160);
    let y = 160;
    for (const line of lines) {
      ctx.fillText(line, CANVAS_WIDTH / 2, y);
      y += 30;
    }
    if (endingPage >= 2) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
      ctx.fillText('感谢游玩', CANVAS_WIDTH / 2, 360);
      ctx.fillStyle = '#aaaaaa';
      ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.fillText('按 Enter 返回', CANVAS_WIDTH / 2, 400);
    } else {
      ctx.fillStyle = '#aaaaaa';
      ctx.font = '14px "Microsoft YaHei", sans-serif';
      ctx.fillText('按 E 翻页', CANVAS_WIDTH / 2, 400);
    }
  }
  ctx.textAlign = 'start';
}

// 结局按键
window.addEventListener('keydown', (e) => {
  if (endingPhase === 'none') return;
  if (e.repeat) return;
  if (endingPhase === 'choice') {
    if (e.key === '1') { e.preventDefault(); chooseEnding('reunion'); }
    else if (e.key === '2') { e.preventDefault(); chooseEnding('guard'); }
  } else if (endingPhase === 'pages') {
    if (e.key === 'e' || e.key === 'E') {
      if (endingPage < 2) endingPage++;
    } else if (e.key === 'Enter') {
      if (endingPage >= 2) finishEnding();
    }
  }
});

