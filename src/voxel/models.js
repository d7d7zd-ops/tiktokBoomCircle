import { Vox, PART } from './builder.js';
import { voxText } from './font.js';
/*
 * 阵营色盘（互斥，任何装饰道具都不得跨阵营借色）
 *   人类：电光蓝 #1E90FF · 亮金 #FFB800 · 纯白        （弹道特效一律金 / 暖橙）
 *   丧尸：毒绿 #39FF14 #2ECC71 · 暗紫 #3B2854 #9D4EDD · 废铁深灰 #2E2C38
 */
const { BODY, HEAD, ARM_L, ARM_R, LEG_L, LEG_R, GUN, SPIN } = PART;
const T = (v, f) => { v.tint(1); f(); v.tint(0); return v; };

/* ───────────────────────── 人类：12×12×16 二头身 ───────────────────────── */
export const HUMAN_PIVOT_Y = 6;
export function human(kind) {
  const v = new Vox(), skin = [0xffd0a8, 0xf2b088, 0xe0a070, 0xffd8b8][kind], B = 0x1e90ff, D = 0x1258b8, W = 0xffffff, G = 0xffb800;
  v.part(LEG_L, [-2, 4, 0]).box(-3, 1, -2, 2, 3, 3, D).box(-3, 0, -2, 2, 1, 4, W);
  v.part(LEG_R, [2, 4, 0]).box(1, 1, -2, 2, 3, 3, D).box(1, 0, -2, 2, 1, 4, W);
  v.part(BODY); T(v, () => v.rbox(-4, 3, -3, 8, 5, 6, W)); v.box(-3, 4, 2, 6, 2, 1, W, .15).box(-1, 4, 3, 2, 2, 1, G, .5);
  if (kind === 3) v.box(-3, 4, -5, 6, 4, 2, W).box(-2, 5, -6, 1, 2, 1, G, 1.4).box(1, 5, -6, 1, 2, 1, G, 1.4);
  v.part(ARM_R, [4, 7, 0]).box(4, 4, -1, 2, 3, 3, B).box(4, 4, 2, 2, 2, 3, W);
  v.part(ARM_L, [-4, 7, 0]).box(-6, 4, -1, 2, 3, 3, B).box(-6, 4, 2, 2, 2, 3, W);
  v.part(HEAD, [0, 8, 0]).rbox(-5, 7, -4, 10, 8, 9, skin);
  const eyes = () => { for (const x of [-4, 2]) v.box(x, 9, 4, 2, 3, 1, 0x101830).set(x, 11, 4, W, .6); v.box(-1, 8, 4, 2, 1, 1, 0x8c4a2f); };
  if (kind === 0) { // 方块骑士盔 + 金色盔缨
    v.box(-6, 7, -5, 12, 9, 11, (x, y) => (y === 11 ? D : B), .12).box(-5, 10, 5, 10, 3, 1, 0x0c1a38).box(-4, 11, 5, 2, 1, 1, W, 1.6).box(2, 11, 5, 2, 1, 1, W, 1.6);
    v.box(-1, 7, 5, 2, 3, 1, W).box(-1, 16, -4, 2, 3, 7, G, .5).box(-6, 15, -5, 12, 1, 1, W, .2).box(-6, 15, 5, 12, 1, 1, W, .2);
  } else if (kind === 1) { // 战术头带 + 金色莫西干
    eyes(); v.box(-5, 10, 5, 10, 2, 1, 0x0c1a38).box(-4, 11, 5, 3, 1, 1, W, 1.2).box(1, 11, 5, 3, 1, 1, W, 1.2);
    v.rbox(-6, 12, -5, 12, 4, 11, B, .12).box(-6, 13, -5, 12, 1, 11, W, .15).box(-1, 16, -4, 2, 2, 9, G, .55).box(-1, 18, -3, 2, 1, 6, G, .55);
  } else if (kind === 2) { // 蓝白大厨高帽
    eyes(); v.box(-3, 8, 5, 3, 1, 1, 0x3b2418).box(1, 8, 5, 3, 1, 1, 0x3b2418);
    v.box(-5, 14, -4, 10, 2, 9, W, .15).rbox(-6, 16, -5, 12, 5, 11, B, .12).rbox(-4, 21, -3, 8, 2, 7, W, .15).box(-5, 14, 5, 10, 1, 1, G, .5);
  } else { // 宇航头盔 + 金面罩
    v.rbox(-6, 6, -5, 12, 11, 11, B, .12).box(-4, 8, 5, 8, 6, 1, (x, y) => (y > 11 ? 0xffe28a : G), .6).box(-3, 12, 5, 2, 1, 1, W, 1.4);
    v.box(5, 10, -1, 2, 3, 3, W).box(-7, 10, -1, 2, 3, 3, W).box(-1, 17, -4, 2, 1, 9, W, .2).box(3, 17, -1, 1, 3, 1, W).set(3, 20, -1, G, 2.4);
  }
  return v;
}
/* ───── 武器：体积约为角色 1.5 倍 ───── */
export function rubberChicken(open = true) {
  const v = new Vox(), Y = 0xffb800;
  v.rbox(-3, 0, -5, 6, 5, 8, Y, .35).box(-1, 1, -7, 2, 2, 2, 0xffa51a, .3);
  v.rbox(-2, 3, 2, 4, 6, 4, Y, .35).box(-1, 9, 2, 2, 2, 4, 0xff7a00, .8).box(-1, 7, 6, 2, 1, 3, 0xff7a1a, .5);
  if (open) v.box(-1, 5, 6, 2, 1, 2, 0xff7a1a, .5);
  v.set(-3, 7, 4, 0x111111).set(2, 7, 4, 0x111111).box(-4, 1, -3, 1, 3, 4, 0xffb81a, .3).box(3, 1, -3, 1, 3, 4, 0xffb81a, .3);
  v.box(-2, -2, -2, 1, 2, 1, 0xff7a1a).box(1, -2, -2, 1, 2, 1, 0xff7a1a);
  return v;
}
export function gunChicken() {
  const v = new Vox().part(GUN);
  v.rbox(-4, 3, -2, 8, 7, 8, 0x1258b8).box(-4, 5, 0, 8, 1, 5, 0xffb800, 1).box(-5, 4, -1, 1, 3, 4, 0x0c2f6a).box(4, 4, -1, 1, 3, 4, 0x0c2f6a);
  v.add(rubberChicken(), 0, 10, 1, GUN);
  v.part(SPIN, [0, 6.5, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.round(Math.cos(a) * 2.6 - 1), y = Math.round(6.5 + Math.sin(a) * 2.6 - 1); v.box(x, y, 6, 2, 2, 11, 0xffd873).box(x, y, 16, 2, 2, 1, 0xff8a00, 1.2); }
  v.cyl(0, 6, 11, 4.4, 2, 'z', 0xffb800, .5, 3);
  return v;
}
export function gunBowling() {
  const v = new Vox().part(GUN);
  v.cyl(0, 7, -3, 5.2, 15, 'z', (x, y, z, l) => (l % 5 === 4 ? 0xffb800 : 0x1258b8), .0, 3.6).cyl(0, 7, -4, 5.2, 2, 'z', 0x0c2f6a);
  v.cyl(0, 7, 11, 6, 2, 'z', 0xffb800, 1.1, 4).cyl(0, 7, 1, 5.6, 1, 'z', 0xffb800, 1.1, 5);
  v.ball(0, 7, 9, 3.6, 0xffffff, .5).box(-5, 12, -1, 10, 2, 5, 0xffb800, .3).box(-1, 14, 0, 2, 2, 3, 0xff8a00, .8);
  return v;
}
/** 近战：披萨电锯 / 大棒球棍 */
export function gunSaw() {
  const v = new Vox().part(GUN);
  v.rbox(-4, 4, -3, 8, 6, 7, 0x1258b8).box(-4, 8, -2, 8, 1, 5, 0xffb800, .8).box(-1, 6, 4, 2, 2, 9, 0xffffff).box(-6, 6, 0, 2, 2, 2, 0xffffff).box(4, 6, 0, 2, 2, 2, 0xffffff);
  v.part(SPIN, [0, 7, 0]).cyl(0, 7, 13, 8, 2, 'z', (x, y, z, l, d) => (d > 6.6 ? 0xd9822b : d > 5.8 ? 0xff7a00 : 0xffc02e), .6);
  for (const [x, y] of [[-4, 3], [3, 4], [0, -1], [-3, -4], [4, -3], [-1, 5]]) v.box(x - 1, y + 6, 15, 2, 2, 1, 0xff5a00, .8);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; v.box(Math.round(Math.cos(a) * 9 - 1), Math.round(7 + Math.sin(a) * 9 - 1), 13, 2, 2, 1, i % 2 ? 0xffffff : 0xff7a1a, i % 2 ? .5 : 1.6); }
  return v;
}
export function gunBat() {
  const v = new Vox().part(GUN); for (let i = 0; i < 17; i++) { const r = i < 5 ? 1.2 : 1.4 + Math.min(1, (i - 5) / 7) * 2.2; v.cyl(4, 5 + Math.round(i * .55), 2 + i, r, 1, 'z', i < 5 ? 0x0c2f6a : i === 5 || i === 12 ? 0x1e90ff : i > 14 ? 0xffb800 : 0xffd873, i > 5 ? .45 : 0); }
  for (const [x, y, z] of [[0, 14, 13], [8, 14, 14], [4, 18, 15], [4, 9, 14], [0, 13, 17], [8, 13, 17]]) v.box(x, y - 1, z, 1, 1, 1, 0xffffff, 1.4); return v;
}
/** 空投：金色进化箱 / 炸药包 */
export function lootChest() { return new Vox().rbox(-6, 0, -5, 12, 7, 10, 0xffb800, .7).box(-7, 6, -6, 14, 2, 12, 0xffffff, .6).rbox(-6, 8, -5, 12, 3, 10, 0xffc83a, .9).box(-1, 0, -6, 2, 11, 12, 0x1e90ff, .8).box(-2, 5, 5, 4, 4, 2, 0xffffff, 1.8); }
export function lootTnt() { const v = new Vox(); for (const x of [-4, 0, 4]) for (const z of [-2, 2]) v.cyl(x, 0, z, 2, 9, 'y', (a, y) => (y === 0 || y === 8 ? 0xffd873 : 0xff7a00), .7); return v.box(-6, 3, -4, 12, 3, 8, 0xffffff, .5).box(-1, 9, -1, 1, 4, 1, 0xffffff).box(-1, 13, -1, 1, 2, 1, 0xffb800, 3); }
export function plunger() {
  const v = new Vox();
  v.cyl(0, 0, 2, 4, 2, 'z', 0xff8a00, .35, 2.4).cyl(0, 0, 0, 3.2, 2, 'z', 0xff8a00, .35).cyl(0, 0, -1, 2, 1, 'z', 0xd96a00, .2);
  v.box(-1, -1, -10, 2, 2, 9, 0xffffff).box(-1, -1, -11, 2, 2, 1, 0xffb800, 1);
  return v;
}
export function gunPlunger() {
  const v = new Vox().part(GUN);
  v.rbox(-5, 3, -3, 10, 8, 11, 0x1e90ff).box(-5, 8, -2, 10, 1, 9, 0xffb800, .5).box(-4, 11, -2, 8, 1, 7, 0xffffff);
  v.rbox(-3, 12, -3, 6, 5, 4, 0xffffff).box(1, 14, 1, 2, 1, 1, 0xffb800, .8);
  for (const [x, y] of [[-3, 5], [2, 5], [0, 9]]) v.add(plunger(), x, y, 14, GUN);
  return v;
}
export function bowlingBall(color = 0xffb800) {
  const v = new Vox();
  return v.ball(0, 0, 0, 6, (x, y, z) => ((x + 9 + ((y + 9) >> 1)) % 6 < 2 && y % 3 === 0 ? 0xffffff : color), .55)
    .box(-2, 4, 1, 1, 2, 2, 0x5a2c00).box(1, 4, 1, 1, 2, 2, 0x5a2c00).box(-1, 4, -3, 2, 2, 2, 0x5a2c00);
}
export function pizza() {
  const v = new Vox();
  v.cyl(0, 0, 0, 8.4, 2, 'y', (x, y, z, l, d) => (d > 7 ? 0xd9822b : d > 6.2 ? 0xff7a00 : 0xffc02e), .55);
  for (const [x, z] of [[-4, -3], [3, -4], [0, 1], [-5, 3], [3, 4], [5, 0], [-1, -6]]) v.box(x - 1, 2, z - 1, 2, 1, 2, 0xff5a00, .7);
  for (const [x, z] of [[1, -2], [-3, 0], [1, 5], [4, 2], [-2, 4]]) v.set(x, 2, z, 0xffffff, .7);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 9.4; v.box(Math.round(Math.cos(a) * r - 1), 0, Math.round(Math.sin(a) * r - 1), 2, 1, 2, i % 2 ? 0xeaf2ff : 0xff7a1a, i % 2 ? .4 : 1.6); }
  return v;
}

