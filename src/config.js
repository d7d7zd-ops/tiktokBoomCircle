// 全局常量与平衡参数 —— 调手感基本只需要改这个文件
export const VS = 0.125; // 1 体素 = 0.125 世界单位

export const COL = {
  asphalt: 0x161925, gold: 0xffd60a, cyan: 0x00f5d4, red: 0xff2a54,
  green: 0x39ff14, purple: 0x9d4edd, blue: 0x2ea8ff, white: 0xffffff,
};

export const ARENA = {
  minX: -10.6, maxX: 10.6, minZ: -20, maxZ: 14.2,
  nests: [
    { x: -8.0, z: -15.6 }, { x: 8.0, z: -15.6 },
    { x: -7.3, z: 11.0 }, { x: 7.3, z: 11.0 },
  ],
  rvYaw: -0.22,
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

export const SQUAD = { max: 34, inner: 14, r1: 4.55, r2: 5.8 };

export const HORDE = {
  maxSmall: 250, maxElite: 17, maxTotal: 330,
  target: [90, 145, 200],       // 三个阶段的目标同屏数
  spawnRate: [15, 24, 42],      // 每秒涌出上限
  smallHp: [2, 3, 4], eliteHp: [26, 40, 56],
  smallSpeed: [1.75, 2.15, 2.9], eliteSpeed: [1.5, 1.8, 2.35],
  respawn: 3.5,
};

export const DMG = {
  smallBite: 8, eliteBite: 24, cart: 150, pogo: 95, barrel: 900,   // 丧尸 → 房车
  smallKill: 7, eliteKill: 48,                                     // 击杀 → 尸潮血条
  nestBall: 62, nestPizza: 55, nestPlunger: 45,                    // 贯通轰击母巢
};

export const BPM = 128;
