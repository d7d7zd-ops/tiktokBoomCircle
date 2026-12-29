import { ARENA, DMG } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, TAU, pick, clamp, angDiff } from '../util.js';
import { ST } from './horde.js';

// 争夺权重：猪按双方累计贡献判定归属；滚筒按推力（用批量模拟校准到约五五开）
export const EV = { pigH: 1, barH: .13, barZ: .26 };
/** 中立物理争夺：黄金宝箱猪 / 巨型炸药滚筒 */
export class Events {
  constructor(game, scene) { this.g = game; this.bP = new Batch(M.pig().build(), 1, 3); this.bB = new Batch(M.barrel().build(.14), 1); scene.add(this.bP.mesh, this.bB.mesh); this.reset(); }
  reset() { this.pig = null; this.barrel = null; this.obstacles = []; }
  start(kind = pick(['pig', 'barrel'])) {
    const g = this.g; if (this.pig || this.barrel) return;
    if (kind === 'pig') { const s = Math.random() < .5 ? -1 : 1; this.pig = { x: 11.5 * s, z: rand(-6, 4), y: 0, a: rand(TAU), yaw: 0, hp: 130, max: 130, t: 0, ph: 0, flash: 0, h: 0, zb: 0, dir: s, alive: true, R: rand(8.4, 9.2), bt: 0 }; this.pig.a = Math.atan2(this.pig.x, this.pig.z); }
    else { const n = pick(ARENA.nests), L = Math.hypot(n.x, n.z); this.barrel = { n, dx: n.x / L, dz: n.z / L, L, s: .62, v: 0, side: 9 * Math.sign(n.x), t: 0, roll: 0, flash: 0, fuse: 15 }; }
    g.audio.play('event'); g.ui.banner(kind); g.fx.flash += .25;
  }
  /** 人类弹药命中乱入物 */
  tryHit(x, z, r, dmg, kx, kz) {
    const p = this.pig, b = this.barrel;
    if (p && (p.x - x) ** 2 + (p.z - z) ** 2 < (r + 1.1) ** 2) { p.hp -= dmg; p.flash = 1; p.last = 'human'; p.h += dmg; this.g.fx.metal(p.x, 1.6, p.z, 4); return true; }
    if (b && !b.side && (b.x - x) ** 2 + (b.z - z) ** 2 < (r + 1.5) ** 2) { const push = (kx * b.dx + kz * b.dz); b.v += Math.max(.0, push) * Math.min(dmg, 9) * EV.barH; b.flash = .6; this.g.fx.metal(b.x, 1.6, b.z, 3); return true; }
    return false;
  }
  update(dt) {
    const g = this.g, p = this.pig, b = this.barrel, fx = g.fx; this.obstacles = []; if (p) this.obstacles.push({ x: p.x, z: p.z, r: 1.1 }); if (b && b.x !== undefined) this.obstacles.push({ x: b.x, z: b.z, r: 1.9 });
    if (p) { p.t += dt; p.flash = Math.max(0, p.flash - dt * 10); p.ph += dt * 26; p.a += dt * .62 * p.dir * (1 + .6 * Math.sin(p.t * 2.3)); if (Math.random() < dt * .35) p.dir *= -1; const R = p.R + Math.sin(p.t * 1.7) * 1.5, tx = clamp(Math.sin(p.a) * R, -9.4, 9.4), tz = Math.cos(p.a) * R * 1.12, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1, v = Math.min(9, d * 5); p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.yaw += angDiff(p.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 10); p.y = Math.abs(Math.sin(p.ph * .5)) * .45;
      if (Math.random() < .7) fx.spark(p.x + rand(-.6, .6), 2 + p.y, p.z + rand(-.6, .6), rand(-1, 1), rand(1, 4), rand(-1, 1), [2.8, 2, .3], .26, .6, 4, 1.5); if ((p.t % .16) < dt) { fx.seg(p.x, 2, p.z, p.x, 15, p.z, .55, [1.1, .75, .1], .3); fx.ring(p.x, p.z, .4, 2.6, 0xffd60a, .4); } if ((p.t % .5) < dt) fx.light(p.x, 3, p.z, 0xffc21a, 3.2, 7, .6);
      p.bt -= dt; if (p.bt <= 0) { p.bt = .3; const q = g.horde.query(p.x, p.z, 2).filter((o) => o.st === ST.WALK); let n = 0; for (const o of q) { if (n++ > 4) break; const d = o.kind === 1 ? 7 : 3; p.hp -= d; o.sq = .35; p.zb += d; p.flash = .5; p.last = 'zombie'; } }
      if (p.hp <= 0 || p.t > 16) { const w = p.h * EV.pigH >= p.zb ? 'human' : 'zombie'; this.last = [p.h, p.zb]; this.pig = null; p.alive = false; fx.explode(p.x, 1, p.z, 2.6, 0xffd60a, { smoke: false }); fx.firework(p.x, 1.5, p.z, 5); for (let i = 0; i < 70; i++) { const a = rand(TAU), s = rand(2, 9); fx.cube(p.x, 1.4, p.z, Math.cos(a) * s, rand(7, 16), Math.sin(a) * s, [1, .72, .05], 1.1, rand(.2, .34), rand(1.4, 2.2)); } fx.addShake(.5); fx.hitstop = .08; g.audio.play('jackpot'); g.golden(w); } }
    if (b) { b.t += dt; b.flash = Math.max(0, b.flash - dt * 9); if (b.side) { b.side -= Math.sign(b.side) * dt * 9; if (Math.abs(b.side) < .2) b.side = 0; } else {
        b.fuse -= dt; let n = 0; for (const o of g.horde.query(b.x, b.z, 2.5)) if (o.st === ST.WALK && o.x * b.dx + o.z * b.dz > b.s * b.L - .4) { n += o.kind === 1 ? 4 : 1; o.sq = .15; } b.v -= Math.min(n, 7) * EV.barZ * dt; b.v *= Math.exp(-1.5 * dt); b.v = clamp(b.v, -3.4, 4.4); b.s += b.v * dt / b.L; }
      const k = b.s * b.L; b.x = b.dx * k + (b.side ? b.side * (b.dx * b.side > 0 ? 1 : 1) : 0); b.z = b.dz * k; b.roll += (b.v * dt + (b.side ? dt * 9 : 0)) / 1.4; if (Math.random() < .5) fx.spark(b.x + b.dz * 2.1, 1.5, b.z - b.dx * 2.1, rand(-3, 3), rand(2, 6), rand(-3, 3), [3, 1.6, .3], .24, .35, 6, 2); if ((b.t % .6) < dt) { fx.ring(b.x, b.z, 1, 3.6, 0xff2a2a, .55); fx.light(b.x, 2.5, b.z, 0xff2a2a, 4, 8, .5); g.audio.play('tick'); }
      const rv = k < 4.4, nest = b.s > .96; if (rv || nest || b.fuse <= 0) { const toZ = nest || (!rv && b.s > .62); this.barrel = null; const x = toZ ? b.n.x : b.x, z = toZ ? b.n.z : b.z;
        fx.explode(x, 1, z, 5, 0xff4a1a); fx.explode(x, 2.5, z, 3.4, 0xffd23a); fx.firework(x, 2, z, 5); fx.ring(x, z, 1, 16, 0xff5a2a, .8, 0, 2.2); fx.addShake(1.3); fx.chroma += 1.3; fx.flash += .55; fx.punch += 1; fx.hitstop = .1; g.words.pop('BOOM!', x, 5, z, 2.1, 0, fx.now); g.audio.play('mega');
        if (toZ) { g.horde.blast(x, z, 7, 30, 17); g.hitNest(ARENA.nests.indexOf(b.n), DMG.barrel, null, true); } else { g.hitRV(DMG.barrel, x, 1.5, z, null, true); g.horde.blast(x, z, 5, 5, 14); for (const h of g.squad.list) if (Math.hypot(h.x - x, h.z - z) < 5) { h.vy = 11; h.stun = 1.3; } } } }
  }
  render(sh) {
    this.bP.begin(); this.bB.begin(); const p = this.pig, b = this.barrel; if (p) { this.bP.push(p.x, p.y, p.z, 1.5, p.yaw, 0, 0, p.ph, p.flash * .8, 0, 0, 0, 1, 1, 1, 1, 0, Math.sin(p.ph) * .08); sh.push(p.x, p.z, 1.3, p.y); }
    if (b && b.x !== undefined) { const u = b.fuse < 4 ? Math.max(0, Math.sin(b.t * 20)) * .6 : 0; this.bB.push(b.x, 1.75, b.z, 1.25, Math.atan2(b.dx, b.dz), b.roll, 0, 0, Math.max(b.flash * .7, u)); sh.push(b.x, b.z, 2, 0); } this.bP.end(); this.bB.end();
  }
}
