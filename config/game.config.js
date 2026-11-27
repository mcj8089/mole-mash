/**
 * ============================================================================
 * MOLE MASH —— 全局游戏配置
 * ----------------------------------------------------------------------------
 * 集中管理：画布尺寸、核心玩法节奏（严格对齐原作「锅打灰太狼」的判定与
 * 手感参数，白名单数值禁止改动）、得分规则、音频清单、田园主题色板、
 * 调试开关。修改数值只需改这里，无需触碰游戏逻辑。
 * ============================================================================
 */
export const GAME_CONFIG = {

  /** 游戏标识与站点（分享/OG/域名锁共用） */
  meta: {
    id: 'mole-mash',
    title: 'Mole Mash',
    titleZh: '鼹鼠快打',
    site: 'pipygames.com',
    siteUrl: 'https://pipygames.com',
    version: '1.0.0',
  },

  /** 画布：1024x768（4:3 横屏）逻辑分辨率，等比缩放居中（禁止竖屏 9:16） */
  canvas: {
    designWidth: 1024,
    designHeight: 768,
    maxPixelRatio: 2,        // DPR 上限（移动端降配防过载）
    fps: 60,
  },

  /**
   * 玩法核心数值 —— 白名单：与原作 1:1 对齐，禁止改动。
   * 原作参数（js/hmk01.js）：
   *   secs = rand(1200,1500)   出生间隔（每 tick 生成一只，多只可同屏）
   *   stay = rand(150,250)     顶格停留时长（ms）
   *   起立/下落：6 帧 x 50ms；挨打：4 帧打击表现
   *   类型：Math.round(random*2) < 2 → 目标(+10)，否则捣乱者(-10)（75%/25%）
   *   坑位：9 个槽位（含 1 个重复位，保底中心概率权重）
   *   得分下限 0（减分后 clamp）
   */
  gameplay: {
    roundSeconds: 60,          // 单局时长（原作规则文案声明 60s）
    spawnIntervalMin: 1200,    // 出生间隔下限（ms，原作 secs）
    spawnIntervalMax: 1500,    // 出生间隔上限（ms，原作 secs；每局开局抽取一次并固定）
    frameMs: 50,               // 动画帧步长（ms，原作 setInterval 50）
    riseFrames: 6,             // 起立帧数（原作 h0-h5 / x0-x5）
    hitFrames: 4,              // 挨打表现帧数（原作 h6-h9）
    stayMin: 150,              // 顶格停留下限（ms，原作 stay）
    stayMax: 250,              // 顶格停留上限（ms）
    hitScore: 10,              // 命中目标得分（原作 +10）
    hitPenalty: 10,            // 误伤捣乱者扣分（原作 -10）
    scoreFloor: 0,             // 分数下限（原作 s<=0 时归 0）
    targetChanceBase: 2,       // 原作类型抽样基数：round(random*2)<2 → 目标
    holeCount: 9,              // 坑位数量（原作 arrPos 共 9 项，含 1 重复位）
    oneHitPerSpawn: true,      // 每只只能命中一次（原作 indexs>1 return）
  },

  /** 挨打特效强度（纯表现层，不影响判定） */
  fx: {
    shakeHit: 7,               // 命中目标屏幕震动幅度（px）
    shakeBad: 10,              // 误伤屏幕震动幅度（px）
    dirtCount: 26,             // 泥土飞溅粒子数
    starCount: 6,              // 命中星星数
    popupRise: 46,             // 分数飘字上浮距离（px）
  },

  /** 田园主题色板（明亮马卡龙 + 治愈农场） */
  theme: {
    sky:       ['#8fdcff', '#b8ecff', '#e8fbe8'],
    hillFar:   ['#a8d878', '#8cc45e'],
    hillNear:  ['#8cc45e', '#6aa93f'],
    grass:     '#79b84a',
    grassDark: '#5d9c36',
    dirt:      ['#a5713f', '#8a5a2b', '#6b4420'],
    mound:     ['#9c6b3d', '#7c5127', '#5f3d1c'],
    wood:      ['#d09a5c', '#b07a3f', '#8a5a2b'],
    leaf:      '#5aa332',
    accentRed: '#e85d4a',
    accentYellow: '#ffc93f',
    accentGreen: '#66c04b',
    accentBlue:  '#4fb2e5',
    uiPanel:   'rgba(58,36,12,0.9)',
  },

  /** 音频清单：文件名 => {vol 音量, loop 是否循环, music 是否 BGM}（全部原创合成） */
  audio: {
    ui_click:   { vol: 0.7 },
    ui_hover:   { vol: 0.35 },
    ui_back:    { vol: 0.6 },
    ui_error:   { vol: 0.6 },
    mole_pop:   { vol: 0.85 },   // 鼹鼠顶土冒头
    mole_hide:  { vol: 0.4 },    // 缩回洞里的簌簌声
    bonk:       { vol: 1.0 },    // 木槌命中（脆亮爆裂）
    crunch:     { vol: 0.9 },    // 泥土飞溅碎裂
    squeal:     { vol: 0.95 },   // 误伤刺猬的惨叫
    ouch:       { vol: 0.8 },    // 扣分闷响
    whiff:      { vol: 0.5 },    // 打空的挥空风声
    score_up:   { vol: 0.8 },    // 加分叮
    score_down: { vol: 0.75 },   // 扣分噔
    tick:       { vol: 0.45 },   // 最后 5 秒滴答
    time_up:    { vol: 1.0 },    // 时间到哨声
    result:     { vol: 0.95 },   // 结算小调
    record:     { vol: 1.0 },    // 新纪录欢呼
    share_pop:  { vol: 0.8 },
    copy:       { vol: 0.7 },
    bgm_menu:   { music: true, vol: 0.42, loop: true },
    bgm_play:   { music: true, vol: 0.45, loop: true },
  },

  /** 调试开关 */
  debug: {
    skipSplash: false,       // 跳过开屏（自动化测试用）
    showFps: false,
  },
};
