/**
 * ============================================================================
 * scene.js —— 阳光菜园场景（治愈田园农场风）
 * ----------------------------------------------------------------------------
 * 视觉分层：
 *   ① 静态层（一次性预渲染到离屏画布）：天空渐变、太阳光晕、积云、远山、
 *      谷仓风车、树丛、木栅栏、菜畦（胡萝卜/卷心菜/南瓜）、稻草人、花草；
 *   ② 动态层（每帧绘制）：飘云、蝴蝶飞舞、花朵摇曳、9 个土丘坑位
 *      （后洞口 → 角色 → 前土沿的三明治遮挡，实现"从土里钻出"）。
 * 所有造型均为有机曲线 + 渐变材质 + 光影层次，严禁几何图形拼接。
 * ============================================================================
 */
import { W, H, rand } from './util.js';

/* ------------------------- 离屏静态层缓存 ------------------------- */
let staticLayer = null;

/** 构建静态背景层（首次调用渲染，之后直接复用） */
function buildStatic() {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');

  drawSky(g);
  drawSun(g);
  drawCloudsStatic(g);
  drawHills(g);
  drawBarn(g);
  drawTrees(g);
  drawField(g);
  drawFence(g);
  drawVeggies(g);
  drawScarecrow(g);
  drawFlowersStatic(g);
  drawForegroundGrass(g);
  return cv;
}

/* ------------------------------- 天空 ------------------------------- */
function drawSky(g) {
  const gr = g.createLinearGradient(0, 0, 0, H * 0.62);
  gr.addColorStop(0, '#7fd4ff');
  gr.addColorStop(0.55, '#b8ecff');
  gr.addColorStop(1, '#eafbe0');
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H * 0.62);
}

/** 太阳：多层光晕 + 柔光核心（右上角） */
function drawSun(g) {
  const sx = 866, sy = 108;
  /* 外层大光晕 */
  let gr = g.createRadialGradient(sx, sy, 10, sx, sy, 190);
  gr.addColorStop(0, 'rgba(255,244,180,0.9)');
  gr.addColorStop(0.4, 'rgba(255,235,140,0.45)');
  gr.addColorStop(1, 'rgba(255,235,140,0)');
  g.fillStyle = gr;
  g.beginPath(); g.arc(sx, sy, 190, 0, Math.PI * 2); g.fill();
  /* 光芒（柔和放射短棒，旋转错落） */
  g.save();
  g.translate(sx, sy);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.save();
    g.rotate(a);
    const ray = g.createLinearGradient(0, -92, 0, -128);
    ray.addColorStop(0, 'rgba(255,238,150,0.55)');
    ray.addColorStop(1, 'rgba(255,238,150,0)');
    g.fillStyle = ray;
    g.beginPath();
    g.moveTo(-9, -92); g.quadraticCurveTo(0, -132, 9, -92);
    g.quadraticCurveTo(0, -100, -9, -92);
    g.closePath(); g.fill();
    g.restore();
  }
  g.restore();
  /* 太阳本体：暖黄球体 + 内亮斑 */
  gr = g.createRadialGradient(sx - 10, sy - 12, 6, sx, sy, 62);
  gr.addColorStop(0, '#fffbe0');
  gr.addColorStop(0.55, '#ffe27a');
  gr.addColorStop(1, '#ffca3a');
  g.fillStyle = gr;
  g.beginPath(); g.arc(sx, sy, 60, 0, Math.PI * 2); g.fill();
}

/** 积云：多瓣有机鼓包 + 底部阴影层（静态大云） */
function drawCloudsStatic(g) {
  cloud(g, 150, 92, 1.05, 0.94);
  cloud(g, 560, 66, 0.82, 0.9);
  cloud(g, 1000, 168, 0.7, 0.88);
}

