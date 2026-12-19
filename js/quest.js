// ============ 数据驱动的任务系统 ============
// 任务类型：
//   help   —— 靠近目标按 E 完成，完成 count 个后回来交付
//   chat   —— 多页台词，按 E 翻页，看完给奖励
//   riddle —— 猜灯谜，光标选择答案，答对 required 题过关
const QUESTS = {
  agui_flowers: {
    id: 'agui_flowers', type: 'help', npc: 'agui', name: '扶正花盆',
    desc: '帮阿桂把花园里被风吹倒的三盆花扶正。',
    count: 3,
    targets: [
      { scene: 'garden', x: 128, y: 128, icon: 'objects/flower_pot_fallen', doneIcon: 'objects/flower_pot', color: '#b8860b', size: 32 },
      { scene: 'garden', x: 320, y: 128, icon: 'objects/flower_pot_fallen', doneIcon: 'objects/flower_pot', color: '#b8860b', size: 32 },
      { scene: 'garden', x: 224, y: 256, icon: 'objects/flower_pot_fallen', doneIcon: 'objects/flower_pot', color: '#b8860b', size: 32 }
    ],
    intro: '我种了一园子花，昨晚一阵风，花盆全吹倒了。能帮我扶正三盆吗？',
    remind: '花盆还没扶正完，再去花园里看看吧。',
    complete: '太好了！艾草清香，清明前后江南人会用它做青团。红枣你也带上。',
    idle: '花园里的花开得正好，有空常来看看。',
    reward: ['aicao', 'hongzao']
  },
  laozhou_paddle: {
    id: 'laozhou_paddle', type: 'help', npc: 'laozhou', name: '找回船桨',
    desc: '帮老周找回漂到田野水塘边的船桨。',
    count: 1,
    targets: [
      { scene: 'field', x: 128, y: 160, icon: 'objects/crate', doneIcon: null, color: '#a0522d', size: 32 }
    ],
    intro: '姑娘，我的船桨昨天让浪冲走了，好像漂到田野那边的水塘去了。能帮我找回来吗？',
    remind: '船桨应该还在田野的水塘边，帮我找找吧。',
    complete: '有了桨，龙舟赛我就不愁了！端午节在农历五月初五，相传吃粽子、赛龙舟是为了纪念屈原。糯米和粽叶你拿去。',
    idle: '最近水势平缓，正是行船的好时候。',
    reward: ['nuomi', 'zongye']
  },
  xiaodou_riddle: {
    id: 'xiaodou_riddle', type: 'riddle', npc: 'xiaodou', name: '猜灯谜',
    desc: '猜中两个灯谜，就能得到小豆的好东西。',
    required: 2,
    riddles: [
      { question: '麻屋子，红帐子，里面住个白胖子。', options: ['花生', '核桃', '栗子'], answer: 0 },
      { question: '千条线，万条线，掉进水里看不见。', options: ['雨', '雪', '雾'], answer: 0 },
      { question: '红公鸡，绿尾巴，一头扎到地底下。', options: ['萝卜', '大蒜', '洋葱'], answer: 0 }
    ],
    intro: '我们来猜灯谜吧！猜中两个，我就给你好东西。',
    complete: '你真聪明！这些给你。',
    idle: '庙会里还有好多灯谜呢，下次再一起猜。',
    reward: ['huasheng', 'hongdou']
  },
  laoyiren_chat: {
    id: 'laoyiren_chat', type: 'chat', npc: 'laoyiren', name: '听老艺人讲故事',
    desc: '听老艺人讲讲庙会和糖葫芦的故事。',
    pages: [
      '哎呀，小姑娘，你也来逛庙会啦？坐坐坐，老头子好久没人说话了。',
      '庙会啊，原是逢年过节在庙宇旁边办的集市，烧香祈福之余，也买卖杂货、看戏、吃零嘴。',
      '你看那边的皮影戏，人偶是用兽皮或纸板刻成的，艺人在幕布后面操纵，配上唱腔，一个人就能演一台戏。',
      '再说这糖葫芦。民间传说，南宋时有位贵妃生了病，吃了冰糖煮山楂的方子好了，后来传到民间，就有了糖葫芦。这只是传说，真假可不好说。',
      '山楂开胃消食，酸酸甜甜，冬天裹上糖壳，更是孩子们的心头好。',
      '哎呀，我说了这么多，口干舌燥。这些山楂和冰糖你拿去吧，做好吃的，别忘了分我一串！'
    ],
    idle: '坐坐再走，陪老头子说说话。',
    reward: ['shanzha', 'bingtang']
  },
  laoxuejiu_chat: {
    id: 'laoxuejiu_chat', type: 'chat', npc: 'laoxuejiu', name: '听老学究讲中秋',
    desc: '听老学究讲讲中秋节的来历。',
    pages: [
      '年轻人，来得正好。老夫正在写一篇关于中秋的小文，闷得很，听我说说罢。',
      '中秋节在农历八月十五，正值秋季的中间，所以叫中秋。月亮圆，人也盼团圆。',
      '古人有拜月的习俗，摆上瓜果点心，祭月赏月。月饼原是祭月的供品，后来成了中秋应节的食品。',
      '民间还有传说，元朝末年，百姓借月饼传递起义的消息。这是民间的说法，史家看法不一，你听听便罢。',
      '月饼的馅儿有莲蓉、五仁、豆沙，还有带咸蛋黄的，各地不同。',
      '唠叨了这么久，你竟没走，难得。这点莲蓉和咸蛋黄，送给你。'
    ],
    idle: '年轻人多读点书，总没坏处。',
    reward: ['lianrong', 'xiandanhuang']
  }
};

