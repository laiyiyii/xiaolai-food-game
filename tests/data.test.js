'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createGame } = require('./harness');

const ROOT = path.join(__dirname, '..');

function findNpc(npcs, id) {
  for (const s in npcs) for (const n of npcs[s]) if (n.id === id) return n;
  return null;
}
function findNpcScene(npcs, id) {
  for (const s in npcs) for (const n of npcs[s]) if (n.id === id) return s;
  return null;
}
function collectActions(startId, dialogues) {
  const actions = new Set();
  const seen = new Set();
  const stack = [dialogues[startId]];
  while (stack.length) {
    const n = stack.pop();
    if (!n || seen.has(n.id)) continue;
    seen.add(n.id);
    if (n.action) actions.add(n.action);
    if (n.next) stack.push(dialogues[n.next]);
    if (n.options) for (const o of n.options) stack.push(dialogues[o.next]);
  }
  return actions;
}
function exitRect(side, W, H, EH, TH) {
  const top = (H - EH) / 2, left = (W - EH) / 2;
  if (side === 'right') return { x: W - TH, y: top, w: TH, h: EH };
  if (side === 'left') return { x: 0, y: top, w: TH, h: EH };
  if (side === 'top') return { x: left, y: 0, w: EH, h: TH };
  return { x: left, y: H - TH, w: EH, h: TH };
}
function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