/** 单朵云：5-7 个鼓包叠加，上亮下影 */
function cloud(g, x, y, s, alpha) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.globalAlpha = alpha;
  /* 底影层 */
  g.fillStyle = 'rgba(150,190,220,0.55)';
  g.beginPath();
  g.ellipse(6, 16, 86, 26, 0, 0, Math.PI * 2); g.fill();
  /* 主体鼓包：中央大 + 两侧递减 */
  const puffs = [
    { dx: -58, dy: 4, r: 26 }, { dx: -26, dy: -14, r: 34 },
    { dx: 12, dy: -22, r: 40 }, { dx: 52, dy: -6, r: 30 }, { dx: 78, dy: 8, r: 22 },
  ];
  for (const p of puffs) {
    const gr = g.createRadialGradient(p.dx - p.r * 0.3, p.dy - p.r * 0.4, p.r * 0.2, p.dx, p.dy, p.r * 1.25);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.72, '#f4faff');
    gr.addColorStop(1, '#dceafc');
    g.fillStyle = gr;
    g.beginPath(); g.arc(p.dx, p.dy, p.r, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/* ------------------------------- 远山 ------------------------------- */
function drawHills(g) {
  /* 远山带 */
  let gr = g.createLinearGradient(0, 250, 0, 420);
  gr.addColorStop(0, '#b5dd8a');
  gr.addColorStop(1, '#93c464');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 360);
  g.quadraticCurveTo(160, 268, 340, 330);
  g.quadraticCurveTo(470, 372, 620, 322);
  g.quadraticCurveTo(800, 262, 1024, 348);
  g.lineTo(W, 470); g.lineTo(0, 470);
  g.closePath(); g.fill();
  /* 近草坡 */
  gr = g.createLinearGradient(0, 340, 0, 520);
  gr.addColorStop(0, '#8cc45e');
  gr.addColorStop(1, '#6fae42');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 430);
  g.quadraticCurveTo(240, 366, 520, 414);
  g.quadraticCurveTo(760, 452, 1024, 408);
  g.lineTo(W, 560); g.lineTo(0, 560);
  g.closePath(); g.fill();
  /* 干草垛点缀 */
  hayBale(g, 770, 386, 1.0);
  hayBale(g, 905, 372, 0.78);
}

/** 干草垛：椭圆草卷 + 螺旋纹理 + 投影 */
function hayBale(g, x, y, s) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(70,110,40,0.35)';
  g.beginPath(); g.ellipse(4, 16, 46, 12, 0, 0, Math.PI * 2); g.fill();
  const gr = g.createLinearGradient(0, -22, 0, 18);
  gr.addColorStop(0, '#f0cd7a');
  gr.addColorStop(1, '#d1a54e');
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(160,120,50,0.5)'; g.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.ellipse(0, 0, 34 - i * 11, 19 - i * 6.2, 0, 0.2, Math.PI * 1.9);
    g.stroke();
  }
  g.restore();
}

/* ------------------------------- 谷仓 ------------------------------- */
/** 红谷仓 + 小风车：远景标志物（有机造型 + 木板纹理） */
function drawBarn(g) {
  const bx = 74, by = 300;   // 基准（左中景草坡上）
  g.save();
  g.translate(bx, by);
  /* 投影 */
  g.fillStyle = 'rgba(70,110,40,0.4)';
  g.beginPath(); g.ellipse(58, 62, 86, 12, 0, 0, Math.PI * 2); g.fill();
  /* 主体：谷仓红渐变 + 白色滚边 */
  const gr = g.createLinearGradient(0, -60, 0, 62);
  gr.addColorStop(0, '#e0604a');
  gr.addColorStop(1, '#b83c2c');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-52, 60);
  g.lineTo(-52, -18);
  g.quadraticCurveTo(-50, -34, -36, -42);
  g.lineTo(-6, -62);
  g.quadraticCurveTo(0, -66, 6, -62);
  g.lineTo(58, -26);
  g.quadraticCurveTo(66, -22, 66, -12);
  g.lineTo(66, 60);
  g.closePath(); g.fill();
  /* 屋顶板条阴影线 */
  g.strokeStyle = 'rgba(90,20,10,0.35)'; g.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-46 + i * 2, -8 - i * 11);
    g.lineTo(60 + i * 1.6, -44 + i * 6);
    g.stroke();
  }
  /* 大门：白滚边 + X 撑 */
  g.fillStyle = '#f6e8cf';
  g.fillRect(10, 6, 34, 54);
  g.fillStyle = '#8a5a2b';
  g.fillRect(16, 12, 22, 48);
  g.strokeStyle = '#f6e8cf'; g.lineWidth = 3.4;
  g.beginPath();
  g.moveTo(16, 12); g.lineTo(38, 60);
  g.moveTo(38, 12); g.lineTo(16, 60);
  g.stroke();
  /* 圆窗 */
  g.fillStyle = '#fff3d9';
  g.beginPath(); g.arc(-26, -8, 9, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7c2418'; g.lineWidth = 2.6; g.stroke();
  /* 小风车 */
  windmill(g, 96, -44);
  g.restore();
}

