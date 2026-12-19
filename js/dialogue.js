// ============ 对话数据（台词集中在这里，逻辑里不写死） ============
// 节点字段：id / speaker / text；普通节点用 next 指向下一句，
// 选项节点用 options（每项含 text 和 next），action 是可选效果。
const DIALOGUES = {
  start:   { id: 'start', speaker: '外婆', text: '小莱，你可算回来了。', next: 'missing' },
  missing: { id: 'missing', speaker: '外婆', text: '咱家传下来的食谱，缺了三页：饺子、豆腐和汤圆。', next: 'choice' },
  choice:  { id: 'choice', speaker: '小莱', text: '',
    options: [
      { text: '我帮您找回来！', next: 'guide_1' },
      { text: '这些菜有什么特别的？', next: 'story' }
    ] },
  guide_1: { id: 'guide_1', speaker: '外婆', text: '好孩子。做菜要有食材，可食材不好找。', next: 'guide_2' },
  guide_2: { id: 'guide_2', speaker: '外婆', text: '集市上边的田野里，有些食材成了精，见了人就追。别怕，它们各有脾气，用切、炒、蒸对付，打赢了就能拿到食材。', next: 'guide_3' },
  guide_3: { id: 'guide_3', speaker: '外婆', text: '出门前，先往上走去花园看看吧，那儿有两个孩子，会告诉你怎么玩。', action: 'acceptQuest', next: null },
  story:   { id: 'story', speaker: '外婆', text: '相传饺子和医圣张仲景有关，豆腐和淮南王刘安有关。汤圆呢，讲的是团团圆圆。', next: 'choice' },
  afterQuest: { id: 'afterQuest', speaker: '外婆', text: '田野里的精怪不好对付，血量低了，就回厨房灶台旁喝碗热汤。', next: null },
  all_dishes: { id: 'all_dishes', speaker: '外婆', text: '小莱，你把咱家传下来的味道都找回来了！这本食谱册送给你，愿这些团圆的味道代代相传。', next: null },
  wangshu: { id: 'wangshu', speaker: '王叔', text: '相传饺子是医圣张仲景发明的。那年冬天，很多人的耳朵都冻伤了，张仲景用面皮包上羊肉和药材，捏成耳朵的样子煮给大家吃，取名“娇耳”。后来就渐渐成了今天的饺子。', action: 'unlockNpc', next: null },
  lishen: { id: 'lishen', speaker: '李婶', text: '相传豆腐是淮南王刘安在炼丹时偶然做出来的。他把豆浆和石膏碰在一起，竟凝成了白白嫩嫩的豆腐，这道美味就这样流传了下来。', action: 'unlockNpc', next: null },
  storyteller: { id: 'storyteller', speaker: '说书爷爷', text: '相传元宵节吃汤圆，图的就是团团圆圆。圆滚滚的汤圆，一家人围坐在一起吃，寓意和和美美、团团圆圆。', action: 'unlockNpc', next: null },
  grandma_table: { id: 'grandma_table', speaker: '外婆', text: '食材都齐了就去灶台做菜吧，灶台就在旁边。', next: null },
  boss_intro: { id: 'boss_intro', speaker: '外婆', text: '糟了，那张写着团圆饭做法的最后一页，被馋嘴怪叼走了！', next: null },
  boss_prep_1: { id: 'boss_prep_1', speaker: '外婆', text: '三道菜都做好了，真香啊……', next: 'boss_prep_2' },
  boss_prep_2: { id: 'boss_prep_2', speaker: '外婆', text: '不过我总觉得屋外有动静，孩子，趁现在先存个档吧，万一有什么事也不怕。', next: 'boss_prep_3' },
  boss_prep_3: { id: 'boss_prep_3', speaker: '外婆', text: '', action: 'openSaveMenu', next: 'boss_prep_4' },
  boss_prep_4: { id: 'boss_prep_4', speaker: '外婆', text: '准备好了吗？', options: [
      { text: '准备好了', next: 'boss_final' },
      { text: '再等一下', next: null }
    ] },
  boss_final: { id: 'boss_final', speaker: '外婆', text: '啊！什么东西……食谱被抢走了！', action: 'startBossFight', next: null },
  boss_after_1: { id: 'boss_after_1', speaker: '馋嘴怪', text: '呜……我输了……', next: 'boss_after_2' },
  boss_after_2: { id: 'boss_after_2', speaker: '小莱', text: '你为什么要抢食谱？', next: 'boss_after_3' },
  boss_after_3: { id: 'boss_after_3', speaker: '馋嘴怪', text: '我只是……太孤单了。每天闻着别人家的饭香，却没有人叫我一起吃。', next: 'boss_after_4' },
  boss_after_4: { id: 'boss_after_4', speaker: '外婆', text: '原来是这样啊……', next: 'boss_after_5' },
  boss_after_5: { id: 'boss_after_5', speaker: '', narrator: true, text: '它蜷成一团，肚子咕咕地叫。', next: 'boss_after_6' },
  boss_after_6: { id: 'boss_after_6', speaker: '', narrator: true, text: '该怎么办呢？', next: 'boss_after_7' },
  boss_after_7: { id: 'boss_after_7', speaker: '', text: '', action: 'openBossChoice', next: null },
  boss_invite_1: { id: 'boss_invite_1', speaker: '小莱', text: '你要是不嫌弃，就和我们一起吃吧。', next: 'boss_invite_2' },
  boss_invite_2: { id: 'boss_invite_2', speaker: '馋嘴怪', text: '真……真的可以吗？', next: 'boss_invite_3' },
  boss_invite_3: { id: 'boss_invite_3', speaker: '外婆', text: '多一双筷子的事，快来坐。', next: 'boss_invite_4' },
  boss_invite_4: { id: 'boss_invite_4', speaker: '', text: '', action: 'showReunion', next: null },
  boss_leave_1: { id: 'boss_leave_1', speaker: '小莱', text: '食谱还给我们，你走吧。', next: 'boss_leave_2' },
  boss_leave_2: { id: 'boss_leave_2', speaker: '馋嘴怪', text: '……对不起，我不会再来了。', next: 'boss_leave_3' },
  boss_leave_3: { id: 'boss_leave_3', speaker: '外婆', text: '路上小心，饿了的话，随时回来看看。', next: 'boss_leave_4' },
  boss_leave_4: { id: 'boss_leave_4', speaker: '', text: '', action: 'showGuard', next: null },
  gallery_she_1: { id: 'gallery_she_1', speaker: '小设', text: '欢迎来到通关房间！恭喜你打通了两个结局。', next: 'gallery_she_2' },
  gallery_she_2: { id: 'gallery_she_2', speaker: '小设', text: '这个游戏的场景、任务、食材、菜品、装饰物，都放在数据表里，由代码按表读取。', next: 'gallery_she_3' },
  gallery_she_3: { id: 'gallery_she_3', speaker: '小设', text: '所以想加一道新菜，只要加一条数据，不用改核心逻辑。', next: 'gallery_she_4' },
  gallery_she_4: { id: 'gallery_she_4', speaker: '小设', text: '我们还给每份数据配了检查脚本，缺图片、断对话链，都会提前报出来。', next: null },
  gallery_jin_1: { id: 'gallery_jin_1', speaker: '小径', text: '田野里的精怪会巡逻、追击，还会回家。', next: 'gallery_jin_2' },
  gallery_jin_2: { id: 'gallery_jin_2', speaker: '小径', text: '它们靠状态机切换：patrol、chase、return 三种状态，玩家靠近到一定距离就切换。', next: 'gallery_jin_3' },
  gallery_jin_3: { id: 'gallery_jin_3', speaker: '小径', text: '追击时用 A* 寻路，四个方向，用曼哈顿距离估算，能绕开树、石头和水塘。', next: 'gallery_jin_4' },
  gallery_jin_4: { id: 'gallery_jin_4', speaker: '小径', text: '路径会定时重算，所以你一动，它们就跟着变路线。', next: null },
  gallery_dang_1: { id: 'gallery_dang_1', speaker: '小档', text: '存档有 1 个自动存档，加 5 个手动槽。', next: 'gallery_dang_2' },
  gallery_dang_2: { id: 'gallery_dang_2', speaker: '小档', text: '存档带版本号，旧版本的存档会自动迁移，缺的字段补默认值。', next: 'gallery_dang_3' },
  gallery_dang_3: { id: 'gallery_dang_3', speaker: '小档', text: '就算存档损坏，游戏也不会崩溃，只会当作空存档。', next: 'gallery_dang_4' },
  gallery_dang_4: { id: 'gallery_dang_4', speaker: '小档', text: '你解锁的结局，单独记在一个全局记录里，开几次新游戏都不会丢。', next: null },
  gallery_ce_1: { id: 'gallery_ce_1', speaker: '小测', text: '这个游戏有一套自动化测试，用 Node.js 自带的 node:test，不装任何依赖。', next: 'gallery_ce_2' },
  gallery_ce_2: { id: 'gallery_ce_2', speaker: '小测', text: '分三层：冒烟测试、数据完整性检查、单元测试，一共 62 个用例。', next: 'gallery_ce_3' },
  gallery_ce_3: { id: 'gallery_ce_3', speaker: '小测', text: '我们还做过变异验证：故意改坏三处代码，看测试会不会报错，结果全部被抓到。', next: 'gallery_ce_4' },
  gallery_ce_4: { id: 'gallery_ce_4', speaker: '小测', text: '开发中发现的缺陷都有记录，修好后补上回归用例。', next: null },
  gallery_maker_1: { id: 'gallery_maker_1', speaker: '制作人', text: '这个游戏用 HTML5 Canvas 和原生 JavaScript 做成，不依赖任何框架。', next: 'gallery_maker_2' },
  gallery_maker_2: { id: 'gallery_maker_2', speaker: '制作人', text: '开发时用 AI 编程助手写代码，需求拆解、验收和缺陷定位由人来负责。', next: 'gallery_maker_3' },
  gallery_maker_3: { id: 'gallery_maker_3', speaker: '制作人', text: '游戏里的像素素材是自己绘制的。', next: 'gallery_maker_4' },
  gallery_maker_4: { id: 'gallery_maker_4', speaker: '制作人', text: '花园和河边的彩蛋，是对《魔女之家》和《大海原与大海原》的非商业致敬，角色版权归原作者所有。', next: 'gallery_maker_5' },
  gallery_maker_5: { id: 'gallery_maker_5', speaker: '制作人', text: '谢谢你玩到这里，希望你喜欢这桌菜。', next: null }
};

