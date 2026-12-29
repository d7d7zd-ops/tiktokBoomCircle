import { Vox, PART } from './builder.js';
import { voxText } from './font.js';
const { BODY, HEAD, ARM_L, ARM_R, LEG_L, LEG_R, GUN, SPIN } = PART;
const T = (v, f) => { v.tint(1); f(); v.tint(0); return v; };

/* ───────────────────────── 人类：12×12×16 二头身 ───────────────────────── */
export const HUMAN_PIVOT_Y = 6;
export function human(kind) {
  const v = new Vox(), skin = [0xffc89a, 0xf2a878, 0xd98f5c, 0xffd3ad][kind];
  const suit = [0xb98a52, 0x2b2f4a, 0xd4d9ee, 0xc4cbe4][kind];
  v.part(LEG_L, [-2, 4, 0]).box(-3, 1, -2, 2, 3, 3, kind === 2 ? 0x3a3f5c : 0x2a3050).box(-3, 0, -2, 2, 1, 4, 0xff2a54);
  v.part(LEG_R, [2, 4, 0]).box(1, 1, -2, 2, 3, 3, kind === 2 ? 0x3a3f5c : 0x2a3050).box(1, 0, -2, 2, 1, 4, 0xff2a54);
  v.part(BODY);
  if (kind === 0) v.rbox(-4, 3, -3, 8, 5, 6, suit).box(-1, 4, 2, 2, 2, 1, 0xff2a54);
  else T(v, () => v.rbox(-4, 3, -3, 8, 5, 6, 0xffffff));
  if (kind === 3) v.box(-3, 4, -5, 6, 4, 2, 0xc3cbe0).box(-2, 5, -6, 1, 2, 1, 0x00f5d4, 1.6).box(1, 5, -6, 1, 2, 1, 0xff2a54, 1.6);
  if (kind === 2) v.box(-2, 3, 2, 4, 4, 1, 0xffffff);
  v.part(ARM_R, [4, 7, 0]).box(4, 4, -1, 2, 3, 3, kind === 0 ? skin : suit).box(4, 4, 2, 2, 2, 3, skin);
  v.part(ARM_L, [-4, 7, 0]).box(-6, 4, -1, 2, 3, 3, kind === 0 ? skin : suit).box(-6, 4, 2, 2, 2, 3, skin);
  // 大头
  v.part(HEAD, [0, 8, 0]).rbox(-5, 7, -4, 10, 8, 9, skin);
  const eyes = () => {
    for (const x of [-4, 2]) v.box(x, 9, 4, 2, 3, 1, 0x14121f).set(x, 11, 4, 0xffffff, .6);
    v.box(-1, 8, 4, 2, 1, 1, 0x8c2f3b).set(-5, 9, 3, 0xff8f8f).set(4, 9, 3, 0xff8f8f);
  };
  if (kind === 0) { // 纸箱骑士盔
    v.box(-6, 7, -5, 12, 9, 11, (x, y) => (y === 11 ? 0xc99a5e : 0xdcae72));
    v.box(-5, 10, 5, 10, 3, 1, 0x1a1626).box(-4, 11, 5, 2, 1, 1, 0x00f5d4, 2).box(2, 11, 5, 2, 1, 1, 0x00f5d4, 2);
    v.box(-1, 7, 5, 2, 3, 1, 0xf2e2c2).box(-1, 16, -4, 2, 3, 7, 0xff2a54, .35).box(-6, 14, -5, 12, 1, 11, 0xa87842);
  } else if (kind === 1) { // 墨镜红发带莫西干
    eyes();
    v.box(-5, 10, 5, 10, 2, 1, 0x0b0a14).box(-4, 11, 5, 2, 1, 1, 0x00f5d4, 1.4).box(2, 11, 5, 2, 1, 1, 0xff3df0, 1.4);
    v.box(-5, 13, -4, 10, 1, 9, 0xff2a54, .4).box(-5, 13, -7, 2, 1, 3, 0xff2a54, .4).box(-6, 12, -8, 2, 1, 3, 0xff2a54, .4);
    v.box(-5, 14, -4, 10, 1, 8, 0x3b2418); T(v, () => v.box(-1, 15, -4, 2, 2, 8, 0xffffff, .5).box(-1, 17, -3, 2, 1, 5, 0xffffff, .5));
  } else if (kind === 2) { // 大厨高帽
    eyes(); v.box(-3, 8, 5, 3, 1, 1, 0x3b2418).box(1, 8, 5, 3, 1, 1, 0x3b2418).box(-1, 9, 5, 2, 1, 1, 0xf09070);
    v.box(-5, 14, -4, 10, 2, 9, 0xe9ecf8).rbox(-6, 16, -5, 12, 5, 11, 0xe2e6f8, .04); T(v, () => v.box(-5, 14, -4, 10, 1, 9, 0xffffff, .3));
  } else { // 宇航员面罩
    v.rbox(-6, 6, -5, 12, 11, 11, 0xd0d7ee).box(-4, 8, 5, 8, 6, 1, (x, y) => (y > 11 ? 0xffb52e : y > 9 ? 0xff7a2e : 0xb33a7a), .5);
    v.box(-3, 12, 5, 2, 1, 1, 0xffffff, 1.4).box(5, 10, -1, 2, 3, 3, 0xff2a54).box(-7, 10, -1, 2, 3, 3, 0xff2a54).box(3, 17, -1, 1, 3, 1, 0xc3cbe0).set(3, 20, -1, 0xff2a54, 2.5);
  }
  return v;
}

