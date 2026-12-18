// ============ 食材精怪（敌人）状态机 ============
const ENEMY_SPEED = 1.5;   // 精怪移动速度（比玩家慢）
const MAX_ACTIVE = 4;      // 同屏最多 4 只
const PATH_RECALC_FRAMES = 30;   // 追击/返回路径每 0.5 秒（约 30 帧）重算一次

let enemies = [];   // 当前活跃的精怪（含状态）

// 同步精怪池：移除已收集的，补充到 4 只（只补已解锁且未收集的）
function syncEnemies() {
  enemies = enemies.filter((a) => !collectedIngredients.has(a.data.ingredient));
  for (const e of ENEMIES) {
    if (enemies.length >= MAX_ACTIVE) break;
    if (!unlockedNpcs.has(e.unlockBy)) continue;
    if (collectedIngredients.has(e.ingredient)) continue;
    if (enemies.some((a) => a.data.id === e.id)) continue;
    enemies.push({
      data: e,
      x: e.x, y: e.y,
      spawnX: e.x, spawnY: e.y,
      state: 'patrol',
      dirX: 0, dirY: 0,
      timer: 0,
      path: null, pathIndex: 0, pathTimer: 0
    });
  }
}

// 每帧更新精怪（仅田野场景）
function updateEnemies() {
  if (currentScene !== 'field') return;
  syncEnemies();
  for (const a of enemies) updateEnemy(a);
}

function updateEnemy(a) {
  const dx = player.x - a.x;
  const dy = player.y - a.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // 状态切换：近距离追逐、远距离返回、中间巡逻
  if (dist < 140) a.state = 'chase';
  else if (dist > 260) a.state = 'return';
  else if (a.state === 'chase' || a.state === 'return') a.state = 'patrol';

  if (a.state === 'chase') {
    followPath(a, player.x, player.y);   // 追击：沿 A* 路径绕开障碍
  } else if (a.state === 'return') {
    followPath(a, a.spawnX, a.spawnY);   // 返回：沿 A* 路径回出生点
  } else {
    patrol(a);
  }
}

function patrol(a) {
  a.timer--;
  if (a.timer <= 0) {
    a.timer = 60 + Math.floor(Math.random() * 120);
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    const d = dirs[Math.floor(Math.random() * dirs.length)];
    a.dirX = d[0];
    a.dirY = d[1];
  }
  stepEnemy(a, a.dirX, a.dirY);
}

function stepEnemy(a, dirX, dirY) {
  const nx = a.x + dirX * ENEMY_SPEED;
  const ny = a.y + dirY * ENEMY_SPEED;
  if (isWalkable(nx, ny, a.data.size, a.data.size)) {
    a.x = nx;
    a.y = ny;
  } else {
    a.dirX = 0;
    a.dirY = 0;
    a.timer = 0;   // 撞到障碍，下次换方向
  }
}

// 沿 A* 路径走向目标；无路径时原地等待
function followPath(a, goalX, goalY) {
  a.pathTimer--;
  if (a.pathTimer <= 0) {
    a.pathTimer = PATH_RECALC_FRAMES;
    a.path = findPath(a.x, a.y, goalX, goalY);
    a.pathIndex = 0;
  }
  if (!a.path || a.pathIndex >= a.path.length) return;   // 无路径：原地等待

  const next = a.path[a.pathIndex];
  const targetX = next.x * TILE + (TILE - a.data.size) / 2;
  const targetY = next.y * TILE + (TILE - a.data.size) / 2;
  const mx = targetX - a.x;
  const my = targetY - a.y;
  const d = Math.sqrt(mx * mx + my * my);
  if (d <= ENEMY_SPEED) {
    a.x = targetX;
    a.y = targetY;
    a.pathIndex++;
  } else {
    a.x += (mx / d) * ENEMY_SPEED;
    a.y += (my / d) * ENEMY_SPEED;
  }
}

// 食材掉落改为战斗胜利后获得（见 js/battle.js）

function drawEnemyEntity(a) {
  drawSprite(a.data.sprite, a.x, a.y, a.data.size, a.data.size, a.data.color);
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  const w = ctx.measureText(a.data.name).width;
  ctx.fillText(a.data.name, a.x + a.data.size / 2 - w / 2, a.y - 4);
}

function drawEnemies() {
  if (currentScene !== 'field') return;
  for (const a of enemies) drawEnemyEntity(a);
}

