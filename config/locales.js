/**
 * ============================================================================
 * MOLE MASH —— 多语言文案
 * ----------------------------------------------------------------------------
 * 支持英文（默认）/ 中文双语，通过配置参数切换：
 *   · 默认语言由 DEFAULT_LANG 控制（不显示语言切换按钮）；
 *   · URL 参数 ?lang=zh 可临时覆盖（便于本地验证）。
 * 同一页面只渲染一种语言的文案，绝不混排。
 * ============================================================================
 */

/** 默认语言（正式站点固定英文） */
export const DEFAULT_LANG = 'en';

export const LOCALES = {

  /* ================================ 英文 ================================ */
  en: {
    /* --- 开屏 --- */
    splashSiteTip: 'Best free games, every week',
    splashLoading: 'LOADING',
    splashTapToStart: 'TAP TO START',

    /* --- 主菜单 --- */
    menuTagline: 'Whack the naughty moles!',
    menuPlay: 'PLAY',
    menuHow: 'HOW TO PLAY',
    menuBest: 'Best Score',

    /* --- HUD --- */
    hudScore: 'SCORE',
    hudTime: 'TIME',
    hudTimeLow: 'HURRY!',

    /* --- 规则弹框 --- */
    rulesTitle: 'HOW TO PLAY',
    rulesLine0: '1. Round time: 60 seconds',
    rulesLine1: '2. Whack the naughty MOLE  +10',
    rulesLine2: '3. Do NOT hit the hedgehog  -10',
    rulesLine3: 'Score as high as you can before time runs out!',

    /* --- 结算弹框 --- */
    dlgTimeUp: "TIME'S UP!",
    dlgFinalScore: 'Final Score',
    dlgMolesHit: 'Moles Whacked',
    dlgBadHits: 'Hedgehog Boops',
    dlgMissed: 'Missed Swings',
    dlgRank: 'Rank',
    dlgAgain: 'PLAY AGAIN',
    dlgMenu: 'MAIN MENU',
    dlgShare: 'SHARE',

    /* --- 设置 --- */
    setTitle: 'SETTINGS',
    setSound: 'Sound FX',
    setMusic: 'Music',
    setTutorial: 'PLAY TUTORIAL',
    setGo: 'GO ▶',
    setClose: 'CLOSE',

    /* --- 暂停 --- */
    dlgPaused: 'PAUSED',
    dlgResume: 'RESUME',
    dlgRestart: 'RESTART',
    dlgQuit: 'QUIT',

    /* --- 新手教学（分步引导） --- */
    tutStep: 'STEP',
    tutSkip: 'SKIP',
    tut1Title: 'WHACK THE MOLE!',
    tut1Text: 'Naughty moles pop out of the dirt. Tap one before it hides!',
    tut2Title: 'MIND THE HEDGEHOG!',
    tut2Text: 'The hedgehog is our friend — hitting it costs you 10 points!',
    tut3Title: 'BEAT THE CLOCK',
    tut3Text: 'You have 60 seconds. Mole +10, hedgehog -10. Go!',
    tutTapContinue: 'Tap anywhere to continue',
    tutReplayDone: 'Tutorial finished!',

    /* --- 实时飘字 --- */
    popPlus: '+10',
    popMinus: '-10',
    popMiss: 'MISS',

    /* --- 分享 --- */
    shareTitle: 'SHARE THE FUN',
    shareNickname: 'Your nickname (optional)',
    shareText: '@{name} invite you to play Mole Mash — whack them all!',
    shareTextNoName: 'Come play Mole Mash — whack the naughty moles!',
    shareCopy: 'Link copied! Open the app and paste it',
    shareCardTip: 'Card saved! Open {p} app and post it with the link.',
    shareClose: 'CLOSE',
    sharePlatform: 'SHARE',

    /* --- 通用 --- */
    miscLoading: 'Loading',
    miscRotate: 'Please rotate your device',
    miscNewRecord: 'NEW RECORD!',
    miscPaused: 'PAUSED',
    miscAdBtn: 'WATCH AD',
  },

  /* ================================ 中文 ================================ */
  zh: {
    /* --- 开屏 --- */
    splashSiteTip: '每周精品免费小游戏',
    splashLoading: '加载中',
    splashTapToStart: '点击开始',

    /* --- 主菜单 --- */
    menuTagline: '敲打调皮的小鼹鼠！',
    menuPlay: '开始游戏',
    menuHow: '玩法说明',
    menuBest: '最高分',

    /* --- HUD --- */
    hudScore: '得分',
    hudTime: '时间',
    hudTimeLow: '抓紧！',

    /* --- 规则弹框 --- */
    rulesTitle: '玩法说明',
    rulesLine0: '1. 单局时间：60 秒',
    rulesLine1: '2. 敲打调皮的鼹鼠 +10 分',
    rulesLine2: '3. 误伤小刺猬 -10 分',
    rulesLine3: '时间结束前尽可能拿高分！',

    /* --- 结算弹框 --- */
    dlgTimeUp: '时间到！',
    dlgFinalScore: '最终得分',
    dlgMolesHit: '敲中鼹鼠',
    dlgBadHits: '误伤刺猬',
    dlgMissed: '挥空次数',
    dlgRank: '评级',
    dlgAgain: '再来一局',
    dlgMenu: '返回主菜单',
    dlgShare: '分享',

    /* --- 设置 --- */
    setTitle: '游戏设置',
    setSound: '游戏音效',
    setMusic: '背景音乐',
    setTutorial: '重看新手教学',
    setGo: '去教学 ▶',
    setClose: '关闭',

    /* --- 暂停 --- */
    dlgPaused: '已暂停',
    dlgResume: '继续游戏',
    dlgRestart: '重新开始',
    dlgQuit: '退出关卡',

    /* --- 新手教学 --- */
    tutStep: '第',
    tutSkip: '跳过',
    tut1Title: '敲打鼹鼠！',
    tut1Text: '调皮的鼹鼠会从土里钻出来，在它缩回去之前点它一下！',
    tut2Title: '小心刺猬！',
    tut2Text: '小刺猬是我们的好朋友——误伤它要扣 10 分哦！',
    tut3Title: '与时间赛跑',
    tut3Text: '限时 60 秒：鼹鼠 +10，刺猬 -10。上吧！',
    tutTapContinue: '点击任意位置继续',
    tutReplayDone: '教学完成！',

    /* --- 实时飘字 --- */
    popPlus: '+10',
    popMinus: '-10',
    popMiss: '挥空',

    /* --- 分享 --- */
    shareTitle: '分享快乐',
    shareNickname: '你的昵称（可选）',
    shareText: '@{name} 邀请你来玩鼹鼠快打，一起敲翻小鼹鼠！',
    shareTextNoName: '快来鼹鼠快打，敲翻调皮的小鼹鼠！',
    shareCopy: '链接已复制！打开对应 App 粘贴发布',
    shareCardTip: '卡片已保存！打开 {p} 发布并粘贴链接。',
    shareClose: '关闭',
    sharePlatform: '分享到',

    /* --- 通用 --- */
    miscLoading: '加载中',
    miscRotate: '请将设备横过来游玩',
    miscNewRecord: '新纪录！',
    miscPaused: '已暂停',
    miscAdBtn: '看广告',
  },
};

/* -------------------------------------------------------------------------- */
/* 语言状态与查询 API                                                           */
/* -------------------------------------------------------------------------- */
let _lang = DEFAULT_LANG;

/** 初始化语言：URL ?lang= 参数 > 默认配置（仅允许 en/zh） */
export function initLocale(urlParam) {
  const q = (urlParam || '').toLowerCase();
  if (q === 'zh' || q === 'zh-cn' || q === 'zh-hans') _lang = 'zh';
  else if (q === 'en') _lang = 'en';
  else _lang = DEFAULT_LANG;
  return _lang;
}

/** 当前语言代码 */
export function getLang() { return _lang; }

/** 是否中文 */
export function isZh() { return _lang === 'zh'; }

/** 文案查询：t('menuPlay')；支持 t('shareText', { name: 'Tom' }) 占位符替换 */
export function t(key, params) {
  const pack = LOCALES[_lang] || LOCALES.en;
  let s = pack[key] != null ? pack[key] : (LOCALES.en[key] != null ? LOCALES.en[key] : key);
  if (params && typeof s === 'string') {
    for (const k in params) s = s.split('{' + k + '}').join(params[k]);
  }
  return s;
}
