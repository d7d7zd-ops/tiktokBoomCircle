import { ARENA, DMG } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, TAU, pick, clamp } from '../util.js';
import { ST } from './horde.js';

let BID = 1;
export class Weapons {
  constructor(game, scene) {
    this.g = game; const add = (b) => { scene.add(b.mesh); return b; };
    this.bC = add(new Batch(M.rubberChicken().build(.105), 420)); this.bB = add(new Batch(M.bowlingBall().build(1 / 12), 40)); this.bP = add(new Batch(M.plunger().build(), 150)); this.bZ = add(new Batch(M.pizza().build(), 40));
    this.bT = add(new Batch(M.tracer().build(), 420)); // 金色曳光
    this.reset();
  }
  reset() { this.ch = []; this.balls = []; this.pl = []; this.pulses = []; this.holes = []; this.boom = []; this.spin = 0; this.spkT = 1.2; this.boomT = 3; this.podT = 2; this.fireT = 0; }
  get m() { return this.g.modsH; }
  get size() { return [1, 1.55, 2][this.m.size2]; }

  target(h, w) {
    const H = this.g.horde, ev = this.g.events; if (ev.pig && Math.random() < .3) return ev.pig;
    if (w === 'ball' && h.idx % 3 === 0) return ARENA.nests.reduce((b, n) => ((n.x - h.x * 4) ** 2 + (n.z - h.z * 4) ** 2 < (b.x - h.x * 4) ** 2 + (b.z - h.z * 4) ** 2 ? n : b)); // 1/3 保龄球手直轰母巢
    if (w === 'plunger') return H.nearest(Math.sin(h.a) * 8, Math.cos(h.a) * 8, 12, true) || H.nearest(Math.sin(h.a) * 8, Math.cos(h.a) * 8, 10);
    return H.nearest(Math.sin(h.a) * 7.5, Math.cos(h.a) * 7.5, w === 'ball' ? 18 : 12);
  }
  fire(h, w, T) {
    const g = this.g, m = this.m, fx = g.fx, a = h.yaw, sx = Math.sin(a), sz = Math.cos(a), x = h.x + sx * 1.35, z = h.z + sz * 1.35;
    if (w === 'chicken') {
      const n = 1 + m.scatter * 4, d = 1.15 / (1 + m.scatter * .85);
      for (let i = 0; i < n && this.ch.length < 400; i++) { const b = a + (n > 1 ? (i / (n - 1) - .5) * (.7 + m.scatter * .25) : rand(-.05, .05)); this.ch.push({ x, z, y: .8, dx: Math.sin(b), dz: Math.cos(b), a: b, v: 21, t: 0, d, h }); }
      for (let i = 0; i < 3; i++) fx.spark(x, 1.05, z, sx * rand(3, 9) + rand(-2, 2), rand(0, 3), sz * rand(3, 9) + rand(-2, 2), [2.6, 1.9, .3], .26, .16, 0, 3);
      g.audio.play('chicken'); return .46;
    }
    if (w === 'ball') {
      const r = .62 * this.size; this.balls.push({ id: BID++, x, z, vx: sx * 15.5, vz: sz * 15.5, r, roll: 0, hits: 0, b: m.bounce * 3, t: 0, h, nest: 0, ph: rand(TAU) });
      fx.explode(x, .8, z, .7, 0xffb800, { smoke: false, light: false }); fx.addShake(.05); h.sq = -.3; g.audio.play('launch'); return 3.1;
    }
    this.pl.push({ st: 0, x, y: 1, z, x0: x, z0: z, y0: 1, T, tx: T.x, tz: T.z, t: 0, life: .5, r: 2.7 + (m.plunger - 1) * .5, h, mini: 0, a }); g.audio.play('plop'); return 3.3;
  }
  hitNests(o, dmg, r) { for (let i = 0; i < 4; i++) { const n = ARENA.nests[i]; if (!(o.nest & (1 << i)) && (o.x - n.x) ** 2 + (o.z - n.z) ** 2 < (r + 1.5) ** 2) { o.nest |= 1 << i; this.g.hitNest(i, dmg, o.h?.user); return true; } } return false; }

