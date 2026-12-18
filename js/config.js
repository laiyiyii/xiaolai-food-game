// ============ 画布初始化 ============
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// 画布尺寸
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 480;

// ============ 玩家常量 ============
const PLAYER_SIZE = 32;        // 玩家是 32×32 的方块
const PLAYER_SPEED = 4;        // 普通移动速度（每次移动的像素数）
const PLAYER_SPEED_FAST = 7;   // 按住 Shift 时的加速速度

// NPC 数据已移到 js/data.js（按场景配置）

// ============ 对话框参数（画在底部，半透明黑底） ============
const DIALOG_BOX = { x: 16, y: CANVAS_HEIGHT - 120 - 16, width: CANVAS_WIDTH - 32, height: 120, padding: 16 };