/* ───────────────────────── 丧尸 ───────────────────────── */
const ZP = [ // 皮肤, 暗部, 衣服, 裤子
  [0x2ecc71, 0x1c8f4c, 0x4a2f70, 0x2e2c38], [0x39e63a, 0x1f9a2a, 0x3a3846, 0x3b2854], [0x25b85c, 0x15803c, 0x3b2854, 0x24222c],
];
export function zombieSmall(kind) {
  const v = new Vox(), [s, dk, sh, pt] = ZP[kind];
  v.part(LEG_L, [-2, 3, 0]).box(-3, 0, -1, 2, 3, 3, pt).box(-3, 0, 2, 2, 1, 1, s);
  v.part(LEG_R, [2, 3, 0]).box(1, 0, -1, 2, 3, 3, pt).box(1, 0, 2, 2, 1, 1, 0x2a2438);
  v.part(BODY).box(-3, 3, -2, 6, 4, 4, sh).box(-1, 3, 1, 2, 2, 1, dk).box(0, 5, 1, 2, 1, 1, 0xf2f2e6).set(-3, 3, 1, dk).set(2, 3, -2, dk);
  v.part(ARM_L, [-3, 6, 0]).box(-5, 5, -1, 2, 2, 2, sh).box(-5, 5, 1, 2, 2, 4, s).set(-5, 5, 5, dk);
  v.part(ARM_R, [3, 6, 0]).box(3, 4, -1, 2, 2, 2, sh).box(3, 4, 1, 2, 2, 5, s).set(4, 4, 6, dk);
  v.part(HEAD, [0, 7, 0]).rbox(-4, 7, -3, 9, 6, 7, s);
  v.box(-3, 9, 3, 3, 3, 1, 0xe8ffd8, .5).box(-2, 10, 3, 1, 1, 1, 0x200a20).box(2, 9, 3, 2, 2, 1, 0xb6ff3a, 1.3).set(3, 9, 3, 0x200a20);
  v.box(-2, 7, 3, 5, 1, 1, 0x2a0f2a).set(-1, 7, 3, 0xffffff).set(2, 7, 3, 0xffffff);
  if (kind === 0) v.box(-1, 13, -1, 1, 1, 2, 0x1c5a30).box(1, 13, 0, 1, 2, 1, 0x1c5a30);
  if (kind === 1) v.box(-4, 12, -3, 9, 1, 7, 0x2e2c38).box(-3, 13, -2, 7, 3, 5, 0x4a4757).box(-3, 14, -2, 7, 1, 5, 0x7a2fc4);
  if (kind === 2) v.box(1, 12, -2, 4, 1, 3, 0x9d4edd, .25).box(2, 13, -1, 2, 1, 2, 0x9d4edd, .25).box(-4, 11, -3, 2, 2, 7, 0x2a1a3c);
  return v;
}
export function bucket() { return new Vox().box(-4, 0, -4, 9, 1, 8, 0x2e2c38).box(-3, 1, -3, 7, 3, 6, 0x4a4757).box(-3, 2, -3, 7, 1, 6, 0x7a2fc4); }
export function trafficCone() {
  return new Vox().box(-6, 0, -6, 12, 1, 12, 0x3b2854, .12).cyl(0, 1, 0, 4.6, 3, 'y', 0x3b2854, .12).cyl(0, 4, 0, 3.6, 2, 'y', 0x39ff14, .5).cyl(0, 6, 0, 2.6, 3, 'y', 0x3b2854, .12).cyl(0, 9, 0, 1.6, 3, 'y', 0x3b2854, .12);
}
export function zombieElite(kind) {
  const v = new Vox(), s = [0x2ecc71, 0x39e63a, 0x27c25a][kind], dk = [0x1a8a48, 0x1f9a2a, 0x167a3a][kind];
  v.part(LEG_L, [-4, 6, 0]).box(-6, 1, -3, 4, 5, 5, dk).box(-7, 0, -3, 5, 2, 7, 0x3b2854);
  v.part(LEG_R, [4, 6, 0]).box(2, 1, -3, 4, 5, 5, dk).box(2, 0, -3, 5, 2, 7, 0x2e2c38);
  v.part(BODY).rbox(-7, 5, -5, 14, 9, 10, s);
  T(v, () => v.box(-7, 5, -5, 14, 3, 10, 0xffffff));                                  // 花裤衩
  for (const [x, z] of [[-5, 4], [0, 4], [4, 4], [-2, 4]]) v.set(x, 6 + (x & 1), z, 0xffffff, .5);
  v.box(-3, 9, 5, 6, 3, 1, 0xd8ffd8).set(0, 9, 5, dk);
  v.part(ARM_L, [-7, 12, 0]).box(-10, 9, -2, 3, 4, 5, s).box(-10, 10, 3, 3, 3, 10, s).box(-10, 10, 13, 1, 1, 2, 0xe8ffd8).box(-8, 10, 13, 1, 1, 2, 0xe8ffd8);
  v.part(ARM_R, [7, 12, 0]).box(7, 10, -2, 3, 4, 5, s).box(7, 11, 3, 3, 3, 12, s).box(7, 11, 15, 1, 1, 2, 0xe8ffd8).box(9, 11, 15, 1, 1, 2, 0xe8ffd8);
  v.part(HEAD, [0, 13, 0]).rbox(-8, 13, -6, 16, 11, 13, s);
  v.box(-7, 17, 6, 6, 5, 1, 0xf6ffe8, .5).box(-5, 18, 7, 3, 3, 1, 0x39ff14, 3).box(-4, 19, 8, 1, 1, 1, 0x0b2a08);
  v.box(2, 18, 6, 5, 4, 1, 0xf6ffe8, .5).box(3, 19, 7, 2, 2, 1, 0x39ff14, 3);
  v.box(-6, 14, 6, 12, 2, 1, 0x3a0f3a).box(-5, 15, 7, 2, 1, 1, 0xffffff).box(-1, 15, 7, 2, 1, 1, 0xffffff).box(3, 15, 7, 2, 1, 1, 0xffffff).box(0, 12, 7, 4, 3, 1, 0x9d4edd, .2);
  v.box(-9, 17, -1, 1, 4, 3, dk).box(8, 17, -1, 1, 4, 3, dk);
  if (kind === 0) v.add(trafficCone(), 1, 24, 0, HEAD);
  if (kind === 1) { // 恶魔毒圈：窄圈套在腰间，露出身体和前伸的双臂
    v.part(BODY).cyl(0, 6, 0, 10.4, 2, 'y', (x, y, z) => ((x + z + 40) % 6 < 2 ? 0x39ff14 : 0x5a2a9a), .3, 8.4);
    v.part(HEAD).box(-8, 23, -1, 2, 3, 2, 0x5a2a9a, .2).box(-9, 26, -1, 2, 2, 2, 0x9d4edd, .5).box(6, 23, -1, 2, 3, 2, 0x5a2a9a, .2).box(7, 26, -1, 2, 2, 2, 0x9d4edd, .5);
  }
  if (kind === 2) { // 废铁锅盔，挂着毒液
    v.part(HEAD).rbox(-9, 22, -7, 18, 4, 15, 0x34313f).rbox(-6, 26, -4, 12, 2, 9, 0x4a4757).box(-2, 28, 0, 4, 1, 1, 0x4a4757);
    for (const [x, z, h] of [[-7, 7, 3], [-1, 7, 5], [4, 7, 2]]) v.box(x, 25 - h, z, 2, h, 1, 0x39ff14, .7);
  }
  return v;
}

