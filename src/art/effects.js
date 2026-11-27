/**
 * ============================================================================
 * effects.js —— 打击特效系统（炫酷爆破 + 破碎表现）
 * ----------------------------------------------------------------------------
 * 覆盖：
 *   · 木槌挥击：卡通木槌从举起 70° 砸下 → 冲击停顿 → 淡出（每次点击必现）
 *   · 泥土爆破：不规则泥块 + 土屑 + 尘雾环（命中鼹鼠时爆开）
 *   · 冲击星星：金色五角星爆散旋转
 *   · 分数飘字：+10 / -10 / MISS 上浮渐隐
 *   · 荧光光环：引导跟随圈 / 命中冲击圈
 *   · 屏幕震动：命中 / 误伤两种强度（表现层，不影响判定）
 * 全部粒子为带旋转/重力/形变的完整造型，非几何占位。
 * ============================================================================
 */
import { W, H, rand, randInt, ease } from './util.js';

class FXSystem {
  constructor() {
    this.dirts = [];       // 泥块粒子
    this.dusts = [];       // 土屑尘雾
    this.stars = [];       // 冲击星
    this.popups = [];      // 分数飘字
    this.rings = [];       // 光环/冲击圈
    this.mallets = [];     // 木槌挥击
    this.shakeAmp = 0;     // 当前震动幅度
    this.shakeT = 0;
  }

  /* ------------------------- 发射 API ------------------------- */

