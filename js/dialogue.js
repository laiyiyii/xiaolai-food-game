// ============ 对话数据（台词集中在这里，逻辑里不写死） ============
// 节点字段：id / speaker / text；普通节点用 next 指向下一句，
// 选项节点用 options（每项含 text 和 next），action 是可选效果。
const DIALOGUES = {
  start:   { id: 'start', speaker: '外婆', text: '小莱，你可算回来了。', next: 'missing' },
  missing: { id: 'missing', speaker: '外婆', text: '咱家传下来的食谱，缺了三页：饺子、豆腐和汤圆。', next: 'choice' },
  choice:  { id: 'choice', speaker: '小莱', text: '',
    options: [
      { text: '我帮您找回来！', next: 'accept' },
      { text: '这些菜有什么特别的？', next: 'story' }
    ] },
  accept:  { id: 'accept', speaker: '外婆', text: '好孩子。先去集市打听打听吧。', action: 'acceptQuest', next: null },
  story:   { id: 'story', speaker: '外婆', text: '相传饺子和医圣张仲景有关，豆腐和淮南王刘安有关。汤圆呢，讲的是团团圆圆。', next: 'choice' },
  afterQuest: { id: 'afterQuest', speaker: '外婆', text: '集市热闹，路上慢些。', next: null },
  all_dishes: { id: 'all_dishes', speaker: '外婆', text: '小莱，你把咱家传下来的味道都找回来了！这本食谱册送给你，愿这些团圆的味道代代相传。', next: null },
  wangshu: { id: 'wangshu', speaker: '王叔', text: '相传饺子是医圣张仲景发明的。那年冬天，很多人的耳朵都冻伤了，张仲景用面皮包上羊肉和药材，捏成耳朵的样子煮给大家吃，取名“娇耳”。后来就渐渐成了今天的饺子。', action: 'unlockNpc', next: null },
  lishen: { id: 'lishen', speaker: '李婶', text: '相传豆腐是淮南王刘安在炼丹时偶然做出来的。他把豆浆和石膏碰在一起，竟凝成了白白嫩嫩的豆腐，这道美味就这样流传了下来。', action: 'unlockNpc', next: null },
  storyteller: { id: 'storyteller', speaker: '说书爷爷', text: '相传元宵节吃汤圆，图的就是团团圆圆。圆滚滚的汤圆，一家人围坐在一起吃，寓意和和美美、团团圆圆。', action: 'unlockNpc', next: null },
  grandma_table: { id: 'grandma_table', speaker: '外婆', text: '食材都齐了就去灶台做菜吧，灶台就在旁边。', next: null },
  boss_intro: { id: 'boss_intro', speaker: '外婆', text: '糟了，那张写着团圆饭做法的最后一页，被馋嘴怪叼走了！', next: null }
};

let questAccepted = false;   // 是否已接受任务
let currentDialogue = null;  // 当前对话节点，null = 没在对话
let currentNpcId = null;     // 正在对话的 NPC id（用于触发"对话后"的效果）
const unlockedNpcs = new Set();          // 已对话过（解锁食材）的 NPC id
const collectedIngredients = new Set();  // 已拾取的食材 id

