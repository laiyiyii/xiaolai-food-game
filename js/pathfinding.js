// ============ 寻路（四方向 A*，曼哈顿启发函数） ============
const TILE = 32;

let showDebug = false;   // F2 切换网格/路径调试显示

// 判断某张地图上 (tx,ty) 是否可走（map 为字符串数组，'.' 为可走空地）
function isMapWalkable(map, tx, ty) {
  if (tx < 0 || ty < 0 || ty >= map.length || tx >= map[ty].length) return false;
  return map[ty][tx] === '.';
}

// 某个瓦片是否可走（田野地图，保留给调试与旧调用）
function isTileWalkable(tx, ty) {
  return isMapWalkable(FIELD_MAP, tx, ty);
}

// 曼哈顿距离
function manhattan(a, b) {
  return Math.abs(a.tx - b.tx) + Math.abs(a.ty - b.ty);
}

// 四方向 A* 寻路：startX/startY/goalX/goalY 为像素坐标；map 可选，默认田野地图 FIELD_MAP
// 返回瓦片路径数组（含起点），无路径返回 null
function findPath(startX, startY, goalX, goalY, map) {
  const m = map || FIELD_MAP;
  const start = { tx: Math.floor(startX / TILE), ty: Math.floor(startY / TILE) };
  const goal = { tx: Math.floor(goalX / TILE), ty: Math.floor(goalY / TILE) };
  if (!isMapWalkable(m, start.tx, start.ty) || !isMapWalkable(m, goal.tx, goal.ty)) return null;
  if (start.tx === goal.tx && start.ty === goal.ty) return [{ x: start.tx, y: start.ty }];

  const key = (tx, ty) => tx + ',' + ty;
  const goalKey = key(goal.tx, goal.ty);
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];   // 上下左右四方向

  const open = [{ tx: start.tx, ty: start.ty, f: manhattan(start, goal) }];
  const g = new Map([[key(start.tx, start.ty), 0]]);
  const cameFrom = new Map();

  while (open.length > 0) {
    // 取出 f 值最小的节点（小地图用线性扫描即可）
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bi].f) bi = i;
    const cur = open.splice(bi, 1)[0];
    const ck = key(cur.tx, cur.ty);

    if (ck === goalKey) {
      const path = [];
      let k = ck;
      while (k) {
        const [tx, ty] = k.split(',').map(Number);
        path.unshift({ x: tx, y: ty });
        k = cameFrom.get(k);
      }
      return path;
    }

    for (const [dx, dy] of dirs) {
      const nx = cur.tx + dx, ny = cur.ty + dy;
      if (!isMapWalkable(m, nx, ny)) continue;
      const nk = key(nx, ny);
      const tg = g.get(ck) + 1;
      if (!g.has(nk) || tg < g.get(nk)) {
        g.set(nk, tg);
        cameFrom.set(nk, ck);
        open.push({ tx: nx, ty: ny, f: tg + manhattan({ tx: nx, ty: ny }, goal) });
      }
    }
  }
  return null;   // 无路径
}

// F2 切换调试显示
window.addEventListener('keydown', (e) => {
  if (e.key === 'F2') {
    e.preventDefault();
    showDebug = !showDebug;
  }
});

// 绘制网格和路径（调试用）
function drawDebug() {
  if (!showDebug || currentScene !== 'field') return;
  // 网格线
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.lineWidth = 1;
  for (let tx = 0; tx <= 20; tx++) {
    ctx.beginPath();
    ctx.moveTo(tx * TILE, 0);
    ctx.lineTo(tx * TILE, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let ty = 0; ty <= 15; ty++) {
    ctx.beginPath();
    ctx.moveTo(0, ty * TILE);
    ctx.lineTo(CANVAS_WIDTH, ty * TILE);
    ctx.stroke();
  }
  // 精怪路径
  ctx.fillStyle = 'rgba(255, 0, 0, 0.35)';
  for (const a of enemies) {
    if (!a.path) continue;
    for (let i = 0; i < a.path.length; i++) {
      const p = a.path[i];
      ctx.fillRect(p.x * TILE + 2, p.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
}