// ============ 彩蛋 NPC 对话数据（薇奥拉 & 艾琳 / 大海原） ============
// 新手教程（两人轮流说，说完置 cameoTutorialDone）
const CAMEO_TUTORIAL = [
  { speaker: '薇奥拉', text: '你就是小莱吧？外婆说你要出门找食材啦。' },
  { speaker: '艾琳', text: '出门前记住这几个按键哦！' },
  { speaker: '薇奥拉', text: 'WASD 是走路，按住 Shift 可以跑得更快。' },
  { speaker: '艾琳', text: '靠近人或东西按 E 就能互动。按 Tab 可以翻开食谱，看每道菜要什么食材。' },
  { speaker: '薇奥拉', text: '按 Esc 打开菜单，可以存档、读档，还能看背包和任务。' },
  { speaker: '艾琳', text: '田野里的精怪有点凶，血量不够就回厨房喝热汤。加油哦！' }
];

// 薇奥拉 & 艾琳闲聊（5 段循环）
const CAMEO_WA_CHAT = [
  [
    { speaker: '薇奥拉', text: '这花园的玫瑰开得真好。' },
    { speaker: '艾琳', text: '你不是说你对玫瑰有点心理阴影吗？' },
    { speaker: '薇奥拉', text: '也不是怕啦，就是总觉得带刺的家伙会突然把路堵上。' },
    { speaker: '艾琳', text: '放心，这里的玫瑰只负责好看。' },
    { speaker: '薇奥拉', text: '……这里应该没有会变形的房子吧？' }
  ],
  [
    { speaker: '艾琳', text: '你看到那只黑猫了吗？它从刚才就一直盯着我。' },
    { speaker: '薇奥拉', text: '黑猫要是会说话，千万别答应它任何交易。' },
    { speaker: '艾琳', text: '……我好像答应过一次。' },
    { speaker: '薇奥拉', text: '咦？' },
    { speaker: '艾琳', text: '开玩笑的啦，你的表情好认真。' }
  ],
  [
    { speaker: '薇奥拉', text: '我昨晚把日记本放在枕头底下，早上它自己翻开了一页。' },
    { speaker: '艾琳', text: '是你自己翻的吧？' },
    { speaker: '薇奥拉', text: '才不是！上面还多了一行我没写过的字。' },
    { speaker: '艾琳', text: '那你要小心，别人的日记，不要随便看哦。' }
  ],
  [
    { speaker: '艾琳', text: '有时候我在想，要是能和你换一天就好了。' },
    { speaker: '薇奥拉', text: '换一天？' },
    { speaker: '艾琳', text: '你能跑能跳，我只能躺着。就一天，好不好？' },
    { speaker: '薇奥拉', text: '……你笑得好开心，我怎么有点不安。' },
    { speaker: '艾琳', text: '嘿嘿，说好了就一天哦。' }
  ],
  [
    { speaker: '薇奥拉', text: '爸爸说森林里危险，扛着猎枪去巡山了。' },
    { speaker: '艾琳', text: '那你要让他认得清，谁是谁呀。' },
    { speaker: '薇奥拉', text: '爸爸怎么会认错我。' },
    { speaker: '艾琳', text: '……也是。对了，老房子的橱柜，早点看一次，之后再回头看一次，会有新发现哦。' },
    { speaker: '薇奥拉', text: '你在说什么呀？' }
  ]
];

