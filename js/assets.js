// ============ 图片资源加载系统 ============
// 预加载 assets 文件夹下的所有 PNG，按 "子文件夹/文件名" 作为 key 存入 IMAGES。
// drawSprite(key, x, y) 绘制图片；未加载成功时退回色块，不报错。
//
// 资源根目录：当前文件实际位于 assets/assets/（素材包解压后多了一层 assets 子文件夹），
// 如以后把素材上移一层，只需把 ASSETS_ROOT 改成 'assets/'。

const ASSETS_ROOT = 'assets/assets/';

// 各子文件夹下的文件名（不含 .png 后缀），key 规则 = "子文件夹/文件名"
const ASSETS_MANIFEST = {
  characters: [
    'xiaolai_down', 'xiaolai_up', 'xiaolai_left', 'xiaolai_right',
    'grandma_down', 'grandma_up', 'grandma_left', 'grandma_right',
    'wangshu_down', 'wangshu_up', 'wangshu_left', 'wangshu_right',
    'lishen_down', 'lishen_up', 'lishen_left', 'lishen_right',
    'storyteller_down', 'storyteller_up', 'storyteller_left', 'storyteller_right',
    'agui_down', 'laozhou_down', 'xiaodou_down', 'laoyiren_down', 'laoxuejiu_down',
    'weiaola_down', 'weiaola_up', 'weiaola_left', 'weiaola_right',
    'ailin_down', 'ailin_up', 'ailin_left', 'ailin_right',
    'dahaiyuan_down', 'dahaiyuan_up', 'dahaiyuan_left', 'dahaiyuan_right',
    'xiaoshe_down', 'xiaoshe_up', 'xiaoshe_left', 'xiaoshe_right',
    'xiaojin_down', 'xiaojin_up', 'xiaojin_left', 'xiaojin_right',
    'xiaodang_down', 'xiaodang_up', 'xiaodang_left', 'xiaodang_right',
    'xiaoce_down', 'xiaoce_up', 'xiaoce_left', 'xiaoce_right',
    'zhizuoren_down', 'zhizuoren_up', 'zhizuoren_left', 'zhizuoren_right'
  ],
  monsters: [
    'mianfen', 'zhurou', 'baicai', 'shengjiang', 'dacong', 'huangdou',
    'lushui', 'shanquanshui', 'nuomifen', 'heizhima', 'baitang', 'zhuyou',
    'boss_xianzuiguai'
  ],
  items: [
    'bento_jiaozi', 'bento_tofu', 'bento_tangyuan',
    'ing_baicai', 'ing_baitang', 'ing_dacong', 'ing_heizhima', 'ing_huangdou',
    'ing_lushui', 'ing_mianfen', 'ing_nuomifen', 'ing_shanquanshui',
    'ing_shengjiang', 'ing_zhurou', 'ing_zhuyou',
    'ing_nuomi', 'ing_zongye', 'ing_hongzao', 'ing_lianrong', 'ing_xiandanhuang',
    'ing_aicao', 'ing_hongdou', 'ing_huasheng', 'ing_shanzha', 'ing_bingtang'
  ],
  tiles: [
    'grass', 'tree', 'stone', 'pond',
    'floor_kitchen', 'floor_market', 'floor_table',
    'path', 'floor_stone', 'plaza', 'sand', 'floor_dock'
  ],
  objects: [
    'stove', 'stall', 'dining_table',
    'flower_pot', 'flower_pot_fallen', 'crate',
    'shelf', 'barrel', 'jar', 'stall_ring', 'signpost',
    'lantern_string', 'lantern', 'bench', 'scarecrow', 'haystack',
    'bush', 'flower_yellow', 'flower_red', 'flower_pink',
    'fence', 'well', 'peach_tree', 'pavilion',
    'puppet_stage', 'swing', 'seesaw', 'pinwheel',
    'boat', 'reeds', 'lotus'
  ],
  dishes: [
    'dish_jiaozi', 'dish_doufu', 'dish_tangyuan',
    'dish_zongzi', 'dish_yuebing', 'dish_qingtuan',
    'dish_labazhou', 'dish_tanghulu'
  ]
};

const IMAGES = {};          // key -> 已加载成功的 Image
let assetsLoaded = 0;       // 已完成加载的个数（成功或失败都算）
let assetsTotal = 0;
let assetsReady = false;

// 生成 [{ key, path }] 列表
function buildAssetList() {
  const list = [];
  for (const folder in ASSETS_MANIFEST) {
    for (const name of ASSETS_MANIFEST[folder]) {
      list.push({
        key: folder + '/' + name,
        path: ASSETS_ROOT + folder + '/' + name + '.png'
      });
    }
  }
  return list;
}

// 单个图片加载成功
function onAssetSuccess(key, img) {
  IMAGES[key] = img;
  markAssetDone();
}

// 单个图片加载失败（也标记完成，避免永远卡在“加载中”）
function onAssetFailure() {
  markAssetDone();
}

function markAssetDone() {
  assetsLoaded++;
  if (assetsLoaded >= assetsTotal) assetsReady = true;
}

// 开始预加载所有 PNG
function startAssetsLoading() {
  const list = buildAssetList();
  assetsTotal = list.length;
  if (assetsTotal === 0) { assetsReady = true; return; }
  for (const item of list) {
    const img = new Image();
    img.onload = function () { onAssetSuccess(item.key, img); };
    img.onerror = onAssetFailure;
    img.src = item.path;
  }
}

// 资源是否已加载完成（成功/失败都算完成）
function isAssetsReady() {
  return assetsReady;
}

// 加载中画面
function drawLoadingScreen() {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('加载中……', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 12);
  if (assetsTotal > 0) {
    ctx.font = '14px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#aaaaaa';
    ctx.fillText(Math.floor(assetsLoaded / assetsTotal * 100) + '%', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
  }
  ctx.textAlign = 'start';
}

// 绘制精灵图；未加载成功时退回色块，不报错。
// x/y/w/h 为碰撞框：图片按原始宽高绘制，水平居中、底边对齐碰撞框底边，高出部分向上延伸。
function drawSprite(key, x, y, w, h, color) {
  const img = IMAGES[key];
  ctx.imageSmoothingEnabled = false;   // 关闭平滑，保持像素清晰
  if (img && img.complete && img.naturalWidth > 0) {
    const bw = (typeof w === 'number') ? w : 32;
    const bh = (typeof h === 'number') ? h : bw;
    const dx = x + (bw - img.naturalWidth) / 2;
    const dy = y + bh - img.naturalHeight;
    ctx.drawImage(img, dx, dy);
    return;
  }
  // 回退：原来的色块（未传颜色时用品红占位）
  const sw = (typeof w === 'number') ? w : 32;
  const sh = (typeof h === 'number') ? h : sw;
  ctx.fillStyle = color || '#ff00ff';
  ctx.fillRect(x, y, sw, sh);
}

// 立即开始加载，并先显示“加载中”
startAssetsLoading();
drawLoadingScreen();
