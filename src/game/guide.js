/**
 * ============================================================================
 * guide.js —— 玩法引导动画（分步新手教学 + 实时交互提示）
 * ----------------------------------------------------------------------------
 * 首局开始时分步教学（进度式披露，完成动作后自动进入下一步）：
 *   第 1 步 敲鼹鼠：卡通手套滑向探头鼹鼠（带跟随光环），玩家真实敲中后进入下一步
 *   第 2 步 认刺猬：刺猬演示出土，强调"不能打"（信息步，可点按继续）
 *   第 3 步 规则卡：60 秒限时 / +10 / -10（信息步）
 * 教学期间冻结倒计时与自动出生（demo 冻结），角色动画与打击判定真实运行，
 * 保证"教学即实战手感"。支持跳过；设置中可重看。
 * 所有引导元素（手套/光环/气泡/步骤徽章）均为设计化完整造型。
 * ============================================================================
 */
import { W, H, rand, clamp, lerp, ease, randInt } from '../art/util.js';
import { toonText, roundRect } from '../art/util.js';
import { t } from '../../config/locales.js';
import { PopChar } from './engine.js';

export class Guide {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.step = 0;
    this.t = 0;                  // 步骤内时钟
    this.demoChar = null;        // 当前演示角色
    this.spawnDelay = 0;         // 演示角色出场倒计时
    this._tapped = false;
    this._onFinish = null;
    this.hand = { x: W / 2, y: H / 2, tx: W / 2, ty: H / 2, press: 0 };
    /* 全局点按监听：跳过区优先，信息步推进 */
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      const r = game.canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) * (W / r.width);
      const py = (e.clientY - r.top) * (H / r.height);
      if (Math.abs(px - (W - 108)) < 66 && Math.abs(py - (H - 52)) < 24) {
        this._finishSkip();
        return;
      }
      this._tapped = true;
    }, { passive: true });
  }

  /** 引擎事件通知 */
  notify(event, data) {
    if (!this.active) return;
    if (event === 'char_hit' && this.step === 0 && data.char === this.demoChar
        && data.char.type === 'mole') {
      /* 教学第 1 步完成：真实敲中演示鼹鼠 */
      setTimeout(() => this._next(), 700);
      this.demoChar = null;
    }
  }

  /** 开始教学（首局自动 / 设置重看） */
  start(onFinish = null) {
    const g = this.game;
    this.active = true;
    this.demo = true;
    this.step = 0;
    this.t = 0;
    this.demoChar = null;
    this.spawnDelay = 0.7;
    this._onFinish = onFinish;
    /* 冻结倒计时与自动出生（教学即实战：动画/判定照常跑） */
    g.startRound();
    g.tutorialFreeze = true;
    g.chars = [];
  }

  stop() {
    this.active = false;
    this.game.tutorialFreeze = false;
    /* 清理引导光环 */
    this.game.hud && (this.game.hud.score = this.game.score);
    FX_clean(this.game);
  }

  _next() {
    this.step++;
    this.t = 0;
    this._tapped = false;
    this.spawnDelay = this.step === 1 ? 0.5 : 0;
    if (this.step >= 3) this._finish();
  }

  _finish() {
    const cb = this._onFinish;
    this._onFinish = null;
    this.stop();
    this.game.timeLeft = this.game.timeLeft;   // 倒计时保持满格（冻结期间未流逝）
    cb && cb();
  }

  _finishSkip() {
    const cb = this._onFinish;
    this._onFinish = null;
    this.stop();
    cb && cb();
  }

  update(dt) {
    if (!this.active) return;
    this.t += dt;
    const g = this.game;

    /* 演示角色丢失（缩回/被敲）后按步骤需要重新出场 */
    if (this.step <= 1) {
      if (!this.demoChar || !g.chars.includes(this.demoChar)) {
        this.spawnDelay -= dt;
        if (this.spawnDelay <= 0) {
          this.spawnDelay = 999;   // 出一次就停，等它退场后再补
          this.demoChar = this._spawnDemo(this.step === 0 ? 'mole' : 'hedgehog');
        }
      } else {
        this.spawnDelay = 0;
      }
    }

    switch (this.step) {
      case 0: { /* 敲鼹鼠：手套滑向目标 */
        if (this.demoChar) {
          this.hand.tx = this.demoChar.hole.x;
          this.hand.ty = this.demoChar.hole.y - 96 * this.demoChar.hole.scale;
        }
        this.hand.x = lerp(this.hand.x, this.hand.tx, 1 - Math.pow(0.02, dt));
        this.hand.y = lerp(this.hand.y, this.hand.ty, 1 - Math.pow(0.02, dt));
        if (this.demoChar && !g.fxHasGuideRing()) {
          g.spawnGuideRing(this.demoChar);
        }
        break;
      }
      case 1: { /* 认刺猬：手套移开（停到气泡上侧空白处，避免遮挡文案），警示光环 */
        this.hand.tx = W / 2;
        this.hand.ty = H - 330;
        this.hand.x = lerp(this.hand.x, this.hand.tx, 1 - Math.pow(0.02, dt));
        this.hand.y = lerp(this.hand.y, this.hand.ty, 1 - Math.pow(0.02, dt));
        if (this.t > 4.6 || (this.t > 1 && this._tapped)) { this._tapped = false; this._next(); }
        break;
      }
      case 2: { /* 规则卡：信息步 */
        if (this.t > 6 || (this.t > 0.8 && this._tapped)) { this._tapped = false; this._next(); }
        break;
      }
    }
  }

  /** 生成演示角色（长停留，便于观察） */
  _spawnDemo(type) {
    const g = this.game;
    const idx = randInt(0, 8);
    const c = new PopChar(idx, type, 2600);
    g.chars.push(c);
    if (type === 'mole') g.spawnGuideRing(c);
    return c;
  }

  /** 绘制引导覆盖层 */
  draw(g) {
    if (!this.active) return;
    const steps = this._stepTexts();
    const s = steps[this.step];

    /* --- 气泡文案（木牌底 + 尾巴，弹出动画） --- */
    if (s) {
      const bw = 740, bh = 120;
      const bx = W / 2 - bw / 2, by = H - bh - 88;
      const pop = ease.outBack(clamp(this.t / 0.35, 0, 1));
      g.save();
      g.translate(W / 2, by + bh / 2);
      g.scale(pop, pop);
      g.translate(-W / 2, -(by + bh / 2));
      g.fillStyle = 'rgba(40,22,6,0.5)';
      roundRect(g, bx + 4, by + 6, bw, bh, 20); g.fill();
      const grad = g.createLinearGradient(0, by, 0, by + bh);
      grad.addColorStop(0, '#fff3d9');
      grad.addColorStop(1, '#f3ddb2');
      g.fillStyle = grad;
      roundRect(g, bx, by, bw, bh, 20); g.fill();
      g.strokeStyle = '#a5642f'; g.lineWidth = 4;
      roundRect(g, bx, by, bw, bh, 20); g.stroke();
      /* 尾巴 */
      g.fillStyle = '#fff3d9';
      g.beginPath();
      g.moveTo(W / 2 - 22, by + bh - 2);
      g.lineTo(W / 2 + 22, by + bh - 2);
      g.lineTo(W / 2, by + bh + 26);
      g.closePath(); g.fill();
      g.strokeStyle = '#a5642f';
      g.beginPath();
      g.moveTo(W / 2 - 22, by + bh - 3); g.lineTo(W / 2, by + bh + 26); g.lineTo(W / 2 + 22, by + bh - 3);
      g.stroke();
      g.fillStyle = '#fff3d9';
      g.fillRect(W / 2 - 20, by + bh - 6, 40, 6);
      /* 步骤徽章 */
      g.fillStyle = '#e85d4a';
      roundRect(g, bx + 18, by + 16, 74, 30, 15); g.fill();
      toonText(g, `${t('tutStep')} ${this.step + 1}/3`, bx + 55, by + 37, 16, '#ffffff', '#8a1f14', 3);
      /* 标题 + 正文 */
      toonText(g, s.title, W / 2 + 30, by + 44, 27, '#c03828', '#5a2c0a', 4.5);
      g.font = '600 21px "Comic Sans MS","Comic Sans","Microsoft YaHei",sans-serif';
      g.fillStyle = '#5a3a18';
      g.textAlign = 'center';
      g.fillText(s.text, W / 2 + 24, by + 88);
      g.textAlign = 'left';
      g.restore();
    }

    /* --- 手套光标（第 1/2 步） --- */
    if (this.step <= 1) {
      this._drawHand(g, this.hand.x, this.hand.y + 20, 1, Math.max(0, Math.sin(this.t * 3)) * 0.5);
    }

    /* --- 跳过按钮（右下角木牌） --- */
    const skx = W - 108, sky = H - 52;
    g.fillStyle = '#a5642f';
    roundRect(g, skx - 62, sky - 20, 124, 40, 20); g.fill();
    g.strokeStyle = '#5a2c0a'; g.lineWidth = 3;
    roundRect(g, skx - 62, sky - 20, 124, 40, 20); g.stroke();
    toonText(g, t('tutSkip'), skx, sky + 8, 21, '#fff3d9', '#5a2c0a', 3.4);
  }

  /** 卡通手套光标（掌心 + 三指 + 袖口，按压下压） */
  _drawHand(g, x, y, s, press) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.rotate(press * 0.06);
    /* 光环脉冲 */
    g.strokeStyle = `rgba(255,201,63,${0.55 + press * 0.35})`;
    g.lineWidth = 4;
    g.beginPath(); g.arc(0, 0, 34 + press * 8, 0, Math.PI * 2); g.stroke();
    /* 袖口 */
    g.fillStyle = '#4fb2e5';
    g.strokeStyle = '#1f6f9c'; g.lineWidth = 3;
    roundRect(g, -20, 26, 40, 22, 9); g.fill(); g.stroke();
    /* 掌 + 手指 */
    g.fillStyle = '#ffd9b3';
    g.strokeStyle = '#c98a5a'; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-16, 30);
    g.quadraticCurveTo(-24, 8, -16, -4);
    g.quadraticCurveTo(-20, -18, -10, -19);
    g.quadraticCurveTo(-11, -30, -2, -28);
    g.quadraticCurveTo(0, -36, 8, -30);
    g.quadraticCurveTo(14, -34, 16, -24);
    g.quadraticCurveTo(24, -22, 22, -8);
    g.quadraticCurveTo(26, 12, 16, 28);
    g.quadraticCurveTo(0, 40, -16, 30);
    g.closePath();
    g.fill(); g.stroke();
    /* 指缝 */
    g.strokeStyle = 'rgba(180,120,70,0.6)'; g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-9, -18); g.quadraticCurveTo(-7, -6, -8, 4);
    g.moveTo(0, -26); g.quadraticCurveTo(1, -12, 0, 0);
    g.moveTo(9, -26); g.quadraticCurveTo(10, -12, 9, 0);
    g.stroke();
    g.restore();
  }

  _stepTexts() {
    return [
      { title: t('tut1Title'), text: t('tut1Text') },
      { title: t('tut2Title'), text: t('tut2Text') },
      { title: t('tut3Title'), text: t('tut3Text') },
    ];
  }
}

/** 清理引导光环（engine.fx 代理） */
function FX_clean(game) {
  game.clearGuideRings();
}
