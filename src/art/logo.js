/**
 * ============================================================================
 * logo.js —— 游戏 LOGO（画布绘制，开屏 / 主菜单 / 分享卡片共用）
 * ----------------------------------------------------------------------------
 * 造型：卡通厚描边标题字 "MOLE MASH" + 泥土底座 + 探头小鼹鼠 + 交叉木槌。
 * t 参数驱动待机动画（鼹鼠眨眼 / 轻微浮动），透明底不带白框。
 * ============================================================================
 */
import { toonText } from './util.js';
import { drawMole } from './mole.js';

/**
 * 绘制 LOGO
 * @param {CanvasRenderingContext2D} g
 * @param {number} x 左上 x
 * @param {number} y 左上 y
 * @param {number} w 目标宽度
 * @param {number} [t] 动画时钟（秒）
 * @param {{mole?:boolean}} [opts] 是否绘制鼹鼠装饰（分享卡片小尺寸可关）
 */
export function drawLogo(g, x, y, w, t = 0, opts = {}) {
  const scale = w / 620;
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);

  /* ---- 泥土底座椭圆 ---- */
  const baseY = 118;
  const baseGr = g.createLinearGradient(0, baseY - 20, 0, baseY + 24);
  baseGr.addColorStop(0, '#9c6b3d');
  baseGr.addColorStop(1, '#5f3d1c');
  g.fillStyle = baseGr;
  g.beginPath();
  g.ellipse(310, baseY + 8, 290, 36, 0, 0, Math.PI * 2);
  g.fill();
  /* 草皮点缀 */
  g.fillStyle = '#5d9c36';
  for (const [px, py, r] of [[70, baseY, 9], [180, baseY + 16, 7], [430, baseY + 18, 8], [540, baseY + 2, 9]]) {
    g.beginPath(); g.ellipse(px, py, r, r * 0.55, 0, 0, Math.PI * 2); g.fill();
  }

  /* ---- 主标题（双层描边厚字） ---- */
  const bob = Math.sin(t * 1.6) * 4;
  toonText(g, 'MOLE', 196, 78 + bob, 84, '#ffc93f', '#5a2c0a', 16);
  toonText(g, 'MASH', 428, 78 + bob, 84, '#ff8a5a', '#5a2c0a', 16);
  /* 顶部高光线 */
  g.save();
  g.font = '900 84px "Comic Sans MS","Comic Sans","Chalkboard SE","Microsoft YaHei",sans-serif';
  g.textAlign = 'center';
  g.globalAlpha = 0.5;
  g.fillStyle = '#fff3b0';
  g.fillText('MOLE', 196, 70 + bob);
  g.fillStyle = '#ffd9b0';
  g.fillText('MASH', 428, 70 + bob);
  g.restore();

  /* ---- 探头小鼹鼠（左侧装饰，待机眨眼） ---- */
  if (opts.mole !== false) {
    const blink = (Math.sin(t * 2.2) > 0.94) ? 0.12 : 1;
    g.save();
    g.translate(74, baseY - Math.abs(Math.sin(t * 1.3)) * 10);
    g.scale(0.62, 0.62 * blink);
    drawMole(g, 0, 0, 1, { p: 1, pose: 'idle', t });
    g.restore();
  }

  /* ---- 交叉小木槌（右侧装饰） ---- */
  g.save();
  g.translate(548, baseY - 6);
  for (const a of [-0.6, 0.6]) {
    g.save();
    g.rotate(a);
    g.fillStyle = '#c9924e';
    if (g.roundRect) { g.beginPath(); g.roundRect(-5, -6, 10, 52, 5); g.fill(); }
    else g.fillRect(-5, -6, 10, 52);
    const hd = g.createLinearGradient(0, -46, 0, -12);
    hd.addColorStop(0, '#d09a5c'); hd.addColorStop(1, '#8a5a2b');
    g.fillStyle = hd;
    if (g.roundRect) { g.beginPath(); g.roundRect(-26, -48, 52, 34, 12); g.fill(); }
    else g.fillRect(-26, -48, 52, 34);
    g.strokeStyle = '#6b4420'; g.lineWidth = 2.4;
    if (g.roundRect) { g.beginPath(); g.roundRect(-26, -48, 52, 34, 12); g.stroke(); }
    g.restore();
  }
  g.restore();

  g.restore();
}
