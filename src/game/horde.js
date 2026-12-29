import { ARENA, HORDE, DMG, VS } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, irand, TAU, clamp, pick, angDiff } from '../util.js';

export const ST = { OUT: 0, WALK: 1, FLY: 2, LEAP: 3, BITE: 4, CHARGE: 5, HOP: 6 };
const { OUT, WALK, FLY, LEAP, BITE, CHARGE, HOP } = ST;
const GX = 35, GZ = 47, CELL = 1.1, G = 25;
let ID = 1;

export class Horde {
  constructor(game, scene) {
    this.g = game; this.list = []; this.queue = []; this.acc = 0;
    this.head = new Int32Array(GX * GZ); this.next = new Int32Array(HORDE.maxTotal + 80); this.near = [];
    const add = (b) => { scene.add(b.mesh); return b; };
    this.bS = [0, 1, 2].map((k) => add(new Batch(M.zombieMini(k).build(.2), 480, 1, undefined, 1)));
    this.bE = [0, 1, 2].map((k) => add(new Batch(M.zombieElite(k).build(), 40, 1, undefined, 1)));
    this.bCart = add(new Batch(M.cart().build(), 40, 0, undefined, 1)); this.bPogo = add(new Batch(M.pogo().build(), 40, 0, undefined, 1));
    this.bFridge = add(new Batch(M.fridgeBody().build(), 40, 0, undefined, 1)); this.bDoor = add(new Batch(M.fridgeDoor().build(), 60, 0, undefined, 1)); this.bBelly = add(new Batch(M.discoBelly().build(), 40, 0, undefined, 1));
    this.bKeg = add(new Batch(M.keg().build(.2), 12)); this.bBucket = add(new Batch(M.lid().build(), 80, 0, undefined, 1)); this.bCone = add(new Batch(M.trafficCone().build(), 30, 0, undefined, 1));
    this.batches = [...this.bS, ...this.bE, this.bCart, this.bPogo, this.bFridge, this.bDoor, this.bBelly, this.bKeg, this.bBucket, this.bCone];
    this.props = []; // 被轰飞的冰箱门 / 铁桶 / 路锥
  }
  reset() { this.surge = 0; this.surgeT = 0; this.bombs = []; this.kegT = 5; this.biters = 0; this.frame = 0; this.camT = 0; this.list = []; this.queue = []; this.props = []; this.acc = 0; }
  count(elite) { let n = 0; for (const z of this.list) if (elite ? !!z.user : !z.user) n++; return n; }

