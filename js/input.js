// ============ 键盘输入处理 ============
// 用一个对象记录“当前哪些方向键被按下”
// 这样可以让多个方向键组合移动（比如斜着走）
const keys = {
  w: false,
  a: false,
  s: false,
  d: false,
  Shift: false
};

// 归一化按键（WASD 忽略大小写；Shift 单独保留）
function normKey(key) {
  if (key === 'Shift') return 'Shift';
  return key.length === 1 ? key.toLowerCase() : key;
}

// 按下按键
window.addEventListener('keydown', (e) => {
  // 菜单 / 图鉴 / 做菜 / 战斗 / Boss 剧情 / 结局时暂停游戏按键
  if (gameState !== 'playing' || menuState !== 'none' || exhibitOpen || encyclopediaOpen || cookState !== 'none' || battleState !== 'none' ||
      bossIntroStage !== 'none' || endingPhase !== 'none' || riddleActive || bossChoiceActive) return;
  // 记录“按住”状态，支持长按连续移动
  const k = normKey(e.key);
  if (k in keys) {
    e.preventDefault();
    keys[k] = true;
    return;
  }
  // 忽略长按产生的重复触发（E / 1 / 2 按一下触发一次）
  if (e.repeat) return;
  // handleInteract / chooseOption 定义在 dialogue.js 中（运行时才被调用）
  if (e.key === 'e' || e.key === 'E') {
    e.preventDefault();
    handleInteract();
    // 若交互过程中打开了菜单（如 boss_prep 自动存档），阻止同一个 E 键再被菜单当成“切到下一标签”
    if (menuState !== 'none') e.stopImmediatePropagation();
  }
  else if (e.key === '1') { e.preventDefault(); chooseOption(0); }
  else if (e.key === '2') { e.preventDefault(); chooseOption(1); }
});

// 松开方向键
window.addEventListener('keyup', (e) => {
  const k = normKey(e.key);
  if (k in keys) {
    e.preventDefault();
    keys[k] = false;
  }
});

// 清空所有按键状态（打开菜单、窗口失焦时使用）
function clearKeys() {
  for (const key of Object.keys(keys)) {
    keys[key] = false;
  }
}

// 窗口失去焦点时，清空所有按键状态（避免"卡键"）
window.addEventListener('blur', () => {
  clearKeys();
});
