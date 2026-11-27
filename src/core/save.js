/**
 * ============================================================================
 * save.js —— 本地存档模块
 * ----------------------------------------------------------------------------
 * 基于 localStorage 的进度/设置存档：最高分、音画设置、新手教学标记、
 * 会话统计。任何读写异常都被吞掉（隐私模式 / 配额溢出），绝不阻塞游戏。
 * ============================================================================
 */
const KEY = 'mole-mash-save-v1';

/** 存档默认结构 */
function defaults() {
  return {
    uid: 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    bestScore: 0,
    tutorialSeen: false,
    settings: { sound: true, music: true },
    stats: { rounds: 0, totalScore: 0 },
  };
}

class SaveManager {
  constructor() {
    this.data = defaults();
    this.load();
  }

  /** 从 localStorage 读取（损坏/缺失时用默认值） */
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        /* 浅合并，保证旧版本存档缺字段时可补默认值 */
        this.data = Object.assign(defaults(), parsed);
        this.data.settings = Object.assign(defaults().settings, parsed.settings || {});
        this.data.stats = Object.assign(defaults().stats, parsed.stats || {});
      }
    } catch (e) { /* 隐私模式等场景静默降级 */ }
  }

  /** 持久化（异常静默） */
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {}
  }

  /** 回合结束统计 */
  addRound(score) {
    this.data.stats.rounds++;
    this.data.stats.totalScore += score;
    this.save();
  }
}

export const Save = new SaveManager();