  make(kind, x, z) {
    const g = this.g, ph = g.phase, hp = kind === 1 ? HORDE.eliteHp[ph] : kind === 2 ? 1 : kind === 3 ? HORDE.gruntHp[ph] : kind === 4 ? 2 : HORDE.smallHp[ph];
    const o = { id: ID++, kind, v: irand(3), x, y: 0, z, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(-x, -z), pitch: 0, roll: 0, sp: 0, sr: 0, hp, max: hp, st: WALK, t: 0, flash: 0, inf: 0, infT: 0, ice: 0, burn: 0, gen: 0, doom: 0,
      sv: 0, hs: 0, px: 0, pzz: 0, s: kind === 2 ? .42 : kind === 3 ? HORDE.gruntScale * rand(.96, 1.05) : kind === 4 ? .8 : kind === 1 ? HORDE.eliteScale * rand(.96, 1.05) : HORDE.smallScale * rand(.94, 1.1), r: kind === 1 ? 1.1 : kind === 2 ? .25 : kind === 3 ? .5 : .34, ph: rand(TAU), wob: rand(TAU), spd: rand(.85, 1.2), f: null, shield: 0, user: null, tag: 0, pz: 0, sq: 0, fcd: 0, by: null, alive: true };
    this.list.push(o); return o;
  }
  /** 从裂隙蹦出，或从屏幕边缘涌入 */
  spawnSmall() {
    if (Math.random() < .86) {
      const n = Math.random() < .42 ? ARENA.nests[this.surge] : pick(ARENA.nests), z = this.make(0, n.x + rand(-1, 1), n.z + rand(-.6, .6)); const a = Math.atan2(-n.x, -n.z) + rand(-.7, .7), s = rand(3, 9);
      z.st = OUT; z.y = .4; z.vx = Math.sin(a) * s; z.vz = Math.cos(a) * s; z.vy = rand(6, 11); return z;
    }
    const e = irand(4), x = e === 0 ? -16.5 : e === 1 ? 16.5 : rand(-11, 11), zz = e < 2 ? rand(-18, 12) : e === 2 ? -30 : 23; return this.make(0, x, zz);
  }
  /** 玩家丧尸：默认是带名牌的小兵；变异 / 贡献前三 / 刷礼物者升格为巨尸带队 */
  spawnElite(user) {
    const g = this.g, n = pick(ARENA.nests), m = g.modsZ, lv = Object.keys(m).filter((k) => m[k] > 0); let giants = 0, better = 0;
    for (const o of this.list) if (o.kind === 1) giants++; for (const u of g.users.values()) if (u.side === 'zombie' && u.score > user.score) better++;
    const gift = g.fx.now - user.gift < 45, giant = gift || (giants < HORDE.maxGiant[g.phase] && ((user.score > 0 && better < 3) || (lv.length > 0 && Math.random() < .6)));
    const z = this.make(giant ? 1 : 3, n.x, n.z);
    z.user = user; user.born = g.fx.now; z.v = user.look % 3; const f = z.f = {};
    if (lv.length && giant) {
      const c = 1 + (lv.length > 1 && Math.random() < .55 ? 1 : 0) + (lv.length > 3 && Math.random() < .5 ? 1 : 0);
      for (let i = 0; i < c; i++) f[pick(lv)] = 1; if (f.cart && f.pogo) delete f[pick(['cart', 'pogo'])];
    }
    if (!giant) z.vis = 1; if (f.fridge) z.shield = z.shieldMax = z.max * (.7 + m.fridge * .35);
    if (user.boost) { z.hp = z.max *= 1.25; user.boost = 0; }
    const a = Math.atan2(-n.x, -n.z) + rand(-.4, .4); z.st = OUT; z.y = .5; z.vy = 12; z.vx = Math.sin(a) * 4.4; z.vz = Math.cos(a) * 4.4; z.sq = .4;
    g.fx.pillar(n.x, n.z, 0x39ff14, giant ? 1.6 : .7); g.fx.light(n.x, 2, n.z, 0x39ff14, 5, 9, .6); g.env.nestFx[ARENA.nests.indexOf(n)].sq = 1; giant && g.audio.play('elite');
    return z;
  }
  joinElite(user) { this.queue.push({ user, t: this.g.state === 'lobby' ? 0 : .2 }); }