// 大海原闲聊（5 段循环，说话人都是大海原）
const CAMEO_DHY_CHAT = [
  [
    '你也来看海呀？这里是河？没关系，顺着流下去，总会流进我们的海帝国的。',
    '我叫大海原，是住在海里的魔法使。',
    '我的几个使魔都很靠谱，就是偶尔会闹点小乌龙。'
  ],
  [
    '跟你说个好笑的事。有一次我回家，看见使魔 Memoca 在吃章鱼烧。',
    'Memoca 是只章鱼哦！我当场吓得以为它拿自己的触手做的。',
    '结果另一个使魔以为我想吃真的，拿着刀就冲过来了，我赶紧拦住它。',
    '后来才知道，那是用面粉做的假章鱼烧。'
  ],
  [
    '鲛吉是我的使魔，是一条鲨鱼。',
    '我送过他一串挂坠，他送了我一个陶笛。',
    '我每次吹陶笛，都会想起他。',
    '满月的夜晚，我总想去海上等一等。'
  ],
  [
    '满月的晚上，月光铺在海面上，亮得像撒了一地的银子。',
    '有时候鲛吉会变成鲨鱼的样子，让我坐在他背上兜风。',
    '不过他游得太快，我的帽子被吹走过两次。'
  ],
  [
    '我的爸爸是个很厉害的魔导师，后来变成了一颗沧海遗珠，在海里亮着，守着我们的海帝国。',
    '所以每次看见水面闪光，我都会想起他。',
    '你的外婆做的饭，是不是也让你觉得很安心？',
    '那种安心，我想大概就是家的味道吧。'
  ]
];

