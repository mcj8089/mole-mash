/**
 * ============================================================================
 * hud.js —— 游戏内 HUD（对齐原作布局：分数左上 / 倒计时进度条顶中）
 * ----------------------------------------------------------------------------
 *  · 分数木牌：左上角双钉木牌，得分滚动动画（大加分时弹跳）
 *  · 倒计时条：顶部藤蔓木框进度条（60 秒），最后 10 秒红脉冲 + HURRY!
 * 所有元素为完整设计造型（木纹/钉扣/高光），非极简线条占位。
 * ============================================================================
 */
import { W, roundRect, toonText, lerp, clamp } from './util.js';
import { t } from '../../config/locales.js';

class HUD {
  constructor() {
    this.score = 0;            // 显示用滚动分数
    this.target = 0;           // 目标分数
    this.bounce = 0;           // 加分弹跳时钟
    this.timeRatio = 1;        // 剩余时间比例 0-1
    this.lowPulse = 0;         // 最后阶段脉冲时钟
  }

  /** 设置目标分数（引擎得分变化时调用） */
  setScore(v) {
    if (v > this.target) this.bounce = 1;
    this.target = v;
  }

  /** 设置剩余时间比例（0-1） */
  setTime(ratio) { this.timeRatio = clamp(ratio, 0, 1); }

  update(dt) {
    /* 分数滚动 */
    this.score = lerp(this.score, this.target, 1 - Math.pow(0.0008, dt));
    if (Math.abs(this.score - this.target) < 0.6) this.score = this.target;
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 2.4);
    this.lowPulse += dt;
  }

  draw(g) {
    this.drawScoreSign(g);
    this.drawTimerBar(g);
  }

  /** 左上角分数木牌 */
  drawScoreSign(g) {
    const bx = 18, by = 14, bw = 218, bh = 64;
    const pop = 1 + Math.sin(this.bounce * Math.PI) * 0.09;
    g.save();
    g.translate(bx + bw / 2, by + bh / 2);
    g.scale(pop, pop);
    g.translate(-bw / 2, -bh / 2);
    /* 牌体：木板渐变 + 圆角 + 描边 */
    const gr = g.createLinearGradient(0, 0, 0, bh);
    gr.addColorStop(0, '#c98a4b');
    gr.addColorStop(0.55, '#a5642f');
    gr.addColorStop(1, '#7c4720');
    g.fillStyle = gr;
    roundRect(g, 0, 0, bw, bh, 16); g.fill();
    g.strokeStyle = '#5a2c0a'; g.lineWidth = 4;
    roundRect(g, 0, 0, bw, bh, 16); g.stroke();
    /* 木纹 */
    g.strokeStyle = 'rgba(80,44,12,0.35)'; g.lineWidth = 1.6;
    for (const wy of [20, 42]) {
      g.beginPath();
      g.moveTo(12, wy);
      g.quadraticCurveTo(bw / 2, wy - 4, bw - 12, wy);
      g.stroke();
    }
    /* 四角钉扣 */
    g.fillStyle = '#f3ddb2';
    for (const [px, py] of [[13, 13], [bw - 13, 13], [13, bh - 13], [bw - 13, bh - 13]]) {
      g.beginPath(); g.arc(px, py, 3.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(90,44,10,0.4)';
      g.beginPath(); g.arc(px + 1, py + 1, 1.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f3ddb2';
    }
    /* 标签 + 数字 */
    toonText(g, t('hudScore'), 84, 28, 17, '#f3ddb2', '#5a2c0a', 3);
    toonText(g, String(Math.round(this.score)), 84, 56, 30, '#ffc93f', '#5a2c0a', 5);
    g.restore();
  }

  /** 顶部倒计时条（木框 + 藤蔓装饰 + 时间数字） */
  drawTimerBar(g) {
    const bw = 430, bh = 34;
    const bx = W / 2 - bw / 2, by = 26;
    const remain = this.timeRatio;
    const low = remain < 10 / 60;
    /* 低时脉冲 */
    const pulse = low ? 1 + Math.sin(this.lowPulse * 8) * 0.04 : 1;
    g.save();
    g.translate(W / 2, by + bh / 2);
    g.scale(pulse, pulse);
    g.translate(-W / 2, -(by + bh / 2));
    /* 木框 */
    const fr = g.createLinearGradient(0, by - 3, 0, by + bh + 3);
    fr.addColorStop(0, '#a5642f');
    fr.addColorStop(1, '#7c4720');
    g.fillStyle = fr;
    roundRect(g, bx - 6, by - 6, bw + 12, bh + 12, 18); g.fill();
    g.strokeStyle = '#5a2c0a'; g.lineWidth = 3.4;
    roundRect(g, bx - 6, by - 6, bw + 12, bh + 12, 18); g.stroke();
    /* 槽底 */
    g.fillStyle = 'rgba(30,18,6,0.75)';
    roundRect(g, bx, by, bw, bh, 12); g.fill();
    /* 填充条：绿 → 黄 → 红随剩余时间 */
    const fw = Math.max(0, bw * remain);
    if (fw > 4) {
      let c0, c1;
      if (remain > 0.5) { c0 = '#8ed66a'; c1 = '#4d9c34'; }
      else if (remain > 0.2) { c0 = '#ffd24e'; c1 = '#e09a12'; }
      else { c0 = '#ff8a5a'; c1 = '#d83a24'; }
      const gr = g.createLinearGradient(0, by, 0, by + bh);
      gr.addColorStop(0, c0); gr.addColorStop(1, c1);
      g.fillStyle = gr;
      roundRect(g, bx, by, fw, bh, 12); g.fill();
      /* 流动高光纹 */
      g.save();
      roundRect(g, bx, by, fw, bh, 12);
      g.clip();
      g.fillStyle = 'rgba(255,255,255,0.22)';
      const flow = (this.lowPulse * 60) % 44;
      for (let x = -44 + flow; x < fw; x += 44) {
        g.beginPath();
        g.moveTo(bx + x, by + bh);
        g.lineTo(bx + x + 16, by);
        g.lineTo(bx + x + 30, by);
        g.lineTo(bx + x + 14, by + bh);
        g.closePath(); g.fill();
      }
      g.restore();
    }
    /* 时间数字（条内右侧） */
    const secs = Math.ceil(remain * 60);
    toonText(g, `${secs}s`, bx + bw - 42, by + bh / 2 + 9, 21, '#fff3d9', '#5a2c0a', 3.4);
    /* 左端小闹钟图标（完整造型） */
    g.save();
    g.translate(bx - 22, by + bh / 2);
    g.fillStyle = '#e85d4a';
    g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#8a1f14'; g.lineWidth = 2.6; g.stroke();
    /* 铃铛耳 */
    g.strokeStyle = '#8a1f14'; g.lineWidth = 3.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-11, -12); g.lineTo(-16, -17); g.moveTo(11, -12); g.lineTo(16, -17); g.stroke();
    /* 表盘 */
    g.fillStyle = '#fff3d9';
    g.beginPath(); g.arc(0, 0, 10.4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#5a2c0a'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -6); g.moveTo(0, 0); g.lineTo(4.4, 2);
    g.stroke();
    g.restore();
    g.restore();
    /* HURRY 提示 */
    if (low) {
      const a = 0.6 + Math.sin(this.lowPulse * 8) * 0.4;
      g.save();
      g.globalAlpha = a;
      toonText(g, t('hudTimeLow'), W / 2, by + bh + 34, 26, '#ff8a5a', '#5a2c0a', 4.5);
      g.restore();
    }
  }
}

export { HUD };