/* ───── 武器：体积约为角色 1.5 倍 ───── */
export function rubberChicken(open = true) {
  const v = new Vox(), Y = 0xffd21a;
  v.rbox(-3, 0, -5, 6, 5, 8, Y, .35).box(-1, 1, -7, 2, 2, 2, 0xffa51a, .3);
  v.rbox(-2, 3, 2, 4, 6, 4, Y, .35).box(-1, 9, 2, 2, 2, 4, 0xff2a54, .8).box(-1, 7, 6, 2, 1, 3, 0xff7a1a, .5);
  if (open) v.box(-1, 5, 6, 2, 1, 2, 0xff7a1a, .5);
  v.set(-3, 7, 4, 0x111111).set(2, 7, 4, 0x111111).box(-4, 1, -3, 1, 3, 4, 0xffb81a, .3).box(3, 1, -3, 1, 3, 4, 0xffb81a, .3);
  v.box(-2, -2, -2, 1, 2, 1, 0xff7a1a).box(1, -2, -2, 1, 2, 1, 0xff7a1a);
  return v;
}
export function gunChicken() {
  const v = new Vox().part(GUN);
  v.rbox(-4, 3, -2, 8, 7, 8, 0x4a3f78).box(-4, 5, 0, 8, 1, 5, 0xffd60a, 1).box(-5, 4, -1, 1, 3, 4, 0x2a2348).box(4, 4, -1, 1, 3, 4, 0x2a2348);
  v.add(rubberChicken(), 0, 10, 1, GUN);
  v.part(SPIN, [0, 6.5, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.round(Math.cos(a) * 2.6 - 1), y = Math.round(6.5 + Math.sin(a) * 2.6 - 1); v.box(x, y, 6, 2, 2, 11, 0xd7dcf0).box(x, y, 16, 2, 2, 1, 0xffa51a, 1.2); }
  v.cyl(0, 6, 11, 4.4, 2, 'z', 0xffd60a, .5, 3);
  return v;
}
export function gunBowling() {
  const v = new Vox().part(GUN);
  v.cyl(0, 7, -3, 5.2, 15, 'z', (x, y, z, l) => (l % 5 === 4 ? 0x00f5d4 : 0x343a63), .0, 3.6).cyl(0, 7, -4, 5.2, 2, 'z', 0x232849);
  v.cyl(0, 7, 11, 6, 2, 'z', 0x00f5d4, 1.1, 4).cyl(0, 7, 1, 5.6, 1, 'z', 0x00f5d4, 1.1, 5);
  v.ball(0, 7, 9, 3.6, 0xff3d9a, .5).box(-5, 12, -1, 10, 2, 5, 0xffd60a, .3).box(-1, 14, 0, 2, 2, 3, 0xff2a54, .8);
  return v;
}
export function plunger() {
  const v = new Vox();
  v.cyl(0, 0, 2, 4, 2, 'z', 0xff2a3c, .35, 2.4).cyl(0, 0, 0, 3.2, 2, 'z', 0xff2a3c, .35).cyl(0, 0, -1, 2, 1, 'z', 0xd01c34, .2);
  v.box(-1, -1, -10, 2, 2, 9, 0xe8b06a).box(-1, -1, -11, 2, 2, 1, 0xffd60a, 1);
  return v;
}
export function gunPlunger() {
  const v = new Vox().part(GUN);
  v.rbox(-5, 3, -3, 10, 8, 11, 0xeef2ff).box(-5, 8, -2, 10, 1, 9, 0xff2a3c, .5).box(-4, 11, -2, 8, 1, 7, 0xc9d2ec);
  v.rbox(-3, 12, -3, 6, 5, 4, 0xdfe6fa).box(1, 14, 1, 2, 1, 1, 0xffd60a, .8);
  for (const [x, y] of [[-3, 5], [2, 5], [0, 9]]) v.add(plunger(), x, y, 14, GUN);
  return v;
}
export function bowlingBall(color = 0xff2f92) {
  const v = new Vox();
  return v.ball(0, 0, 0, 6, (x, y, z) => ((x + 9 + ((y + 9) >> 1)) % 6 < 2 && y % 3 === 0 ? 0x00f5d4 : color), .55)
    .box(-2, 4, 1, 1, 2, 2, 0x12081f).box(1, 4, 1, 1, 2, 2, 0x12081f).box(-1, 4, -3, 2, 2, 2, 0x12081f);
}
export function pizza() {
  const v = new Vox();
  v.cyl(0, 0, 0, 8.4, 2, 'y', (x, y, z, l, d) => (d > 7 ? 0xd9822b : d > 6.2 ? 0xe33b1f : 0xffc02e), .55);
  for (const [x, z] of [[-4, -3], [3, -4], [0, 1], [-5, 3], [3, 4], [5, 0], [-1, -6]]) v.box(x - 1, 2, z - 1, 2, 1, 2, 0xff3322, .7);
  for (const [x, z] of [[1, -2], [-3, 0], [1, 5], [4, 2], [-2, 4]]) v.set(x, 2, z, 0x43e02a, .7);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 9.4; v.box(Math.round(Math.cos(a) * r - 1), 0, Math.round(Math.sin(a) * r - 1), 2, 1, 2, i % 2 ? 0xeaf2ff : 0xff7a1a, i % 2 ? .4 : 1.6); }
  return v;
}