// ============ 中文按字符自动换行 ============
// 返回每行不超过 maxWidth 的行数组
function wrapText(text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (line !== '' && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// ============ 对话流程（统一函数处理） ============
function startDialogue(npc) {
  currentNpcId = npc.id;
  // 任务 NPC：按任务状态选台词
  if (npc.quest && QUESTS[npc.quest]) {
    startQuestDialogue(npc);
    return;
  }
  // 彩蛋：集齐 8 道菜后，厨房外婆送食谱册
  if (allDishesDone && npc.id === 'grandma' && DIALOGUES['all_dishes']) {
    currentDialogue = DIALOGUES['all_dishes'];
    showNode();
    return;
  }
  // 接受任务后外婆改用 afterQuest；其他 NPC 用各自 dialogue
  const startId = (npc.dialogueAfterQuest && questAccepted) ? npc.dialogueAfterQuest : npc.dialogue;
  currentDialogue = DIALOGUES[startId];
  showNode();
}

function showNode() {
  if (currentDialogue.action) applyAction(currentDialogue.action);
}

function applyAction(action) {
  let reason = '对话事件';
  if (action === 'acceptQuest') { questAccepted = true; reason = '接受任务'; }
  else if (action === 'unlockNpc') { unlockedNpcs.add(currentNpcId); reason = '对话解锁'; }   // 对话后解锁该 NPC 的食材
  else if (typeof action === 'string' && action.indexOf('questAccept:') === 0) { acceptQuest(action.slice('questAccept:'.length)); reason = '接受任务'; }
  else if (typeof action === 'string' && action.indexOf('questComplete:') === 0) { completeQuest(action.slice('questComplete:'.length)); reason = '完成任务'; }
  saveGame(reason);   // 对话动作后自动保存
}

function advanceDialogue() {
  const node = currentDialogue;
  if (node.options) return;   // 有选项时只能按 1/2，不能按 E 跳过
  if (node.next) {
    currentDialogue = DIALOGUES[node.next];
    showNode();
  } else {
    endDialogue();
  }
}

function chooseOption(index) {
  const node = currentDialogue;
  if (!node || !node.options) return;
  const option = node.options[index];
  if (!option) return;
  currentDialogue = DIALOGUES[option.next];
  showNode();
}

function endDialogue() {
  currentDialogue = null;
  // Boss 剧情：外婆对话结束后进入提示和战斗
  if (bossIntroPending) {
    bossIntroPending = false;
    bossIntroStage = 'hint';
    bossIntroFrames = 90;
  }
  // 任务：若有待开启的灯谜，进入灯谜界面
  startPendingRiddle();
  saveGame('对话结束');   // 对话结束后自动保存
}

function handleInteract() {
  if (currentDialogue !== null) { advanceDialogue(); return; }
  // 任务目标交互（靠近按 E）
  if (interactQuestTarget()) return;
  const npc = getNearbyNpc();
  if (npc) { startDialogue(npc); return; }
  if (getNearbyRestPoint()) { drinkSoup(); return; }
  if (getNearbyStove()) { openCooking(); }
}

// 食材拾取已改为精怪掉落（见 js/enemy.js）

// ============ 绘制函数：NPC / 提示 / 对话框 ============
function drawNpcEntity(npc) {
  drawSprite(npc.sprite, npc.x, npc.y, npc.size, npc.size, npc.color);

  // 任务标记（可接 ！ / 进行中 …）
  const marker = getQuestMarker(npc);
  if (marker) {
    ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.textAlign = 'center';
    ctx.fillText(marker, npc.x + npc.size / 2, npc.y - 26);
    ctx.textAlign = 'start';
  }

  // 头顶显示名字（带半透明背景提升可读性）
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(npc.name).width;
  const nx = npc.x + npc.size / 2 - w / 2;
  const ny = npc.y - 8;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(nx - 4, ny - 13, w + 8, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(npc.name, nx, ny);
}

function drawNPC() {
  for (const npc of getNpcs()) drawNpcEntity(npc);
}

// ---- 休息点（厨房热汤） ----
function getNearbyRestPoint() {
  if (currentScene !== REST_POINT.scene) return null;
  const M = 24;
  if (rectCollide(player.x, player.y, player.size, player.size,
      REST_POINT.x - M, REST_POINT.y - M, REST_POINT.size + M * 2, REST_POINT.size + M * 2)) {
    return REST_POINT;
  }
  return null;
}

function drinkSoup() {
  player.hp = player.maxHp;
  saveGame('喝汤回血');
  showToast('喝下热汤，血量回满！');
}

function drawRestPoint() {
  if (currentScene !== REST_POINT.scene) return;
  const r = REST_POINT;
  // 汤碗
  ctx.fillStyle = r.color;
  ctx.fillRect(r.x, r.y, r.size, r.size);
  // 汤面
  ctx.fillStyle = '#f39c12';
  ctx.fillRect(r.x + 6, r.y + 6, r.size - 12, r.size - 12);
  // 名字
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(r.name).width;
  const nx = r.x + r.size / 2 - w / 2;
  const ny = r.y - 8;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(nx - 4, ny - 13, w + 8, 18);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(r.name, nx, ny);
}

function drawNearbyHint() {
  if (currentDialogue !== null) return;
  // 优先提示对话，其次喝汤，再是做菜
  if (getNearbyNpc()) { drawHint('按 E 对话'); return; }
  if (getNearbyRestPoint()) { drawHint('按 E 喝汤'); return; }
  if (getNearbyStove()) { drawHint('按 E 做菜'); }
}

// 在玩家头顶绘制操作提示
function drawHint(text) {
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(text).width;
  let hx = player.x + player.size / 2 - w / 2;
  let hy = player.y - 12;
  if (hy < 16) hy = player.y + player.size + 16;   // 太靠上就放到玩家下方
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(hx - 6, hy - 14, w + 12, 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, hx, hy);
}

// 食材绘制已移除：改为精怪（见 js/enemy.js）

function drawDialogue() {
  const box = DIALOG_BOX;
  const node = currentDialogue;

  // 半透明黑底 + 白色边框
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.fillRect(box.x, box.y, box.width, box.height);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(box.x, box.y, box.width, box.height);

  const textX = box.x + box.padding;
  const maxWidth = box.width - box.padding * 2;
  let baseline = box.y + box.padding;

  // 说话人名字（金色）
  ctx.font = 'bold 18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffd700';
  ctx.fillText(node.speaker, textX, baseline + 18);
  baseline += 30;

  // 正文（白色，按字符自动换行，保证不超出对话框）
  ctx.font = '16px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  if (node.text) {
    for (const line of wrapText(node.text, maxWidth)) {
      ctx.fillText(line, textX, baseline + 16);
      baseline += 24;
    }
  }

  // 选项列表
  if (node.options) {
    node.options.forEach((option, i) => {
      ctx.fillText((i + 1) + '. ' + option.text, textX, baseline + 16);
      baseline += 24;
    });
  }

  // 右下角操作提示
  ctx.font = '12px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  const hint = node.options ? '按 1 或 2 选择' : '按 E 继续';
  ctx.fillText(hint, box.x + box.width - box.padding - ctx.measureText(hint).width, box.y + box.height - 8);
}
