// ============ 玩家 ============
// 玩家初始位置：画布正中间
// 注意：这里的 x、y 表示方块左上角的坐标
const player = {
  x: (CANVAS_WIDTH - PLAYER_SIZE) / 2,
  y: (CANVAS_HEIGHT - PLAYER_SIZE) / 2,
  size: PLAYER_SIZE,
  color: '#e74c3c',  // 红色
  hp: 100,           // 当前生命值（后面战斗会用）
  maxHp: 100,        // 最大生命值
  facing: 'down'     // 当前朝向：up / down / left / right
};

// ============ 工具函数 ============
// 矩形碰撞检测（AABB），用于玩家和 NPC
function rectCollide(x1, y1, w1, h1, x2, y2, w2, h2) {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

// 找到当前场景中靠近玩家的 NPC（碰撞框四周放大 24 像素），没有则返回 null
function getNearbyNpc() {
  const M = 24;
  for (const npc of getNpcs()) {
    if (rectCollide(player.x, player.y, player.size, player.size,
        npc.x - M, npc.y - M, npc.size + M * 2, npc.size + M * 2)) {
      return npc;
    }
  }
  return null;
}

// ============ 更新逻辑 ============
// 依赖：keys（input.js）、getNpcs（data.js）、PLAYER_SPEED / CANVAS_WIDTH / CANVAS_HEIGHT（config.js）、
//       currentDialogue（dialogue.js）
function update() {
  // 对话期间玩家不能移动
  if (currentDialogue !== null) return;
  const prevX = player.x;
  const prevY = player.y;
  // 按住 Shift 加速（普通 4，加速 7）
  const speed = keys.Shift ? PLAYER_SPEED_FAST : PLAYER_SPEED;
  // 根据按下的 WASD 更新玩家坐标，并记录朝向
  if (keys.w) { player.y -= speed; player.facing = 'up'; }
  if (keys.s) { player.y += speed; player.facing = 'down'; }
  if (keys.a) { player.x -= speed; player.facing = 'left'; }
  if (keys.d) { player.x += speed; player.facing = 'right'; }

  // NPC 碰撞：撞到当前场景里的任何 NPC 就退回一步
  for (const npc of getNpcs()) {
    if (rectCollide(player.x, player.y, player.size, player.size, npc.x, npc.y, npc.size, npc.size)) {
      player.x = prevX;
      player.y = prevY;
      break;
    }
  }

  // 灶台碰撞：撞到灶台就退回一步
  if (currentScene === STOVE.scene &&
      rectCollide(player.x, player.y, player.size, player.size, STOVE.x, STOVE.y, STOVE.size, STOVE.size)) {
    player.x = prevX;
    player.y = prevY;
  }

  // 休息点碰撞：撞到热汤碗就退回一步
  if (currentScene === REST_POINT.scene &&
      rectCollide(player.x, player.y, player.size, player.size, REST_POINT.x, REST_POINT.y, REST_POINT.size, REST_POINT.size)) {
    player.x = prevX;
    player.y = prevY;
  }

  // 田野障碍碰撞：树木 / 石头 / 水塘
  if (!isWalkable(player.x, player.y, player.size, player.size)) {
    player.x = prevX;
    player.y = prevY;
  }

  // 边界限制：玩家不能超出画布
  if (player.x < 0) player.x = 0;                                            // 左边
  if (player.x > CANVAS_WIDTH - player.size) player.x = CANVAS_WIDTH - player.size;   // 右边
  if (player.y < 0) player.y = 0;                                            // 上边
  if (player.y > CANVAS_HEIGHT - player.size) player.y = CANVAS_HEIGHT - player.size; // 下边

  // 检测出口并切换场景
  checkExits();
}