/* ───────────────────────── 丧尸 ───────────────────────── */
const ZP = [ // 皮肤, 暗部, 衣服, 裤子
  [0x7fe3ae, 0x4fae82, 0x7a4fc4, 0x39406b], [0x9fb8d8, 0x6f88ac, 0xd9763f, 0x3b4a5e], [0x8be07a, 0x58a84e, 0x3f7fb8, 0x54425e],
];
export function zombieSmall(kind) {
  const v = new Vox(), [s, dk, sh, pt] = ZP[kind];
  v.part(LEG_L, [-2, 3, 0]).box(-3, 0, -1, 2, 3, 3, pt).box(-3, 0, 2, 2, 1, 1, s);
  v.part(LEG_R, [2, 3, 0]).box(1, 0, -1, 2, 3, 3, pt).box(1, 0, 2, 2, 1, 1, 0x2a2438);
  v.part(BODY).box(-3, 3, -2, 6, 4, 4, sh).box(-1, 3, 1, 2, 2, 1, dk).box(0, 5, 1, 2, 1, 1, 0xf2f2e6).set(-3, 3, 1, dk).set(2, 3, -2, dk);
  v.part(ARM_L, [-3, 6, 0]).box(-5, 5, -1, 2, 2, 2, sh).box(-5, 5, 1, 2, 2, 4, s).set(-5, 5, 5, dk);
  v.part(ARM_R, [3, 6, 0]).box(3, 4, -1, 2, 2, 2, sh).box(3, 4, 1, 2, 2, 5, s).set(4, 4, 6, dk);
  v.part(HEAD, [0, 7, 0]).rbox(-4, 7, -3, 9, 6, 7, s);
  v.box(-3, 9, 3, 3, 3, 1, 0xffffff, .5).box(-2, 10, 3, 1, 1, 1, 0x200a20).box(2, 9, 3, 2, 2, 1, 0xfff04a, 1.3).set(3, 9, 3, 0x200a20);
  v.box(-2, 7, 3, 5, 1, 1, 0x2a0f2a).set(-1, 7, 3, 0xffffff).set(2, 7, 3, 0xffffff);
  if (kind === 0) v.box(-1, 13, -1, 1, 1, 2, 0x3a2a55).box(1, 13, 0, 1, 2, 1, 0x3a2a55);
  if (kind === 1) v.box(-4, 12, -3, 9, 1, 7, 0x8a93ad).box(-3, 13, -2, 7, 3, 5, 0xb9c3dd).box(-3, 14, -2, 7, 1, 5, 0xff2a54);
  if (kind === 2) v.box(1, 12, -2, 4, 1, 3, 0xff8fc0, .25).box(2, 13, -1, 2, 1, 2, 0xff8fc0, .25).box(-4, 11, -3, 2, 2, 7, 0x3a2a30);
  return v;
}
export function bucket() { return new Vox().box(-4, 0, -4, 9, 1, 8, 0x8a93ad).box(-3, 1, -3, 7, 3, 6, 0xb9c3dd).box(-3, 2, -3, 7, 1, 6, 0xff2a54); }
export function trafficCone() {
  return new Vox().box(-6, 0, -6, 12, 1, 12, 0xff6a13, .3).cyl(0, 1, 0, 4.6, 3, 'y', 0xff6a13, .3).cyl(0, 4, 0, 3.6, 2, 'y', 0xffffff, .5).cyl(0, 6, 0, 2.6, 3, 'y', 0xff6a13, .3).cyl(0, 9, 0, 1.6, 3, 'y', 0xff6a13, .3);
}
export function zombieElite(kind) {
  const v = new Vox(), s = [0x5fe08a, 0x74c7e0, 0xa6e05a][kind], dk = [0x35a35c, 0x4a8fae, 0x6fa634][kind];
  v.part(LEG_L, [-4, 6, 0]).box(-6, 1, -3, 4, 5, 5, dk).box(-7, 0, -3, 5, 2, 7, 0x5b3a8c);
  v.part(LEG_R, [4, 6, 0]).box(2, 1, -3, 4, 5, 5, dk).box(2, 0, -3, 5, 2, 7, 0xff8fc0);
  v.part(BODY).rbox(-7, 5, -5, 14, 9, 10, s);
  T(v, () => v.box(-7, 5, -5, 14, 3, 10, 0xffffff));                                  // 花裤衩
  for (const [x, z] of [[-5, 4], [0, 4], [4, 4], [-2, 4]]) v.set(x, 6 + (x & 1), z, 0xffffff, .5);
  v.box(-3, 9, 5, 6, 3, 1, 0xd8ffd8).set(0, 9, 5, dk);
  v.part(ARM_L, [-7, 12, 0]).box(-10, 9, -2, 3, 4, 5, s).box(-10, 9, 3, 3, 3, 7, s).box(-10, 9, 10, 1, 1, 1, 0xffffff).box(-8, 9, 10, 1, 1, 1, 0xffffff);
  v.part(ARM_R, [7, 12, 0]).box(7, 10, -2, 3, 4, 5, s).box(7, 10, 3, 3, 3, 8, s).box(7, 10, 11, 1, 1, 1, 0xffffff).box(9, 10, 11, 1, 1, 1, 0xffffff);
  v.part(HEAD, [0, 13, 0]).rbox(-8, 13, -6, 16, 11, 13, s);
  v.box(-7, 17, 6, 6, 5, 1, 0xf6ffe8, .5).box(-5, 18, 7, 3, 3, 1, 0x39ff14, 3).box(-4, 19, 8, 1, 1, 1, 0x0b2a08);
  v.box(2, 18, 6, 5, 4, 1, 0xf6ffe8, .5).box(3, 19, 7, 2, 2, 1, 0x39ff14, 3);
  v.box(-6, 14, 6, 12, 2, 1, 0x3a0f3a).box(-5, 15, 7, 2, 1, 1, 0xffffff).box(-1, 15, 7, 2, 1, 1, 0xffffff).box(3, 15, 7, 2, 1, 1, 0xffffff).box(0, 12, 7, 4, 3, 1, 0xff5fa0, .2);
  v.box(-9, 17, -1, 1, 4, 3, dk).box(8, 17, -1, 1, 4, 3, dk);
  if (kind === 0) v.add(trafficCone(), 1, 24, 0, HEAD);
  if (kind === 1) { // 小黄鸭泳圈
    v.part(BODY).cyl(0, 7, 0, 12, 4, 'y', 0xffd91a, .22, 8.6).box(-4, 11, 9, 8, 6, 5, 0xffd91a, .22).box(-2, 12, 14, 4, 2, 3, 0xff7a1a, .4).box(-3, 14, 14, 1, 2, 1, 0x111111).box(2, 14, 14, 1, 2, 1, 0x111111);
    v.part(HEAD).box(-1, 24, -1, 1, 3, 1, 0x3a2a55).box(2, 24, 1, 1, 2, 1, 0x3a2a55);
  }
  if (kind === 2) { // 马桶圈 + 浴帽
    v.part(HEAD).rbox(-9, 22, -7, 18, 4, 15, 0xff8fd0, .25).rbox(-6, 26, -4, 12, 2, 9, 0xff8fd0, .25);
    for (const [x, z] of [[-5, 3], [2, 5], [5, -1], [-2, -2]]) v.box(x, 25 + (Math.abs(x) < 5 ? 2 : 0), z, 2, 1, 2, 0xffffff, .5);
  }
  return v;
}