  update(dt) {
    const g = this.g, H = g.horde, fx = g.fx, m = this.m, S = this.size, ev = g.events, on = g.state === 'play';
    /* 尖叫鸡 */
    for (const c of this.ch) {
      c.t += dt; c.x += c.dx * c.v * dt; c.z += c.dz * c.v * dt; if (c.t > .85 || Math.abs(c.x) > 17) { c.dead = 1; continue; }
      if (ev.tryHit(c.x, c.z, .5, c.d, c.dx, c.dz)) { c.dead = 1; continue; }
      const q = H.query(c.x, c.z, .42 * S); let z = null; for (const o of q) if (o.st !== ST.LEAP && o.st !== ST.BITE && !o.doom && o.y < 2.6) { z = o; break; } if (!z) continue; c.dead = 1;
      H.hit(z, c.d * (1 + (S - 1) * .35), { kx: c.dx * 3.4 * S, kz: c.dz * 3.4 * S, by: c.h, type: 'chicken' }); for (let i = 0; i < 4; i++) fx.spark(c.x, 1.1, c.z, rand(-6, 6), rand(1, 6), rand(-6, 6), [2.4, 1.8, .2], .2, .3, 8, 2);
      if (m.lightning && Math.random() < .3 + m.lightning * .15) { // 连锁闪电
        let p = z, seen = [z.id]; const hops = 2 + m.lightning * 2;
        for (let k = 0; k < hops; k++) { const l = H.query(p.x, p.z, 3.1).filter((o) => !seen.includes(o.id) && !o.doom); if (!l.length) break; const o = pick(l); fx.lightning(p.x, p.y + .9, p.z, o.x, o.y + .9, o.z); seen.push(o.id); H.hit(o, .85, { by: c.h, type: 'zap' }); p = o; }
        if (seen.length > 3) { g.words.pop('ZAP!', p.x, 3, p.z, .8, .9, fx.now); fx.light(p.x, 1.5, p.z, 0xffb800, 3, 6, .2); g.audio.play('zap'); }
      }
    }
    this.ch = this.ch.filter((c) => !c.dead);
    /* 保龄球 */
    for (const b of this.balls) {
      b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; b.roll += dt * 13.5 / b.r; const v = Math.hypot(b.vx, b.vz), dx = b.vx / v, dz = b.vz / v;
      if (Math.random() < .8) fx.spark(b.x - dx * b.r, .5, b.z - dz * b.r, rand(-1, 1), rand(.5, 2), rand(-1, 1), m.fire ? [2.6, .8, .1] : [2.4, 1.6, .3], .34, .5, 0, 2);
      if (m.fire && Math.random() < .5) fx.cube(b.x, .4, b.z, rand(-1, 1), rand(1, 3), rand(-1, 1), [1, .4, .08], 2.4, .5 * S, .45, -2, 2);
      if (ev.tryHit(b.x, b.z, b.r, 9, dx * 3, dz * 3) && !b.ev) b.ev = 1;
      for (const z of H.query(b.x, b.z, b.r).slice()) { if (z.tag === b.id || z.st === ST.LEAP || z.st === ST.BITE) continue; z.tag = b.id; const side = Math.sign((z.x - b.x) * dz - (z.z - b.z) * dx) || 1;
        if (H.hit(z, z.kind === 1 ? 7 * S : 6, { kx: dx * 8 + dz * side * rand(2, 6), kz: dz * 8 - dx * side * rand(2, 6), up: rand(9, 14), heavy: true, by: b.h, type: 'ball' })) { b.hits++; g.audio.play('pin'); if (m.fire) z.burn = 1; if (b.hits === 6) { g.words.pop('STRIKE!', b.x, 4, b.z, 1.05, .8, fx.now); fx.addShake(.18); g.audio.play('strike'); } } }
      if (this.hitNests(b, DMG.nestBall * (1 + (S - 1) * .4), b.r) && !m.bounce) b.dead = 1;
      const A = ARENA; let w = 0; if (b.x < A.minX + b.r && b.vx < 0) w = 1; else if (b.x > A.maxX - b.r && b.vx > 0) w = 1; else if (b.z < A.minZ && b.vz < 0) w = 2; else if (b.z > A.maxZ && b.vz > 0) w = 2;
      if (w) { if (b.b-- > 0) { if (w === 1) b.vx *= -1; else b.vz *= -1; b.nest = 0; b.t = 0; fx.ring(b.x, b.z, .3, 2.2 * S, 0xffb800, .35); fx.metal(b.x, .8, b.z, 10, 0xffb800); fx.addShake(.1); g.audio.play('ping'); b.id = BID++; } else { b.out = 1; } }
      if (Math.abs(b.x) > 18 || b.z < -33 || b.z > 25 || b.t > 4) b.dead = 1;
      if (Math.hypot(b.x, b.z) < 2.05 + b.r && b.t > .3) { b.dead = 0; const d = Math.hypot(b.x, b.z) || 1, nx = b.x / d, nz = b.z / d, dot = b.vx * nx + b.vz * nz; if (dot < 0) { b.vx -= 2 * dot * nx; b.vz -= 2 * dot * nz; } } // 撞到自家房车弹开
    }
    this.balls = this.balls.filter((b) => !b.dead);
    /* 披萨锯：公转 + 定期甩向母巢 */
    this.spin += dt * (2.5 + m.pizza * .35) * (g.phase === 2 ? 1.25 : 1); this.zs = [];
    if (m.pizza && on) {
      const n = 1 + m.pizza + m.orbit * 5, base = g.squad.lineR + 1.75 + (S - 1) * .3, s = .68 * (1 + (S - 1) * .4), rings = n > 6 ? (n > 10 ? 3 : 2) : 1; this.fireT -= dt;
      for (let i = 0; i < n; i++) { const k = i % rings, per = Math.ceil((n - k) / rings), a = (k % 2 ? -1 : 1) * this.spin * (1 - k * .13) + ((i / rings) | 0) / per * TAU, r = base + k * 1.5; const x = Math.sin(a) * r, z = Math.cos(a) * r * 1.06; this.zs.push([x, z, s]);
        for (const o of H.query(x, z, 1.05 * s)) if (o.pz <= 0 && !o.doom && o.st !== ST.LEAP && o.st !== ST.BITE) { o.pz = .24; H.hit(o, 1.7 + m.pizza * .5 + (m.fire ? .6 : 0), { kx: Math.sin(a) * 6, kz: Math.cos(a) * 6, up: 1, heavy: true, type: 'pizza' }); if (m.fire) o.burn = 1; if (Math.random() < .3) fx.metal(o.x, 1, o.z, 5, 0xffa51a); }
        ev.tryHit(x, z, 1, .4, Math.sin(a) * .5, Math.cos(a) * .5);
        const tx = Math.cos(a) * (k % 2 ? 1 : -1), tz = -Math.sin(a) * (k % 2 ? 1 : -1);
        if (Math.random() < 60 * dt) fx.spark(x + tx * s * .8, .7, z + tz * s * .8, tx * 5 + rand(-1, 1), rand(1, 4), tz * 5 + rand(-1, 1), [2.6, 1, .15], .24, .35, 6, 2);
        if (m.fire && Math.random() < 34 * dt) fx.cube(x, .5, z, tx * 1.5, rand(.6, 2.2), tz * 1.5, Math.random() < .5 ? [1, .7, .12] : [1, .22, .06], 2.6, rand(.45, .85), rand(.4, .65), -2, 2); }
      if ((this.boomT -= dt) <= 0) { this.boomT = 3.4 - m.pizza * .5; const n0 = pick(ARENA.nests); this.boom.push({ x: 0, z: 0, n: n0, t: 0, T: 2, s: s * 1.35, nest: 0, id: BID++, id2: BID++ }); g.audio.play('saw'); }
    }
    for (const p of this.boom) { const u = p.t / p.T, k = Math.sin(u * Math.PI) * 1.04, sd = Math.sin(u * TAU) * 3.2, L = Math.hypot(p.n.x, p.n.z); p.x = p.n.x * k + p.n.z / L * sd; p.z = p.n.z * k - p.n.x / L * sd; p.t += dt; const id = u < .5 ? p.id : p.id2; this.zs.push([p.x, p.z, p.s]);
      for (const o of H.query(p.x, p.z, 1.1 * p.s)) if (o.tag !== id && !o.doom && o.st !== ST.BITE) { o.tag = id; H.hit(o, 3.5, { kx: rand(-4, 4), kz: rand(-4, 4), up: 3, heavy: true, type: 'pizza' }); } this.hitNests(p, DMG.nestPizza, .9); fx.spark(p.x, .7, p.z, rand(-2, 2), 2, rand(-2, 2), [2.6, 1.1, .2], .3, .4, 2, 2); }
    this.boom = this.boom.filter((p) => p.t < p.T);
    /* 重低音：黑洞聚怪 → 音浪 → 冰冻 */
    if (m.speaker && on && (this.spkT -= dt) <= 0) { this.spkT = 60 / 128 * (m.speaker > 1 ? 5 : 7);
      if (m.blackhole) { let best = null, bn = 2; for (let i = 0; i < 7; i++) { const o = pick(H.list); if (!o || Math.hypot(o.x, o.z) > 14) continue; const n = H.query(o.x, o.z, 3.4).length; if (n > bn) { bn = n; best = o; } } if (best) { this.holes.push({ x: best.x, z: best.z, t: 0 }); fx.ring(best.x, best.z, 4.6, 3.4, 0xff8a00, 1.05, 2, 1.8); fx.light(best.x, 1, best.z, 0xff9a1a, 5, 9, 1.1); g.audio.play('hole'); } else this.pulse(); } else this.pulse(); }
    for (const h of this.holes) { h.t += dt; for (const z of H.query(h.x, h.z, 5.4)) { if (z.st === ST.BITE || z.st === ST.LEAP || z.doom) continue; const dx = h.x - z.x, dz = h.z - z.z, d = Math.hypot(dx, dz) || 1, k = (z.kind === 1 ? 3 : 8.5) * dt * Math.min(1, d); z.x += dx / d * k - dz / d * k * .5; z.z += dz / d * k + dx / d * k * .5; } if (Math.random() < .7) { const a = rand(TAU); fx.spark(h.x + Math.cos(a) * 4, .5, h.z + Math.sin(a) * 4, -Math.cos(a) * 9, 1, -Math.sin(a) * 9, [2.6, 1.3, .2], .28, .4, 0, 1); } if (h.t > .95) { h.dead = 1; this.pulse(h.x, h.z); this.pulse(); } }
    this.holes = this.holes.filter((h) => !h.dead);
    for (const p of this.pulses) { const r0 = p.r; p.r += 17 * dt; for (const z of H.query(p.x, p.z, p.r)) { const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz) || .1; if (d < r0 - .8 || z.tag === p.id || z.doom) continue; z.tag = p.id; const k = 1 - d / (p.R + 3), bite = z.st === ST.BITE || z.st === ST.LEAP; if (bite) z.st = ST.WALK;
        const icy = m.freeze && z.kind !== 1 && Math.random() < .8 && !bite; H.hit(z, 1.6 + m.speaker * .7, { kx: dx / d * (icy ? 2 : 11) * k, kz: dz / d * (icy ? 2 : 11) * k, up: icy ? 0 : 8.5 * k, heavy: true, type: 'bass' }); if (icy && z.alive) { z.ice = 1.5; z.pitch = z.roll = 0; fx.ice(z.x, z.y, z.z, 3); } } }
    this.pulses = this.pulses.filter((p) => p.r < p.R);
    /* 马桶搋子 */
    for (const p of this.pl) { p.t += dt;
      if (p.st === 0) { if (p.T && p.T.alive !== false && !p.mini) { p.tx = p.T.x; p.tz = p.T.z; } const u = Math.min(1, p.t / p.life); const ox = p.x, oz = p.z; p.x = p.x0 + (p.tx - p.x0) * u; p.z = p.z0 + (p.tz - p.z0) * u; p.y = p.y0 + ((p.mini ? .4 : 1.7) - p.y0) * u + Math.sin(u * Math.PI) * (p.mini ? 2.6 : 1.8); p.pt = -Math.cos(u * Math.PI) * -.8; if (u > 0) p.a = Math.atan2(p.x - ox, p.z - oz) || p.a;
        if (p.rocket) fx.cube(p.x, p.y, p.z, 0, 0, 0, [1, .55, .15], 2.4, .4, .35, -1, 2);
        if (u >= 1) { if (p.mini) this.pop(p); else { p.st = 1; p.t = 0; p.sq = 1; g.audio.play('stick'); if (p.T.flash !== undefined) p.T.flash = 1; } } }
      else { if (p.T && p.T.alive) { p.x = p.T.x + Math.sin(p.a) * -.6; p.z = p.T.z + Math.cos(p.a) * -.6; p.y = p.T.y + (p.T.kind === 1 ? 2.1 : 1); }
        for (const z of H.query(p.x, p.z, 4)) { if (z === p.T || z.kind === 1 || z.st === ST.BITE || z.st === ST.LEAP || z.doom) continue; const dx = p.x - z.x, dz = p.z - z.z, d = Math.hypot(dx, dz) || 1; if (d > .8) { z.x += dx / d * 8 * dt; z.z += dz / d * 8 * dt; } }
        if (p.t > .72) this.pop(p); }
      if (!p.mini && !p.dead) fx.seg(p.h.x + Math.sin(p.h.yaw) * 1.3, .8, p.h.z + Math.cos(p.h.yaw) * 1.3, p.x, p.y, p.z, .07, [1.6, .9, .2], .04);
    }
    this.pl = this.pl.filter((p) => !p.dead);
    /* 车尾火箭巢（房车进化 3 级后） */
    if (g.rv.stage >= 3 && on && (this.podT -= dt) <= 0) { this.podT = 3.6; for (let i = 0; i < 5; i++) { const T = pick(H.list); if (!T || Math.hypot(T.x, T.z) < 5.5) continue; this.pl.push({ st: 0, x: -2, y: 2.6, z: 0, x0: -2, z0: 0, y0: 2.2, tx: T.x, tz: T.z, t: -i * .07, life: .75, r: 1.7, mini: 1, rocket: 1, a: 0 }); } g.audio.play('launch'); }
  }
  pulse(x = 0, z = 0) { const g = this.g, R = x || z ? 5.5 : 9.6 + (this.size - 1) * 2; this.pulses.push({ id: BID++, x, z, r: .5, R }); const c = this.m.freeze ? 0xbfe8ff : 0xffb800; g.fx.ring(x, z, .5, R, c, R / 17 * 1.15, 0, 2); g.fx.ring(x, z, .3, R * .82, 0xff8a00, R / 17 * 1.3, 0, 1.6); g.fx.light(x, 2.5, z, c, 5, 12, .35); g.fx.addShake(.2); g.fx.punch += .25; g.rv.thump = 1; g.audio.play('bass'); }
  pop(p) {
    p.dead = 1; const g = this.g; g.fx.firework(p.x, p.y, p.z, p.r); g.fx.explode(p.x, .5, p.z, p.r * .62, p.mini ? pick([0xff8a00, 0xffb800, 0xffd873]) : 0xff8a00, { smoke: !p.mini, light: !p.mini }); g.horde.blast(p.x, p.z, p.r, p.mini ? 3 : 9, p.mini ? 9 : 13, { by: p.h, type: 'plunger' }); g.events.tryHit(p.x, p.z, p.r, 5, rand(-1, 1), rand(-1, 1)); this.hitNests({ x: p.x, z: p.z, nest: 0, h: p.h }, DMG.nestPlunger * (p.mini ? .3 : 1), p.r * .5); g.audio.play(p.mini ? 'crackle' : 'boom');
    if (!p.mini) { g.words.pop('BOOM!', p.x, 3.6, p.z, 1.1, .6, g.fx.now); g.fx.addShake(.26); const c = this.m.cluster; if (c) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = 3 + c * .8; this.pl.push({ st: 0, x: p.x, y: p.y, z: p.z, x0: p.x, y0: p.y, z0: p.z, tx: p.x + Math.sin(a) * d, tz: p.z + Math.cos(a) * d, t: 0, life: rand(.4, .55), r: 1.5, h: p.h, mini: 1, a }); } }
  }
  render(sh) {
    const S = this.size, t = this.g.fx.now; for (const b of [this.bC, this.bT, this.bB, this.bP, this.bZ]) b.begin();
    for (const c of this.ch) { this.bT.push(c.x - c.dx * 1.1, c.y, c.z - c.dz * 1.1, 1, c.a); this.bC.push(c.x, c.y - .2 + Math.sin(c.t * 9) * .12, c.z, .74 * (1 + (S - 1) * .6), c.a, Math.sin(c.t * 24) * .3, c.t * 11, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, Math.sin(c.t * 40) * .2); }
    for (const b of this.balls) { this.bB.push(b.x, b.r, b.z, b.r * 2, Math.atan2(b.vx, b.vz), b.roll, b.ph); sh.push(b.x, b.z, b.r * 1.25, 0); }
    for (const [x, z, s] of this.zs || []) { this.bZ.push(x, .62, z, s, t * 16, 0, 0); sh.push(x, z, 1.05 * s, .5); }
    for (const p of this.pl) if (p.t >= 0) this.bP.push(p.x, p.y, p.z, p.mini ? .55 : 1.05, p.a, p.st ? 0 : p.pt || 0, 0, 0, p.st && Math.sin(p.t * 40) > 0 ? .7 : 0, 0, 0, 0, 1, 1, 1, 0, 0, p.st ? Math.sin(p.t * 26) * .3 : 0);
    for (const b of [this.bC, this.bT, this.bB, this.bP, this.bZ]) b.end();
  }
}