// 把彩蛋对话节点注册进 DIALOGUES
function registerCameoDialogues() {
  for (let i = 0; i < CAMEO_TUTORIAL.length; i++) {
    const node = { id: 'cameo_tut_' + (i + 1), speaker: CAMEO_TUTORIAL[i].speaker, text: CAMEO_TUTORIAL[i].text };
    if (i < CAMEO_TUTORIAL.length - 1) node.next = 'cameo_tut_' + (i + 2);
    else node.action = 'cameoTutorialDone';
    DIALOGUES[node.id] = node;
  }
  for (let s = 0; s < CAMEO_WA_CHAT.length; s++) {
    const lines = CAMEO_WA_CHAT[s];
    for (let i = 0; i < lines.length; i++) {
      const id = 'cameo_wa_' + (s + 1) + '_' + (i + 1);
      const node = { id: id, speaker: lines[i].speaker, text: lines[i].text };
      if (i < lines.length - 1) node.next = 'cameo_wa_' + (s + 1) + '_' + (i + 2);
      else node.action = 'cameoNextA';
      DIALOGUES[id] = node;
    }
  }
  for (let s = 0; s < CAMEO_DHY_CHAT.length; s++) {
    const lines = CAMEO_DHY_CHAT[s];
    for (let i = 0; i < lines.length; i++) {
      const id = 'cameo_dhy_' + (s + 1) + '_' + (i + 1);
      const node = { id: id, speaker: '大海原', text: lines[i] };
      if (i < lines.length - 1) node.next = 'cameo_dhy_' + (s + 1) + '_' + (i + 2);
      else node.action = 'cameoNextD';
      DIALOGUES[id] = node;
    }
  }
}
registerCameoDialogues();

let questAccepted = false;   // 是否已接受任务
let cameoTutorialDone = false;  // 是否完成彩蛋新手教程（写入存档）
let cameoChatIndex = 0;         // 薇奥拉&艾琳闲聊当前段（内存，不写入存档）
let dahaiyuanChatIndex = 0;     // 大海原闲聊当前段（内存，不写入存档）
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
  // 彩蛋 NPC（薇奥拉 / 艾琳 / 大海原）
  if (npc.cameo) { startCameoDialogue(npc); return; }
  // 餐桌外婆：三道菜做成且未击败 Boss 时进入 boss_prep 流程
  if (npc.id === 'grandma_table' && canTriggerBossPrep()) {
    currentDialogue = DIALOGUES['boss_prep_1'];
    showNode();
    return;
  }
  // 接受任务后外婆改用 afterQuest；其他 NPC 用各自 dialogue
  const startId = (npc.dialogueAfterQuest && questAccepted) ? npc.dialogueAfterQuest : npc.dialogue;
  currentDialogue = DIALOGUES[startId];
  showNode();
}