/** 风车：塔身 + 四叶（受光面/背光面区分） */
function windmill(g, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#c9924e';
  g.beginPath();
  g.moveTo(-7, 44); g.lineTo(-4, -6); g.lineTo(4, -6); g.lineTo(7, 44);
  g.closePath(); g.fill();
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 42); g.stroke();
  for (let i = 0; i < 4; i++) {
    g.save();
    g.rotate((i * Math.PI) / 2 + 0.4);
    g.fillStyle = i % 2 ? '#ffe9b8' : '#e8b878';
    g.beginPath();
    g.moveTo(0, -4); g.lineTo(22, -10); g.lineTo(22, 2);
    g.quadraticCurveTo(10, 4, 0, 4);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,70,20,0.5)'; g.lineWidth = 1.4; g.stroke();
    g.restore();
  }
  g.fillStyle = '#7c4720';
  g.beginPath(); g.arc(0, -2, 3.4, 0, Math.PI * 2); g.fill();
  g.restore();
}

/* ------------------------------- 树丛 ------------------------------- */
/** 圆润果树丛：多球冠 + 高光 + 树干 */
function drawTrees(g) {
  tree(g, 948, 268, 1.06);
  tree(g, 224, 250, 0.72);
  tree(g, 628, 236, 0.6);
}

function tree(g, x, y, s) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  /* 树干 */
  const tg = g.createLinearGradient(-8, 0, 8, 0);
  tg.addColorStop(0, '#8a5a2b'); tg.addColorStop(0.5, '#a5713f'); tg.addColorStop(1, '#6b4420');
  g.fillStyle = tg;
  g.beginPath();
  g.moveTo(-9, 46); g.quadraticCurveTo(-6, 14, -7, 0);
  g.lineTo(7, 0); g.quadraticCurveTo(6, 14, 9, 46);
  g.closePath(); g.fill();
  /* 树冠：三团叠球，左上受光 */
  const blobs = [
    { dx: -30, dy: -22, r: 30 }, { dx: 30, dy: -20, r: 28 },
    { dx: 0, dy: -44, r: 34 }, { dx: 0, dy: -12, r: 30 },
  ];
  for (const b of blobs) {
    const gr = g.createRadialGradient(b.dx - b.r * 0.35, b.dy - b.r * 0.45, b.r * 0.15, b.dx, b.dy, b.r * 1.2);
    gr.addColorStop(0, '#7dbd4e');
    gr.addColorStop(0.7, '#5aa332');
    gr.addColorStop(1, '#47832a');
    g.fillStyle = gr;
    g.beginPath(); g.arc(b.dx, b.dy, b.r, 0, Math.PI * 2); g.fill();
  }
  /* 红果点缀 */
  g.fillStyle = '#e85d4a';
  for (const [ax, ay] of [[-20, -34], [12, -52], [34, -22], [-2, -20]]) {
    g.beginPath(); g.arc(ax, ay, 4.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.beginPath(); g.arc(ax - 1.4, ay - 1.4, 1.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e85d4a';
  }
  g.restore();
}

/* ------------------------------- 菜地 ------------------------------- */
/** 主场地：暖绿草地 + 土路小径 + 草地纹理笔触 */
function drawField(g) {
  const gr = g.createLinearGradient(0, 400, 0, H);
  gr.addColorStop(0, '#84bd52');
  gr.addColorStop(0.5, '#79b84a');
  gr.addColorStop(1, '#63a038');
  g.fillStyle = gr;
  g.fillRect(0, 400, W, H - 400);
  /* 土路：从左下蜿蜒到中右 */
  g.fillStyle = '#c9a06a';
  g.beginPath();
  g.moveTo(-10, 760);
  g.quadraticCurveTo(230, 700, 360, 690);
  g.quadraticCurveTo(560, 676, 640, 716);
  g.quadraticCurveTo(760, 772, 1034, 742);
  g.lineTo(1034, H + 10); g.lineTo(-10, H + 10);
  g.closePath(); g.fill();
  /* 路面斑点 */
  g.fillStyle = 'rgba(138,90,43,0.5)';
  for (let i = 0; i < 42; i++) {
    const px = rand(-10, W), py = rand(688, 766);
    if (py > 700 - Math.abs(px - 500) * 0.04) {
      g.beginPath(); g.ellipse(px, py, rand(3, 8), rand(2, 4), rand(0, 3), 0, Math.PI * 2); g.fill();
    }
  }
  /* 草地笔触：短弧线簇 */
  g.strokeStyle = 'rgba(70,130,40,0.5)';
  g.lineWidth = 2;
  for (let i = 0; i < 120; i++) {
    const px = rand(0, W), py = rand(410, 750);
    g.beginPath();
    g.moveTo(px, py);
    g.quadraticCurveTo(px + rand(-4, 4), py - 7, px + rand(-6, 6), py - 12);
    g.stroke();
  }
}

/* ------------------------------- 木栅栏 ------------------------------- */
/** 中景木栅栏：圆柱桩 + 双横杆 + 木纹 */
function drawFence(g) {
  const fy = 418;
  g.save();
  /* 横杆 */
  for (const [oy, h] of [[-16, 9], [6, 9]]) {
    const gr = g.createLinearGradient(0, fy + oy, 0, fy + oy + h);
    gr.addColorStop(0, '#d09a5c'); gr.addColorStop(1, '#a06a34');
    g.fillStyle = gr;
    g.fillRect(0, fy + oy, W, h);
  }
  /* 竖桩 */
  for (let x = 30; x < W; x += 96) {
    const gr = g.createLinearGradient(x - 7, 0, x + 7, 0);
    gr.addColorStop(0, '#b07a3f'); gr.addColorStop(0.5, '#d09a5c'); gr.addColorStop(1, '#8a5a2b');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x - 7, fy - 26);
    g.quadraticCurveTo(x, -30 + fy - 26 + 26, x + 7, fy - 26);   // 圆头桩顶
    g.lineTo(x + 7, fy + 26);
    g.quadraticCurveTo(x, fy + 30, x - 7, fy + 26);
    g.closePath(); g.fill();
    /* 木纹 */
    g.strokeStyle = 'rgba(110,66,26,0.4)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x - 2, fy - 20); g.lineTo(x - 2, fy + 22); g.stroke();
  }
  g.restore();
}