  /* ── 空间哈希 ── */
  cell(x, z) { return clamp(((x + 19) / CELL) | 0, 0, GX - 1) + clamp(((z + 27) / CELL) | 0, 0, GZ - 1) * GX; }
  rebuild() { this.head.fill(-1); const l = this.list; for (let i = 0; i < l.length; i++) { const c = this.cell(l[i].x, l[i].z); this.next[i] = this.head[c]; this.head[c] = i; } }
  query(x, z, r) {
    const out = this.near; out.length = 0;
    const x0 = clamp(((x - r + 17.7) / CELL) | 0, 0, GX - 1), x1 = clamp(((x + r + 20.3) / CELL) | 0, 0, GX - 1), z0 = clamp(((z - r + 25.7) / CELL) | 0, 0, GZ - 1), z1 = clamp(((z + r + 28.3) / CELL) | 0, 0, GZ - 1);
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) for (let k = this.head[j * GX + i]; k >= 0; k = this.next[k]) { const o = this.list[k]; if (!o || !o.alive) continue; const dx = o.x - x, dz = o.z - z, R = r + o.r; if (dx * dx + dz * dz < R * R) out.push(o); }
    return out;
  }
  nearest(x, z, max = 99, elite = false) { let b = null, bd = max * max; for (const o of this.list) { if (!o.alive || o.st === BITE || o.doom || (elite && o.kind !== 1)) continue; const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < bd) { bd = d; b = o; } } return b; }

  /* ── 伤害与物理 ── */
  /** 返回是否命中。k: 冲量 {x,z,up}；heavy: 重武器（可击退飙车者） */
  hit(z, dmg, { kx = 0, kz = 0, up = 0, heavy = false, by = null, type = '' } = {}) {
    if (!z.alive) return false;
    if (z.y > 1.4 && (type === 'pizza' || type === 'ball')) return false; // 跳跳杆越过披萨锯
    const fx = this.g.fx; z.by = by || z.by; if (z.fcd <= 0) { z.flash = 1; z.fcd = z.kind === 1 ? .16 : .07; z.sq = z.kind === 1 ? -.14 : -.3; z.sv = 0; z.hs = z.kind === 1 ? .03 : .08; } // 50ms 纯白 + 压扁 (1.3,0.7,1.3) + 顿退
    if (z.ice > 0) { dmg *= 3; if (z.kind !== 1) { z.hp = 0; } fx.ice(z.x, z.y, z.z, 5); this.g.words.pop('FREEZE!', z.x, 3, z.z, .8, 2.5, fx.now); }
    if (z.shield > 0) {
      z.shield -= dmg * (heavy ? 1.6 : 1); fx.metal(z.x + rand(-.8, .8), z.y + rand(1.5, 3), z.z + 1, 3); if (Math.random() < .3) this.g.audio.play('clang');
      if (z.shield <= 0) { fx.explode(z.x, 1.2, z.z, 1.1, 0x9d4edd, { smoke: false }); this.g.words.pop('CLANG!', z.x, 4, z.z, 1, .5, fx.now); this.g.audio.play('crash');
        this.prop('door', z.x, 1, z.z, z.yaw, 1.6); z.st === WALK && this.knock(z, kx * .4, kz * .4, 4); }
      return true;
    }
    z.hp -= dmg; if (type === 'chicken') z.infT = Math.min(1.5, z.infT + (z.kind === 1 ? .07 : .3));
    const light = z.st === CHARGE && !heavy; // 购物车免疫轻武器击退
    if (z.hp <= 0) {
      if (up > 3 && z.kind !== 1 && z.ice <= 0) { z.doom = rand(.3, .65); this.knock(z, kx, kz, up); } else this.kill(z, type, kx, kz);
    } else if (!light && (kx || kz || up)) this.knock(z, kx, kz, up);
    return true;
  }
  knock(z, kx, kz, up) {
    const m = z.kind === 1 ? .3 : z.kind === 2 ? 1.25 : 1; kx *= m; kz *= m; up *= m;
    if (up > 2.2 && z.st !== LEAP) { z.st = FLY; z.t = 0; z.vx = kx; z.vz = kz; z.vy = up; z.sp = -rand(5, 13) * (z.kind === 1 ? .4 : 1); z.sr = rand(-6, 6) * (z.kind === 1 ? .3 : 1); }
    else { z.vx += kx; z.vz += kz; }
  }
  kill(z, type = '', kx = 0, kz = 0, self = false) {
    if (!z.alive) return; z.alive = false; const g = this.g, fx = g.fx, E = z.kind === 1;
    if (z.ice > 0) { fx.ice(z.x, z.y, z.z, E ? 30 : 13); g.audio.play('ice'); }
    else if (type === 'pizza') { // 切成两半
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) fx.cube(z.x + s * .2, z.y + .3 + i * .45, z.z, s * rand(2, 5) + kx * .3, rand(5, 9), rand(-2, 2) + kz * .3, fx.goreColors[i], .5, E ? .5 : .28, 1);
      fx.jelly(z.x, z.y, z.z, E ? 24 : 7, 1, kx * .2, kz * .2); g.audio.play('slice');
    } else { // 沿弹道方向高速崩飞
      const L = Math.hypot(kx, kz) || 1, P = E ? 5 : 10; fx.jelly(z.x, z.y, z.z, E ? 46 : 17, E ? 1.5 : .8, kx / L * P, kz / L * P, E ? .27 : .17); g.audio.play(type === 'chicken' ? 'squeak' : 'pop');
      if (this.camT < fx.now && !self) { this.camT = fx.now + rand(.5, 1.1); for (let i = 0; i < 2; i++) fx.cube(z.x, 1.5, z.z, rand(-9, 9) + z.x * .5, rand(46, 56), rand(26, 34), fx.goreColors[i], .7, rand(.3, .5), 1.6, 4); } // 偶尔擦镜头飞过
    }
    const inRing = Math.hypot(z.x, z.z) < g.squad.lineR + .7;
    if (!inRing) { fx.splat(z.x, z.z, E ? 2.1 : rand(.55, 1), 0x39ff14, rand(8, 10)); if (Math.random() < .35) fx.cube(z.x, .4, z.z, rand(-2, 2) + kx * .3, 3, rand(-2, 2) + kz * .3, fx.goreColors[irand(4)], .4, rand(.12, .2), 8); } if (E || Math.random() < .06) fx.ring(z.x, z.z, .2, E ? 3 : 1, 0x39ff14, .3);
    if (z.v && z.kind === 0 && Math.random() < .4) this.prop(z.v === 1 ? 'bucket' : 'cone', z.x, z.y + .8, z.z, rand(TAU), z.v === 1 ? .7 : .4, kx, kz);
    if (z.kind === 4) this.ignite(z.x, z.z, z.by);
    if (E) {
      fx.light(z.x, 2, z.z, 0x39ff14, 5, 8, .4); fx.addShake(.22); if (z.v === 0) this.prop('cone', z.x, 2.6, z.z, 0, 1.2); g.words.pop(pick(['SPLAT!', 'POW!']), z.x, 3.4, z.z, 1, .6, fx.now); g.audio.play('splat');
      if (z.f.split) for (let i = 0; i < 4; i++) this.mini(z, i);
      if (z.f.belly) this.discoGas(z);
    } else if (z.kind === 0 && g.modsZ.split > 1 && Math.random() < .07 * g.modsZ.split && this.list.length < HORDE.maxTotal) { this.mini(z, 0); this.mini(z, 1); }
    if (z.user) this.queue.push({ user: z.user, t: z.kind === 3 ? 2 : HORDE.respawn });
    if (!self) g.onKill(z);
  }
  /** 红桶殉爆：中心 → 十字内圈 → 十字外圈，轰—轰—轰 */
  ignite(x, z, by) {
    this.bombs.push({ x, z, t: 0, r: 3.1, by, c: 1 }); const a0 = rand(TAU);
    for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4, s = Math.sin(a), c = Math.cos(a); this.bombs.push({ x: x + s * 2.9, z: z + c * 2.9, t: .14, r: 2.1, by, fx: x, fz: z }, { x: x + s * 5.6, z: z + c * 5.6, t: .28, r: 2, by, fx: x + s * 2.9, fz: z + c * 2.9 }); }
  }
  detonate(b) {
    const g = this.g, fx = g.fx; fx.explode(b.x, .5, b.z, b.c ? 2.7 : 1.7, 0xff6a00, { smoke: !!b.c, light: true }); fx.ring(b.x, b.z, .4, b.c ? 6.5 : 3.6, 0xffb800, .4, 0, 2.4);
    if (b.fx !== undefined) for (const o of [-.25, .25]) fx.seg(b.fx, .6, b.fz, b.x + o, .6, b.z + o, .55, [3, 1.5, .3], .22);
    if (b.c) { g.words.pop('BOOM!', b.x, 3.5, b.z, 1.4, .2, fx.now); fx.addShake(.42); fx.punch += .35; fx.chroma += .25; fx.hitstop = Math.max(fx.hitstop, .035); g.audio.play('keg'); } else { fx.addShake(.12); g.audio.play('boom'); }
    this.blast(b.x, b.z, b.r, 5, 15, { by: b.by, type: 'keg' });
  }
  mini(z, i) { if (this.list.length > HORDE.maxTotal) return; const m = this.make(2, z.x, z.z), a = i / 4 * TAU + rand(.6); m.y = .8; m.st = OUT; m.vy = rand(6, 9); m.vx = Math.sin(a) * 4.5; m.vz = Math.cos(a) * 4.5; m.spd = 1.9; m.v = z.v; }
  discoGas(z) {
    const g = this.g, fx = g.fx, r = 4 + g.modsZ.belly * .5; fx.splat(z.x, z.z, 4.4, 0x8bff2a, 6); fx.ring(z.x, z.z, .5, r + 1.4, 0x8bff2a, .7); fx.ring(z.x, z.z, .5, r, 0x9d4edd, .9, 2, .8); fx.explode(z.x, .6, z.z, 1.7, 0x39ff14, { smoke: false });
    for (let i = 0; i < 26; i++) { const a = rand(TAU), s = rand(1, 6); fx.cube(z.x, 1, z.z, Math.cos(a) * s, rand(1, 4), Math.sin(a) * s, [.2, 1, .1], .8, rand(.4, .8), rand(.8, 1.6), -1, 1); }
    let n = 0; for (const h of g.squad.list) if (n < 3 + g.modsZ.belly && Math.hypot(h.x - z.x, h.z - z.z) < r + 1.4) { h.frog = 2; n++; fx.pillar(h.x, h.z, 0x39ff14, .6, 5); } if (n) g.audio.play('frog');
  }
  prop(k, x, y, z, yaw, s, kx = 0, kz = 0) { if (this.props.length > 75) this.props.shift(); const disc = k !== 'door' && (kx || kz), a = (disc ? Math.atan2(kx, kz) : Math.atan2(x, z)) + rand(-.5, .5), v = disc ? rand(9, 17) : rand(3, 8); this.props.push({ k, x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: disc ? rand(6, 11) : rand(8, 14), yaw, p: disc ? .35 : 0, r: 0, sy: disc ? 26 : 0, sp: disc ? 0 : rand(-12, 12), sr: disc ? 0 : rand(-9, 9), t: 0, s }); }
  /** 范围爆炸 */
  blast(x, z, r, dmg, force, opt = {}) { const l = this.query(x, z, r).slice(); for (const o of l) { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || .1, k = 1 - d / (r + 1.5); this.hit(o, dmg * (.5 + k * .5), { kx: dx / d * force * k, kz: dz / d * force * k, up: force * .75 * k + 2, heavy: true, ...opt }); } return l.length; }

  update(dt) {
    const g = this.g, ph = g.phase, playing = g.state === 'play' || g.state === 'finale';
    /* 涌出 */
    if (g.state === 'play') {
      let players = 0, small = 0; for (const z of this.list) z.user ? players++ : small++;
      const tgt = Math.min(HORDE.maxSmall, HORDE.target[ph] * (g.time < 6 ? .35 + g.time / 9 : 1)); if ((this.surgeT -= dt) <= 0) { this.surgeT = rand(5, 8); this.surge = (this.surge + 1 + irand(3)) % 4; } // 主攻方向轮换，逼人类换防
      this.acc += dt * HORDE.spawnRate[ph] * (.55 + .9 * Math.max(0, Math.sin(g.time * 1.9))); // 一波一波决堤
      while (this.acc > 1) { this.acc--; if (small < tgt && this.list.length < HORDE.maxTotal) { this.spawnSmall(); small++; } }
      if ((this.kegT -= dt) <= 0) { this.kegT = rand(...HORDE.kegEvery); const n = pick(ARENA.nests), k = this.make(4, n.x, n.z), d = Math.hypot(n.x, n.z); k.st = OUT; k.vy = 8; k.vx = -n.x / d * 6; k.vz = -n.z / d * 6; k.spd = 1.05; // 红桶尸，裹在一团小尸里
        for (let i = 0; i < 18 && this.list.length < HORDE.maxTotal; i++) { const o = this.make(0, n.x + rand(-1.4, 1.4), n.z + rand(-1.4, 1.4)); o.st = OUT; o.vy = rand(6, 10); o.vx = k.vx + rand(-2.4, 2.4); o.vz = k.vz + rand(-2.4, 2.4); o.spd = rand(.98, 1.1); } }
      for (const q of this.queue) q.t -= dt; let i, c = 0;
      while (players < HORDE.maxPlayers && c++ < 3 && (i = this.queue.findIndex((q) => q.t <= 0)) >= 0) { this.spawnElite(this.queue.splice(i, 1)[0].user); players++; }
    }
    this.rebuild(); this.frame++; let bt = 0; for (const z of this.list) if (z.st === BITE || z.st === LEAP) bt++; this.biters = bt;
    for (const b of this.bombs) if ((b.t -= dt) <= 0) { b.dead = 1; this.detonate(b); } this.bombs = this.bombs.filter((b) => !b.dead);
    const line = g.squad.lineR + .75, l = this.list, runners = g.squad.list.filter((h) => h.job && h.job.st && Math.hypot(h.x, h.z) > g.squad.lineR + .8);
    for (let i = 0; i < l.length; i++) {
      const z = l[i]; if (!z.alive) continue; const E = z.kind === 1;
      z.t += dt; z.flash = Math.max(0, z.flash - dt * 20); z.inf += (z.infT - z.inf) * Math.min(1, dt * 14); z.infT = Math.max(0, z.infT - dt * .35); z.sv += (-z.sq * 520 - z.sv * 20) * dt; z.sq += z.sv * dt; z.hs -= dt; z.pz -= dt; z.fcd -= dt; z.burn = Math.max(0, z.burn - dt * 1.2);
      if (z.doom && (z.doom -= dt) <= 0) { this.kill(z, 'ball', z.vx, z.vz); continue; }
      if (z.ice > 0) { z.ice -= dt; if (z.y > 0) z.y = Math.max(0, z.y - dt * 6); if (z.ice <= 0) z.ice = 0; z.st === CHARGE && (z.t = 0); continue; }
      const d = Math.hypot(z.x, z.z) || .01; let nx = -z.x / d, nz = -z.z / d; if (z.st === WALK && !E) for (const h of runners) { const rx = h.x - z.x, rz = h.z - z.z, rd = rx * rx + rz * rz; if (rd < 16 && rd > .1) { const q = Math.sqrt(rd); nx = rx / q; nz = rz / q; break; } } // 围堵出圈抢箱的人
      switch (z.st) {
        case OUT: case FLY: {
          z.vy -= G * dt; z.x += z.vx * dt; z.y += z.vy * dt; z.z += z.vz * dt; if (z.st === FLY) { z.pitch += z.sp * dt; z.roll += z.sr * dt; }
          if (z.st === FLY && z.gen < 3 && z.vx * z.vx + z.vz * z.vz > 12 && z.y < 2) { // 多米诺传递
            const q = this.query(z.x, z.z, z.r * .8); for (const o of q) if (o !== z && o.st === WALK && !o.doom && o.gen <= z.gen && o.kind !== 1) { o.gen = z.gen + 1; this.hit(o, .7, { kx: z.vx * .72, kz: z.vz * .72, up: 5.5, by: z.by, type: 'domino' }); z.vx *= .9; z.vz *= .9; if (o.gen > 1 && Math.random() < .3) g.audio.play('bump'); }
          }
          if (z.y <= 0) { z.y = 0; if (z.st === FLY && z.vy < -7) { z.vy *= -.32; z.vx *= .55; z.vz *= .55; z.sp *= .6; g.fx.ring(z.x, z.z, .1, .9 * z.s, 0x6a6f9a, .25); } else { z.st = WALK; z.t = 0; z.gen = 0; z.vx *= .2; z.vz *= .2; z.pitch = angDiff(0, z.pitch); z.roll = angDiff(0, z.roll); z.sq = -.35; if (E && z.f.cart) { z.st = CHARGE; z.t = 0; } else if (E && z.f.pogo) { z.st = HOP; z.t = 0; } } }
          const lim = 17; if (Math.abs(z.x) > lim && z.st === FLY) { z.x = lim * Math.sign(z.x); z.vx *= -.4; }
          break;
        }
        case WALK: {
          z.pitch *= Math.exp(-9 * dt); z.roll *= Math.exp(-9 * dt);
          const sp = z.hs > 0 ? 0 : (E ? HORDE.eliteSpeed[ph] : HORDE.smallSpeed[ph]) * z.spd * (g.state === 'lobby' ? 0 : 1); z.wob += dt * 1.7;
          let ax = nx * sp - nz * Math.sin(z.wob) * .55, az = nz * sp + nx * Math.sin(z.wob) * .55;
          if (((i + this.frame) & 1) === 0) { // 尸海规模大，分离力隔帧更新
          const q = this.query(z.x, z.z, z.r * .85); let c = 0; z.px = z.pzz = 0;
          for (const o of q) { if (o === z || o.y > 1.2 || ++c > 7) continue; let dx = z.x - o.x, dz = z.z - o.z; const dd = Math.hypot(dx, dz) || .05, ov = (z.r + o.r) * .92 - dd; if (ov > 0) { const w = (o.kind === 1 && !E ? 9 : E ? 1.5 : 5) * ov / dd; z.px += dx * w; z.pzz += dz * w; } }
          }
          ax += z.px; az += z.pzz;
          for (const ob of g.events.obstacles) { const dx = z.x - ob.x, dz = z.z - ob.z, dd = Math.hypot(dx, dz) || .1, ov = ob.r + z.r - dd; if (ov > 0) { ax += dx / dd * ov * 16; az += dz / dd * ov * 16; } }
          z.vx += (ax - z.vx) * Math.min(1, dt * 7); z.vz += (az - z.vz) * Math.min(1, dt * 7); z.x += z.vx * dt; z.z += z.vz * dt;
          z.ph += dt * (5 + sp * 3.2); z.y = Math.abs(Math.sin(z.ph * .5)) * (E ? .22 : .2) * z.s; z.yaw += angDiff(z.yaw, Math.atan2(nx, nz)) * Math.min(1, dt * 6);
          if (d < line && playing) { if (z.kind === 1 || z.user || this.biters < HORDE.maxBiters) { this.biters++; this.leap(z); } else { g.hitRV(DMG.smallBite * 1.5, z.x * .5, .8, z.z * .5, null); this.kill(z, 'self', z.x, z.z, true); } } break;
        }
        case CHARGE: {
          z.pitch *= Math.exp(-9 * dt); z.roll *= Math.exp(-9 * dt); z.yaw = Math.atan2(nx, nz); const fx = g.fx;
          if (z.t < .75) { z.x += rand(-.04, .04); if (Math.random() < .6) fx.cube(z.x - nx * 2.2, .5, z.z - nz * 2.2, -nx * 5 + rand(-1, 1), rand(1, 3), -nz * 5 + rand(-1, 1), [.25, 1, .08], 1.6, .5, .5, -1, 2); if (z.t - dt <= 0) g.audio.play('rev'); }
          else { const v = Math.min(15 + g.modsZ.cart, (z.t - .75) * 26); z.vx = nx * v; z.vz = nz * v; z.x += z.vx * dt; z.z += z.vz * dt; z.ph += dt * 24;
            for (let k = 0; k < 2; k++) fx.cube(z.x - nx * 2.3 + rand(-.6, .6), .7, z.z - nz * 2.3 + rand(-.6, .6), -nx * 4, rand(0, 2), -nz * 4, k ? [.5, 1, .12] : [.12, .9, .06], 2.6, rand(.4, .75), rand(.3, .55), -2, 2);
            for (const o of this.query(z.x, z.z, 1)) if (o !== z && o.kind !== 1 && o.st === WALK) this.knock(o, -nz * rand(-7, 7), nx * rand(-7, 7), 6);
            if (d < 2.9) { g.hitRV(DMG.cart * (1 + g.modsZ.cart * .12), z.x, 1.4, z.z, z.user); fx.explode(z.x, .8, z.z, 2.2, 0x39ff14); fx.addShake(.42); fx.chroma += .25; g.words.pop('CRASH!', z.x, 4.4, z.z, 1.2, .5, fx.now); g.audio.play('boom'); this.kill(z, 'crash', 0, 0, true); } }
          break;
        }
        case HOP: {
          const T = .98, u = (z.t % T) / T, H = 4.7; if (z.t < .12) z.pitch = z.roll = 0; const land = Math.floor(z.t / T) !== Math.floor((z.t - dt) / T);
          z.yaw = Math.atan2(nx, nz); const v = 5 + g.modsZ.pogo * .35; if (d > 2.6) { z.x += nx * v * dt; z.z += nz * v * dt; } z.y = 4 * H * u * (1 - u); z.sq = u < .1 ? -.4 * (1 - u / .1) : .1; z.ph += dt * 5;
          if (land) { g.fx.ring(z.x, z.z, .3, 2.2, 0x39ff14, .35); g.audio.play('boing'); for (let k = 0; k < 6; k++) g.fx.cube(z.x, .2, z.z, rand(-4, 4), rand(2, 5), rand(-4, 4), [.35, .35, .55], .1, .2, .7);
            if (d < g.squad.lineR + .4 && playing) { g.fx.explode(z.x, .3, z.z, 1.5, 0x9d4edd, { smoke: false }); g.fx.addShake(.4); g.words.pop('BOING!', z.x, 4, z.z, 1.1, .6, g.fx.now); g.hitRV(DMG.pogo, z.x, 1.5, z.z, z.user); let n = 0; for (const h of g.squad.list) if (Math.hypot(h.x - z.x, h.z - z.z) < 2.8 && n++ < 4) { h.stun = .9; h.vy = 7; } this.leap(z); } }
          break;
        }
        case LEAP: { const u = Math.min(1, z.t / z.lt); z.x = z.lx + (z.tx - z.lx) * u; z.z = z.lz + (z.tz - z.lz) * u; z.y = z.ty * u + Math.sin(u * Math.PI) * 2.1; z.pitch = -u * .3; z.ph += dt * 16; if (u >= 1) { z.st = BITE; z.t = 0; z.bt = rand(.2); z.n = 0; } break; }
        case BITE: { // 趴在房车上啃，最后自爆
          z.bt -= dt; z.ph += dt * 20; z.sq = Math.sin(z.t * 22) * .16; if (z.bt <= 0) { z.bt = .42; z.n++; g.hitRV(E ? DMG.eliteBite : z.kind === 3 ? DMG.smallBite * 2.5 : z.kind === 4 ? DMG.keg : z.kind === 2 ? DMG.smallBite * .55 : DMG.smallBite, z.x, z.y + .5, z.z, z.user); g.audio.play('bite');
            if (E && z.n === 2) g.words.pop('CHOMP!', z.x, z.y + 2.5, z.z, .9, 1.2, g.fx.now);
            if (z.n >= (E ? 7 : z.kind === 4 ? 1 : 3)) { g.fx.explode(z.x, z.y, z.z, E ? 1.6 : .7, 0x39ff14, { smoke: E, light: E }); this.kill(z, 'self', 0, 0, true); } } break; }
      }
    }
    // 压缩数组
    let w = 0; for (let i = 0; i < l.length; i++) if (l[i].alive) l[w++] = l[i]; l.length = w;
    for (const p of this.props) { p.t += dt; p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.p += p.sp * dt; p.yaw += p.sy * dt; if (p.y < .15) p.sy *= .9; p.r += p.sr * dt; if (p.y < .1) { p.y = .1; p.vy = Math.abs(p.vy) * .42; p.vx *= .6; p.vz *= .6; p.sp *= .5; p.sr *= .5; } }
    this.props = this.props.filter((p) => p.t < 2.6);
  }
  leap(z) { // 扑向房车侧面 / 车顶
    const a = this.g.rv.yaw, lx = clamp((z.x * Math.cos(a) - z.z * Math.sin(a)) * .5 + rand(-1.2, 1.2), -2, 2), side = z.z > 0 ? 1 : -1, top = Math.random() < .3, lz = top ? rand(-.6, .6) : side * 1.2;
    z.lx = z.x; z.lz = z.z; z.tx = lx * Math.cos(a) + lz * Math.sin(a); z.tz = -lx * Math.sin(a) + lz * Math.cos(a); z.ty = top ? 2 : rand(.3, .9); z.lt = .42 + Math.hypot(z.x - z.tx, z.z - z.tz) * .035; z.st = LEAP; z.t = 0; z.yaw = Math.atan2(z.tx - z.x, z.tz - z.z);
  }
  /** 终局：丧尸全员升天 */
  doomAll() { for (const z of this.list) { const d = Math.hypot(z.x, z.z) || 1; z.hp = 0; z.shield = 0; z.doom = .15 + d * .055 + rand(.15); this.knock(z, z.x / d * 9, z.z / d * 9, 9); z.f && (z.f.split = 0); } }

  render(sh) {
    for (const b of this.batches) b.begin(); const t = this.g.fx.now, celebrate = this.g.state === 'results' || this.g.state === 'lobby';
    for (const z of this.list) {
      const fl = z.flash > 0 ? 1 : 0, ice = z.ice > 0 ? 1 : 0, amp = z.st === WALK || z.st === CHARGE ? 1 : 1.4, yaw = z.yaw + (celebrate ? Math.sin(t * 8 + z.wob) * .5 : 0);
      if (z.kind !== 1 && z.kind !== 3) { if (z.kind === 4) this.bKeg.push(z.x, z.y, z.z, z.s, yaw, z.pitch, z.roll, 0, Math.sin(t * 16) > .3 ? .55 : 0, 0, 0, 0, 1, 1, 1, 0, 0, z.sq); this.bS[z.v].push(z.x, z.y, z.z, z.s, yaw, z.pitch, z.roll, z.ph, fl, z.inf, ice, z.burn, 1, 1, 1, ice ? 0 : amp, 0, z.sq); sh.push(z.x, z.z, z.kind === 4 ? 1 : .8 * z.s, z.y); continue; }
      const f = z.f, u = z.user?.rgb || [.3, .1, .5], lift = f.cart ? .62 : f.pogo ? 1.3 : 0, y = z.y + lift * .9, S = z.s, lung = z.st === WALK || z.st === CHARGE ? .26 : 0, k = S * (z.kind === 3 ? 1 : z.st === LEAP ? 1 - .5 * Math.min(1, z.t / z.lt) : z.st === BITE ? .5 : 1), P = [z.x, 0, z.z, k, yaw, z.pitch + lung, z.roll, z.ph, fl, 0, ice, z.burn, u[0], u[1], u[2], ice ? 0 : amp, 0, z.sq], put = (b, yy) => { P[1] = yy; b.push(...P); };
      P[9] = z.inf * .6; put(this.bE[z.v], y); P[9] = 0;
      if (f.cart) put(this.bCart, z.y); if (f.pogo) put(this.bPogo, z.y); if (f.belly) { P[9] = Math.max(0, Math.sin(t * 9 + z.wob)) * .22; put(this.bBelly, y); P[9] = 0; }
      if (z.shieldMax) { put(this.bFridge, y); if (z.shield > 0) put(this.bDoor, y); }
      sh.push(z.x, z.z, z.st === BITE || z.st === LEAP ? .8 : z.kind === 3 ? .8 : 1.7, z.y, 2);
    }
    for (const p of this.props) { const s = p.s * (p.t > 2.2 ? (2.6 - p.t) / .4 : 1); (p.k === 'door' ? this.bDoor : p.k === 'bucket' ? this.bBucket : this.bCone).push(p.x, p.y, p.z, s * (p.k === 'door' ? .8 : 1), p.yaw, p.p, p.r); }
    for (const b of this.batches) b.end();
  }
}
