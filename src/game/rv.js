import { ARENA, VS, RVFX } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, TAU, elasticOut, pick, angDiff } from '../util.js';
import { U } from '../render/shared.js';
import { ST } from './horde.js';

/** 蹦迪房车：随人类进化层数逐级“长歪” */
export class RV {
  constructor(game, scene) {
    this.g = game; const add = (v, n = 1, vs) => { const b = new Batch(v.build(vs), n); scene.add(b.mesh); return b; };
    this.base = add(M.rvBase()); this.spk = add(M.rvSpeaker(), 2); this.pole = add(M.discoPole()); this.ball = add(M.discoBall()); this.arm = add(M.sawArm(), 2); this.saw = add(M.sawBlade(), 2); this.pod = add(M.rocketPod()); this.crown = add(M.rvCrown());
    this.all = [this.base, this.spk, this.pole, this.ball, this.arm, this.saw, this.pod, this.crown]; this.reset();
  }
  reset() { this.yaw = this.home = ARENA.rvYaw; this.dr = 0; this.swp = 0; this.beam = [0, 0]; this.ht = -9; this.stage = 0; this.grow = [0, 0, 0, 0]; this.flash = 0; this.thump = 0; this.jolt = 0; this.dead = false; this.smk = 0; }
  setStage(s) { s = Math.min(4, s); if (s <= this.stage) return; this.stage = s; const fx = this.g.fx; fx.pillar(0, 0, 0xffb800, 2.4, 18); fx.firework(0, 4, 0, 4); fx.addShake(.25); this.thump = 1.4; this.g.audio.play('build'); }
  hurt(x, y, z, big) { const n0 = this.g.fx.now; if (!big && n0 - this.ht < .06) return; this.ht = n0; this.flash = 1; this.jolt = Math.min(1, this.jolt + (big ? .7 : .12)); const fx = this.g.fx; fx.metal(x, y, z, big ? 26 : 5); const n = big ? 16 : 2; for (let i = 0; i < n; i++) { const a = Math.atan2(x, z) + rand(-.8, .8), s = rand(2, 6); fx.cube(x, y, z, Math.sin(a) * s, rand(4, 10), Math.cos(a) * s, pick([[.02, .28, 1], [1, 1, 1], [1, .5, .02], [.3, .5, .9]]), .2, rand(.14, .28), rand(.8, 1.5)); } }
  destroy() { this.dead = true; this.dr = 0; }
  /** 原地 360° 甩尾：甩飞趴车丧尸，最后把车头停向压力更大的一侧 */
  drift() {
    if (this.dead || this.dr > 0 || this.g.state !== 'play') return; const g = this.g, q = g.squad, n = q.heat.length; let sx = 0; for (let i = 0; i < n; i++) sx += q.heat[i] * Math.sin(i / n * TAU);
    const left = sx < 0, home = ARENA.rvYaw + (left ? Math.PI : 0); this.y0 = this.yaw; this.y1 = this.yaw + TAU + (((home - this.yaw) % TAU) + TAU) % TAU % TAU; if (this.y1 - this.y0 > TAU * 1.9) this.y1 -= TAU; this.home = home; this.dr = RVFX.drift;
    g.audio.play('skid'); g.fx.addShake(.35); q.hopAll(8.5);
    for (const z of g.horde.list) if (z.alive && (z.st === ST.BITE || z.st === ST.LEAP)) { const a = Math.atan2(z.x, z.z) + rand(-.5, .5); z.st = ST.WALK; g.horde.hit(z, z.kind === 1 ? 6 : 4, { kx: Math.sin(a) * 13, kz: Math.cos(a) * 13, up: rand(9, 14), heavy: true, type: 'drift' }); }
  }
  turn(to) { // 车身转动时带着趴车丧尸一起转
    const d = to - this.yaw, c = Math.cos(d), s = Math.sin(d); this.yaw = to; if (Math.abs(d) < 1e-5) return;
    for (const z of this.g.horde.list) { if (z.st === ST.BITE) { const x = z.x; z.x = x * c + z.z * s; z.z = -x * s + z.z * c; z.yaw += d; } else if (z.st === ST.LEAP) { const x = z.tx; z.tx = x * c + z.tz * s; z.tz = -x * s + z.tz * c; } }
  }
  update(dt, t) {
    this.flash = Math.max(0, this.flash - dt * 11); this.thump *= Math.exp(-7 * dt); this.jolt *= Math.exp(-6 * dt); for (let i = 0; i < 4; i++) if (this.stage > i) this.grow[i] = Math.min(1, this.grow[i] + dt * 1.3);
    const g = this.g, fx = g.fx, low = g.hpH / g.maxHp < .25 && g.state !== 'lobby'; this.smk -= dt;
    if ((low || this.dead) && this.smk <= 0) { this.smk = .07; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = 1.9 * c, z = -1.9 * s; fx.cube(x + rand(-.4, .4), 1.7, z + rand(-.4, .4), rand(-.6, .6), rand(2.5, 4), rand(-.6, .6), [.09, .07, .12], .02, rand(.6, 1), rand(1, 1.6), -.6, 1); if (Math.random() < .4) fx.cube(x, 1.6, z, rand(-1, 1), rand(1, 3), rand(-1, 1), [1, .4, .08], 2.4, .5, .5, -2, 2); }
    if (!this.dead) {
      if (this.dr > 0) { this.dr = Math.max(0, this.dr - dt); const u = 1 - this.dr / RVFX.drift, e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2; this.turn(this.y0 + (this.y1 - this.y0) * e);
        for (const [x, z] of [[-1.35, -.95], [-1.35, .95], [1.3, -.95], [1.3, .95]]) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), wx = x * c + z * s, wz = -x * s + z * c; for (let i = 0; i < 2; i++) { fx.spark(wx, .15, wz, wz * 5 + rand(-2, 2), rand(1, 6), -wx * 5 + rand(-2, 2), [3, 1.7, .3], .26, rand(.25, .5), 12, 1.5); fx.cube(wx, .1, wz, wz * rand(2, 4), rand(.5, 2.5), -wx * rand(2, 4), i ? [1, .6, .08] : [.8, .86, 1], i ? 1.8 : .2, rand(.14, .28), rand(.3, .55), 3); } }
        if (this.dr * 10 % 1 < dt * 10) fx.ring(0, 0, 2, 2.7, 0xffb800, .5, 0, 1.6); if (this.dr <= 0) { this.yaw = this.home; this.thump = 1.2; } }
      else this.turn(this.yaw + angDiff(this.yaw, this.home + Math.sin(t * .35) * .1) * Math.min(1, dt * 2));
      if (Math.random() < dt * 5) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); fx.cube(-2.2 * c, .3, 2.2 * s, -c * rand(1, 2.2), rand(.4, 1.2), s * rand(1, 2.2), [.35, .38, .5], .05, rand(.16, .3), rand(.4, .8), -.6); } // 排气
    }
    // 车灯扇形扫街
    this.swp += dt * (g.fever > 0 ? 2.6 : 1); const hd = this.yaw + Math.PI / 2, fw = 2.25, c0 = Math.cos(this.yaw), s0 = Math.sin(this.yaw);
    for (let i = 0; i < 2; i++) { const k = i ? 1 : -1, a = this.beam[i] = hd + k * .55 + Math.sin(this.swp * .95 + i * 2.1) * .8, lz = -k * .55; U.uBeam.value[i].set(fw * c0 + lz * s0, -fw * s0 + lz * c0, Math.sin(a), Math.cos(a)); }
    U.uBeamK.value = this.dead ? 0 : (g.fever > 0 ? 1.5 : 1.1) * (1 - this.jolt * .4 * (Math.sin(t * 70) > 0 ? 1 : 0));
    // 迪斯科激光
    if (this.stage >= 1 && !this.dead) { const top = this.ballY(), hue = [[2.4, 1.5, .2], [.2, 1.1, 2.6], [2, 2, 2], [2.4, 1.1, .1]]; for (let i = 0; i < 4 + this.stage; i++) { const a = t * .9 * (i % 2 ? 1 : -1) + i * 1.3, r = 3.2 + Math.sin(t * 1.4 + i * 2) * 1.2; const c = hue[i % 4]; fx.seg(0, top, 0, Math.sin(a) * r, .1, Math.cos(a) * r, .1, [c[0] * .42, c[1] * .42, c[2] * .42], .04); } }
  }
  ballY() { return (33 + 13 + (this.stage >= 4 ? 2 : 0)) * VS * ARENA.rvScale; }
  render(sh, t) {
    for (const b of this.all) b.begin(); const beat = U.uBeat.value % 1, bounce = this.dead ? -.42 : Math.exp(-beat * 5) * .06 - this.thump * .14, Y = this.yaw, eng = this.dead ? 0 : 1, dk = this.dr > 0 ? Math.sin((1 - this.dr / RVFX.drift) * Math.PI) : 0, c = Math.cos(Y), s = Math.sin(Y), j = this.jolt, roll = (this.dead ? .12 : 0) + Math.sin(t * 55) * j * .05 + eng * Math.sin(t * 47) * .006 + dk * .13, px = Math.sin(t * 61) * j * .12 + eng * Math.sin(t * 73) * .014 + Math.cos(Y) * dk * -.3, fl = Math.min(1, this.flash) * .4, sy = 1 + bounce, Q = ARENA.rvScale;
    const put = (b, vx, vy, vz, k, yaw = 0, pitch = 0, extra = 0) => { const x = vx * VS * Q, z = vz * VS * Q; b.push(px + x * c + z * s, vy * VS * sy * Q, -x * s + z * c, Math.max(.001, k) * Q, Y + yaw, pitch, extra, 0, fl); };
    this.base.push(px, 0, 0, Q, Y, 0, roll, 0, fl, 0, 0, 0, 1, 1, 1, 0, 0, bounce);
    if (!this.dead) for (const x of [-15, 11]) { const kick = Math.exp(-beat * 6) * .16 + this.thump * .12; put(this.spk, x, 20, 0, 1 + kick * .5); }
    for (const [x, z, r] of [[-1.5, 0, 1.3], [0, 0, 1.4], [1.5, 0, 1.3]]) sh.push(x * c, -x * s, r * 1.15, -.3);
    if (!this.dead) { const e = this.grow.map(elasticOut), cr = this.stage >= 4 ? 2 : 0;
      if (this.stage >= 1) { put(this.pole, -2, 33 + cr, -2, e[0]); put(this.ball, -2, 45 + cr, -2, e[0] * 1.05, t * 1.6); }
      if (this.stage >= 2) for (const k of [1, -1]) { const sw = Math.sin(t * 2.4 + k) * .3; put(this.arm, 15 * k, 9, 9 * k, e[1], (k > 0 ? 0 : Math.PI) + sw); const a = (k > 0 ? 0 : Math.PI) + sw; put(this.saw, 15 * k + Math.sin(a) * 18, 12, 9 * k + Math.cos(a) * 18, e[1], t * 22); }
      if (this.stage >= 3) put(this.pod, -29, 9, 0, e[2], -Math.PI / 2);
      if (this.stage >= 4) put(this.crown, 0, 33, 0, e[3]); }
    for (const b of this.all) b.end();
  }
}