/* ------------------------------ 菜畦作物 ------------------------------ */
/** 菜畦：三行垄沟，种胡萝卜/卷心菜/南瓜（成排透视） */
function drawVeggies(g) {
  vegRow(g, 300, 462, 0.72, 'carrot', 6);
  vegRow(g, 760, 470, 0.7, 'cabbage', 5);
  vegRow(g, 210, 660, 1.0, 'pumpkin', 3);
  vegRow(g, 920, 556, 0.85, 'carrot', 4);
}

/** 一垄菜：垄土 + 成排作物 */
function vegRow(g, x, y, s, kind, n) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  /* 垄土 */
  const gr = g.createLinearGradient(0, -14, 0, 20);
  gr.addColorStop(0, '#a5713f'); gr.addColorStop(1, '#7c5127');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-150, 14);
  g.quadraticCurveTo(0, -22, 150, 14);
  g.quadraticCurveTo(0, 26, -150, 14);
  g.closePath(); g.fill();
  for (let i = 0; i < n; i++) {
    const ox = -110 + (220 / Math.max(1, n - 1)) * i;
    if (kind === 'carrot') carrotTop(g, ox, -6);
    else if (kind === 'cabbage') cabbage(g, ox, -4);
    else pumpkin(g, ox, 0);
  }
  g.restore();
}

/** 胡萝卜缨：羽状绿叶簇 + 半截橙萝卜露头 */
function carrotTop(g, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = '#e8802e';
  g.beginPath();
  g.moveTo(-7, 0); g.quadraticCurveTo(0, 4, 7, 0);
  g.quadraticCurveTo(5, 10, 0, 11); g.quadraticCurveTo(-5, 10, -7, 0);
  g.closePath(); g.fill();
  g.strokeStyle = '#4d8f2a'; g.lineWidth = 2.6; g.lineCap = 'round';
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(Math.sin(a) * 8, -12, Math.sin(a) * 15, -20);
    g.stroke();
  }
  g.restore();
}