/* ── 变异挂件 ── */
export function cart() {
  const v = new Vox(), m = 0x5a5668;
  for (let z = -13; z <= 12; z++) for (let y = 4; y < 14; y++) { const g = (z + 13) % 4 === 0 || y === 4 || y === 13 || y === 9; if (g) v.set(-11, y, z, y === 13 ? 0x9d4edd : m, y === 13 ? .6 : .1).set(10, y, z, y === 13 ? 0x9d4edd : m, y === 13 ? .6 : .1); }
  for (let x = -11; x <= 10; x++) for (let y = 4; y < 14; y++) { const g = (x + 11) % 4 === 0 || y === 4 || y === 13 || y === 9; if (g) v.set(x, y, 12, y === 13 ? 0x9d4edd : m, y === 13 ? .6 : .1).set(x, y, -13, m, .1); }
  v.box(-10, 4, -12, 20, 1, 24, 0x2e2c38).box(-10, 14, -16, 20, 2, 2, 0x9d4edd, .6).box(-10, 11, -15, 2, 3, 2, m).box(8, 11, -15, 2, 3, 2, m);
  for (const x of [-10, 7]) for (const z of [-11, 8]) v.cyl(x, 2, z + 1, 2.2, 3, 'x', 0x14121f).set(x + 1, 2, z + 1, 0x9d4edd);
  v.cyl(-5, 7, -17, 3, 4, 'z', 0x3a3846, 0, 1.6).cyl(5, 7, -17, 3, 4, 'z', 0x3a3846, 0, 1.6).cyl(-5, 7, -18, 2.4, 2, 'z', 0x39ff14, 3).cyl(5, 7, -18, 2.4, 2, 'z', 0x39ff14, 3);
  v.box(-9, 7, 13, 4, 3, 1, 0xb6ff3a, 2.5).box(5, 7, 13, 4, 3, 1, 0xb6ff3a, 2.5);
  return v;
}
export function pogo() {
  const v = new Vox();
  for (let y = 0; y < 9; y++) { const a = y * 1.1; v.box(Math.round(Math.cos(a) * 2) - 1, y, Math.round(Math.sin(a) * 2) - 1, 2, 1, 2, 0x39ff14, .9); }
  v.cyl(0, -1, 0, 3, 1, 'y', 0x7a2fc4, .5).box(-1, 9, -1, 2, 6, 2, 0x5a5668).box(-8, 9, -2, 16, 2, 5, 0x7a2fc4, .4).cyl(0, 11, 9, 1.1, 14, 'y', 0x5a5668).box(-8, 24, 8, 17, 2, 2, 0x9d4edd, .9);
  return v;
}
/** 背在背上的小冰箱：不遮身体剪影 */
export function fridgeBody() {
  const v = new Vox(), m = 0x3b2854, d = 0x241736;
  v.rbox(-6, 7, -13, 12, 17, 8, (x, y) => (y === 16 ? d : m), .06).box(-5, 24, -12, 10, 1, 6, 0x2e2c38).box(6, 11, -10, 1, 6, 1, 0x5a5668);
  for (const [x, y, h] of [[-5, 19, 3], [2, 21, 2], [-1, 10, 4], [4, 9, 2]]) v.box(x, y, -14, 2, h, 1, 0x39ff14, .9);
  return v.box(-7, 12, -5, 1, 2, 9, 0x2e2c38).box(6, 12, -5, 1, 2, 9, 0x2e2c38).box(-3, 25, -11, 3, 1, 3, 0x39ff14, .8);
}
/** 单手拎在身侧的冰箱门小盾 */
export function fridgeDoor() {
  const v = new Vox(), m = 0x4a3268;
  v.rbox(-17, 3, 11, 11, 16, 2, m, .08).box(-17, 13, 12, 11, 1, 1, 0x241736).box(-8, 6, 13, 1, 6, 1, 0x8a86a0).box(-10, 9, 9, 3, 2, 2, 0x2e2c38);
  for (const [x, y, w, h] of [[-15, 15, 3, 2], [-14, 12, 1, 3], [-10, 14, 2, 1], [-15, 5, 2, 2], [-12, 8, 1, 2]]) v.box(x, y, 13, w, h, 1, 0x39ff14, 1);
  return v;
}
export function discoBelly() {
  return new Vox().ball(0, 9, 4, 7.6, (x, y, z) => { const k = (((x + 40) >> 1) + ((y + 40) >> 1) + ((z + 40) >> 1)) % 4; return [0x39ff14, 0xb6ff3a, 0x5a2a9a, 0x39ff14][k]; }, 1.05).box(-1, 9, 11, 2, 2, 1, 0x9d4edd, 2);
}