/* ── 变异挂件 ── */
export function cart() {
  const v = new Vox(), m = 0xc9d4f2;
  for (let z = -13; z <= 12; z++) for (let y = 4; y < 14; y++) { const g = (z + 13) % 4 === 0 || y === 4 || y === 13 || y === 9; if (g) v.set(-11, y, z, y === 13 ? 0xff2a54 : m, y === 13 ? .6 : .1).set(10, y, z, y === 13 ? 0xff2a54 : m, y === 13 ? .6 : .1); }
  for (let x = -11; x <= 10; x++) for (let y = 4; y < 14; y++) { const g = (x + 11) % 4 === 0 || y === 4 || y === 13 || y === 9; if (g) v.set(x, y, 12, y === 13 ? 0xff2a54 : m, y === 13 ? .6 : .1).set(x, y, -13, m, .1); }
  v.box(-10, 4, -12, 20, 1, 24, 0x7f8bb0).box(-10, 14, -16, 20, 2, 2, 0xff2a54, .6).box(-10, 11, -15, 2, 3, 2, m).box(8, 11, -15, 2, 3, 2, m);
  for (const x of [-10, 7]) for (const z of [-11, 8]) v.cyl(x, 2, z + 1, 2.2, 3, 'x', 0x14121f).set(x + 1, 2, z + 1, 0xffffff);
  v.cyl(-5, 7, -17, 3, 4, 'z', 0x59617f, 0, 1.6).cyl(5, 7, -17, 3, 4, 'z', 0x59617f, 0, 1.6).cyl(-5, 7, -18, 2.4, 2, 'z', 0xff7a1a, 3).cyl(5, 7, -18, 2.4, 2, 'z', 0xff7a1a, 3);
  v.box(-9, 7, 13, 4, 3, 1, 0xfff2a0, 2.5).box(5, 7, 13, 4, 3, 1, 0xfff2a0, 2.5);
  return v;
}
export function pogo() {
  const v = new Vox();
  for (let y = 0; y < 9; y++) { const a = y * 1.1; v.box(Math.round(Math.cos(a) * 2) - 1, y, Math.round(Math.sin(a) * 2) - 1, 2, 1, 2, 0xffd60a, .9); }
  v.cyl(0, -1, 0, 3, 1, 'y', 0xff2a54, .5).box(-1, 9, -1, 2, 6, 2, 0xe9efff).box(-8, 9, -2, 16, 2, 5, 0xff2a54, .4).cyl(0, 11, 9, 1.1, 14, 'y', 0xe9efff).box(-8, 24, 8, 17, 2, 2, 0x00f5d4, .9);
  return v;
}
export function fridgeBody() {
  const v = new Vox(), w = 0x9cc3e6, d = 0x6f95c0;
  v.box(-12, 3, -10, 24, 27, 19, (x, y) => (y === 18 ? d : w)); v.del(-10, 5, -8, 20, 24, 17);
  v.box(-10, 5, -8, 20, 24, 1, 0x9fe8ff, .5).box(-12, 30, -10, 24, 1, 19, d).box(-9, 31, -7, 6, 3, 6, 0xffb52e, .2).box(3, 31, -4, 5, 5, 5, 0x43e02a, .15);
  v.box(12, 10, -6, 1, 8, 6, 0xff2a54, .3).box(-13, 12, -4, 1, 6, 6, 0xffd60a, .3);
  return v;
}
export function fridgeDoor() { // 双开门：带冰箱贴鬼脸
  const v = new Vox(), w = 0xbfe0f7;
  v.box(-12, 3, 9, 12, 27, 2, w).box(0, 3, 9, 12, 27, 2, w).box(0, 3, 10, 1, 27, 1, 0x8fa4c8).box(-12, 16, 10, 24, 1, 1, 0x8fa4c8);
  v.box(-3, 12, 11, 1, 10, 1, 0x7f8bb0).box(2, 12, 11, 1, 10, 1, 0x7f8bb0);
  v.box(-9, 21, 11, 4, 4, 1, 0x14121f).box(5, 21, 11, 4, 4, 1, 0x14121f).box(-8, 23, 11, 1, 1, 1, 0x39ff14, 3).box(7, 23, 11, 1, 1, 1, 0x39ff14, 3);
  v.box(-8, 7, 11, 16, 2, 1, 0xff2a54, .4).box(-8, 9, 11, 2, 1, 1, 0xff2a54, .4).box(6, 9, 11, 2, 1, 1, 0xff2a54, .4).box(5, 13, 11, 3, 2, 1, 0xffd60a, .5).box(-9, 14, 11, 2, 2, 1, 0x00f5d4, .8);
  return v;
}
export function discoBelly() {
  return new Vox().ball(0, 10, 5, 9.4, (x, y, z) => { const k = (((x + 40) >> 1) + ((y + 40) >> 1) + ((z + 40) >> 1)) % 4; return [0x39ff14, 0xb6ff3a, 0x0fbf5a, 0x39ff14][k]; }, 1.05).box(-1, 10, 14, 2, 2, 1, 0xff3df0, 2);
}