/** 卷心菜：层叠菜叶球 + 叶脉 */
function cabbage(g, x, y) {
  g.save();
  g.translate(x, y);
  const gr = g.createRadialGradient(-5, -8, 3, 0, 0, 20);
  gr.addColorStop(0, '#9ed86e');
  gr.addColorStop(0.7, '#6fb544');
  gr.addColorStop(1, '#529231');
  g.fillStyle = gr;
  g.beginPath(); g.arc(0, 0, 17, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(46,92,28,0.55)'; g.lineWidth = 1.8;
  for (const a of [0.5, 1.3, 2.2, 3.0, 4.1, 5.2]) {
    g.beginPath();
    g.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
    g.quadraticCurveTo(Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 16, Math.sin(a) * 16);
    g.stroke();
  }
  g.restore();
}

/** 南瓜：扁球 + 瓣沟 + 藤蒂 */
function pumpkin(g, x, y) {
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(60,110,35,0.4)';
  g.beginPath(); g.ellipse(2, 12, 26, 7, 0, 0, Math.PI * 2); g.fill();
  const gr = g.createRadialGradient(-8, -8, 4, 0, 0, 26);
  gr.addColorStop(0, '#ffb84d');
  gr.addColorStop(0.65, '#f0902a');
  gr.addColorStop(1, '#c96a16');
  g.fillStyle = gr;
  g.beginPath(); g.ellipse(0, 0, 25, 19, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(160,80,15,0.6)'; g.lineWidth = 2;
  for (const ox of [-12, 0, 12]) {
    g.beginPath();
    g.ellipse(ox * 0.9, 0, 7, 18.4, 0, -Math.PI * 0.8, Math.PI * 0.8);
    g.stroke();
  }
  g.strokeStyle = '#4d8f2a'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(4, -25, 10, -26); g.stroke();
  g.restore();
}

/* ------------------------------ 稻草人 ------------------------------ */
/** 稻草人：木十字架 + 麻布头 + 草帽 + 补丁外套（中景右侧装饰） */
function drawScarecrow(g) {
  const sx = 556, sy = 386;
  g.save();
  g.translate(sx, sy);
  g.fillStyle = 'rgba(70,110,40,0.4)';
  g.beginPath(); g.ellipse(0, 66, 30, 8, 0, 0, Math.PI * 2); g.fill();
  /* 木杆 */
  g.strokeStyle = '#8a5a2b'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 62); g.lineTo(0, -34); g.stroke();
  g.lineWidth = 5.4;
  g.beginPath(); g.moveTo(-30, -12); g.lineTo(30, -16); g.stroke();
  /* 外套：蓝补丁布 */
  g.fillStyle = '#5a8fc4';
  g.beginPath();
  g.moveTo(-18, -10); g.quadraticCurveTo(-24, 24, -13, 46);
  g.lineTo(13, 46); g.quadraticCurveTo(24, 24, 18, -12);
  g.quadraticCurveTo(0, -20, -18, -10);
  g.closePath(); g.fill();
  g.fillStyle = '#e8b84a';      // 补丁
  g.fillRect(2, 14, 10, 10);
  g.strokeStyle = 'rgba(40,70,110,0.5)'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 44); g.stroke();
  /* 草手 */
  g.strokeStyle = '#d1a54e'; g.lineWidth = 2;
  for (const hx of [-30, 30]) {
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.moveTo(hx, -14); g.lineTo(hx + i * 3, -6 + Math.abs(i)); g.stroke();
    }
  }
  /* 头：麻布团 + 纽扣眼 + 缝嘴 */
  g.fillStyle = '#e9d3a0';
  g.beginPath(); g.arc(0, -30, 15, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b58c50'; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = '#5a3a18';
  g.beginPath(); g.arc(-5.4, -32, 2.2, 0, Math.PI * 2); g.arc(5.4, -32, 2.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#a06a34'; g.lineWidth = 1.8;
  g.beginPath(); g.moveTo(-5, -23); g.lineTo(5, -23); g.stroke();
  /* 草帽 */
  g.fillStyle = '#e8c46a';
  g.beginPath(); g.ellipse(0, -42, 24, 7, 0, 0, Math.PI * 2); g.fill();
  g.beginPath();
  g.moveTo(-12, -42); g.quadraticCurveTo(-11, -56, 0, -56);
  g.quadraticCurveTo(11, -56, 12, -42);
  g.closePath(); g.fill();
  g.fillStyle = '#c9982f';
  g.fillRect(-12, -46, 24, 4);
  /* 红头巾结 */
  g.fillStyle = '#e85d4a';
  g.beginPath(); g.moveTo(10, -50); g.lineTo(20, -46); g.lineTo(12, -42); g.closePath(); g.fill();
  g.restore();
}

/* ------------------------------ 花草点缀 ------------------------------ */
function drawFlowersStatic(g) {
  for (let i = 0; i < 26; i++) {
    const px = rand(10, W - 10), py = rand(430, 750);
    if (Math.abs(px - 505) < 120 && py > 540) continue;    // 避开中心坑位
    flower(g, px, py, rand(0.7, 1.15), ['#ff9ab0', '#ffc93f', '#ffffff', '#c79bf0'][i % 4]);
  }
  /* 草丛簇 */
  for (let i = 0; i < 30; i++) {
    tuft(g, rand(14, W - 14), rand(440, 756), rand(0.7, 1.2));
  }
}

/** 小花：五瓣 + 花心 + 茎叶 */
function flower(g, x, y, s, col) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.strokeStyle = '#4d8f2a'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(2, -7, 0, -13); g.stroke();
  g.fillStyle = '#5aa332';
  g.beginPath(); g.ellipse(3.4, -5, 4, 2, -0.5, 0, Math.PI * 2); g.fill();
  g.translate(0, -15);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(Math.cos(a) * 5, Math.sin(a) * 5, 4.6, 3.4, a, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#ffb020';
  g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** 草簇：三五根弯草 */
function tuft(g, x, y, s) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.strokeStyle = 'rgba(72,132,42,0.8)';
  g.lineWidth = 2.2; g.lineCap = 'round';
  for (const [dx, h, bend] of [[-6, 12, -4], [-2, 16, -2], [2, 14, 3], [6, 11, 5]]) {
    g.beginPath();
    g.moveTo(dx, 0);
    g.quadraticCurveTo(dx + bend, -h * 0.6, dx + bend * 2, -h);
    g.stroke();
  }
  g.restore();
}

/** 前景草沿：画面底部压一层深草边（增强纵深） */
function drawForegroundGrass(g) {
  const gr = g.createLinearGradient(0, H - 34, 0, H);
  gr.addColorStop(0, 'rgba(70,128,38,0)');
  gr.addColorStop(1, 'rgba(56,104,30,0.55)');
  g.fillStyle = gr;
  g.fillRect(0, H - 34, W, 34);
}

/* ============================== 动态层 ============================== */

/** 场景动态状态（云漂移 / 蝴蝶 / 花摇曳时钟） */
export const sceneAnim = {
  t: 0,
  clouds: [
    { x: 150, y: 92, s: 1.05, v: 7 },
    { x: 560, y: 66, s: 0.82, v: 10 },
    { x: 1000, y: 168, s: 0.7, v: 5 },
  ],
  butterflies: [
    { x: 260, y: 470, a: 0, v: 34, col: '#ff9ab0', r: 60, cx: 300, cy: 480 },
    { x: 700, y: 520, a: 2, v: 28, col: '#8fd8ff', r: 80, cx: 740, cy: 500 },
    { x: 430, y: 430, a: 4, v: 40, col: '#ffc93f', r: 50, cx: 460, cy: 440 },
  ],
};

/** 推进场景动画时钟 */
export function updateScene(dt) {
  sceneAnim.t += dt;
  for (const c of sceneAnim.clouds) {
    c.x += c.v * dt;
    if (c.x - 120 * c.s > W) c.x = -140 * c.s;
  }
  for (const b of sceneAnim.butterflies) {
    b.a += b.v * dt * 0.02;
    b.x = b.cx + Math.cos(b.a) * b.r;
    b.y = b.cy + Math.sin(b.a * 1.7) * b.r * 0.4;
  }
}

/** 绘制动态天空（云）—— 在静态层之上 */
export function drawSkyDynamic(g) {
  for (const c of sceneAnim.clouds) cloud(g, c.x, c.y, c.s, 0.9);
}

/** 绘制动态小生命（蝴蝶，前景层） */
export function drawCritters(g) {
  for (const b of sceneAnim.butterflies) {
    g.save();
    g.translate(b.x, b.y);
    const flap = Math.sin(sceneAnim.t * 14 + b.a * 3) * 0.7;
    /* 身体 */
    g.fillStyle = '#5a3a18';
    g.beginPath(); g.ellipse(0, 0, 2.2, 5.4, 0, 0, Math.PI * 2); g.fill();
    /* 双翅（扇动） */
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      g.rotate(flap * 0.5);
      g.fillStyle = b.col;
      g.beginPath();
      g.moveTo(1, -2);
      g.quadraticCurveTo(12, -12, 13, -2);
      g.quadraticCurveTo(12, 4, 2, 2);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath();
      g.ellipse(7, -4, 3.4, 2, -0.4, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    /* 触角 */
    g.strokeStyle = '#5a3a18'; g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-1, -5); g.quadraticCurveTo(-3, -9, -5, -10);
    g.moveTo(1, -5); g.quadraticCurveTo(3, -9, 5, -10);
    g.stroke();
    g.restore();
  }
}

/* ============================== 土丘坑位 ============================== */

/**
 * 绘制单个土丘的「洞口后层」（在角色之前调用）
 * @param {CanvasRenderingContext2D} g
 * @param {number} x 土丘中心 x
 * @param {number} y 土丘中心 y（地面基准）
 * @param {number} s 缩放
 */
export function drawMoundBack(g, x, y, s) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  /* 洞口：深色椭圆内阴影 */
  g.fillStyle = '#2a1808';
  g.beginPath(); g.ellipse(0, 0, 62, 22, 0, 0, Math.PI * 2); g.fill();
  const hole = g.createRadialGradient(0, -4, 4, 0, 0, 60);
  hole.addColorStop(0, '#120a02');
  hole.addColorStop(1, '#33200c');
  g.fillStyle = hole;
  g.beginPath(); g.ellipse(0, 0, 58, 20, 0, 0, Math.PI * 2); g.fill();
  g.restore();
}