export function frog() {
  const v = new Vox(), g = 0x1e90ff;
  v.part(LEG_L, [-4, 3, 0]).box(-7, 0, -3, 3, 4, 6, 0x1258b8).part(LEG_R, [4, 3, 0]).box(4, 0, -3, 3, 4, 6, 0x1258b8);
  v.part(BODY).rbox(-5, 1, -5, 10, 7, 10, g, .2).box(-4, 1, 4, 8, 4, 1, 0xffffff, .2);
  v.part(HEAD, [0, 7, 0]).box(-6, 7, -3, 12, 4, 8, g, .2).box(-6, 11, 0, 4, 4, 4, g, .2).box(2, 11, 0, 4, 4, 4, g, .2).box(-5, 12, 4, 2, 2, 1, 0x101010).box(3, 12, 4, 2, 2, 1, 0x101010).set(-5, 13, 4, 0xffffff, 1).set(3, 13, 4, 0xffffff, 1).box(-5, 8, 5, 10, 1, 1, 0xffffff, .5);
  v.box(-3, 15, -2, 6, 1, 6, 0xffb800, 1).box(-2, 16, -1, 4, 2, 4, 0xffb800, 1);
  return v;
}

/* ───────────────────────── 蹦迪房车（逐级长歪） ───────────────────────── */
export function rvBase() {
  const v = new Vox(), cream = 0xffffff, pink = 0xffb800, teal = 0x1e90ff, dark = 0x0c2f6a;
  for (const x of [-15, 12]) for (const z of [-11, 8]) v.cyl(x, 4, z, 4.4, 3, 'z', 0x15131f).cyl(x, 4, z, 2.2, 3, 'z', 0xffb800, .5);
  v.box(-23, 3, -9, 44, 4, 18, dark).box(-22, 2, -8, 42, 1, 16, 0x1e90ff, 2.2);
  v.box(-22, 7, -9, 38, 12, 18, (x, y) => (y < 10 ? teal : y === 10 ? 0xffffff : cream));
  v.box(-22, 9, 9, 38, 1, 1, pink, 1.4).box(-22, 9, -10, 38, 1, 1, pink, 1.4);
  // 车头
  v.box(16, 6, -8, 7, 8, 16, teal).box(16, 14, -8, 3, 5, 16, cream).box(19, 14, -7, 1, 4, 14, 0xbfe4ff, .9).box(20, 14, -6, 1, 2, 12, 0xbfe4ff, .7);
  v.box(23, 7, -8, 1, 3, 4, 0xfff6b0, 3).box(23, 7, 4, 1, 3, 4, 0xfff6b0, 3).box(23, 4, -9, 2, 2, 18, 0xc9d4f2).box(23, 7, -3, 1, 4, 6, 0xc9d4f2);
  // 车窗 / 门 / 雨棚
  for (const s of [9, -10]) { v.box(-19, 12, s, 8, 5, 1, (x, y) => ((x + y) % 5 === 0 ? 0xffffff : 0xffd873), 1.2).box(5, 12, s, 8, 5, 1, (x, y) => ((x + y) % 5 === 0 ? 0xffffff : 0xffd873), 1.2); }
  v.box(-7, 7, 9, 7, 11, 1, 0x1258b8).box(-6, 13, 9, 5, 4, 1, 0xffb800, 1.4).set(-2, 11, 10, 0xffb800, 2);
  v.box(-20, 18, 9, 34, 1, 5, (x) => ((x + 20) % 6 < 3 ? 0x1e90ff : 0xffffff), .15);
  // 车顶
  v.box(-22, 19, -9, 39, 1, 18, 0x1e90ff).box(-22, 20, 8, 39, 1, 1, 0xffb800, 2.2).box(-22, 20, -9, 39, 1, 1, 0xffb800, 2.2).box(-22, 20, -9, 1, 1, 18, 0xffb800, 2.2).box(16, 20, -9, 1, 1, 18, 0xffb800, 2.2);
  // 灯牌
  v.box(-9, 20, -3, 14, 2, 3, 0x59617f).box(-9, 22, -3, 14, 10, 2, 0x0a2350);
  v.box(-10, 21, -3, 1, 12, 3, 0xffb800, 2).box(5, 21, -3, 1, 12, 3, 0xffb800, 2).box(-10, 32, -3, 16, 1, 3, 0xffb800, 2);
  const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  heart.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') for (const z of [-1, -4]) v.box(-9 + i * 2, 30 - Math.round(j * 1.5), z, 2, 2, 1, 0xffffff, 2.1); }));
  return v;
}
/** 车顶巨型音箱：独立实例，随节拍鼓胀 */
export function rvSpeaker() {
  const v = new Vox().box(-5, 0, -5, 10, 13, 10, 0x0c2f6a).box(-5, 12, -5, 10, 1, 10, 0x1e90ff, 1.6).cyl(0, 13, 0, 3.6, 1, 'y', (a, b, c, l, d) => (d > 2.6 ? 0xffb800 : 0x123f86), 1.1);
  for (const z of [5, -6]) v.cyl(0, 4, z, 3.9, 1, 'z', (a, b, c, l, d) => (d > 3 ? 0x1e90ff : d > 1.6 ? 0x123f86 : 0xffffff), 1.1).cyl(0, 10, z, 2, 1, 'z', (a, b, c, l, d) => (d > 1.2 ? 0xffb800 : 0xffffff), 1.3);
  return v;
}
export function discoBall() { return new Vox().ball(0, 0, 0, 7, (x, y, z) => [0xffffff, 0x4fb0ff, 0xffd873, 0xd8e4ff][(((x + 40) >> 1) * 3 + ((y + 40) >> 1) * 5 + ((z + 40) >> 1)) % 4], .7); }
export function discoPole() { return new Vox().box(-1, 0, -1, 2, 6, 2, 0xc9d4f2).box(-4, 0, -4, 8, 1, 8, 0xffb800, 1.4); }
export function sawArm() { return new Vox().box(-2, 0, 0, 4, 4, 9, 0xffb800, .15).box(-2, 1, 3, 4, 2, 2, 0x0c2f6a).box(-3, -1, 8, 6, 6, 4, 0x1258b8).box(-1, 1, 12, 2, 2, 5, 0xc9d4f2); }
export function sawBlade() { const v = new Vox().cyl(0, 0, 0, 6, 1, 'y', (x, y, z, l, d) => (d > 4.6 ? 0xffffff : 0x9fb0d8), .25).cyl(0, 1, 0, 2, 1, 'y', 0x1e90ff, 1.4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; v.set(Math.round(Math.cos(a) * 6.8 - .5), 0, Math.round(Math.sin(a) * 6.8 - .5), 0xffb800, 1.8); } return v; }
export function rocketPod() {
  const v = new Vox().box(-7, 0, -7, 14, 11, 12, 0x1e90ff, .1).box(-8, 4, -6, 16, 3, 10, 0xffffff);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) v.cyl(-5 + i * 5, 3 + j * 5, 4, 2, 3, 'z', 0x0c2f6a).cyl(-5 + i * 5, 3 + j * 5, 6, 1.5, 3, 'z', 0xffb800, 1.5);
  return v;
}
export function rvCrown() {
  const v = new Vox().box(-20, 0, -8, 34, 2, 15, 0x1258b8).box(-20, 1, 7, 34, 1, 1, 0xffb800, 2.6).box(-20, 1, -9, 34, 1, 1, 0xffb800, 2.6);
  for (const x of [-19, -12, 5, 12]) v.box(x, 2, -7, 1, 15, 1, 0x1e90ff, 2.4).ball(x, 18, -6, 2, 0xffb800, 2);
  v.cyl(-24, 6, -4, 2.4, 6, 'x', 0x9fb0d8, 0, 1.2).cyl(-24, 6, 4, 2.4, 6, 'x', 0x9fb0d8, 0, 1.2).cyl(-25, 6, -4, 1.6, 2, 'x', 0xff7a1a, 3).cyl(-25, 6, 4, 1.6, 2, 'x', 0xff7a1a, 3);
  return v;
}