  /** 泥土爆破：泥块（旋转抛物线）+ 尘雾 + 冲击圈 */
  spawnDirt(x, y, s = 1, big = true) {
    const n = big ? 14 : 8;
    for (let i = 0; i < n; i++) {
      const a = rand(-Math.PI * 0.92, -Math.PI * 0.08);
      const v = rand(160, 330) * (big ? 1 : 0.7);
      this.dirts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        rot: rand(0, Math.PI * 2), vr: rand(-9, 9),
        w: rand(7, 15) * s, h: rand(5, 10) * s,
        col: ['#8a5a2b', '#a5713f', '#6b4420', '#7c5127'][randInt(0, 3)],
        life: 0, ttl: rand(0.55, 0.9),
      });
    }
    for (let i = 0; i < (big ? 8 : 5); i++) {
      this.dusts.push({
        x: x + rand(-16, 16), y: y + rand(-8, 4),
        vx: rand(-46, 46), vy: rand(-60, -18),
        r: rand(8, 17) * s, life: 0, ttl: rand(0.5, 0.85),
      });
    }
    this.spawnRing(x, y - 10, { r: big ? 64 : 40, color: 'rgba(255,240,200,0.9)', ttl: 0.32 });
  }

  /** 金星爆散 */
  spawnStars(x, y, s = 1) {
    for (let i = 0; i < 6; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(120, 260);
      this.stars.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
        rot: rand(0, Math.PI * 2), vr: rand(-12, 12),
        r: rand(8, 14) * s, life: 0, ttl: rand(0.45, 0.7),
      });
    }
  }

  /** 分数飘字（+10 / -10 / MISS） */
  popup(x, y, text, color, size = 44) {
    this.popups.push({ x, y, text, color, size, life: 0, ttl: 0.9 });
  }

  /** 光环（follow 传对象时跟随其坐标；guideOwn 标记引导所有权） */
  spawnRing(x, y, opts = {}) {
    this.rings.push({
      x, y, r: opts.r || 40, color: opts.color || '#ffc93f',
      ttl: opts.ttl || 0.4, life: 0,
      follow: opts.follow || null, guideOwn: !!opts.guideOwn,
    });
  }

  /** 挥槌（每次点击调用）：phase 由木槌自身动画驱动 */
  swingMallet(x, y, s = 1) {
    this.mallets.push({ x, y, s, life: 0, ttl: 0.34, hitDone: false });
  }

  /** 屏幕震动 */
  shake(amp) { this.shakeAmp = Math.max(this.shakeAmp, amp); this.shakeT = 0; }

  /* ------------------------- 帧更新 ------------------------- */
  update(dt) {
    const step = (arr, fn) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        p.life += dt;
        if (p.life >= p.ttl) { arr.splice(i, 1); continue; }
        fn && fn(p, dt);
      }
    };
    step(this.dirts, (p, dt) => {
      p.vy += 620 * dt;                 // 重力
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    });
    step(this.dusts, (p, dt) => {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.94; p.r += 26 * dt;     // 尘雾扩散
    });
    step(this.stars, (p, dt) => {
      p.vy += 480 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    });
    step(this.popups);
    step(this.rings);
    step(this.mallets);
    /* 震动衰减 */
    this.shakeT += dt;
    this.shakeAmp *= Math.pow(0.0015, dt);
    if (this.shakeAmp < 0.3) this.shakeAmp = 0;
  }

  /** 当前震动偏移（引擎在绘制世界前 translate） */
  shakeOffset() {
    if (this.shakeAmp <= 0) return { x: 0, y: 0 };
    return {
      x: rand(-this.shakeAmp, this.shakeAmp),
      y: rand(-this.shakeAmp, this.shakeAmp),
    };
  }

  /* ------------------------- 绘制 ------------------------- */

  /** 世界层特效（在角色之后、HUD 之前绘制） */
  draw(g) {
    /* 尘雾（底层） */
    for (const p of this.dusts) {
      const a = 1 - p.life / p.ttl;
      g.fillStyle = `rgba(190,150,100,${0.4 * a})`;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
    /* 泥块：不规则圆角碎块，带受光面 */
    for (const p of this.dirts) {
      const a = 1 - Math.pow(p.life / p.ttl, 2);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = a;
      g.fillStyle = p.col;
      g.beginPath();
      g.moveTo(-p.w / 2, 0);
      g.quadraticCurveTo(-p.w / 2, -p.h / 2, 0, -p.h / 2);
      g.quadraticCurveTo(p.w / 2, -p.h / 2, p.w / 2, 0);
      g.quadraticCurveTo(p.w / 3, p.h / 2, 0, p.h / 2);
      g.quadraticCurveTo(-p.w / 3, p.h / 2, -p.w / 2, 0);
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,225,170,0.35)';
      g.beginPath(); g.ellipse(-p.w * 0.15, -p.h * 0.2, p.w * 0.22, p.h * 0.16, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
    /* 冲击星 */
    for (const p of this.stars) {
      const a = 1 - p.life / p.ttl;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.globalAlpha = a;
      const gr = 0.6 + 0.4 * Math.sin(p.life * 30);
      g.fillStyle = gr > 0.7 ? '#fff3b0' : '#ffc93f';
      g.strokeStyle = '#c08a10'; g.lineWidth = 1.6;
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 === 0 ? p.r : p.r * 0.44;
        const aa = -Math.PI / 2 + (k * Math.PI) / 5;
        const px = Math.cos(aa) * r, py = Math.sin(aa) * r;
        k === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
      }
      g.closePath(); g.fill(); g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
    /* 光环 */
    for (const p of this.rings) {
      const k = p.life / p.ttl;
      const x = p.follow ? p.follow.drawX ?? p.follow.x : p.x;
      const y = p.follow ? p.follow.drawY ?? p.follow.y : p.y;
      g.strokeStyle = p.color;
      g.globalAlpha = 1 - k;
      g.lineWidth = 5 * (1 - k) + 1.5;
      g.beginPath();
      g.arc(x, y, p.r * (0.6 + ease.outQuad(k) * 0.8), 0, Math.PI * 2);
      g.stroke();
      g.globalAlpha = 1;
    }
    /* 分数飘字 */
    for (const p of this.popups) {
      const k = p.life / p.ttl;
      const y = p.y - ease.outQuad(k) * 46;
      g.save();
      g.globalAlpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
      const sc = 1 + 0.35 * Math.max(0, 1 - p.life / 0.18);
      g.translate(p.x, y);
      g.scale(sc, sc);
      g.font = `900 ${p.size}px "Comic Sans MS","Comic Sans","Microsoft YaHei",sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = p.size / 5.2;
      g.strokeStyle = p.color === '#ffd24e' ? '#7a4a00' : '#ffffff';
      g.strokeText(p.text, 0, 0);
      g.fillStyle = p.color;
      g.fillText(p.text, 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  /** 木槌（最顶层绘制，避免被角色遮挡） */
  drawMallets(g) {
    for (const m of this.mallets) {
      const k = m.life / m.ttl;
      /* 阶段：0-0.3 砸下 → 0.3-0.55 冲击停顿 → 之后淡出抬起 */
      let ang, lift;
      if (k < 0.3) {
        const kk = ease.inQuad(k / 0.3);
        ang = -1.15 + kk * 1.5;          // -66° → 20°
        lift = 0;
      } else if (k < 0.55) {
        ang = 0.35;
        lift = 0;
      } else {
        const kk = (k - 0.55) / 0.45;
        ang = 0.35 - kk * 0.5;
        lift = kk * 40;
      }
      const alpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
      g.save();
      g.globalAlpha = alpha;
      g.translate(m.x, m.y - lift);
      g.rotate(ang);
      g.scale(m.s, m.s);
      /* 柄（木纹长杆） */
      const hg = g.createLinearGradient(-5, 0, 5, 0);
      hg.addColorStop(0, '#c9924e'); hg.addColorStop(0.5, '#e8b878'); hg.addColorStop(1, '#a06a34');
      g.fillStyle = hg;
      g.beginPath();
      g.roundRect ? g.roundRect(-6, -8, 12, 86, 6) : g.rect(-6, -8, 12, 86);
      g.fill();
      g.strokeStyle = 'rgba(110,66,26,0.6)'; g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(-2, 4); g.lineTo(-2, 70); g.stroke();
      /* 锤头（圆木段：两端盖 + 木纹弧） */
      const hd = g.createLinearGradient(0, -34, 0, 10);
      hd.addColorStop(0, '#d09a5c'); hd.addColorStop(0.55, '#b07a3f'); hd.addColorStop(1, '#8a5a2b');
      g.fillStyle = hd;
      g.beginPath();
      g.roundRect ? g.roundRect(-46, -36, 92, 46, 20) : g.rect(-46, -36, 92, 46);
      g.fill();
      g.strokeStyle = '#6b4420'; g.lineWidth = 3;
      g.beginPath();
      g.roundRect ? g.roundRect(-46, -36, 92, 46, 20) : g.rect(-46, -36, 92, 46);
      g.stroke();
      /* 两端盖 */
      g.fillStyle = '#c9924e';
      g.beginPath(); g.ellipse(-46, -13, 9, 22, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(46, -13, 9, 22, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(90,50,15,0.5)'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(-46, -13, 9, 22, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(46, -13, 9, 22, 0, 0, Math.PI * 2); g.stroke();
      /* 木纹弧 + 高光 */
      g.strokeStyle = 'rgba(110,66,26,0.45)';
      g.beginPath(); g.arc(-12, -12, 16, -0.5, 0.9); g.stroke();
      g.beginPath(); g.arc(18, -14, 11, -0.6, 0.8); g.stroke();
      g.strokeStyle = 'rgba(255,235,190,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-36, -30); g.quadraticCurveTo(0, -38, 34, -28); g.stroke();
      /* 冲击闪光（刚砸下时） */
      if (k >= 0.28 && k < 0.5) {
        const fk = (k - 0.28) / 0.22;
        g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - fk)})`;
        g.lineWidth = 4;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.4;
          g.beginPath();
          g.moveTo(Math.cos(a) * 52, Math.sin(a) * 40 - 12);
          g.lineTo(Math.cos(a) * (64 + fk * 20), Math.sin(a) * (50 + fk * 16) - 12);
          g.stroke();
        }
      }
      g.restore();
    }
    g.globalAlpha = 1;
  }

  /** 清空（切场景时） */
  clear() {
    this.dirts = []; this.dusts = []; this.stars = [];
    this.popups = []; this.rings = []; this.mallets = [];
    this.shakeAmp = 0;
  }
}

export const FX = new FXSystem();