// 彩蛋 NPC 对话路由
function startCameoDialogue(npc) {
  if (npc.cameo === 'weiaola' || npc.cameo === 'ailin') {
    if (!cameoTutorialDone) {
      currentDialogue = DIALOGUES['cameo_tut_1'];
      showNode();
      return;
    }
    currentDialogue = DIALOGUES['cameo_wa_' + (cameoChatIndex + 1) + '_1'];
    showNode();
    return;
  }
  if (npc.cameo === 'dahaiyuan') {
    currentDialogue = DIALOGUES['cameo_dhy_' + (dahaiyuanChatIndex + 1) + '_1'];
    showNode();
  }
}

function showNode() {
  if (currentDialogue.action) applyAction(currentDialogue.action);
}

function applyAction(action) {
  let reason = '对话事件';
  if (action === 'acceptQuest') { questAccepted = true; reason = '接受任务'; }
  else if (action === 'unlockNpc') { unlockedNpcs.add(currentNpcId); reason = '对话解锁'; }   // 对话后解锁该 NPC 的食材
  else if (action === 'cameoTutorialDone') { cameoTutorialDone = true; reason = '完成新手教程'; }
  else if (action === 'cameoNextA') { cameoChatIndex = (cameoChatIndex + 1) % CAMEO_WA_CHAT.length; reason = '闲聊'; }
  else if (action === 'cameoNextD') { dahaiyuanChatIndex = (dahaiyuanChatIndex + 1) % CAMEO_DHY_CHAT.length; reason = '闲聊'; }
  else if (action === 'openSaveMenu') { openSaveScreen(); reason = '打开存档'; }   // 自动打开存档界面（保存模式）
  else if (action === 'startBossFight') { bossIntroPending = true; bossIntroDone = true; reason = '触发 Boss 战'; }
  else if (action === 'openBossChoice') { bossChoiceActive = true; bossChoiceCursor = 0; reason = '打开选择框'; }
  else if (action === 'showReunion') { showEnding('reunion'); reason = '结局·团圆'; }
  else if (action === 'showGuard') { showEnding('guard'); reason = '结局·守护'; }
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
  if (!option.next) { endDialogue(); return; }   // 选项无下一节点则直接结束对话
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
  if (tryInteractExhibit()) return;   // 通关房间展板
  if (getNearbyRestPoint()) { drinkSoup(); return; }
  if (getNearbyStove()) { openCooking(); }
}

// 食材拾取已改为精怪掉落（见 js/enemy.js）

// ============ 绘制函数：NPC / 提示 / 对话框 ============
function drawNpcEntity(npc) {
  const spriteH = npc.spriteH || npc.size;
  // 彩蛋 NPC 持续轻轻跳跃：只改变绘制的 y 偏移，碰撞框与交互区域不动
  const bobY = (npc.bobPhase !== undefined) ? -Math.abs(Math.sin(gameNow * 0.006 + npc.bobPhase)) * 8 : 0;
  const drawY = npc.y + bobY;
  drawSprite(npc.sprite, npc.x, drawY, npc.size, npc.size, npc.color);

  // 任务标记（可接 ！ / 进行中 …）
  const marker = getQuestMarker(npc);
  if (marker) {
    ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#ffd700';
    ctx.textAlign = 'center';
    ctx.fillText(marker, npc.x + npc.size / 2, npc.y - 26);
    ctx.textAlign = 'start';
  }

  // 头顶显示名字（按图片高度定位，不被身体挡住）
  ctx.font = '14px "Microsoft YaHei", sans-serif';
  const w = ctx.measureText(npc.name).width;
  const nx = npc.x + npc.size / 2 - w / 2;
  const ny = drawY + npc.size - spriteH - 8;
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

  // 旁白（无说话人，斜体灰字）
  if (node.narrator) {
    ctx.font = 'italic 16px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#9a9a9a';
    for (const line of wrapText(node.text || '', maxWidth)) {
      ctx.fillText(line, textX, baseline + 16);
      baseline += 24;
    }
  } else {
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