/* ───────────────────────── 地铁母巢裂口 ───────────────────────── */
export function nest() {
  const v = new Vox(), st = 0x4a4668, dk = 0x2e2a48;
  v.box(-14, 0, -12, 28, 3, 22, (x, y, z) => ((x + z + 60) % 5 === 0 ? dk : st)); v.del(-10, 0, -8, 20, 3, 18);
  v.box(-10, 0, -8, 20, 1, 18, (x, y, z) => ((x * 3 + z * 5 + 200) % 7 < 2 ? 0x1f9a1a : 0x3a1470), .7);
  // 拱门
  v.box(-14, 3, -12, 4, 17, 6, st).box(10, 3, -12, 4, 17, 6, st).box(-14, 20, -12, 28, 5, 6, dk).box(-10, 3, -12, 20, 17, 1, (x, y) => (Math.hypot(x + .5, (y - 8) * .9) < 6 + ((x * 7 + y * 13 + 99) % 3) ? 0xc77dff : 0x3b1466), 1.9);
  v.box(-13, 20, -6, 26, 5, 1, 0x150a2a).box(-14, 25, -12, 28, 1, 7, 0x9d4edd, 2);
  // 骷髅灯牌
  const sk = ['0111110', '1111111', '1001001', '1111111', '0110110', '0101010'];
  sk.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') v.box(-7 + i * 2, 36 - j * 2, -8, 2, 2, 2, 0x39ff14, 2.2); }));
  v.box(-8, 25, -9, 16, 1, 3, dk);
  // 粘液与触手
  for (const [x, z, h] of [[-12, 6, 6], [-13, 0, 4], [12, 4, 7], [11, 8, 4], [-9, 9, 3], [12, -3, 5]]) { v.box(x, 3, z, 2, h, 2, 0x7a2fc4, .5).box(x, 3 + h, z, 2, 1, 2, 0x39ff14, 2.4); }
  for (const x of [-9, -4, 1, 6]) v.box(x, 16 - (x & 3) * 2, -6, 2, 4 + (x & 3) * 2, 1, 0x39ff14, 1.2);
  v.box(-14, 3, 7, 5, 2, 3, 0x39ff14, .9).box(8, 3, 8, 6, 1, 2, 0x39ff14, .9);
  return v;
}

