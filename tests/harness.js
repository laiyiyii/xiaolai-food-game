// ============ 测试环境装载器 ============
// 用 Node 内置 vm 模拟浏览器全局（window / document / canvas / Image / localStorage 等），
// 按 index.html 里 <script> 标签的顺序，把 js/ 下所有脚本在同一个 vm 上下文里执行，
// 让测试能在不启动浏览器的前提下读取 player、currentScene 等游戏全局变量。
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// 与 index.html 中 <script> 标签顺序保持一致
const SCRIPTS = [
  'config.js', 'assets.js', 'data.js', 'input.js', 'player.js',
  'dialogue.js', 'quest.js', 'scene.js', 'save.js', 'menu.js',
  'cooking.js', 'enemy.js', 'pathfinding.js', 'battle.js', 'title.js', 'ending.js', 'exhibits.js', 'main.js'
];

// 游戏脚本目录：默认 ../js；可用环境变量 GAME_JS_DIR 覆盖（变异测试时指向 tests/mutation_tmp）
const JS_DIR = process.env.GAME_JS_DIR
  ? path.resolve(process.env.GAME_JS_DIR)
  : path.join(__dirname, '..', 'js');

// 2D 上下文代理：任何方法都是空操作；measureText 返回 { width: 文字长度×8 }
function makeCtx() {
  return new Proxy({}, {
    get(target, prop) {
      if (prop === 'measureText') {
        return (text) => ({ width: (typeof text === 'string' ? text.length : 0) * 8 });
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} });
      }
      if (!(prop in target)) target[prop] = function () {};
      return target[prop];
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    }
  });
}

// Image 模拟：设置 src 后异步触发 onload
function makeImage() {
  const img = { complete: false, naturalWidth: 32, naturalHeight: 32, onload: null, onerror: null };
  let src = '';
  Object.defineProperty(img, 'src', {
    get: () => src,
    set: (value) => {
      src = value;
      setTimeout(() => { img.complete = true; if (img.onload) img.onload(); }, 0);
    }
  });
  return img;
}

function createGame() {
  const ctx = makeCtx();
  const canvas = {
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 }),
    width: 640,
    height: 480
  };
  const document = {
    getElementById: (id) => (id === 'game' ? canvas : null),
    createElement: (tag) => (tag === 'canvas' ? { getContext: () => ctx, width: 0, height: 0 } : {})
  };

  // 内存版 localStorage（提供 clear）
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => { store.clear(); },
    key: (i) => {
      const keys = Array.from(store.keys());
      return i >= 0 && i < keys.length ? keys[i] : null;
    },
    get length() { return store.size; }
  };

  const sandbox = {
    window: { addEventListener() {}, removeEventListener() {} },
    document,
    canvas,
    localStorage,
    requestAnimationFrame() {},   // 不执行回调
    cancelAnimationFrame() {},
    performance: { now: () => Date.now() },
    Date,
    Math,
    JSON,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Image: makeImage
  };

  const context = vm.createContext(sandbox);

  const jsDir = JS_DIR;
  for (const file of SCRIPTS) {
    const code = fs.readFileSync(path.join(jsDir, file), 'utf8');
    vm.runInContext(code, context, { filename: file });
  }

  return {
    ctx,
    run: (expr) => vm.runInContext(expr, context)
  };
}

module.exports = { createGame };