// ============ 状态与进度 ============
let questState = {};      // id -> 'none' | 'active' | 'done'
let questProgress = {};   // id -> 各类型进度
let pendingRiddle = null; // 待开启的灯谜任务 id

// 灯谜界面状态
let riddleActive = false;
let riddleQuest = null;
let riddleIndex = 0;
let riddleCorrect = 0;
let riddleCursor = 0;

function questStatus(id) { return questState[id] || 'none'; }
function questStatusText(id) {
  const s = questStatus(id);
  return s === 'done' ? '已完成' : (s === 'active' ? '进行中' : '未接');
}
function questTypeText(type) { return { help: '帮助', chat: '对话', riddle: '猜谜' }[type] || type; }
function getNpcName(npcId) {
  for (const sid in NPCS) {
    for (const n of NPCS[sid]) if (n.id === npcId) return n.name;
  }
  return npcId;
}

function initQuestProgress(q) {
  if (q.type === 'help') return { done: [] };
  if (q.type === 'riddle') return { index: 0, correct: 0 };
  return {};
}

function acceptQuest(id) {
  if (questStatus(id) !== 'none') return;
  const q = QUESTS[id];
  questState[id] = 'active';
  questProgress[id] = initQuestProgress(q);
  if (q.type === 'riddle') pendingRiddle = id;
  saveGame('接受任务');
}

function completeQuest(id) {
  if (questStatus(id) !== 'active') return;   // 奖励只发一次
  const q = QUESTS[id];
  questState[id] = 'done';
  for (const ing of q.reward) collectedIngredients.add(ing);
  showToast('获得：' + q.reward.map(getIngredientName).join('、'));
  saveGame('完成任务');
}

function resetRiddleTransient() {
  pendingRiddle = null;
  riddleActive = false;
  riddleQuest = null;
  riddleIndex = 0;
  riddleCorrect = 0;
  riddleCursor = 0;
}

function resetQuests() {
  questState = {};
  questProgress = {};
  resetRiddleTransient();
}

// ============ 对话节点注册 ============
function registerQuestDialogues() {
  for (const id in QUESTS) {
    const q = QUESTS[id];
    const speaker = getNpcName(q.npc);
    if (q.type === 'chat') {
      for (let i = 0; i < q.pages.length; i++) {
        const nodeId = 'q_' + id + '_p' + (i + 1);
        const node = { id: nodeId, speaker: speaker, text: q.pages[i] };
        if (i === 0) node.action = 'questAccept:' + id;
        if (i < q.pages.length - 1) node.next = 'q_' + id + '_p' + (i + 2);
        else node.action = 'questComplete:' + id;
        DIALOGUES[nodeId] = node;
      }
      DIALOGUES['q_' + id + '_idle'] = { id: 'q_' + id + '_idle', speaker: speaker, text: q.idle };
    } else {
      DIALOGUES['q_' + id + '_intro'] = { id: 'q_' + id + '_intro', speaker: speaker, text: q.intro, action: 'questAccept:' + id };
      if (q.type === 'help') {
        DIALOGUES['q_' + id + '_remind'] = { id: 'q_' + id + '_remind', speaker: speaker, text: q.remind };
      }
      DIALOGUES['q_' + id + '_complete'] = { id: 'q_' + id + '_complete', speaker: speaker, text: q.complete, action: 'questComplete:' + id };
      DIALOGUES['q_' + id + '_idle'] = { id: 'q_' + id + '_idle', speaker: speaker, text: q.idle };
    }
  }
}

// ============ 对话路由 ============
function isHelpDone(q) {
  const p = questProgress[q.id];
  const n = p && p.done ? p.done.length : 0;
  return n >= q.count;
}

function getQuestStartNodeId(npc) {
  const q = QUESTS[npc.quest];
  if (!q) return null;
  const prefix = 'q_' + q.id;
  const s = questStatus(q.id);
  if (q.type === 'help') {
    if (s === 'none') return prefix + '_intro';
    if (s === 'active') return isHelpDone(q) ? prefix + '_complete' : prefix + '_remind';
    return prefix + '_idle';
  }
  if (q.type === 'chat') {
    if (s === 'none' || s === 'active') return prefix + '_p1';
    return prefix + '_idle';
  }
  if (q.type === 'riddle') {
    if (s === 'none' || s === 'active') return prefix + '_intro';
    return prefix + '_idle';
  }
  return null;
}

function startQuestDialogue(npc) {
  const nodeId = getQuestStartNodeId(npc);
  if (!nodeId || !DIALOGUES[nodeId]) return;
  currentNpcId = npc.id;
  currentDialogue = DIALOGUES[nodeId];
  showNode();
}