/* ───────────────────────── 中场乱入 ───────────────────────── */
export function pig() {
  const v = new Vox(), p = 0xff9ac2;
  v.part(LEG_L, [-3, 4, 0]).box(-5, 0, -5, 3, 4, 3, 0xe06f9f).box(-5, 0, 3, 3, 4, 3, 0xe06f9f).part(LEG_R, [3, 4, 0]).box(2, 0, -5, 3, 4, 3, 0xe06f9f).box(2, 0, 3, 3, 4, 3, 0xe06f9f);
  v.part(BODY).rbox(-6, 3, -7, 12, 9, 14, p, .15);
  v.box(-5, 12, -6, 10, 7, 10, (x, y, z) => (y === 15 ? 0x7a4a12 : 0xffd60a), .9).box(-1, 14, 4, 2, 3, 1, 0xffffff, 2).box(-6, 12, -2, 12, 7, 2, 0xffa51a, .6);
  v.part(SPIN, [0, 8, -8]).box(-1, 7, -10, 2, 2, 3, 0xc9d4f2).box(-4, 7, -12, 8, 2, 2, 0xc9d4f2, .3);
  v.part(HEAD, [0, 7, 6]).rbox(-5, 5, 6, 10, 8, 6, p, .15).box(-2, 6, 12, 4, 3, 2, 0xff6fa8, .2).set(-2, 7, 14, 0x5a1a3a).set(1, 7, 14, 0x5a1a3a).box(-4, 9, 12, 2, 2, 1, 0x14121f).box(2, 9, 12, 2, 2, 1, 0x14121f).box(-5, 13, 7, 3, 2, 2, 0xff6fa8).box(2, 13, 7, 3, 2, 2, 0xff6fa8);
  return v;
}
export function barrel() {
  const v = new Vox();
  v.cyl(-13, 0, 0, 10, 26, 'x', (x, y, z, l) => (l === 3 || l === 22 ? 0xffd60a : l > 9 && l < 16 ? 0xfff1d6 : 0xff1f3d), .3);
  v.cyl(-14, 0, 0, 7, 1, 'x', 0xffd60a, 1.2).cyl(13, 0, 0, 7, 1, 'x', 0xffd60a, 1.2).cyl(14, 0, 0, 2, 3, 'x', 0xffffff, 2.4);
  for (let a = 0; a < 4; a++) { const s = Math.round(Math.sin(a * 1.5708) * 10), c = Math.round(Math.cos(a * 1.5708) * 10); v.box(-3, s - 1, c - 1, 6, 2, 2, 0x14121f); }
  return v;
}