test('图片：NPC/精怪/Boss/对象/菜品/食材引用的图片都登记且文件存在', () => {
  const g = createGame();
  const manifest = g.run('ASSETS_MANIFEST');
  const assetsRoot = g.run('ASSETS_ROOT');
  const refs = [];
  const add = (id, key) => refs.push({ id, key });
  const npcs = g.run('NPCS');
  for (const s in npcs) for (const n of npcs[s]) add('NPC:' + n.id, n.sprite);
  for (const e of g.run('ENEMIES')) add('精怪:' + e.id, e.sprite);
  const boss = g.run('BOSS');
  add('Boss:' + boss.id, boss.sprite);
  const objects = g.run('OBJECTS');
  for (const s in objects) for (const o of objects[s]) add('对象:' + s + '/' + o.id, o.img);
  for (const id in g.run('DISHES')) add('菜品:' + id, g.run('DISHES')[id].icon);
  for (const id in g.run('INGREDIENT_INFO')) add('食材:' + id, g.run('INGREDIENT_INFO')[id].icon);

  const problems = [];
  const checked = new Map();
  for (const { id, key } of refs) {
    const parts = key.split('/');
    const folder = parts[0], file = parts[1];
    if (!manifest[folder] || !manifest[folder].includes(file)) {
      problems.push(id + ' 图片未登记: ' + key);
      continue;
    }
    if (checked.has(key)) continue;
    checked.set(key, id);
    const p = path.join(ROOT, assetsRoot, folder, file + '.png');
    if (!fs.existsSync(p)) problems.push(id + ' 图片文件不存在: ' + key + '.png');
  }
  assert.deepStrictEqual(problems, [], '图片问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('食材：菜品食材存在、详情齐全、每种都有获取来源', () => {
  const g = createGame();
  const ingredients = g.run('INGREDIENTS');
  const info = g.run('INGREDIENT_INFO');
  const enemies = g.run('ENEMIES');
  const quests = g.run('QUESTS');
  const dishes = g.run('DISHES');
  const problems = [];
  for (const id in dishes) for (const ing of dishes[id].ingredients) if (!ingredients[ing]) problems.push('菜品:' + id + ' 引用了不存在的食材: ' + ing);
  for (const id in ingredients) if (!info[id]) problems.push('食材:' + id + ' 缺少 INGREDIENT_INFO 条目');
  const sources = new Set();
  for (const e of enemies) sources.add(e.ingredient);
  for (const id in quests) for (const ing of quests[id].reward) sources.add(ing);
  for (const id in ingredients) if (!sources.has(id)) problems.push('食材:' + id + ' 没有获取来源');
  assert.deepStrictEqual(problems, [], '食材问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('菜品：步骤≥3且不重复；必做3道菜食材可获取', () => {
  const g = createGame();
  const dishes = g.run('DISHES');
  const enemies = g.run('ENEMIES');
  const quests = g.run('QUESTS');
  const sources = new Set();
  for (const e of enemies) sources.add(e.ingredient);
  for (const id in quests) for (const ing of quests[id].reward) sources.add(ing);
  const problems = [];
  for (const id in dishes) {
    const steps = dishes[id].steps;
    if (!Array.isArray(steps) || steps.length < 3) { problems.push('菜品:' + id + ' 步骤少于3步'); continue; }
    if (new Set(steps).size !== steps.length) problems.push('菜品:' + id + ' 步骤有重复: ' + steps.join(','));
  }
  for (const id of ['jiaozi', 'tofu', 'tangyuan']) {
    if (!dishes[id]) { problems.push('必做菜不存在: ' + id); continue; }
    for (const ing of dishes[id].ingredients) if (!sources.has(ing)) problems.push('必做菜:' + id + ' 食材无法获取: ' + ing);
  }
  assert.deepStrictEqual(problems, [], '菜品问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('场景出口：双向一致且目标存在', () => {
  const g = createGame();
  const scenes = g.run('SCENES');
  const opp = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };
  const problems = [];
  for (const id in scenes) {
    for (const side in (scenes[id].exits || {})) {
      const t = scenes[id].exits[side];
      if (!scenes[t]) { problems.push('场景:' + id + ' ' + side + ' 出口指向不存在的场景: ' + t); continue; }
      const back = scenes[t].exits && scenes[t].exits[opp[side]];
      if (back !== id) problems.push('场景:' + id + ' ' + side + '→' + t + ' 但 ' + t + ' 的 ' + opp[side] + ' 出口是 ' + (back || '(无)'));
    }
  }
  assert.deepStrictEqual(problems, [], '出口问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});
test('对象摆放：坐标合法、阻挡物不压出口、任务目标不被挡', () => {
  const g = createGame();
  const objects = g.run('OBJECTS');
  const scenes = g.run('SCENES');
  const quests = g.run('QUESTS');
  const W = g.run('CANVAS_WIDTH'), H = g.run('CANVAS_HEIGHT');
  const EH = g.run('EXIT_HEIGHT'), TH = g.run('EXIT_THICKNESS');
  const problems = [];
  for (const s in objects) for (const o of objects[s]) {
    const w = o.w || 1, h = o.h || 1;
    if (o.x < 0 || o.y < 0 || o.x + w > 20 || o.y + h > 15) problems.push('对象:' + s + '/' + o.id + ' 坐标越界 (' + o.x + ',' + o.y + ',' + w + 'x' + h + ')');
  }
  for (const s in scenes) {
    for (const side in (scenes[s].exits || {})) {
      const er = exitRect(side, W, H, EH, TH);
      for (const o of (objects[s] || [])) {
        if (!o.blocking) continue;
        const w = o.w || 1, h = o.h || 1;
        if (overlap(er, { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('对象:' + s + '/' + o.id + ' 阻挡物压住 ' + side + ' 出口');
      }
    }
  }
  for (const id in quests) {
    const q = quests[id];
    if (q.type !== 'help') continue;
    for (let i = 0; i < q.targets.length; i++) {
      const t = q.targets[i];
      const tr = { x: t.x, y: t.y, w: t.size, h: t.size };
      for (const o of (objects[t.scene] || [])) {
        if (!o.blocking) continue;
        const w = o.w || 1, h = o.h || 1;
        if (overlap(tr, { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('任务:' + id + ' 第' + (i + 1) + '个目标(' + t.x + ',' + t.y + ') 被 ' + t.scene + '/' + o.id + ' 挡住');
      }
    }
  }
  assert.deepStrictEqual(problems, [], '对象摆放问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('任务：奖励食材存在、对话链完整、灯谜/QUIZ 答案合法', () => {
  const g = createGame();
  const quests = g.run('QUESTS');
  const ingredients = g.run('INGREDIENTS');
  const dialogues = g.run('DIALOGUES');
  const quiz = g.run('QUIZ');
  const problems = [];
  for (const id in quests) for (const ing of quests[id].reward) if (!ingredients[ing]) problems.push('任务:' + id + ' 奖励食材不存在: ' + ing);
  for (const id in dialogues) {
    const n = dialogues[id];
    if (n.next && !dialogues[n.next]) problems.push('对话节点:' + id + ' next 指向不存在: ' + n.next);
    if (n.options) for (const o of n.options) if (o.next && !dialogues[o.next]) problems.push('对话节点:' + id + ' 选项 next 指向不存在: ' + o.next);
  }
  for (const id in quests) {
    const q = quests[id];
    if (q.type === 'riddle') q.riddles.forEach((r, i) => { if (r.answer < 0 || r.answer >= r.options.length) problems.push('任务:' + id + ' 第' + (i + 1) + '个灯谜答案越界: ' + r.answer); });
  }
  quiz.forEach((q, i) => { if (q.answer < 0 || q.answer >= q.options.length) problems.push('QUIZ 第' + (i + 1) + '题答案越界: ' + q.answer); });
  assert.deepStrictEqual(problems, [], '任务问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('通关可达性：22 种食材、8 道菜、Boss 战可达', () => {
  const g = createGame();
  const scenes = g.run('SCENES');
  const npcs = g.run('NPCS');
  const enemies = g.run('ENEMIES');
  const quests = g.run('QUESTS');
  const dishes = g.run('DISHES');
  const ingredients = g.run('INGREDIENTS');
  const dialogues = g.run('DIALOGUES');
  const problems = [];

  const grandma = findNpc(npcs, 'grandma');
  if (!grandma) problems.push('厨房缺少外婆');
  else if (!collectActions('start', dialogues).has('acceptQuest')) problems.push('外婆 start 对话链缺少 acceptQuest');

  const reachable = new Set(['kitchen']);
  const queue = ['kitchen'];
  while (queue.length) {
    const s = queue.shift();
    for (const side in (scenes[s].exits || {})) {
      const t = scenes[s].exits[side];
      if (!reachable.has(t)) { reachable.add(t); queue.push(t); }
    }
  }
  for (const id in scenes) if (!reachable.has(id) && id !== 'gallery') problems.push('场景不可达: ' + id);

  const sources = {};
  for (const e of enemies) sources[e.ingredient] = sources[e.ingredient] || '精怪:' + e.id;
  for (const id in quests) for (const ing of quests[id].reward) sources[ing] = sources[ing] || '任务:' + id;
  for (const id in ingredients) if (!sources[id]) problems.push('食材:' + id + ' 无获取来源');

  for (const e of enemies) {
    const sc = findNpcScene(npcs, e.unlockBy);
    if (!sc) { problems.push('精怪:' + e.id + ' unlockBy 不存在: ' + e.unlockBy); continue; }
    if (!reachable.has(sc)) { problems.push('精怪:' + e.id + ' 解锁 NPC ' + e.unlockBy + ' 场景不可达: ' + sc); continue; }
    const n = findNpc(npcs, e.unlockBy);
    if (!collectActions(n.dialogue, dialogues).has('unlockNpc')) problems.push('精怪:' + e.id + ' 解锁 NPC ' + e.unlockBy + ' 对话无 unlockNpc');
  }

  for (const id in quests) {
    const sc = findNpcScene(npcs, quests[id].npc);
    if (!sc) { problems.push('任务:' + id + ' NPC 不存在: ' + quests[id].npc); continue; }
    if (!reachable.has(sc)) problems.push('任务:' + id + ' NPC ' + quests[id].npc + ' 场景不可达: ' + sc);
  }

  for (const id in dishes) for (const ing of dishes[id].ingredients) if (!sources[ing]) problems.push('菜品:' + id + ' 食材无来源: ' + ing);

  if (!reachable.has('table')) problems.push('Boss 场景 table 不可达');
  for (const id of ['jiaozi', 'tofu', 'tangyuan']) if (!dishes[id]) problems.push('Boss 前置菜不存在: ' + id);

  assert.deepStrictEqual(problems, [], '可达性问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('彩蛋 NPC：全部朝向图已登记且文件存在', () => {
  const g = createGame();
  const manifest = g.run('ASSETS_MANIFEST');
  const assetsRoot = g.run('ASSETS_ROOT');
  const problems = [];
  for (const n of ['weiaola', 'ailin', 'dahaiyuan']) {
    for (const d of ['down', 'up', 'left', 'right']) {
      const file = n + '_' + d;
      if (!manifest.characters || !manifest.characters.includes(file)) {
        problems.push('未登记: ' + file);
        continue;
      }
      if (!fs.existsSync(path.join(ROOT, assetsRoot, 'characters', file + '.png'))) {
        problems.push('文件不存在: ' + file + '.png');
      }
    }
  }
  assert.deepStrictEqual(problems, [], '彩蛋图片问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('通关房间：gallery 场景、5 位讲解员数据与摆放合法', () => {
  const g = createGame();
  const scenes = g.run('SCENES');
  const npcs = g.run('NPCS');
  const objects = g.run('OBJECTS');
  const maps = g.run('SCENE_MAPS');
  const dialogues = g.run('DIALOGUES');
  const W = g.run('CANVAS_WIDTH'), H = g.run('CANVAS_HEIGHT');
  const EH = g.run('EXIT_HEIGHT'), TH = g.run('EXIT_THICKNESS');
  const problems = [];

  if (!scenes.gallery) problems.push('缺少 gallery 场景');
  if (!maps.gallery) problems.push('缺少 gallery 瓦片地图');
  if (!maps.gallery || !Array.isArray(maps.gallery.map) || maps.gallery.map.length !== 15) problems.push('gallery 地图不是 15 行');

  const expected = [
    ['xiaoshe', 'gallery_she_1'],
    ['xiaojin', 'gallery_jin_1'],
    ['xiaodang', 'gallery_dang_1'],
    ['xiaoce', 'gallery_ce_1'],
    ['zhizuoren', 'gallery_maker_1']
  ];
  const gnpcs = npcs.gallery || [];
  for (const [id, startId] of expected) {
    const n = gnpcs.find((x) => x.id === id);
    if (!n) { problems.push('缺少讲解员: ' + id); continue; }
    if (n.dialogue !== startId) problems.push('讲解员:' + id + ' 起始对话应为 ' + startId + ' 实际 ' + n.dialogue);
    let node = dialogues[n.dialogue], count = 0;
    const seen = new Set();
    while (node && !seen.has(node.id)) {
      seen.add(node.id);
      count++;
      node = node.next ? dialogues[node.next] : null;
    }
    if (count < 4) problems.push('讲解员:' + id + ' 对话少于 4 句: ' + count);
  }

  const rects = gnpcs.map((n) => ({ id: n.id, x: n.x, y: n.y, w: n.size, h: n.size }));
  const exitR = { x: (W - EH) / 2, y: H - TH, w: EH, h: TH };
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      if (overlap(rects[i], rects[j])) problems.push('讲解员重叠: ' + rects[i].id + ' & ' + rects[j].id);
      if (Math.abs(rects[i].x - rects[j].x) < 96 && Math.abs(rects[i].y - rects[j].y) < 96) problems.push('讲解员间隔不足 2 瓦片: ' + rects[i].id + ' & ' + rects[j].id);
    }
    for (const o of (objects.gallery || [])) {
      if (!o.blocking) continue;
      const w = o.w || 1, h = o.h || 1;
      if (overlap(rects[i], { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('讲解员:' + rects[i].id + ' 与阻挡物重叠: ' + o.id);
    }
    if (overlap(rects[i], exitR)) problems.push('讲解员:' + rects[i].id + ' 压住出口');
  }

  // 中间 5×3 空地（cols 8-12, rows 6-8）只放展板，不放其它物件/讲解员
  const mid = { x: 8 * 32, y: 6 * 32, w: 5 * 32, h: 3 * 32 };
  for (const o of (objects.gallery || [])) {
    const w = o.w || 1, h = o.h || 1;
    if (overlap(mid, { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('对象压住中间空地: ' + o.id);
  }
  for (const n of rects) if (overlap(mid, n)) problems.push('讲解员压住中间空地: ' + n.id);

  // 展板：3 块，位于中间空地，不与讲解员/阻挡物/出口重叠
  const exhibits = g.run('EXHIBITS');
  if (!Array.isArray(exhibits) || exhibits.length !== 3) problems.push('EXHIBITS 应为 3 块展板');
  for (const ex of (exhibits || [])) {
    if (ex.size !== 32) problems.push('展板:' + ex.id + ' 尺寸不是 32');
    const r = { x: ex.x, y: ex.y, w: ex.size, h: ex.size };
    if (ex.x < mid.x || ex.y < mid.y || ex.x + ex.size > mid.x + mid.w || ex.y + ex.size > mid.y + mid.h) problems.push('展板:' + ex.id + ' 不在中间空地');
    for (const n of rects) if (overlap(r, n)) problems.push('展板:' + ex.id + ' 与讲解员重叠: ' + n.id);
    for (const o of (objects.gallery || [])) {
      if (!o.blocking) continue;
      const w = o.w || 1, h = o.h || 1;
      if (overlap(r, { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('展板:' + ex.id + ' 与阻挡物重叠: ' + o.id);
    }
    if (overlap(r, exitR)) problems.push('展板:' + ex.id + ' 压住出口');
  }

  assert.deepStrictEqual(problems, [], '通关房间问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

test('彩蛋 NPC：位置不与阻挡物、出口、其他 NPC 重叠', () => {
  const g = createGame();
  const npcs = g.run('NPCS');
  const objects = g.run('OBJECTS');
  const scenes = g.run('SCENES');
  const W = g.run('CANVAS_WIDTH'), H = g.run('CANVAS_HEIGHT');
  const EH = g.run('EXIT_HEIGHT'), TH = g.run('EXIT_THICKNESS');
  const cameoIds = ['weiaola', 'ailin', 'dahaiyuan'];
  const problems = [];
  const all = [];
  for (const s in npcs) for (const n of npcs[s]) all.push({ id: n.id, scene: s, x: n.x, y: n.y, size: n.size });
  const cameos = all.filter((n) => cameoIds.includes(n.id));
  for (const c of cameos) {
    const cr = { x: c.x, y: c.y, w: c.size, h: c.size };
    for (const o of all) {
      if (o.id === c.id) continue;
      if (overlap(cr, { x: o.x, y: o.y, w: o.size, h: o.size })) problems.push('彩蛋:' + c.id + ' 与其他 NPC 重叠: ' + o.id);
    }
    for (const o of (objects[c.scene] || [])) {
      if (!o.blocking) continue;
      const w = o.w || 1, h = o.h || 1;
      if (overlap(cr, { x: o.x * 32, y: o.y * 32, w: w * 32, h: h * 32 })) problems.push('彩蛋:' + c.id + ' 与阻挡物重叠: ' + o.id);
    }
    for (const side in (scenes[c.scene].exits || {})) {
      if (overlap(cr, exitRect(side, W, H, EH, TH))) problems.push('彩蛋:' + c.id + ' 与 ' + side + ' 出口重叠');
    }
  }
  assert.deepStrictEqual(problems, [], '彩蛋位置问题 ' + problems.length + ' 处:\n' + problems.join('\n'));
});