/**
 * 绘制单个土丘的「前沿盖层」（在角色之后调用，遮住角色下半身）
 * 造型：半圆泥丘 + 草皮边 + 土块颗粒 + 裂纹
 */
export function drawMoundFront(g, x, y, s, tilt = 0) {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.rotate((tilt * Math.PI) / 180);
  /* 投影 */
  g.fillStyle = 'rgba(50,84,30,0.4)';
  g.beginPath(); g.ellipse(2, 14, 84, 18, 0, 0, Math.PI * 2); g.fill();
  /* 泥丘主体：上凸圆弧 */
  const gr = g.createLinearGradient(0, -58, 0, 18);
  gr.addColorStop(0, '#9c6b3d');
  gr.addColorStop(0.55, '#7c5127');
  gr.addColorStop(1, '#5f3d1c');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(-80, 12);
  g.quadraticCurveTo(-84, -34, -40, -52);
  g.quadraticCurveTo(0, -68, 40, -52);
  g.quadraticCurveTo(84, -34, 80, 12);
  g.quadraticCurveTo(0, 24, -80, 12);
  g.closePath(); g.fill();
  /* 顶部草皮边：翠绿波浪带 */
  g.fillStyle = '#5d9c36';
  g.beginPath();
  g.moveTo(-66, -40);
  for (let i = 0; i <= 8; i++) {
    const px = -66 + (132 / 8) * i;
    g.quadraticCurveTo(px - 8, -62 - (i % 2) * 7, px, -50 - (i % 2) * 5);
  }
  g.quadraticCurveTo(70, -44, 66, -40);
  g.quadraticCurveTo(0, -30, -66, -40);
  g.closePath(); g.fill();
  /* 泥土颗粒与裂纹 */
  g.fillStyle = 'rgba(60,38,14,0.5)';
  for (const [px, py, r] of [[-48, -18, 4], [-20, -34, 3], [18, -30, 3.4], [44, -14, 4.4], [-6, -10, 2.6], [30, -2, 3]]) {
    g.beginPath(); g.arc(px, py, r, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(52,32,12,0.45)'; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-30, -6); g.quadraticCurveTo(-18, -14, -6, -8);
  g.moveTo(14, -12); g.quadraticCurveTo(24, -4, 38, -8);
  g.stroke();
  /* 高光边 */
  g.strokeStyle = 'rgba(255,220,160,0.28)'; g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-58, -34); g.quadraticCurveTo(-20, -56, 24, -50);
  g.stroke();
  g.restore();
}

/** 场景总绘制入口：静态层 + 动态云（游戏每帧调用） */
export function drawScene(g) {
  if (!staticLayer) staticLayer = buildStatic();
  g.drawImage(staticLayer, 0, 0);
  drawSkyDynamic(g);
}
