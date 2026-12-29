import { ARENA, VS } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, TAU, elasticOut, pick } from '../util.js';
import { U } from '../render/shared.js';

/** 蹦迪房车：随人类进化层数逐级“长歪” */
export class RV {
  constructor(game, scene) {
    this.g = game; const add = (v, n = 1, vs) => { const b = new Batch(v.build(vs), n); scene.add(b.mesh); return b; };
    this.base = add(M.rvBase()); this.pole = add(M.discoPole()); this.ball = add(M.discoBall()); this.arm = add(M.sawArm(), 2); this.saw = add(M.sawBlade(), 2); this.pod = add(M.rocketPod()); this.crown = add(M.rvCrown());
    this.all = [this.base, this.pole, this.ball, this.arm, this.saw, this.pod, this.crown]; this.reset();
  }
  reset() { this.ht = -9; this.stage = 0; this.grow = [0, 0, 0, 0]; this.flash = 0; this.thump = 0; this.jolt = 0; this.dead = false; this.smk = 0; }
  setStage(s) { s = Math.min(4, s); if (s <= this.stage) return; this.stage = s; const fx = this.g.fx; fx.pillar(0, 0, 0xffb800, 2.4, 18); fx.firework(0, 4, 0, 4); fx.addShake(.25); this.thump = 1.4; this.g.audio.play('build'); }
  hurt(x, y, z, big) { const n0 = this.g.fx.now; if (!big && n0 - this.ht < .06) return; this.ht = n0; this.flash = 1; this.jolt = Math.min(1, this.jolt + (big ? .7 : .12)); const fx = this.g.fx; fx.metal(x, y, z, big ? 26 : 5); const n = big ? 16 : 2; for (let i = 0; i < n; i++) { const a = Math.atan2(x, z) + rand(-.8, .8), s = rand(2, 6); fx.cube(x, y, z, Math.sin(a) * s, rand(4, 10), Math.cos(a) * s, pick([[.02, .28, 1], [1, 1, 1], [1, .5, .02], [.3, .5, .9]]), .2, rand(.14, .28), rand(.8, 1.5)); } }
  destroy() { this.dead = true; }
  update(dt, t) {
    this.flash = Math.max(0, this.flash - dt * 11); this.thump *= Math.exp(-7 * dt); this.jolt *= Math.exp(-6 * dt); for (let i = 0; i < 4; i++) if (this.stage > i) this.grow[i] = Math.min(1, this.grow[i] + dt * 1.3);
    const g = this.g, fx = g.fx, low = g.hpH / g.maxHp < .25 && g.state !== 'lobby'; this.smk -= dt;
    if ((low || this.dead) && this.smk <= 0) { this.smk = .07; const c = Math.cos(ARENA.rvYaw), s = Math.sin(ARENA.rvYaw), x = 1.9 * c, z = -1.9 * s; fx.cube(x + rand(-.4, .4), 1.7, z + rand(-.4, .4), rand(-.6, .6), rand(2.5, 4), rand(-.6, .6), [.09, .07, .12], .02, rand(.6, 1), rand(1, 1.6), -.6, 1); if (Math.random() < .4) fx.cube(x, 1.6, z, rand(-1, 1), rand(1, 3), rand(-1, 1), [1, .4, .08], 2.4, .5, .5, -2, 2); }
    // 迪斯科激光
    if (this.stage >= 1 && !this.dead) { const top = this.ballY(), hue = [[2.4, 1.5, .2], [.2, 1.1, 2.6], [2, 2, 2], [2.4, 1.1, .1]]; for (let i = 0; i < 4 + this.stage; i++) { const a = t * .9 * (i % 2 ? 1 : -1) + i * 1.3, r = 3.2 + Math.sin(t * 1.4 + i * 2) * 1.2; const c = hue[i % 4]; fx.seg(0, top, 0, Math.sin(a) * r, .1, Math.cos(a) * r, .1, [c[0] * .42, c[1] * .42, c[2] * .42], .04); } }
  }
  ballY() { return (33 + 13 + (this.stage >= 4 ? 2 : 0)) * VS * ARENA.rvScale; }
  render(sh, t) {
    for (const b of this.all) b.begin(); const beat = U.uBeat.value % 1, bounce = this.dead ? -.42 : Math.exp(-beat * 5) * .035 - this.thump * .14, Y = ARENA.rvYaw, c = Math.cos(Y), s = Math.sin(Y), j = this.jolt, roll = (this.dead ? .12 : 0) + Math.sin(t * 55) * j * .05, px = Math.sin(t * 61) * j * .12, fl = Math.min(1, this.flash) * .4, sy = 1 + bounce, Q = ARENA.rvScale;
    const put = (b, vx, vy, vz, k, yaw = 0, pitch = 0, extra = 0) => { const x = vx * VS * Q, z = vz * VS * Q; b.push(px + x * c + z * s, vy * VS * sy * Q, -x * s + z * c, Math.max(.001, k) * Q, Y + yaw, pitch, extra, 0, fl); };
    this.base.push(px, 0, 0, Q, Y, 0, roll, 0, fl, 0, 0, 0, 1, 1, 1, 0, 0, bounce);
    for (const [x, z, r] of [[-1.5, 0, 1.3], [0, 0, 1.4], [1.5, 0, 1.3]]) sh.push(x * c, -x * s, r * 1.15, -.3);
    if (!this.dead) { const e = this.grow.map(elasticOut), cr = this.stage >= 4 ? 2 : 0;
      if (this.stage >= 1) { put(this.pole, -2, 33 + cr, -2, e[0]); put(this.ball, -2, 45 + cr, -2, e[0] * 1.05, t * 1.6); }
      if (this.stage >= 2) for (const k of [1, -1]) { const sw = Math.sin(t * 2.4 + k) * .3; put(this.arm, 15 * k, 9, 9 * k, e[1], (k > 0 ? 0 : Math.PI) + sw); const a = (k > 0 ? 0 : Math.PI) + sw; put(this.saw, 15 * k + Math.sin(a) * 18, 12, 9 * k + Math.cos(a) * 18, e[1], t * 22); }
      if (this.stage >= 3) put(this.pod, -29, 9, 0, e[2], -Math.PI / 2);
      if (this.stage >= 4) put(this.crown, 0, 33, 0, e[3]); }
    for (const b of this.all) b.end();
  }
}
