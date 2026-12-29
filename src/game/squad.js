import { SQUAD, ARENA } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { rand, TAU, angDiff, clamp } from '../util.js';

const PATTERN = ['chicken', 'ball', 'chicken', 'plunger', 'chicken', 'ball', 'chicken', 'chicken', 'plunger', 'chicken'];
export class Squad {
  constructor(game, scene) {
    this.g = game; this.list = []; this.lineR = SQUAD.r1;
    const add = (b) => { scene.add(b.mesh); return b; };
    this.bH = [0, 1, 2, 3].map((k) => add(new Batch(M.human(k).build(), SQUAD.max, 2)));
    this.bG = { chicken: add(new Batch(M.gunChicken().build(), SQUAD.max, 2)), ball: add(new Batch(M.gunBowling().build(), SQUAD.max, 2)), plunger: add(new Batch(M.gunPlunger().build(), SQUAD.max, 2)) };
    this.bF = add(new Batch(M.frog().build(), SQUAD.max, 1));
    this.batches = [...this.bH, ...Object.values(this.bG), this.bF];
  }
  reset() { this.list = []; this.layout(); }
  weaponOf(h) { const w = PATTERN[h.idx % 10]; return w === 'plunger' && !this.g.modsH.plunger ? 'chicken' : w; }
  join(user) {
    if (this.list.length >= SQUAD.max) { // 满员：最早加入者光荣轮换
      const o = this.list.shift(); this.g.fx.pillar(o.x, o.z, 0x1e90ff, .8, 10); this.g.onBench(o.user);
    }
    const h = { user, x: 0, z: 0, y: 14, vy: -6, a: rand(TAU), r: SQUAD.r1, yaw: 0, cd: rand(.3, 1.2), recoil: 0, frog: 0, stun: 0, cheer: user.boost ? 4 : 0, look: user.look % 4, ph: rand(TAU), sq: 0, born: this.g.fx.now, idx: 0, say: 0, flash: 0 };
    user.boost = 0; user.born = h.born; this.list.push(h); this.layout(); h.a = h.ta; h.r = h.tr; h.x = Math.sin(h.a) * h.r; h.z = Math.cos(h.a) * h.r; h.yaw = h.a;
    this.g.fx.pillar(h.x, h.z, 0x1e90ff, .8); this.g.audio.play('join'); return h;
  }
  layout() {
    const n = this.list.length, i1 = Math.min(n, n <= SQUAD.inner ? n : Math.round(n * SQUAD.inner / SQUAD.max * 1.02)); this.lineR = n > SQUAD.inner ? SQUAD.r2 : SQUAD.r1; if (this.g.env) this.g.env.ringT = this.lineR + .85;
    this.list.forEach((h, i) => { h.idx = i; const inner = i < i1, m = inner ? i1 : n - i1, k = inner ? i : i - i1; h.ta = (k + (inner ? 0 : .5)) / m * TAU + .3; h.tr = inner ? SQUAD.r1 : SQUAD.r2; });
  }
  update(dt) {
    const g = this.g, n = this.list.length, crowd = Math.max(.62, Math.sqrt(n / 11)), boost = (g.phase === 2 ? .75 : 1) * (g.fever > 0 ? .5 : 1); // 人越多越强，但边际递减
    for (const h of this.list) {
      h.a += angDiff(h.a, h.ta) * Math.min(1, dt * 5); h.r += (h.tr - h.r) * Math.min(1, dt * 5); h.x = Math.sin(h.a) * h.r; h.z = Math.cos(h.a) * h.r;
      if (h.y > 0 || h.vy > 0) { h.vy -= 34 * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; if (h.vy < -6) { h.sq = -.45; g.fx.ring(h.x, h.z, .2, 1.6, 0x1e90ff, .3); } h.vy = 0; } }
      h.recoil *= Math.exp(-13 * dt); h.mz = Math.max(0, (h.mz || 0) - dt); h.sq *= Math.exp(-8 * dt); h.ph += dt * 8; h.flash = Math.max(0, h.flash - dt * 9); h.cheer = Math.max(0, h.cheer - dt); h.stun = Math.max(0, h.stun - dt); h.say = Math.max(0, h.say - dt);
      if (h.frog > 0) { h.frog -= dt; h.yaw += dt * 9; if (h.y <= 0) h.vy = 7; if (h.frog <= 0) { h.sq = .5; g.fx.ring(h.x, h.z, .2, 1.6, 0x1e90ff, .3); } continue; }
      if (g.state !== 'play' || h.stun > 0) { if (g.state !== 'play') h.yaw += angDiff(h.yaw, h.a + Math.sin(h.ph * .5) * .5) * dt * 6; continue; }
      h.cd -= dt; const w = this.weaponOf(h), T = g.weapons.target(h, w); let want = h.a;
      if (T) want = Math.atan2(T.x - h.x, T.z - h.z); want = h.a + clamp(angDiff(h.a, want), -.6, .6); // 不向自家房车开火
      h.yaw += angDiff(h.yaw, want) * Math.min(1, dt * 14);
      if (h.cd <= 0 && T && h.y <= 0) { h.cd = g.weapons.fire(h, w, T) * crowd * boost * (h.cheer > 0 ? .5 : 1) * rand(.88, 1.14); h.recoil = 1; }
    }
  }
  render(sh) {
    for (const b of this.batches) b.begin(); const g = this.g, party = g.state === 'lobby' || (g.state === 'results' && g.winner === 'human');
    for (const h of this.list) {
      const s = SQUAD.scale * (h.cheer > 0 ? 1.12 : 1) , y = h.y + (party ? Math.abs(Math.sin(h.ph * .8)) * .55 : 0), sq = h.sq + (h.cheer > 0 ? Math.sin(h.ph * 3) * .05 : 0); sh.push(h.x, h.z, .72, y, 1);
      if (h.frog > 0) { this.bF.push(h.x, y, h.z, .82, h.yaw, 0, 0, h.ph, 0, 0, 0, 0, 1, 1, 1, 1, 0, Math.sin(h.ph * 2) * .2); continue; }
      const c = h.user.rgb, st = h.stun > 0 ? Math.sin(h.ph * 4) * .35 : 0, j = h.recoil > .15 ? h.recoil * .09 : 0, a = [h.x - Math.sin(h.yaw) * h.recoil * .16 + (Math.random() - .5) * j, y, h.z - Math.cos(h.yaw) * h.recoil * .16 + (Math.random() - .5) * j, s, h.yaw, 0, st, h.ph, h.flash, 0, 0, 0, c[0], c[1], c[2], 0, h.recoil, sq, party ? 1 : 0];
      this.bH[h.look].push(...a); this.bG[this.weaponOf(h)].push(...a);
    }
    for (const b of this.batches) b.end();
  }
}