/* ───────────────────────── 街区环境 ───────────────────────── */
export function building(seed, w, h, d) {
  const v = new Vox(); let s = seed * 9301 + 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const wall = [0x171b2c, 0x1a1c2e, 0x151b2c, 0x1c1c30][seed % 4], neon = [0x3a4266, 0x343a5c, 0x40486c, 0x363e60][(seed * 7) % 4];
  const X = -(w >> 1), Z = -(d >> 1);
  v.box(X, 0, Z, w, h, d, (x, y) => (y % 6 === 0 ? 0x171a30 : wall));
  for (let y = 5; y < h - 3; y += 4) {
    for (let x = X + 1; x < X + w - 2; x += 3) if (r() < .5) v.box(x, y, Z + d - 1, 2, 2, 1, r() < .6 ? 0x5a607a : 0x4a5478, r() < .7 ? .8 : .15);
    for (let z = Z + 1; z < Z + d - 2; z += 3) { if (r() < .5) v.box(X, y, z, 1, 2, 2, 0x5a607a, .7); if (r() < .5) v.box(X + w - 1, y, z, 1, 2, 2, 0x4a5478, .7); }
  }
  v.box(X, h, Z, w, 1, d, 0x14172b).box(X, h, Z + d - 1, w, 1, 1, neon, 2).box(X, h, Z, 1, 1, d, neon, 1.6).box(X + w - 1, h, Z, 1, 1, d, neon, 1.6);
  v.box(X + 2, h + 1, Z + 2, 4, 3, 4, 0x3a3f5c).box(X + w - 4, h + 1, Z + 1, 1, 6, 1, 0x59617f).set(X + w - 4, h + 7, Z + 1, 0x8a3040, 1.5);
  v.box(X, 3, Z + d, w, 1, 2, neon, .9);
  return v;
}
export function neonSign(text, c1, c2) { return voxText(text, { top: c1, bottom: c2, e: 2.2, depth: 1 }); }
export function wreck(color) {
  const v = new Vox();
  for (const x of [-9, 6]) for (const z of [-7, 5]) v.cyl(x, 3, z, 2.8, 2, 'z', 0x111018);
  v.box(-13, 3, -6, 26, 5, 12, color).box(-7, 8, -5, 14, 4, 10, 0x1c2238).box(-8, 12, -5, 15, 1, 10, color).box(13, 5, -5, 1, 2, 3, 0x6a7090, 1.2).box(-14, 5, 2, 1, 2, 3, 0x5a2a38, 1.6);
  v.del(4, 11, 1, 5, 3, 5); v.box(8, 8, -3, 3, 2, 5, 0x171522); return v;
}
export function barrier() { return new Vox().box(-10, 5, -1, 20, 4, 2, (x) => (((x + 20) >> 2) % 2 ? 0x5a607a : 0x2a2e44), .22).box(-8, 0, -2, 2, 5, 4, 0x3a3f5c).box(6, 0, -2, 2, 5, 4, 0x3a3f5c).box(-9, 9, -1, 2, 2, 2, 0x8a90a8, .5).box(7, 9, -1, 2, 2, 2, 0x8a90a8, .5); }
export function hydrant() { return new Vox().cyl(0, 0, 0, 2.6, 6, 'y', 0x3a3f58, .1).cyl(0, 6, 0, 1.8, 2, 'y', 0x3a3f58, .1).box(-4, 3, -1, 8, 2, 2, 0x4a5070, .2); }
export function lamp(c = 0x00f5d4) { return new Vox().box(-2, 0, -2, 4, 2, 4, 0x2a2f4a).box(-1, 2, -1, 2, 30, 2, 0x3a4063).box(-1, 31, -1, 2, 2, 12, 0x3a4063).box(-2, 29, 6, 4, 2, 6, c, 3); }
export function rubble(seed = 1) { const v = new Vox(); let s = seed * 77 + 3; const r = (n) => (s = (s * 16807) % 2147483647) % n; for (let i = 0; i < 9; i++) v.box(r(14) - 7, 0, r(10) - 5, 2 + r(4), 1 + r(4), 2 + r(3), [0x343953, 0x2a2e47, 0x454b6b][r(3)]); return v; }
export function trash() { return new Vox().box(-8, 1, -5, 16, 9, 10, 0x2a3044).box(-9, 10, -6, 18, 2, 12, 0x363d56).box(-5, 12, -3, 5, 3, 5, 0x1c1a28).box(2, 12, -2, 4, 2, 4, 0x2a2638).box(-6, 0, -4, 2, 1, 2, 0x111111).box(4, 0, -4, 2, 1, 2, 0x111111); }

