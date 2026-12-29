// 全局常量与平衡参数 —— 调手感基本只需要改这个文件
export const VS = 0.125; // 1 体素 = 0.125 世界单位

export const COL = {
  asphalt: 0x0d101a, gold: 0xffd60a, cyan: 0x00f5d4, red: 0xff2a54,
  green: 0x39ff14, purple: 0x9d4edd, blue: 0x2ea8ff, white: 0xffffff,
};

export const ARENA = {
  minX: -14, maxX: 14, minZ: -27, maxZ: 19,
  nests: [
    { x: -12.6, z: -21.5 }, { x: 12.6, z: -21.5 },
    { x: -10.8, z: 15.2 }, { x: 10.8, z: 15.2 },
  ],
  rvYaw: -0.22,
  rvScale: 0.78,
};

export const MATCH = {
  lobby: 12, length: 180, results: 11,
  hp: 10000,
  phase2: 45, phase3: 110,
  votes: [25, 52, 78, 100, 124, 148],
  voteTime: 5,
  eventWindow: [62, 72],
  // 血量节奏器：较低一方血量会被柔性拉向 “约 172 秒归零” 的曲线，避免过早/过晚结束
  paceEnd: 172, paceExp: 1.2,
};

export const SQUAD = { max: 34, inner: 14, r1: 3.45, r2: 4.55, scale: 0.72 };

/** 人类走位：呼吸阵线 / 换防 / 近战 / 抢箱 */
export const TACTIC = {
  push: 1.0, pull: 0.85, minR: 2.75,        // 前压到圈外多少 / 后撤多少 / 贴车最近半径
  nearBand: 7, calm: 1.2, press: 9,       // 扇区压力低于 calm 前压，高于 press 完全后撤
  shiftEvery: 1.6, jog: 5.2,                // 换防决策间隔（秒）/ 小跑速度
  slide: 0.34, reload: 0.4,                 // 连射后滑距离（约 0.3 身位）/ 装填小跑归位
  maxMelee: 6, dashSpeed: 11, dashTime: 0.26, dashGap: [1.3, 2.2],
  lootGap: 7, lootDist: [3, 4.2],         // 空投箱最短间隔 / 掉在蓝圈外多远
};

export const HORDE = {
  // 脆皮尸海为主（约 0.65× 人类身高，1~2 发即碎），巨尸带队
  smallScale: 0.62, gruntScale: 0.4, eliteScale: 1.18,
  maxSmall: 900, maxTotal: 1000, maxPlayers: 24,
  maxGiant: [4, 6, 8],          // 同屏巨尸上限：仅变异 / 贡献前三 / 刷礼物的玩家
  target: [380, 620, 860],      // 三个阶段的目标同屏数
  spawnRate: [105, 170, 250],    // 每秒涌出上限
  smallHp: [1, 1.5, 2], gruntHp: [4, 6, 8], eliteHp: [34, 52, 74],
  smallSpeed: [2.7, 3.2, 4.1], eliteSpeed: [2.4, 2.8, 3.5],
  maxBiters: 26,                // 同时趴车上限，超出的在防线处直接自爆
  kegEvery: [4, 5],             // 红桶尸出现间隔（秒）
  respawn: 3.5,
};

/** 连杀狂热：每杀 1 只充 1 点，但充能速度有上限，保证“蓄力—释放”的波峰节奏 */
export const FEVER = { need: 90, maxRate: 8, time: 4 };

export const DMG = {
  smallBite: 4, keg: 90, eliteBite: 24, cart: 150, pogo: 95, barrel: 900,   // 丧尸 → 房车
  smallKill: 1.5, eliteKill: 48,                                     // 击杀 → 尸潮血条
  nestBall: 62, nestPizza: 55, nestPlunger: 45,                    // 贯通轰击母巢
};

/** 房车甩尾时长（秒） */
export const RVFX = { drift: 1.0 };

export const BPM = 128;
