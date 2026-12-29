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

export const HORDE = {
  smallScale: 0.55, eliteScale: 1.05,
  maxSmall: 285, maxElite: 17, maxTotal: 350,
  target: [150, 215, 270],       // 三个阶段的目标同屏数
  spawnRate: [26, 42, 64],      // 每秒涌出上限
  smallHp: [2, 3, 4], eliteHp: [26, 40, 56],
  smallSpeed: [2.7, 3.2, 4.1], eliteSpeed: [2.4, 2.8, 3.5],
  respawn: 3.5,
};

export const DMG = {
  smallBite: 8, eliteBite: 24, cart: 150, pogo: 95, barrel: 900,   // 丧尸 → 房车
  smallKill: 7, eliteKill: 48,                                     // 击杀 → 尸潮血条
  nestBall: 62, nestPizza: 55, nestPlunger: 45,                    // 贯通轰击母巢
};

export const BPM = 128;