/* ───────────────────────── 图标专用 ───────────────────────── */
export function bolt() { const v = new Vox(); ['0001111', '0011110', '0111100', '1111111', '0001110', '0011100', '0011000', '0110000', '0100000'].forEach((r, j) => [...r].forEach((c, i) => c === '1' && v.box(i * 2 - 7, 16 - j * 2, -1, 2, 2, 4, j < 4 ? 0xffffff : 0xffb800, 1.1))); return v; }
export function flame() { const v = new Vox(); for (let y = 0; y < 18; y++) { const r = y < 6 ? 4 + y * .5 : Math.max(.8, 7 - (y - 6) * .58); v.cyl(Math.round(Math.sin(y * .7)), y, 0, r, 1, 'y', (a, b, c, l, d) => (y < 9 && d < r * .75 ? 0xfff04a : y < 13 ? 0xff8a1a : 0xff2a2a), 1); } for (let y = 1; y < 9; y++) v.cyl(0, y, 3, Math.max(.8, 4 - y * .4), 3, 'y', 0xfff7b0, 1.3); return v; }
export function blackhole() { const v = new Vox().ball(0, 0, 0, 5, 0x05010d); v.cyl(0, -1, 0, 12, 1, 'y', (x, y, z, l, d) => ((Math.atan2(z, x) * 3 + d + 30) % 3 < 1.5 ? 0xffc83a : 0xff7a00), 1.6, 6); return v; }
export function iceCube() { const v = new Vox().rbox(-8, 0, -8, 16, 16, 16, (x, y, z) => ((x + y + z + 60) % 9 < 2 ? 0xffffff : 0x7fdcff), .55); return v; }
export function burst() { const v = new Vox(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (let k = 5; k < 15; k += 2) v.box(Math.round(Math.cos(a) * k) - 1, Math.round(Math.sin(a) * k) - 1, -1, 2, 2, 2, [0xffb800, 0xff8a00, 0xffffff, 0x1e90ff][i % 4], 1.6); } return v.ball(0, 0, 0, 4, 0xffffff, 1.6); }
export function wallBlock() { return new Vox().box(-2, -10, -8, 4, 20, 16, (x, y) => ((y + 20) % 5 === 0 ? 0x0c2f6a : 0x1258b8)).box(-2, -10, 8, 4, 20, 1, 0xffb800, 1.8); }
export function smallNum(t, c1 = 0xffffff, c2 = 0xffb800) { return voxText(t, { top: c1, bottom: c2, e: .8, depth: 2 }); }

/** 尸海专用低面数小尸（大颗粒体素，约 1/4 面数），配 0.2 体素尺寸 */
export function zombieMini(kind) {
  const v = new Vox(), s = [0x2ecc71, 0x39e63a, 0x25b85c][kind], c = [0x4a2f70, 0x34313f, 0x3b2854][kind];
  v.part(LEG_L, [-1, 2, 0]).box(-2, 0, -1, 1, 2, 2, 0x24222c).part(LEG_R, [1, 2, 0]).box(1, 0, -1, 1, 2, 2, 0x24222c);
  v.part(BODY).box(-2, 2, -1, 4, 2, 2, c);
  v.part(ARM_L, [-2, 3, 0]).box(-3, 3, 0, 1, 1, 4, s).part(ARM_R, [2, 3, 0]).box(2, 3, 0, 1, 1, 4, s);
  v.part(HEAD, [0, 4, 0]).box(-3, 4, -2, 6, 4, 4, s).box(-2, 6, 2, 1, 1, 1, 0xeaffd8, .9).box(1, 6, 2, 1, 1, 1, 0xb6ff3a, 1.6).box(-1, 4, 2, 2, 1, 1, 0x1c0a24);
  if (kind === 1) v.box(-3, 8, -2, 6, 1, 4, 0x4a4757).box(-1, 9, -1, 2, 1, 1, 0x7a2fc4);
  if (kind === 2) v.box(-2, 8, -2, 4, 1, 4, 0x3b2854).box(-1, 9, -1, 2, 2, 2, 0x39ff14, .3);
  return v;
}
/** 红桶尸背上的火药桶 */
export function keg() { return new Vox().cyl(0, 2, -4, 2.6, 6, 'y', (x, y) => (y === 3 || y === 6 ? 0xffd060 : 0xff1f2f), .75).box(-1, 8, -5, 1, 2, 1, 0xffffff).box(-1, 10, -5, 1, 1, 1, 0xffb020, 4); }
/** 飞盘：垃圾桶盖 */
export function lid() { return new Vox().cyl(0, 0, 0, 4.6, 1, 'y', 0x6a6780).cyl(0, 1, 0, 1.6, 1, 'y', 0x7a2fc4); }
