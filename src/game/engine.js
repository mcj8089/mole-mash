/**
 * ============================================================================
 * engine.js —— 游戏引擎（核心循环严格对齐原作「锅打灰太狼」）
 * ----------------------------------------------------------------------------
 * 白名单机制（1:1 复刻原作 js/hmk01.js 的节奏与判定，禁止改动）：
 *   ① 出生循环：每 secs=round(1200~1500)ms 生成一只（可多只同屏）；
 *      secs 在引擎构造时抽取一次并全程固定（对齐原作脚本加载时取值）。
 *   ② 坑位抽样：idx = round(random*8)，9 个槽位（含 1 个重复位，中心概率翻倍）。
 *   ③ 类型抽样：round(random*2) < 2 → 鼹鼠(+10)，否则刺猬(-10)（75% / 25%）。
 *   ④ 动画帧制：起立 6 帧 x 50ms → 顶格停留 stay=round(150~250)ms
 *      （同样构造时固定）→ 下落 6 帧 x 50ms → 移除。
 *   ⑤ 命中：每只仅可命中一次；命中后播放 4 帧挨打表现，随后下落。
 *      得分 +10 / -10，分数下限 0。
 * 修复的原作缺陷（不影响手感）：倒计时条生效（原作引用错节点失效）、
 *   重开时清理旧出生循环（原作会叠加 interval）、时间到正常结算。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { LEVELS } from '../../config/levels.js';
import { t } from '../../config/locales.js';
import { W, H, clamp } from '../art/util.js';
import { drawScene, updateScene, drawCritters, drawMoundBack, drawMoundFront } from '../art/scene.js';
import { drawMole, drawHedgehog, clipEmergence, CHAR } from '../art/mole.js';
import { FX } from '../art/effects.js';
import { HUD } from '../art/hud.js';
import { Audio2 } from '../core/audio.js';

const GP = GAME_CONFIG.gameplay;
const FXC = GAME_CONFIG.fx;

/** 单个出土角色（鼹鼠 / 刺猬通用状态机） */
export class PopChar {
  /**
   * @param {number} holeIdx 坑位索引
   * @param {'mole'|'hedgehog'} type 类型
   * @param {number} stayDur 顶格停留时长（ms）
   */
  constructor(holeIdx, type, stayDur) {
    const hole = LEVELS.holes[holeIdx];
    this.hole = hole;
    this.holeIdx = holeIdx;
    this.type = type;
    this.stayDur = stayDur;
    this.phase = 'rise';       // rise → stay → drop；命中后 → hit → drop
    this.ms = 0;               // 当前阶段累计（ms）
    this.p = 0;                // 出土进度 0-1
    this.hit = false;          // 是否已被命中（每只仅一次）
    this.scored = false;
  }

  /** 帧推进（dt 秒）；返回 false 表示已移除 */
  update(dt) {
    this.ms += dt * 1000;
    const F = GP.frameMs;
    if (this.phase === 'rise') {
      const f = Math.min(GP.riseFrames, Math.floor(this.ms / F));
      this.p = Math.min(1, f / (GP.riseFrames - 1));
      if (this.ms >= GP.riseFrames * F) {
        this.phase = 'stay';
        this.ms = 0;
      }
    } else if (this.phase === 'stay') {
      this.p = 1;
      if (this.ms >= this.stayDur) {
        this.phase = 'drop';
        this.ms = 0;
      }
    } else if (this.phase === 'hit') {
      this.p = 1;
      if (this.ms >= GP.hitFrames * F) {
        this.phase = 'drop';
        this.ms = 0;
      }
    } else if (this.phase === 'drop') {
      const f = Math.min(GP.riseFrames, Math.floor(this.ms / F));
      this.p = 1 - f / (GP.riseFrames - 1);
      if (this.ms >= GP.riseFrames * F) return false;
    }
    return true;
  }

  /** 当前绘制进度（帧内平滑插值） */
  drawP() {
    const F = GP.frameMs;
    const frac = clamp((this.ms % F) / F, 0, 1);
    if (this.phase === 'rise') {
      const f = Math.min(GP.riseFrames - 1, Math.floor(this.ms / F));
      return clamp((f + frac) / (GP.riseFrames - 1), 0, 1);
    }
    if (this.phase === 'drop') {
      const f = Math.min(GP.riseFrames - 1, Math.floor(this.ms / F));
      return clamp(1 - (f + frac) / (GP.riseFrames - 1), 0, 1);
    }
    return this.p;
  }

