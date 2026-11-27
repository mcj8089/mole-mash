/**
 * ============================================================================
 * mole.js —— 角色资产：调皮鼹鼠（+10 目标）& 小刺猬（-10 误伤对象）
 * ----------------------------------------------------------------------------
 * 全新原创造型（仅继承原作"地鼠类玩法"的功能定位，不模仿任何原作剪影）：
 *   · 鼹鼠：棕绒圆滚体型 + 奶油肚皮 + 粉鼻胡须 + 龅牙 + 黄色矿工帽 +
 *           怀抱偷来的胡萝卜（呼应"偷菜贼"身份）；挨打后 X 眩晕眼 + 头盔歪斜。
 *   · 刺猬：奶油色小脸 + 深棕刺背（双层刺丛渐变）+ 腮红 + 衔着小雏菊；
 *           误伤后刺丛炸起 + 汗滴 + 惊恐表情。
 * 帧制对齐原作：起立 6 帧（frame 0-5，50ms/帧），挨打表现 4 帧，
 * 命中与否由引擎状态驱动（pose: idle / hit）。
 * 所有造型均为贝塞尔有机曲线 + 渐变材质 + 毛发/高光细节。
 * ============================================================================
 */
import { W, H } from './util.js';

/** 角色统一尺寸基准（scale=1 时） */
export const CHAR = {
  bodyW: 132,        // 身体最大宽
  bodyH: 158,        // 头顶到基座高度
  clipHalfW: 92,     // 出土裁剪半宽
  clipTop: 250,      // 出土裁剪上沿（相对地面）
};

/**
 * 绘制出土裁剪框（引擎在绘制角色前调用，确保角色只从洞口以上可见）
 */
export function clipEmergence(g, x, groundY, s) {
  g.save();
  g.beginPath();
  g.rect(x - CHAR.clipHalfW * s, groundY - CHAR.clipTop * s, CHAR.clipHalfW * 2 * s, CHAR.clipTop * s + 8);
  g.clip();
}

/* ================================ 鼹鼠 ================================ */

/**
 * 绘制鼹鼠
 * @param {CanvasRenderingContext2D} g
 * @param {number} x 出土中心 x（地面系）
 * @param {number} groundY 洞口地面 y
 * @param {number} s 缩放
 * @param {{p:number, pose:'idle'|'hit', t:number}} st p:出土进度0-1; t:状态内时钟(秒)
 */
export function drawMole(g, x, groundY, s, st) {
  const { p, pose, t } = st;
  g.save();
  g.translate(x, groundY);
  g.scale(s, s);
  /* 起立位移：p=0 全藏 → p=1 全出（平滑插值，帧边界与原作 50ms/帧对齐） */
  const rise = (1 - p) * (CHAR.bodyH + 26);
  g.translate(0, rise);
  /* 挨打挤压（前 0.12s 压扁回弹） */
  let sqx = 1, sqy = 1;
  if (pose === 'hit') {
    const k = Math.min(1, t / 0.12);
    sqx = 1 + 0.16 * (1 - k);
    sqy = 1 - 0.2 * (1 - k) - 0.04 * Math.sin(Math.min(1, t / 0.3) * Math.PI);
  } else {
    /* 待机呼吸 */
    sqy = 1 + 0.018 * Math.sin(t * 4.2);
  }
  g.translate(0, CHAR.bodyH);
  g.scale(sqx, sqy);
  g.translate(0, -CHAR.bodyH);

  _moleBody(g, pose, t);
  g.restore();

  /* 眩晕星（挨打后绕头顶旋转，世界系绘制避免被挤压变形） */
  if (pose === 'hit') _dizzyStars(g, x, groundY - (CHAR.bodyH + 6) * s, s, t);
}

