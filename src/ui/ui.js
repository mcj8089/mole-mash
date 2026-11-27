/**
 * ============================================================================
 * ui.js —— DOM UI 层（主菜单 / 规则 / 设置 / 暂停 / 结算 / 分享面板 / Toast）
 * ----------------------------------------------------------------------------
 * 面板体系：
 *   · 主菜单：LOGO 画布由引擎场景承担，DOM 仅放按钮组（开始/玩法/设置/分享）
 *   · 弹框：规则 / 设置 / 暂停 / 结算（含评级 + 双倍分数激励广告位）
 *   · 分享面板：昵称输入 + 9 平台宫格（Web Share API / 官方 URL / 分享卡片）
 * 所有按钮均为 styles.css 定义的完整设计样式（木牌/糖果色 + 立体投影）。
 * ============================================================================
 */
import { GAME_CONFIG } from '../../config/game.config.js';
import { t, getLang } from '../../config/locales.js';
import { Save } from '../core/save.js';
import { Ads } from '../core/ads.js';
import { Share, PLATFORMS, ICON_PATHS } from '../core/share.js';
import { Audio2 } from '../core/audio.js';

class UI {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById('ui-root');
    this.doubled = false;      // 结算双倍已领取
    this._build();
  }

  /* ============================ 结构构建 ============================ */
  _build() {
    this.root.innerHTML = `
      <button class="btn-icon pause-btn" id="btn-pause" style="display:none" aria-label="pause">
        <svg viewBox="0 0 24 24"><path d="M7 4h4v16H7zM13 4h4v16h-4z"/></svg>
      </button>

      <div class="menu-overlay" id="menu">
        <div class="menu-btns">
          <button class="btn btn-primary" id="m-play" data-i18n="menuPlay"></button>
          <button class="btn btn-green" id="m-how" data-i18n="menuHow"></button>
          <button class="btn" id="m-set">⚙ <span data-i18n="setTitle"></span></button>
        </div>
        <div class="menu-best" id="m-best"></div>
      </div>

      <div class="dlg-wrap" id="dlg-rules">
        <div class="dlg-panel">
          <div class="dlg-title" data-i18n="rulesTitle"></div>
          <div class="dlg-text" style="text-align:left;line-height:2">
            <p data-i18n="rulesLine0"></p>
            <p data-i18n="rulesLine1"></p>
            <p data-i18n="rulesLine2"></p>
            <p data-i18n="rulesLine3"></p>
          </div>
          <div class="dlg-btns odd"><button class="btn btn-primary" data-close data-i18n="setClose"></button></div>
        </div>
      </div>

      <div class="dlg-wrap" id="dlg-settings">
        <div class="dlg-panel">
          <div class="dlg-title" data-i18n="setTitle"></div>
          <div class="set-row"><span data-i18n="setSound"></span><div class="switch" id="sw-sound"><i></i></div></div>
          <div class="set-row"><span data-i18n="setMusic"></span><div class="switch" id="sw-music"><i></i></div></div>
          <div class="set-row" style="border:none"><span data-i18n="setTutorial"></span>
            <button class="btn btn-green" style="min-height:44px;font-size:18px" id="btn-tutorial" data-i18n="setGo"></button></div>
          <div class="dlg-btns odd"><button class="btn" data-close data-i18n="setClose"></button></div>
        </div>
      </div>

      <div class="dlg-wrap" id="dlg-pause">
        <div class="dlg-panel">
          <div class="dlg-title" data-i18n="dlgPaused"></div>
          <div class="dlg-btns odd">
            <button class="btn btn-primary" id="p-resume" data-i18n="dlgResume"></button>
            <button class="btn btn-green" id="p-restart" data-i18n="dlgRestart"></button>
            <button class="btn" id="p-quit" data-i18n="dlgQuit"></button>
          </div>
        </div>
      </div>

      <div class="dlg-wrap" id="dlg-result">
        <div class="dlg-panel">
          <div class="dlg-title" data-i18n="dlgTimeUp"></div>
          <div class="new-record" id="r-record" style="display:none" data-i18n="miscNewRecord"></div>
          <div class="res-hero">
            <div class="rank-badge" id="r-rank">S</div>
            <div class="res-score-box">
              <i data-i18n="dlgFinalScore"></i>
              <b id="r-score">0</b>
            </div>
          </div>
          <div class="res-grid">
            <div><i data-i18n="dlgMolesHit"></i><b id="r-moles">0</b></div>
            <div><i data-i18n="dlgBadHits"></i><b id="r-bad">0</b></div>
            <div><i data-i18n="dlgMissed"></i><b id="r-miss">0</b></div>
          </div>
          <div class="dlg-btns even">
            <button class="btn btn-primary" id="r-again" data-i18n="dlgAgain"></button>
            <button class="btn btn-green" id="r-double"><span data-i18n="miscAdBtn"></span> ×2 💰</button>
          </div>
          <div class="dlg-btns even">
            <button class="btn" id="r-menu" data-i18n="dlgMenu"></button>
            <button class="btn" id="r-share" data-i18n="dlgShare"></button>
          </div>
        </div>
      </div>

      <div class="dlg-wrap" id="dlg-share">
        <div class="dlg-panel">
          <div class="dlg-title" data-i18n="shareTitle"></div>
          <input class="nick-input" id="sh-nick" data-i18n-ph="shareNickname" maxlength="20" />
          <div class="plat-grid" id="sh-grid"></div>
          <div class="dlg-btns odd"><button class="btn" data-close data-i18n="shareClose"></button></div>
        </div>
      </div>

      <div class="toast" id="toast"></div>
    `;

    /* 分享宫格 */
    const grid = this.root.querySelector('#sh-grid');
    grid.innerHTML = PLATFORMS.map((p) => `
      <div class="plat" data-pid="${p.id}" style="--pc:${p.color}">
        <svg viewBox="0 0 24 24"><path d="${ICON_PATHS[p.id]}"/></svg>
        <span>${p.name}</span>
      </div>`).join('');

    /* 本地化文字填充：UI 为动态构建，晚于启动时的 applyLocale，
     * 必须在此自行填充全部 data-i18n 文案，否则按钮/标题留空 */
    this.root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });

    this._wire();
  }

  /* ============================ 事件接线 ============================ */
  _wire() {
    const $ = (sel) => this.root.querySelector(sel);
    const click = (sel, fn) => $(sel).addEventListener('click', () => { Audio2.play('ui_click'); fn(); });

    click('#m-play', () => this._startRound(true));
    click('#m-how', () => this.show('dlg-rules'));
    click('#m-set', () => { this._syncSettings(); this.show('dlg-settings'); });

    click('#btn-pause', () => {
      if (this.game.phase !== 'play' || this.game.paused) return;
      this.game.pause();
      this.show('dlg-pause');
    });
    click('#p-resume', () => { this.hide('dlg-pause'); this.game.resume(); this._pauseBtn(true); });
    click('#p-restart', () => { this.hide('dlg-pause'); this._startRound(false); });
    click('#p-quit', () => { this.hide('dlg-pause'); this.game.toMenu(); this.showMenu(); });

    click('#r-again', () => { this.hide('dlg-result'); this._startRound(false); });
    click('#r-menu', () => { this.hide('dlg-result'); this.game.toMenu(); this.showMenu(); });
    click('#r-share', () => this.showShare());
    click('#r-double', () => this._doubleScore());

    /* 设置开关 */
    $('#sw-sound').addEventListener('click', () => {
      Save.data.settings.sound = !Save.data.settings.sound;
      Save.save(); Audio2.applySettings(); Audio2.play('ui_click');
      this._syncSettings();
    });
    $('#sw-music').addEventListener('click', () => {
      Save.data.settings.music = !Save.data.settings.music;
      Save.save(); Audio2.applySettings(); Audio2.play('ui_click');
      this._syncSettings();
    });
    $('#btn-tutorial').addEventListener('click', () => {
      Audio2.play('ui_click');
      this.hide('dlg-settings');
      this.hideAll();
      this._pauseBtn(false);
      this.game.guide.start();
    });

    /* 关闭按钮（规则/设置/分享） */
    this.root.querySelectorAll('[data-close]').forEach((b) => {
      b.addEventListener('click', () => {
        Audio2.play('ui_back');
        const dlg = b.closest('.dlg-wrap');
        this.hide(dlg.id);
        if (dlg.id === 'dlg-share') this._restoreAfterShare();
      });
    });

    /* 平台分享 */
    this.root.querySelectorAll('.plat').forEach((el) => {
      el.addEventListener('click', async () => {
        Audio2.play('share_pop');
        const nick = $('#sh-nick').value.trim();
        const pid = el.dataset.pid;
        const result = await Share.share(pid, nick);
        if (result === 'card') {
          const p = PLATFORMS.find((x) => x.id === pid);
          this.toast(t('shareCardTip', { p: p.name }));
        } else if (result === 'card-fail') {
          this.toast(t('shareCopy'));
        } else {
          this.toast(t('shareCopy'));
        }
      });
    });

    /* 输入框占位符 */
    const nick = $('#sh-nick');
    nick.placeholder = t('shareNickname');
  }

  /* ============================ 面板控制 ============================ */

  /** 显示弹框（带展开动画） */
  show(id) {
    const el = this.root.querySelector('#' + id);
    if (el) el.classList.add('show');
  }

  hide(id) {
    const el = this.root.querySelector('#' + id);
    if (el) el.classList.remove('show');
  }

  hideAll() {
    this.root.querySelectorAll('.dlg-wrap.show').forEach((el) => el.classList.remove('show'));
  }

  toast(msg) {
    const el = this.root.querySelector('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ============================ 场景切换 ============================ */

  /** 主菜单 */
  showMenu() {
    this.hideAll();
    this._pauseBtn(false);
    const menu = this.root.querySelector('#menu');
    menu.style.display = 'flex';
    requestAnimationFrame(() => menu.classList.add('show'));
    this.root.querySelector('#m-best').innerHTML =
      `${t('menuBest')}<b>${Save.data.bestScore}</b>`;
  }

  hideMenu() {
    const menu = this.root.querySelector('#menu');
    menu.classList.remove('show');
    setTimeout(() => { menu.style.display = 'none'; }, 350);
  }

  /** 开局（首局触发教学） */
  _startRound(withTutorial) {
    this.hideMenu();
    this.hideAll();
    this.doubled = false;
    this._pauseBtn(true);
    if (withTutorial && !Save.data.tutorialSeen) {
      Save.data.tutorialSeen = true;
      Save.save();
      this.game.guide.start();
    } else {
      this.game.startRound();
    }
  }

  /** 结算弹框 */
  showResults(res) {
    this._pauseBtn(false);
    this.root.querySelector('#r-score').textContent = res.score;
    this.root.querySelector('#r-moles').textContent = res.molesHit;
    this.root.querySelector('#r-bad').textContent = res.badHits;
    this.root.querySelector('#r-miss').textContent = res.missed;
    this.root.querySelector('#r-rank').textContent = this._grade(res.score);
    const dbl = this.root.querySelector('#r-double');
    dbl.style.display = this.doubled ? 'none' : '';
    /* 新纪录判定（Ad 双倍前先按原分记录） */
    this._newRecord = Save.data.bestScore < res.score;
    Save.data.bestScore = Math.max(Save.data.bestScore, res.score);
    Save.save();
    this.root.querySelector('#r-record').style.display = this._newRecord ? '' : 'none';
    if (this._newRecord) Audio2.play('record');
    Audio2.play('result');
    this.show('dlg-result');
  }

  /** 评级（分段：250/S 180/A 120/B 60/C 其余 D） */
  _grade(score) {
    if (score >= 250) return 'S';
    if (score >= 180) return 'A';
    if (score >= 120) return 'B';
    if (score >= 60) return 'C';
    return 'D';
  }

  /** 双倍分数（激励广告位 reward_double_score） */
  _doubleScore() {
    Ads.showRewarded('reward_double_score', () => {
      if (this.doubled) return;
      this.doubled = true;
      const res = { score: this.game.score, molesHit: this.game.stats.molesHit,
        badHits: this.game.stats.badHits, missed: this.game.stats.missed };
      res.score *= 2;
      this.game.score = res.score;
      this.root.querySelector('#r-score').textContent = res.score;
      this.root.querySelector('#r-double').style.display = 'none';
      this.root.querySelector('#r-rank').textContent = this._grade(res.score);
      if (Save.data.bestScore < res.score) {
        Save.data.bestScore = res.score;
        Save.save();
        this.root.querySelector('#r-record').style.display = '';
        Audio2.play('record');
      }
      Audio2.play('score_up');
      this.toast('+100% !');
    }, () => this.toast(t('miscAdBtn')));
  }

  /** 分享面板（记录来源面板，关闭后还原） */
  showShare() {
    this._shareFrom = 'dlg-result';
    this.hide('dlg-result');
    this.show('dlg-share');
  }

  _restoreAfterShare() {
    if (this._shareFrom === 'dlg-result' && this.game.phase === 'over') {
      this.show('dlg-result');
    }
    this._shareFrom = null;
  }

  /* ============================ 内部 ============================ */

  _pauseBtn(show) {
    this.root.querySelector('#btn-pause').style.display = show ? '' : 'none';
  }

  _syncSettings() {
    this.root.querySelector('#sw-sound').classList.toggle('on', !!Save.data.settings.sound);
    this.root.querySelector('#sw-music').classList.toggle('on', !!Save.data.settings.music);
  }
}

export { UI };