export function frog() {
  const v = new Vox(), g = 0x4be03a;
  v.part(LEG_L, [-4, 3, 0]).box(-7, 0, -3, 3, 4, 6, 0x2fb52a).part(LEG_R, [4, 3, 0]).box(4, 0, -3, 3, 4, 6, 0x2fb52a);
  v.part(BODY).rbox(-5, 1, -5, 10, 7, 10, g, .2).box(-4, 1, 4, 8, 4, 1, 0xe9ffb0, .2);
  v.part(HEAD, [0, 7, 0]).box(-6, 7, -3, 12, 4, 8, g, .2).box(-6, 11, 0, 4, 4, 4, g, .2).box(2, 11, 0, 4, 4, 4, g, .2).box(-5, 12, 4, 2, 2, 1, 0x101010).box(3, 12, 4, 2, 2, 1, 0x101010).set(-5, 13, 4, 0xffffff, 1).set(3, 13, 4, 0xffffff, 1).box(-5, 8, 5, 10, 1, 1, 0xff3d7a, .5);
  v.box(-3, 15, -2, 6, 1, 6, 0xffd60a, 1).box(-2, 16, -1, 4, 2, 4, 0xffd60a, 1);
  return v;
}

/* ───────────────────────── 蹦迪房车（逐级长歪） ───────────────────────── */
export function rvBase() {
  const v = new Vox(), cream = 0xfff1d6, pink = 0xff3d9a, teal = 0x12c9bd, dark = 0x1c1f3a;
  for (const x of [-15, 12]) for (const z of [-11, 8]) v.cyl(x, 4, z, 4.4, 3, 'z', 0x15131f).cyl(x, 4, z, 2.2, 3, 'z', 0xffd60a, .5);
  v.box(-23, 3, -9, 44, 4, 18, dark).box(-22, 2, -8, 42, 1, 16, 0xff3df0, 2.2);
  v.box(-22, 7, -9, 38, 12, 18, (x, y) => (y < 10 ? teal : y === 10 ? 0xffffff : cream));
  v.box(-22, 9, 9, 38, 1, 1, pink, 1.4).box(-22, 9, -10, 38, 1, 1, pink, 1.4);
  // 车头
  v.box(16, 6, -8, 7, 8, 16, teal).box(16, 14, -8, 3, 5, 16, cream).box(19, 14, -7, 1, 4, 14, 0x7fe9ff, .9).box(20, 14, -6, 1, 2, 12, 0x7fe9ff, .7);
  v.box(23, 7, -8, 1, 3, 4, 0xfff6b0, 3).box(23, 7, 4, 1, 3, 4, 0xfff6b0, 3).box(23, 4, -9, 2, 2, 18, 0xc9d4f2).box(23, 7, -3, 1, 4, 6, 0xc9d4f2);
  // 车窗 / 门 / 雨棚
  for (const s of [9, -10]) { v.box(-19, 12, s, 8, 5, 1, (x, y) => ((x + y) % 5 === 0 ? 0xffffff : 0xffb84a), 1.2).box(5, 12, s, 8, 5, 1, (x, y) => ((x + y) % 5 === 0 ? 0xffffff : 0xffb84a), 1.2); }
  v.box(-7, 7, 9, 7, 11, 1, 0x7a3fd0).box(-6, 13, 9, 5, 4, 1, 0x00f5d4, 1.4).set(-2, 11, 10, 0xffd60a, 2);
  v.box(-20, 18, 9, 34, 1, 5, (x) => ((x + 20) % 6 < 3 ? 0xff2a54 : 0xffffff), .15);
  // 车顶
  v.box(-22, 19, -9, 39, 1, 18, 0xe8d5ae).box(-22, 20, 8, 39, 1, 1, 0x00f5d4, 2.2).box(-22, 20, -9, 39, 1, 1, 0x00f5d4, 2.2).box(-22, 20, -9, 1, 1, 18, 0x00f5d4, 2.2).box(16, 20, -9, 1, 1, 18, 0x00f5d4, 2.2);
  // 双巨型音响
  for (const x of [-20, 6]) {
    v.box(x, 20, -5, 10, 13, 9, 0x231c3f).box(x, 32, -5, 10, 1, 9, 0xff3df0, 1.6);
    v.cyl(x + 5, 24, 4, 3.9, 1, 'z', (a, b, c, l, d) => (d > 3 ? 0xff3df0 : d > 1.6 ? 0x3a3360 : 0xffffff), 1.1).cyl(x + 5, 30, 4, 2, 1, 'z', (a, b, c, l, d) => (d > 1.2 ? 0x00f5d4 : 0xffffff), 1.3);
    v.cyl(x + 5, 33, -1, 3.6, 1, 'y', (a, b, c, l, d) => (d > 2.6 ? 0x00f5d4 : 0x3a3360), 1.1);
  }
  // 灯牌
  v.box(-9, 20, -3, 14, 2, 3, 0x59617f).box(-9, 22, -3, 14, 10, 2, 0x190d30);
  v.box(-10, 21, -3, 1, 12, 3, 0xffd60a, 2).box(5, 21, -3, 1, 12, 3, 0xffd60a, 2).box(-10, 32, -3, 16, 1, 3, 0xffd60a, 2);
  const heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  heart.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') v.box(-9 + i * 2, 30 - Math.round(j * 1.5), -1, 2, 2, 1, 0xff2a54, 2.1); }));
  return v;
}
export function discoBall() { return new Vox().ball(0, 0, 0, 7, (x, y, z) => [0xffffff, 0x8fd9ff, 0xff9df5, 0xd8e4ff][(((x + 40) >> 1) * 3 + ((y + 40) >> 1) * 5 + ((z + 40) >> 1)) % 4], .7); }
export function discoPole() { return new Vox().box(-1, 0, -1, 2, 6, 2, 0xc9d4f2).box(-4, 0, -4, 8, 1, 8, 0xffd60a, 1.4); }
export function sawArm() { return new Vox().box(-2, 0, 0, 4, 4, 9, 0xffd60a, .15).box(-2, 1, 3, 4, 2, 2, 0x1c1f3a).box(-3, -1, 8, 6, 6, 4, 0x343a63).box(-1, 1, 12, 2, 2, 5, 0xc9d4f2); }
export function sawBlade() { const v = new Vox().cyl(0, 0, 0, 6, 1, 'y', (x, y, z, l, d) => (d > 4.6 ? 0xffffff : 0x9fb0d8), .25).cyl(0, 1, 0, 2, 1, 'y', 0xff2a54, 1.4); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; v.set(Math.round(Math.cos(a) * 6.8 - .5), 0, Math.round(Math.sin(a) * 6.8 - .5), 0xff7a1a, 1.8); } return v; }
export function rocketPod() {
  const v = new Vox().box(-7, 0, -7, 14, 11, 12, 0xff2a54, .1).box(-8, 4, -6, 16, 3, 10, 0xffffff);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) v.cyl(-5 + i * 5, 3 + j * 5, 4, 2, 3, 'z', 0x1c1f3a).cyl(-5 + i * 5, 3 + j * 5, 6, 1.5, 3, 'z', 0xffd60a, 1.5);
  return v;
}
export function rvCrown() {
  const v = new Vox().box(-20, 0, -8, 34, 2, 15, 0x7a3fd0).box(-20, 1, 7, 34, 1, 1, 0x39f0ff, 2.6).box(-20, 1, -9, 34, 1, 1, 0x39f0ff, 2.6);
  for (const x of [-19, -12, 5, 12]) v.box(x, 2, -7, 1, 15, 1, 0xff3df0, 2.4).ball(x, 18, -6, 2, 0xffd60a, 2);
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
  const wall = [0x232743, 0x2a2348, 0x1d2a45, 0x33244a][seed % 4], neon = [0xff2a90, 0x00f5d4, 0xffd60a, 0x9d4edd][(seed * 7) % 4];
  const X = -(w >> 1), Z = -(d >> 1);
  v.box(X, 0, Z, w, h, d, (x, y) => (y % 6 === 0 ? 0x171a30 : wall));
  for (let y = 5; y < h - 3; y += 4) {
    for (let x = X + 1; x < X + w - 2; x += 3) if (r() < .5) v.box(x, y, Z + d - 1, 2, 2, 1, r() < .6 ? 0xffb84a : 0x5fd6ff, r() < .7 ? .8 : .15);
    for (let z = Z + 1; z < Z + d - 2; z += 3) { if (r() < .5) v.box(X, y, z, 1, 2, 2, 0xffb84a, .7); if (r() < .5) v.box(X + w - 1, y, z, 1, 2, 2, 0x5fd6ff, .7); }
  }
  v.box(X, h, Z, w, 1, d, 0x14172b).box(X, h, Z + d - 1, w, 1, 1, neon, 2).box(X, h, Z, 1, 1, d, neon, 1.6).box(X + w - 1, h, Z, 1, 1, d, neon, 1.6);
  v.box(X + 2, h + 1, Z + 2, 4, 3, 4, 0x3a3f5c).box(X + w - 4, h + 1, Z + 1, 1, 6, 1, 0x59617f).set(X + w - 4, h + 7, Z + 1, 0xff2a54, 3);
  v.box(X, 3, Z + d, w, 1, 2, neon, .9);
  return v;
}
export function neonSign(text, c1, c2) { return voxText(text, { top: c1, bottom: c2, e: 2.2, depth: 1 }); }
export function wreck(color) {
  const v = new Vox();
  for (const x of [-9, 6]) for (const z of [-7, 5]) v.cyl(x, 3, z, 2.8, 2, 'z', 0x111018);
  v.box(-13, 3, -6, 26, 5, 12, color).box(-7, 8, -5, 14, 4, 10, 0x1c2238).box(-8, 12, -5, 15, 1, 10, color).box(13, 5, -5, 1, 2, 3, 0xffe9a0, 1.2).box(-14, 5, 2, 1, 2, 3, 0xff2a54, 1.6);
  v.del(4, 11, 1, 5, 3, 5); v.box(8, 8, -3, 3, 2, 5, 0x171522); return v;
}
export function barrier() { return new Vox().box(-10, 5, -1, 20, 4, 2, (x) => (((x + 20) >> 2) % 2 ? 0xffffff : 0xff4a1a), .22).box(-8, 0, -2, 2, 5, 4, 0x3a3f5c).box(6, 0, -2, 2, 5, 4, 0x3a3f5c).box(-9, 9, -1, 2, 2, 2, 0xffd60a, 2.5).box(7, 9, -1, 2, 2, 2, 0xffd60a, 2.5); }
export function hydrant() { return new Vox().cyl(0, 0, 0, 2.6, 6, 'y', 0xff2a3c, .1).cyl(0, 6, 0, 1.8, 2, 'y', 0xff2a3c, .1).box(-4, 3, -1, 8, 2, 2, 0xffd60a, .2); }
export function lamp(c = 0x00f5d4) { return new Vox().box(-2, 0, -2, 4, 2, 4, 0x2a2f4a).box(-1, 2, -1, 2, 30, 2, 0x3a4063).box(-1, 31, -1, 2, 2, 12, 0x3a4063).box(-2, 29, 6, 4, 2, 6, c, 3); }
export function rubble(seed = 1) { const v = new Vox(); let s = seed * 77 + 3; const r = (n) => (s = (s * 16807) % 2147483647) % n; for (let i = 0; i < 9; i++) v.box(r(14) - 7, 0, r(10) - 5, 2 + r(4), 1 + r(4), 2 + r(3), [0x343953, 0x2a2e47, 0x454b6b][r(3)]); return v; }
export function trash() { return new Vox().box(-8, 1, -5, 16, 9, 10, 0x2f7a5a).box(-9, 10, -6, 18, 2, 12, 0x3f9a72).box(-5, 12, -3, 5, 3, 5, 0x1c1a28).box(2, 12, -2, 4, 2, 4, 0x2a2638).box(-6, 0, -4, 2, 1, 2, 0x111111).box(4, 0, -4, 2, 1, 2, 0x111111); }