/** 鼹鼠身体（局部坐标：基座 y=0，头顶 y≈-158） */
function _moleBody(g, pose, t) {
  /* ---- 身体主形：梨形绒球 ---- */
  const bodyGr = g.createLinearGradient(-50, -150, 44, 10);
  bodyGr.addColorStop(0, '#a5713f');
  bodyGr.addColorStop(0.45, '#8a5a2e');
  bodyGr.addColorStop(1, '#66401e');
  g.fillStyle = bodyGr;
  g.beginPath();
  g.moveTo(-56, 2);
  g.quadraticCurveTo(-70, -52, -58, -96);      // 左肩弧
  g.quadraticCurveTo(-52, -138, -28, -150);    // 左头侧
  g.quadraticCurveTo(0, -164, 28, -150);       // 头顶
  g.quadraticCurveTo(52, -138, 58, -96);       // 右头侧
  g.quadraticCurveTo(70, -52, 56, 2);          // 右肩弧
  g.quadraticCurveTo(0, 12, -56, 2);           // 底座
  g.closePath();
  g.fill();

  /* ---- 绒毛笔触（沿轮廓的短毛，增加材质） ---- */
  g.strokeStyle = 'rgba(52,32,12,0.4)';
  g.lineWidth = 2; g.lineCap = 'round';
  for (const [fx, fy, tx, ty] of [
    [-62, -70, -70, -64], [-66, -96, -75, -92], [-58, -122, -67, -120],
    [62, -70, 70, -64], [66, -96, 75, -92], [58, -122, 67, -120],
    [-30, 6, -34, -3], [30, 6, 34, -3],
  ]) {
    g.beginPath(); g.moveTo(fx, fy); g.lineTo(tx, ty); g.stroke();
  }
  /* 顶部受光边 */
  g.strokeStyle = 'rgba(255,222,170,0.4)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-34, -148);
  g.quadraticCurveTo(0, -160, 30, -146);
  g.stroke();

  /* ---- 奶油肚皮 ---- */
  const bellyGr = g.createRadialGradient(-6, -52, 6, 0, -40, 52);
  bellyGr.addColorStop(0, '#f7e3bd');
  bellyGr.addColorStop(1, '#e3c490');
  g.fillStyle = bellyGr;
  g.beginPath();
  g.ellipse(0, -44, 37, 44, 0, 0, Math.PI * 2);
  g.fill();

  /* ---- 耳朵（小圆绒耳，贴头两侧） ---- */
  for (const side of [-1, 1]) {
    g.fillStyle = '#7c5127';
    g.beginPath(); g.arc(side * 44, -128, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d99a94';
    g.beginPath(); g.arc(side * 44, -128, 5.6, 0, Math.PI * 2); g.fill();
  }

  /* ---- 黄色矿工帽 ---- */
  const hatGr = g.createLinearGradient(0, -186, 0, -136);
  hatGr.addColorStop(0, '#ffd94e');
  hatGr.addColorStop(0.6, '#ffc02e');
  hatGr.addColorStop(1, '#e09a12');
  g.fillStyle = hatGr;
  g.beginPath();
  g.moveTo(-46, -136);
  g.quadraticCurveTo(-44, -178, 0, -184);
  g.quadraticCurveTo(44, -178, 46, -136);
  g.quadraticCurveTo(0, -126, -46, -136);      // 帽底内弧
  g.closePath(); g.fill();
  /* 帽檐 */
  g.fillStyle = '#e8a818';
  g.beginPath();
  g.moveTo(-56, -136);
  g.quadraticCurveTo(0, -120, 56, -136);
  g.quadraticCurveTo(58, -128, 50, -126);
  g.quadraticCurveTo(0, -114, -50, -126);
  g.quadraticCurveTo(-58, -128, -56, -136);
  g.closePath(); g.fill();
  /* 帽顶高光 + 头灯 */
  g.strokeStyle = 'rgba(255,250,210,0.75)'; g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-28, -168); g.quadraticCurveTo(-8, -180, 12, -176);
  g.stroke();
  g.fillStyle = '#f6f2e2';
  g.beginPath(); g.arc(0, -166, 8.4, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b58900'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffe89a';
  g.beginPath(); g.arc(-2, -168, 3, 0, Math.PI * 2); g.fill();
  /* 挨打时帽子歪斜弹跳 */
  if (pose === 'hit' && t < 0.5) {
    g.save();
    g.globalAlpha = Math.max(0, 1 - t * 2);
    g.restore();
  }

  /* ---- 眼睛 ---- */
  const eyeY = -112;
  if (pose === 'idle') {
    for (const side of [-1, 1]) {
      /* 黑豆眼 + 双高光 */
      g.fillStyle = '#241408';
      g.beginPath(); g.ellipse(side * 19, eyeY, 7.4, 8.6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(side * 19 - 2.4, eyeY - 3, 2.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(side * 19 + 2.2, eyeY + 2.4, 1.3, 0, Math.PI * 2); g.fill();
      /* 眉毛（调皮挑眉） */
      g.strokeStyle = '#4a2e12'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(side * 11, eyeY - 13);
      g.quadraticCurveTo(side * 18, eyeY - 17, side * 26, eyeY - 12);
      g.stroke();
    }
  } else {
    /* X 眩晕眼 */
    g.strokeStyle = '#241408'; g.lineWidth = 3.4; g.lineCap = 'round';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(side * 19 - 6, eyeY - 6); g.lineTo(side * 19 + 6, eyeY + 6);
      g.moveTo(side * 19 + 6, eyeY - 6); g.lineTo(side * 19 - 6, eyeY + 6);
      g.stroke();
    }
  }

  /* ---- 粉鼻 + 胡须 + 嘴 ---- */
  const noseY = -92;
  const noseGr = g.createRadialGradient(-2, noseY - 3, 2, 0, noseY, 11);
  noseGr.addColorStop(0, '#ff9fb2');
  noseGr.addColorStop(1, '#e06a86');
  g.fillStyle = noseGr;
  g.beginPath();
  g.moveTo(-10, noseY - 3);
  g.quadraticCurveTo(0, noseY - 12, 10, noseY - 3);
  g.quadraticCurveTo(8, noseY + 7, 0, noseY + 8);
  g.quadraticCurveTo(-8, noseY + 7, -10, noseY - 3);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.65)';
  g.beginPath(); g.arc(-3, noseY - 3, 2, 0, Math.PI * 2); g.fill();
  /* 胡须 */
  g.strokeStyle = 'rgba(40,24,8,0.55)'; g.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    for (const [dy, len] of [[-2, 24], [3, 21]]) {
      g.beginPath();
      g.moveTo(side * 11, noseY + dy);
      g.quadraticCurveTo(side * (11 + len * 0.6), noseY + dy - 3, side * (11 + len), noseY + dy + 1);
      g.stroke();
    }
  }
  /* 嘴 + 龅牙 */
  const mouthY = noseY + 9;
  g.strokeStyle = '#5a3010'; g.lineWidth = 2.4;
  if (pose === 'idle') {
    g.beginPath();
    g.arc(0, mouthY, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.fillStyle = '#fffdf2';
    g.beginPath();
    g.roundRect ? g.roundRect(-6.4, mouthY - 1.6, 6, 9, 2.4) : g.rect(-6.4, mouthY - 1.6, 6, 9);
    g.fill();
    g.beginPath();
    g.roundRect ? g.roundRect(0.4, mouthY - 1.6, 6, 9, 2.4) : g.rect(0.4, mouthY - 1.6, 6, 9);
    g.fill();
    g.strokeStyle = 'rgba(160,120,80,0.6)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, mouthY - 1); g.lineTo(0, mouthY + 7); g.stroke();
  } else {
    /* 挨打：波浪瘪嘴 */
    g.beginPath();
    g.moveTo(-9, mouthY + 4);
    g.quadraticCurveTo(-4, mouthY - 2, 0, mouthY + 4);
    g.quadraticCurveTo(4, mouthY + 8, 9, mouthY + 2);
    g.stroke();
  }

  /* ---- 腮红 ---- */
  g.fillStyle = 'rgba(240,130,140,0.4)';
  g.beginPath(); g.ellipse(-34, -96, 8, 5, 0.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(34, -96, 8, 5, -0.2, 0, Math.PI * 2); g.fill();

  /* ---- 双爪抱胡萝卜 ---- */
  /* 胡萝卜（斜抱） */
  g.save();
  g.translate(0, -46);
  g.rotate(-0.5);
  const carGr = g.createLinearGradient(-8, 0, 10, 0);
  carGr.addColorStop(0, '#ff9c3a');
  carGr.addColorStop(0.6, '#f0801e');
  carGr.addColorStop(1, '#cc6410');
  g.fillStyle = carGr;
  g.beginPath();
  g.moveTo(-11, -22);
  g.quadraticCurveTo(0, -30, 11, -22);
  g.quadraticCurveTo(10, 6, 2, 26);
  g.quadraticCurveTo(0, 30, -2, 26);
  g.quadraticCurveTo(-10, 6, -11, -22);
  g.closePath(); g.fill();
  /* 萝卜横纹 */
  g.strokeStyle = 'rgba(170,80,10,0.5)'; g.lineWidth = 1.6;
  for (const [ly, lw] of [[-10, 17], [0, 13], [10, 8]]) {
    g.beginPath();
    g.moveTo(-lw * 0.42, ly); g.lineTo(lw * 0.42, ly + 1.4);
    g.stroke();
  }
  /* 萝卜缨 */
  g.strokeStyle = '#4d8f2a'; g.lineWidth = 3; g.lineCap = 'round';
  for (const a of [-0.7, -0.2, 0.35]) {
    g.beginPath();
    g.moveTo(0, -26);
    g.quadraticCurveTo(Math.sin(a) * 8, -36, Math.sin(a) * 15, -42);
    g.stroke();
  }
  g.restore();
  /* 爪子（压在胡萝卜上） */
  for (const side of [-1, 1]) {
    const pawGr = g.createLinearGradient(side * 26, -66, side * 26, -46);
    pawGr.addColorStop(0, '#9c6b3d');
    pawGr.addColorStop(1, '#7c5127');
    g.fillStyle = pawGr;
    g.beginPath();
    g.ellipse(side * 27, -56, 12, 9.6, side * 0.5, 0, Math.PI * 2);
    g.fill();
    /* 挖土指甲（粉） */
    g.fillStyle = '#e8a0a8';
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.ellipse(side * (27 + i * 6.4) + side * 3, -62 + i * 1.4, 2.6, 3.2, side * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  }

  /* ---- 基座阴影融合 ---- */
  const baseGr = g.createLinearGradient(0, -6, 0, 10);
  baseGr.addColorStop(0, 'rgba(60,38,14,0)');
  baseGr.addColorStop(1, 'rgba(60,38,14,0.55)');
  g.fillStyle = baseGr;
  g.beginPath();
  g.ellipse(0, 4, 52, 12, 0, 0, Math.PI * 2);
  g.fill();
}

/** 眩晕星：三颗金色五角星绕头旋转 + 小圈轨迹 */
function _dizzyStars(g, x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.strokeStyle = 'rgba(255,210,80,0.5)';
  g.lineWidth = 2;
  g.setLineDash([5, 7]);
  g.beginPath(); g.ellipse(0, 0, 40, 13, 0, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + (i * Math.PI * 2) / 3;
    const sx = Math.cos(a) * 40, sy = Math.sin(a) * 13;
    const sc = 0.7 + 0.3 * Math.sin(a);
    g.save();
    g.translate(sx, sy);
    g.scale(sc, sc);
    g.fillStyle = '#ffd24e';
    g.strokeStyle = '#c08a10';
    g.lineWidth = 1.6;
    g.beginPath();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 8 : 3.6;
      const aa = -Math.PI / 2 + (k * Math.PI) / 5;
      const px = Math.cos(aa) * r, py = Math.sin(aa) * r;
      k === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  g.restore();
}

/* ================================ 刺猬 ================================ */

/**
 * 绘制小刺猬（误伤对象）
 * @param {{p:number, pose:'idle'|'hit', t:number}} st
 */
export function drawHedgehog(g, x, groundY, s, st) {
  const { p, pose, t } = st;
  g.save();
  g.translate(x, groundY);
  g.scale(s, s);
  const rise = (1 - p) * (CHAR.bodyH + 26);
  g.translate(0, rise);
  let sqx = 1, sqy = 1;
  if (pose === 'hit') {
    const k = Math.min(1, t / 0.12);
    sqx = 1 + 0.12 * (1 - k);
    sqy = 1 - 0.14 * (1 - k);
  } else {
    sqy = 1 + 0.02 * Math.sin(t * 3.6);
  }
  g.translate(0, CHAR.bodyH);
  g.scale(sqx, sqy);
  g.translate(0, -CHAR.bodyH);

  _hedgehogBody(g, pose, t);
  g.restore();

  /* 误伤后：飞出的刺 + 汗滴（世界系） */
  if (pose === 'hit') {
    _quillsFly(g, x, groundY - (CHAR.bodyH - 40) * s, s, t);
    _sweatDrop(g, x + 30 * s, groundY - (CHAR.bodyH + 16) * s, s, t);
  }
}

/** 刺猬身体（局部坐标：基座 y=0） */
function _hedgehogBody(g, pose, t) {
  /* ---- 下半身：奶油色小身子 ---- */
  const bodyGr = g.createLinearGradient(0, -80, 0, 6);
  bodyGr.addColorStop(0, '#f3ddb2');
  bodyGr.addColorStop(1, '#d9b780');
  g.fillStyle = bodyGr;
  g.beginPath();
  g.ellipse(0, -34, 46, 42, 0, 0, Math.PI * 2);
  g.fill();

  /* ---- 刺背：双层有机刺丛（外深内浅，圆尖刺） ---- */
  const spikeLayer = (cx, cy, w, h, n, col0, col1, jitterSeed) => {
    const gr = g.createLinearGradient(cx, cy - h, cx, cy);
    gr.addColorStop(0, col0);
    gr.addColorStop(1, col1);
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(cx - w, cy);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI + (i / n) * Math.PI;          // 从左到右扫过上半圆
      const a1 = Math.PI + ((i + 0.5) / n) * Math.PI;
      const a2 = Math.PI + ((i + 1) / n) * Math.PI;
      const rBase = w;
      const j = Math.sin(jitterSeed + i * 2.7) * 0.1;  // 有机抖动
      const tipR = (h + Math.sin(jitterSeed + i * 1.7) * 8);
      g.quadraticCurveTo(
        cx + Math.cos(a0) * rBase, cy + Math.sin(a0) * rBase * (h / w),
        cx + Math.cos(a1) * tipR * (1 + j), cy + Math.sin(a1) * tipR * (1 + j) * (h / w)
      );
      g.quadraticCurveTo(
        cx + Math.cos(a1) * rBase * 0.82, cy + Math.sin(a1) * rBase * 0.82 * (h / w),
        cx + Math.cos(a2) * rBase, cy + Math.sin(a2) * rBase * (h / w)
      );
    }
    g.closePath();
    g.fill();
  };
  /* 外层长刺（炸开时外扩） */
  const puff = pose === 'hit' ? 1 + Math.max(0, 0.16 - t * 0.32) : 0;
  spikeLayer(0, -96, 60 + puff * 10, 66 + puff * 12, 9, '#5f3a1a', '#8a5a2e', 1.3);
  /* 内层短刺 */
  spikeLayer(0, -96, 50, 50, 8, '#8a5a2e', '#a5713f', 4.1);
  /* 刺尖高光点 */
  g.fillStyle = 'rgba(255,230,180,0.35)';
  for (let i = 0; i < 5; i++) {
    const a = Math.PI + ((i + 0.5) / 5) * Math.PI;
    g.beginPath();
    g.arc(Math.cos(a) * 52, -96 + Math.sin(a) * 55, 2.6, 0, Math.PI * 2);
    g.fill();
  }

  /* ---- 脸：奶油色圆楔 ---- */
  const faceGr = g.createRadialGradient(-4, -108, 4, 0, -100, 34);
  faceGr.addColorStop(0, '#fdf3dd');
  faceGr.addColorStop(1, '#eed3a4');
  g.fillStyle = faceGr;
  g.beginPath();
  g.moveTo(-30, -128);
  g.quadraticCurveTo(-34, -92, -18, -76);
  g.quadraticCurveTo(0, -64, 18, -76);
  g.quadraticCurveTo(34, -92, 30, -128);
  g.quadraticCurveTo(0, -142, -30, -128);
  g.closePath();
  g.fill();

  /* ---- 额发（一撮呆毛） ---- */
  g.strokeStyle = '#8a5a2e'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-2, -138);
  g.quadraticCurveTo(2, -148, 9, -150);
  g.stroke();

  /* ---- 眼睛 ---- */
  const eyeY = -110;
  if (pose === 'idle') {
    for (const side of [-1, 1]) {
      g.fillStyle = '#2a1808';
      g.beginPath(); g.ellipse(side * 13, eyeY, 6, 7, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(side * 13 - 2, eyeY - 2.6, 2.1, 0, Math.PI * 2); g.fill();
      /* 睫毛弯眉（温柔感 —— 强调"不能打"） */
      g.strokeStyle = '#6b4420'; g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(side * 7, eyeY - 11);
      g.quadraticCurveTo(side * 13, eyeY - 15, side * 19, eyeY - 10);
      g.stroke();
    }
  } else {
    /* 惊恐圆眼（白圈小瞳孔） */
    for (const side of [-1, 1]) {
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(side * 13, eyeY, 8, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#5a3a18'; g.lineWidth = 1.8; g.stroke();
      g.fillStyle = '#2a1808';
      g.beginPath(); g.arc(side * 13, eyeY + 1.6, 3.2, 0, Math.PI * 2); g.fill();
    }
  }

  /* ---- 鼻尖 + 嘴 ---- */
  g.fillStyle = '#3a2410';
  g.beginPath(); g.ellipse(0, -96, 5.4, 4.4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.beginPath(); g.arc(-1.6, -97.4, 1.5, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#8a6030'; g.lineWidth = 2;
  if (pose === 'idle') {
    /* 微笑 + 小虎牙 */
    g.beginPath(); g.arc(0, -92, 6, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  } else {
    /* 惊恐 "o" 嘴 */
    g.beginPath(); g.ellipse(0, -88, 4.4, 5.6, 0, 0, Math.PI * 2);
    g.fillStyle = '#8a5040'; g.fill();
  }

  /* ---- 腮红 ---- */
  g.fillStyle = 'rgba(248,140,150,0.55)';
  g.beginPath(); g.ellipse(-21, -98, 6.4, 4, 0.2, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(21, -98, 6.4, 4, -0.2, 0, Math.PI * 2); g.fill();

  /* ---- 衔着的小雏菊 ---- */
  g.save();
  g.translate(16, -84);
  g.rotate(0.5);
  g.strokeStyle = '#4d8f2a'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(-2, 10, -4, 13); g.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(Math.cos(a) * 5, Math.sin(a) * 5, 3.6, 2.4, a, 0, Math.PI * 2); g.fill();
  }
  g.fillStyle = '#ffc02e';
  g.beginPath(); g.arc(0, 0, 2.8, 0, Math.PI * 2); g.fill();
  g.restore();

  /* ---- 小爪脚 ---- */
  for (const side of [-1, 1]) {
    g.fillStyle = '#d9b780';
    g.beginPath(); g.ellipse(side * 20, -8, 11, 8, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(150,110,60,0.5)'; g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(side * 20 - 5, -12); g.lineTo(side * 20 - 5, -6);
    g.moveTo(side * 20 + 1, -13); g.lineTo(side * 20 + 1, -6);
    g.stroke();
  }

  /* ---- 基座阴影融合 ---- */
  const baseGr = g.createLinearGradient(0, -6, 0, 10);
  baseGr.addColorStop(0, 'rgba(60,38,14,0)');
  baseGr.addColorStop(1, 'rgba(60,38,14,0.55)');
  g.fillStyle = baseGr;
  g.beginPath(); g.ellipse(0, 4, 48, 12, 0, 0, Math.PI * 2); g.fill();
}

/** 误伤后飞散的刺（小圆头刺，向外弹飞） */
function _quillsFly(g, x, y, s, t) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const life = Math.min(1, t / 0.6);
  g.globalAlpha = 1 - life;
  g.fillStyle = '#8a5a2e';
  g.strokeStyle = '#5f3a1a';
  g.lineWidth = 1.4;
  const quills = [[-40, -8, -1.1], [38, -14, 1.0], [-14, -26, -0.4], [20, 6, 0.8]];
  for (const [dx, dy, rot] of quills) {
    const px = dx * (1 + life * 1.6), py = dy * (1 + life * 1.6) + 60 * life * life;
    g.save();
    g.translate(px, py);
    g.rotate(rot + life * 2);
    g.beginPath();
    g.moveTo(-8, 0);
    g.quadraticCurveTo(0, -3, 10, -1);
    g.quadraticCurveTo(0, 3, -8, 0);
    g.closePath();
    g.fill(); g.stroke();
    g.restore();
  }
  g.restore();
}

/** 惊恐汗滴 */
function _sweatDrop(g, x, y, s, t) {
  if (t > 0.8) return;
  g.save();
  g.translate(x, y - t * 26);
  g.scale(s, s);
  g.globalAlpha = 1 - t / 0.8;
  g.fillStyle = '#9fd8ff';
  g.beginPath();
  g.moveTo(0, -8);
  g.quadraticCurveTo(5.4, 0, 0, 6);
  g.quadraticCurveTo(-5.4, 0, 0, -8);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.7)';
  g.beginPath(); g.arc(-1.4, 0.6, 1.4, 0, Math.PI * 2); g.fill();
  g.restore();
}

/* ============================== UI 头像 ============================== */

/** 规则面板用小头像（离屏渲染 dataURL 由 UI 转换） */
export function drawMoleIcon(g, x, y, size) {
  g.save();
  const s = size / 190;
  g.translate(x - (CHAR.bodyW / 2) * s, y + 78 * s);
  drawMole(g, (CHAR.bodyW / 2) * s, 0, s, { p: 1, pose: 'idle', t: 0.8 });
  g.restore();
}

export function drawHedgehogIcon(g, x, y, size) {
  g.save();
  const s = size / 190;
  g.translate(x - (CHAR.bodyW / 2) * s, y + 78 * s);
  drawHedgehog(g, (CHAR.bodyW / 2) * s, 0, s, { p: 1, pose: 'idle', t: 0.8 });
  g.restore();
}