// ============ 目标交互（help） ============
function interactQuestTarget() {
  for (const id in QUESTS) {
    const q = QUESTS[id];
    if (q.type !== 'help' || questStatus(id) !== 'active') continue;
    const p = questProgress[id];
    const M = 24;
    for (let i = 0; i < q.targets.length; i++) {
      const t = q.targets[i];
      if (t.scene !== currentScene) continue;
      if (p && p.done && p.done.indexOf(i) >= 0) continue;
      if (rectCollide(player.x, player.y, player.size, player.size, t.x - M, t.y - M, t.size + M * 2, t.size + M * 2)) {
        p.done.push(i);
        showToast(q.name + '（' + p.done.length + '/' + q.count + '）');
        saveGame('任务目标：' + q.name);
        return true;
      }
    }
  }
  return false;
}

function drawQuestTargets() {
  for (const id in QUESTS) {
    const q = QUESTS[id];
    if (q.type !== 'help' || questStatus(id) !== 'active') continue;
    const p = questProgress[id];
    q.targets.forEach((t, i) => {
      if (t.scene !== currentScene) return;
      const done = p && p.done && p.done.indexOf(i) >= 0;
      if (done) {
        if (t.doneIcon) drawSprite(t.doneIcon, t.x, t.y, t.size, t.size, t.color);
      } else {
        drawSprite(t.icon, t.x, t.y, t.size, t.size, t.color);
      }
    });
  }
}

// ============ 头顶标记 ============
function getQuestMarker(npc) {
  if (npc.id === 'grandma_table' && canTriggerBossPrep()) return '！';   // Boss 前置剧情触发
  if (!npc.quest || !QUESTS[npc.quest]) return '';
  const s = questStatus(npc.quest);
  if (s === 'none') return '！';
  if (s === 'active') return '…';
  return '';
}

// ============ 猜灯谜 ============
function startPendingRiddle() {
  if (!pendingRiddle) return;
  const q = QUESTS[pendingRiddle];
  pendingRiddle = null;
  if (q && q.type === 'riddle') {
    riddleQuest = q.id;
    riddleIndex = 0;
    riddleCorrect = 0;
    riddleCursor = 0;
    riddleActive = true;
  }
}

function drawRiddle() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const q = QUESTS[riddleQuest];
  const r = q.riddles[riddleIndex];

  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffd700';
  ctx.fillText('猜灯谜', CANVAS_WIDTH / 2, 88);
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('第 ' + (riddleIndex + 1) + ' / ' + q.riddles.length + ' 题 · 已答对 ' + riddleCorrect + ' 题', CANVAS_WIDTH / 2, 120);

  ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  let yy = 170;
  for (const line of wrapText(r.question, CANVAS_WIDTH - 160)) {
    ctx.fillText(line, CANVAS_WIDTH / 2, yy);
    yy += 30;
  }

  yy += 14;
  for (let i = 0; i < r.options.length; i++) {
    const sel = (i === riddleCursor);
    ctx.font = (sel ? 'bold ' : '') + '18px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = sel ? '#ffd700' : '#ffffff';
    ctx.fillText((sel ? '▶ ' : '　　') + r.options[i], CANVAS_WIDTH / 2, yy);
    yy += 38;
  }

  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#aaaaaa';
  ctx.fillText('W/S 或方向键选择 · Enter 确认', CANVAS_WIDTH / 2, 446);
  ctx.textAlign = 'start';
}

function handleRiddleKey(e) {
  if (!riddleActive) return;
  if (e.repeat) return;
  const k = e.key;
  if (k === 'w' || k === 'W' || k === 'ArrowUp') { e.preventDefault(); riddleCursor = (riddleCursor + 2) % 3; }
  else if (k === 's' || k === 'S' || k === 'ArrowDown') { e.preventDefault(); riddleCursor = (riddleCursor + 1) % 3; }
  else if (k === 'Enter') { e.preventDefault(); answerRiddle(); }
}

function answerRiddle() {
  const q = QUESTS[riddleQuest];
  const r = q.riddles[riddleIndex];
  if (riddleCursor === r.answer) {
    riddleCorrect++;
    showToast('答对了！');
  } else {
    showToast('答错了');
  }
  riddleIndex++;
  if (riddleIndex >= q.riddles.length) {
    if (riddleCorrect >= q.required) {
      riddlePass();
    } else {
      riddleIndex = 0;
      riddleCorrect = 0;
      showToast('没猜中，再试一次');
    }
  }
  riddleCursor = 0;
}

function riddlePass() {
  const q = QUESTS[riddleQuest];
  riddleActive = false;
  completeQuest(q.id);
  const nodeId = 'q_' + q.id + '_complete';
  if (DIALOGUES[nodeId]) {
    currentNpcId = q.npc;
    currentDialogue = DIALOGUES[nodeId];
  }
}

// 启动：注册对话节点 + 灯谜按键
registerQuestDialogues();
window.addEventListener('keydown', handleRiddleKey);