  /** 命中判定点（头部中心，世界坐标） */
  headPoint() {
    const s = this.hole.scale;
    const top = this.hole.y - CHAR.bodyH * s * 0.72;
    return { x: this.hole.x, y: top, r: 62 * s };
  }

  /** 点击命中测试（出土区域：头顶至地面，宽度内缩防误触相邻坑位） */
  contains(px, py) {
    if (this.hit) return false;
    const s = this.hole.scale;
    const dx = px - this.hole.x;
    const dy = py - this.hole.y;
    /* 半宽 56*scale（头宽内缩 24px 量级），纵向覆盖头顶到洞口下 10px */
    return Math.abs(dx) <= 56 * s && dy <= 10 && dy >= -(CHAR.bodyH + 14) * s;
  }
}

export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{onGameOver?:function, onEvent?:function}} cbs
   */
  constructor(canvas, cbs = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cbs = cbs;
    this.guide = null;         // 由 main 注入

    /* ---- 原作全局节奏参数：构造（=脚本加载）时抽取一次并固定 ---- */
    this.secs = GP.spawnIntervalMin + Math.round(Math.random() * (GP.spawnIntervalMax - GP.spawnIntervalMin));
    this.stay = GP.stayMin + Math.round(Math.random() * (GP.stayMax - GP.stayMin));

    /* ---- 状态 ---- */
    this.phase = 'menu';       // menu | play | ending | over
    this.paused = false;
    this.chars = [];
    this.score = 0;
    this.timeLeft = GP.roundSeconds;
    this.stats = { molesHit: 0, badHits: 0, missed: 0 };
    this.spawnAcc = 0;         // 出生计时（ms）
    this.menuAcc = 0;          // 菜单装饰出土计时
    this.endingT = 0;
    this.hud = new HUD();
    this.tutorialFreeze = false;   // 引导教学期间冻结倒计时与自动出生

    /* ---- 输入：点击敲打（桌面 + 移动端统一 pointerdown，还原原作即点即中） ---- */
    canvas.addEventListener('pointerdown', (e) => this.onPointer(e));

    /* ---- 主循环 ---- */
    this._last = performance.now();
    this._raf = null;
    this._loop = (now) => {
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      this.update(dt);
      this.draw();
      this._raf = requestAnimationFrame(this._loop);
    };
  }

  /** 启动主循环（main.js 在开屏结束后调用） */
  start() {
    if (!this._raf) this._raf = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }

  _track(ev, data) { this.cbs.onEvent && this.cbs.onEvent(ev, data); }

  /* ============================ 回合控制 ============================ */

  /** 开始新回合 */
  startRound() {
    this.phase = 'play';
    this.paused = false;
    this.chars = [];
    this.score = 0;
    this.timeLeft = GP.roundSeconds;
    this.stats = { molesHit: 0, badHits: 0, missed: 0 };
    this.spawnAcc = 0;
    this.endingT = 0;
    FX.clear();
    this.hud.setScore(0);
    this.hud.setTime(1);
    this.hud.score = 0;
    Audio2.music('bgm_play');
    this._track('round_start', {});
  }

  /** 回到主菜单（背景保持园景 + 装饰出土） */
  toMenu() {
    this.phase = 'menu';
    this.paused = false;
    this.chars = [];
    this.menuAcc = 0;
    FX.clear();
    Audio2.music('bgm_menu');
  }

  /** 时间到 → 收尾（角色全部缩回）→ 结算 */
  _endTimeUp() {
    this.phase = 'ending';
    this.endingT = 0;
    Audio2.play('time_up');
    for (const c of this.chars) {
      if (c.phase === 'rise' || c.phase === 'stay') { c.phase = 'drop'; c.ms = 0; }
    }
    this._track('round_end', { score: this.score, ...this.stats });
  }

  pause() { if (this.phase === 'play') this.paused = true; }
  resume() { this.paused = false; this._last = performance.now(); }

  /* ============================ 输入 ============================ */

  onPointer(e) {
    if (this.phase !== 'play' || this.paused) return;
    const r = this.canvas.getBoundingClientRect();
    const px = (e.clientX - r.left) * (W / r.width);
    const py = (e.clientY - r.top) * (H / r.height);

    /* 挥槌特效必现（表现层） */
    FX.swingMallet(px, py, 1);

    /* 命中测试：从前到后（groundY 大者优先，同原作 DOM 叠放次序） */
    const sorted = this.chars.slice().sort((a, b) => b.hole.y - a.hole.y);
    for (const c of sorted) {
      if (c.contains(px, py)) {
        this._whack(c, px, py);
        return;
      }
    }
    /* 打空：无扣分（对齐原作），统计 + 挥空音 */
    this.stats.missed++;
    Audio2.play('whiff');
    FX.popup(px, py - 30, t('popMiss'), '#f3ddb2', 30);
    this.guide && this.guide.notify('whiff', { x: px, y: py });
  }

  /** 命中处理：+10 / -10，播放挨打表现与爆破特效 */
  _whack(c, px, py) {
    if (c.hit) return;                       // 原作：每只仅可点击一次
    c.hit = true;
    c.phase = 'hit';
    c.ms = 0;
    const head = c.headPoint();
    const hp = { x: c.hole.x, y: c.hole.y - 110 * c.hole.scale };

    if (c.type === 'mole') {
      this.score += GP.hitScore;
      this.stats.molesHit++;
      Audio2.playVar('bonk');
      Audio2.play('crunch');
      Audio2.play('score_up');
      FX.spawnDirt(c.hole.x, c.hole.y - 6, c.hole.scale, true);   // 泥土爆破
      FX.spawnStars(hp.x, hp.y, 1);
      FX.popup(hp.x, hp.y - 26, '+10', '#ffd24e', 46);
      FX.shake(FXC.shakeHit);
    } else {
      this.score = Math.max(GP.scoreFloor, this.score - GP.hitPenalty);  // 原作下限 0
      this.stats.badHits++;
      Audio2.playVar('squeal');
      Audio2.play('ouch');
      Audio2.play('score_down');
      FX.popup(hp.x, hp.y - 26, '-10', '#ff6a5a', 46);
      FX.spawnRing(hp.x, hp.y, { r: 52, color: 'rgba(255,90,70,0.85)', ttl: 0.36 });
      FX.shake(FXC.shakeBad);
    }
    this.hud.setScore(this.score);
    this.guide && this.guide.notify('char_hit', { char: c });
    this._track('whack', { type: c.type, score: this.score });
  }

  /* ============================ 出生 ============================ */

  /** 原作出生抽样：round(random*8) 坑位 + round(random*2) 类型 */
  _spawnOne() {
    const idx = Math.round(Math.random() * (LEVELS.holes.length - 1));
    const isTarget = Math.round(Math.random() * GP.targetChanceBase) < GP.targetChanceBase;
    const type = isTarget ? 'mole' : 'hedgehog';
    const c = new PopChar(idx, type, this.stay);
    this.chars.push(c);
    Audio2.play('mole_pop', { vol: 0.7 });
    this.guide && this.guide.notify('spawn', { char: c });
    return c;
  }

  /* ============================ 帧更新 ============================ */

  update(dt) {
    updateScene(dt);
    FX.update(dt);
    this.hud.update(dt);
    /* 引导层计时 / 演示角色调度（教学冻结期间也必须运行） */
    if (this.guide) this.guide.update(dt);

    if (this.paused) return;

    if (this.phase === 'menu') {
      /* 菜单装饰：每隔约 2.4s 有小家伙探头（纯氛围，不可点） */
      this.menuAcc += dt * 1000;
      if (this.menuAcc > 2400 && this.chars.length === 0) {
        this.menuAcc = 0;
        this._spawnOne();
      }
      this._updateChars(dt);
      return;
    }

    if (this.phase === 'play') {
      /* 倒计时与自动出生（教学冻结期间暂停，角色动画照常） */
      if (!this.tutorialFreeze) {
        /* 倒计时（原作声明 60s；最后 5s 滴答） */
        const prev = Math.ceil(this.timeLeft);
        this.timeLeft -= dt;
        const now = Math.ceil(this.timeLeft);
        if (now !== prev && now <= 5 && now > 0) Audio2.play('tick');
        this.hud.setTime(this.timeLeft / GP.roundSeconds);
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this._endTimeUp();
          return;
        }
        /* 出生循环：固定间隔 secs ms 一只（可多只同屏，对齐原作） */
        this.spawnAcc += dt * 1000;
        if (this.spawnAcc >= this.secs) {
          this.spawnAcc -= this.secs;
          this._spawnOne();
        }
      }
      this._updateChars(dt);
      return;
    }

    if (this.phase === 'ending') {
      this.endingT += dt;
      this._updateChars(dt);
      if (this.endingT > 0.9) {
        this.phase = 'over';
        this.cbs.onGameOver && this.cbs.onGameOver({ score: this.score, ...this.stats });
      }
    }
  }

  /** 推进全部出土角色 */
  _updateChars(dt) {
    for (let i = this.chars.length - 1; i >= 0; i--) {
      const alive = this.chars[i].update(dt);
      if (!alive) {
        if (this.chars[i].phase === 'drop' && !this.chars[i].hit) {
          Audio2.play('mole_hide', { vol: 0.35 });
        }
        this.chars.splice(i, 1);
      }
    }
  }

  /* ----------------------- 引导代理 API（guide.js 使用） ----------------------- */

  /** 是否存在引导光环 */
  fxHasGuideRing() {
    return FX.rings.some((r) => r.guideOwn);
  }

  /** 生成跟随角色的引导光环 */
  spawnGuideRing(char) {
    FX.spawnRing(char.hole.x, char.hole.y - 90 * char.hole.scale,
      { r: 58, color: '#ffc93f', ttl: 1.6, follow: { get x() { return char.hole.x; }, get y() { return char.hole.y - 90 * char.hole.scale; } }, guideOwn: true });
  }

  /** 清理引导光环 */
  clearGuideRings() {
    FX.rings = FX.rings.filter((r) => !r.guideOwn);
  }

  /* ============================ 绘制 ============================ */

  draw() {
    const g = this.ctx;
    g.clearRect(0, 0, W, H);
    g.save();
    const so = FX.shakeOffset();
    g.translate(so.x, so.y);

    /* 场景（静态层 + 动态云） */
    drawScene(g);

    /* 土丘 + 角色：按坑位深度（y 升序 = 远→近）逐个绘制完整坑位，
       后层洞口 → 该坑出土角色 → 前层土丘盖，形成坑内三明治遮挡，
       避免"前层统一后画"导致前排土丘遮挡后排地鼠 */
    const holeOrder = LEVELS.holes
      .map((h, idx) => ({ h, idx }))
      .sort((a, b) => a.h.y - b.h.y);
    for (const { h, idx } of holeOrder) {
      drawMoundBack(g, h.x, h.y, h.scale);
      for (const c of this.chars) {
        if (c.holeIdx === idx) this._drawChar(g, c);
      }
      drawMoundFront(g, h.x, h.y, h.scale, h.tilt);
    }

    /* 前景生命（蝴蝶） */
    drawCritters(g);

    /* 特效层 */
    FX.draw(g);

    /* HUD（仅游戏中） */
    if (this.phase === 'play' || this.phase === 'ending') this.hud.draw(g);

    g.restore();

    /* 引导覆盖层（不随震动偏移） */
    if (this.guide && this.guide.active) this.guide.draw(g);

    /* 木槌最顶层（不随震动偏移，保证跟手） */
    FX.drawMallets(g);
  }

  /** 绘制单个角色（裁剪出土 + 状态姿态） */
  _drawChar(g, c) {
    const st = { p: c.drawP(), pose: c.hit ? 'hit' : 'idle', t: c.ms / 1000 };
    clipEmergence(g, c.hole.x, c.hole.y, c.hole.scale);
    if (c.type === 'mole') drawMole(g, c.hole.x, c.hole.y, c.hole.scale, st);
    else drawHedgehog(g, c.hole.x, c.hole.y, c.hole.scale, st);
    g.restore();
  }
}