/* ───────────────────────── 图标专用 ───────────────────────── */
export function bolt() { const v = new Vox(); ['0001111', '0011110', '0111100', '1111111', '0001110', '0011100', '0011000', '0110000', '0100000'].forEach((r, j) => [...r].forEach((c, i) => c === '1' && v.box(i * 2 - 7, 16 - j * 2, -1, 2, 2, 4, j < 4 ? 0x9ff3ff : 0x5a8cff, 1.1))); return v; }
export function flame() { const v = new Vox(); for (let y = 0; y < 18; y++) { const r = y < 6 ? 4 + y * .5 : Math.max(.8, 7 - (y - 6) * .58); v.cyl(Math.round(Math.sin(y * .7)), y, 0, r, 1, 'y', (a, b, c, l, d) => (y < 9 && d < r * .75 ? 0xfff04a : y < 13 ? 0xff8a1a : 0xff2a2a), 1); } for (let y = 1; y < 9; y++) v.cyl(0, y, 3, Math.max(.8, 4 - y * .4), 3, 'y', 0xfff7b0, 1.3); return v; }
export function blackhole() { const v = new Vox().ball(0, 0, 0, 5, 0x05010d); v.cyl(0, -1, 0, 12, 1, 'y', (x, y, z, l, d) => ((Math.atan2(z, x) * 3 + d + 30) % 3 < 1.5 ? 0xc77dff : 0x5a1fc4), 1.6, 6); return v; }
export function iceCube() { const v = new Vox().rbox(-8, 0, -8, 16, 16, 16, (x, y, z) => ((x + y + z + 60) % 9 < 2 ? 0xffffff : 0x7fdcff), .55); return v; }
export function burst() { const v = new Vox(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (let k = 5; k < 15; k += 2) v.box(Math.round(Math.cos(a) * k) - 1, Math.round(Math.sin(a) * k) - 1, -1, 2, 2, 2, [0xffd60a, 0xff2a54, 0x00f5d4, 0xff3df0][i % 4], 1.6); } return v.ball(0, 0, 0, 4, 0xffffff, 1.6); }
export function wallBlock() { return new Vox().box(-2, -10, -8, 4, 20, 16, (x, y) => ((y + 20) % 5 === 0 ? 0x2a3050 : 0x5a64a0)).box(-2, -10, 8, 4, 20, 1, 0x00f5d4, 1.8); }
export function smallNum(t, c1 = 0xffffff, c2 = 0x00f5d4) { return voxText(t, { top: c1, bottom: c2, e: .8, depth: 2 }); }
