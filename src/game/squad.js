import { SQUAD, TACTIC as TC } from '../config.js';
import { Batch } from '../render/batch.js';
import * as M from '../voxel/models.js';
import { U } from '../render/shared.js';
import { rand, TAU, angDiff, clamp } from '../util.js';
import { draw } from './roguelike.js';
import { ST } from './horde.js';

const PATTERN = ['chicken', 'ball', 'chicken', 'plunger', 'chicken', 'ball', 'chicken', 'chicken', 'plunger', 'chicken'];
const NS = 12, sec = (a) => ((Math.round(a / TAU * NS) % NS) + NS) % NS; // 防线分 12 个扇区统计压力
const step = (v, to, d) => v + clamp(to - v, -d, d);

/** 人类小队：枪手（呼吸走 A + 换防）· 近战莽夫（外沿巡逻 + 旋风斩）· 敢死队（出圈抢箱） */
export class Squad {
  constructor(game, scene) {
    this.g = game; this.list = []; this.lineR = SQUAD.r1; this.near = new Float32Array(NS); this.heat = new Float32Array(NS); this.t1 = new Float32Array(NS); this.t2 = new Float32Array(NS);
    const add = (b) => { scene.add(b.mesh); return b; }, gun = (v) => add(new Batch(v.build(), SQUAD.max, 2));
    this.bH = [0, 1, 2, 3].map((k) => add(new Batch(M.human(k).build(), SQUAD.max, 2)));
    this.bG = { chicken: gun(M.gunChicken()), ball: gun(M.gunBowling()), plunger: gun(M.gunPlunger()), saw: gun(M.gunSaw()), bat: gun(M.gunBat()) };
    this.bF = add(new Batch(M.frog().build(), SQUAD.max, 1)); this.bL = { gold: add(new Batch(M.lootChest().build(), 4)), tnt: add(new Batch(M.lootTnt().build(), 4)) };
    this.batches = [...this.bH, ...Object.values(this.bG), this.bF, ...Object.values(this.bL)]; this.reset();
  }
  reset() { this.list = []; this.loot = []; this.lootT = 6; this.gold = 0; this.joined = 0; this.tac = 0; this.frame = 0; this.near.fill(0); this.heat.fill(0); this.layout(); }
  weaponOf(h) { if (h.melee) return h.melee; const w = PATTERN[h.wi % 10]; return w === 'plunger' && !this.g.modsH.plunger ? 'chicken' : w; }
  join(user) {
    if (this.list.length >= SQUAD.max) { // 满员：最早加入者光荣轮换
      const o = this.list.shift(); this.quit(o); this.g.fx.pillar(o.x, o.z, 0x1e90ff, .8, 10); this.g.onBench(o.user);
    }
    const nm = this.list.filter((h) => h.melee).length, melee = nm < Math.min(TC.maxMelee, Math.floor((this.list.length + 3) / 4)) ? (nm % 2 ? 'bat' : 'saw') : null;
    const h = { user, melee, wi: this.joined++, x: 0, z: 0, y: 14, vy: -6, a: 0, ta: this.gap(), r: SQUAD.r1, yaw: 0, cd: rand(.3, 1.2), recoil: 0, frog: 0, stun: 0, cheer: user.boost ? 4 : 0, look: user.look % 4, ph: rand(TAU), sq: 0, born: this.g.fx.now, idx: 0, say: 0, flash: 0,
      sl: 0, kick: 0, mag: 7, rl: 0, mv: 0, run: 0, job: null, dash: 0, flip: 0, dir: Math.random() < .5 ? 1 : -1, hop: -1, pitch: 0 };
    user.boost = 0; user.born = h.born; this.list.push(h); this.layout(); h.a = h.ta; h.r = h.tr; h.x = Math.sin(h.a) * h.r; h.z = Math.cos(h.a) * h.r; h.yaw = h.a;
    this.g.fx.pillar(h.x, h.z, 0x1e90ff, .8); this.g.audio.play('join'); return h;
  }
  /** 新人落在当前最大的空档里 */
  gap() { const l = this.list.map((h) => ((h.ta % TAU) + TAU) % TAU).sort((a, b) => a - b); if (!l.length) return rand(TAU); let b = 0, bw = -1; l.forEach((a, i) => { const w = (i + 1 < l.length ? l[i + 1] : l[0] + TAU) - a; if (w > bw) { bw = w; b = a + w / 2; } }); return b; }
  layout() {
    const n = this.list.length, i1 = Math.min(n, n <= SQUAD.inner ? n : Math.round(n * SQUAD.inner / SQUAD.max * 1.02)); this.lineR = n > SQUAD.inner ? SQUAD.r2 : SQUAD.r1; if (this.g.env) this.g.env.ringT = this.lineR + .85;
    this.list.forEach((h, i) => { h.idx = i; h.tr = i < i1 ? SQUAD.r1 : SQUAD.r2; });
  }
  hopAll(v = 8) { for (const h of this.list) if (!h.job && h.frog <= 0) h.hop = rand(.28); this.hopV = v; }

  /* ── 战场感知：每个扇区的贴脸压力 near 与整路热度 heat ── */
  sense() {
    const N = this.t1.fill(0), H = this.t2.fill(0), L = this.lineR;
    for (const z of this.g.horde.list) { if (!z.alive || z.doom || z.st === ST.BITE || z.st === ST.LEAP) continue; const d = Math.hypot(z.x, z.z), s = sec(Math.atan2(z.x, z.z)), w = z.kind === 1 ? 6 : 1; if (d < L + TC.nearBand) N[s] += w * (1 - (d - L) / TC.nearBand); if (d < 16) H[s] += w * (1.3 - d / 16); }
    for (let i = 0; i < NS; i++) { this.near[i] += (N[i] - this.near[i]) * .3; this.heat[i] += (H[i] - this.heat[i]) * .15; }
  }
  /** 缺口滑步：把最闲一侧的 3~4 人调去最凶的一路 */
  shift() {
    const G = this.list.filter((h) => !h.melee && !h.job), occ = new Array(NS).fill(0); for (const h of G) occ[sec(h.ta)]++; if (G.length < 5) return;
    let hot = 0, hv = -1; for (let i = 0; i < NS; i++) { const l = (i + NS - 1) % NS, r = (i + 1) % NS, v = (this.heat[i] + .5 * (this.heat[l] + this.heat[r])) / (1.2 + occ[i] + .5 * (occ[l] + occ[r])); if (v > hv) { hv = v; hot = i; } }
    if (this.heat[hot] < 2.5) return; const A = hot / NS * TAU, run = G.filter((h) => h.run).length;
    const c = G.filter((h) => { const s = sec(h.ta); return !h.run && h.frog <= 0 && this.g.fx.now > (h.hold || 0) && Math.abs(angDiff(h.ta, A)) > .75 && this.heat[s] < this.heat[hot] * .5 && occ[s] + occ[(s + 1) % NS] + occ[(s + NS - 1) % NS] > 1; }).sort((a, b) => this.heat[sec(a.ta)] - this.heat[sec(b.ta)]);
    let n = 0; for (const h of c) { if (run + n >= 4) break; const s = sec(h.ta); if (occ[s] + occ[(s + 1) % NS] + occ[(s + NS - 1) % NS] < 2) continue; occ[s]--; h.ta = h.a + angDiff(h.a, A + rand(-.38, .38)); h.run = 1; h.hold = this.g.fx.now + 4; n++; }
  }

  /* ── 空投箱 ── */
  drop(z) {
    if (this.g.state !== 'play' || this.lootT > (z.kind === 1 ? 0 : -9) || this.loot.length > 1) return; this.lootT = TC.lootGap; const R = this.lineR + .85 + rand(...TC.lootDist), k = this.nearest(z.x, z.z); if (!k) { this.lootT = 1; return; }
    const a = Math.atan2(z.x, z.z), l = { k: Math.random() < .38 ? 'tnt' : 'gold', x: Math.sin(a) * R, z: Math.cos(a) * R, y: 3, vy: 9, t: 0, by: [], st: 0, held: null }; this.loot.push(l); this.g.fx.pillar(l.x, l.z, 0xffb800, 1, 14); this.g.audio.play('loot');
  }
  nearest(x, z) { let b = null, bd = 1e9; for (const h of this.list) { if (h.job || h.melee || h.frog > 0 || h.stun > 0 || h.y > 0) continue; const d = (h.x - x) ** 2 + (h.z - z) ** 2; if (d < bd) { bd = d; b = h; } } return b; }
  quit(h) { const j = h.job; if (!j) return; h.job = null; if (j.l.held === h) { j.l.held = null; j.l.x = h.x; j.l.z = h.z; j.l.y = 1.6; } j.l.by = j.l.by.filter((o) => o !== h); h.a = Math.atan2(h.x, h.z); h.r = Math.hypot(h.x, h.z); h.ta = h.a; }
  updateLoot(dt) {
    const g = this.g, fx = g.fx; this.lootT -= dt;
    for (const l of this.loot) {
      l.t += dt; if (l.held) continue; if (l.y > 0 || l.vy > 0) { l.vy -= 25 * dt; l.y = Math.max(0, l.y + l.vy * dt); if (l.y === 0) { l.vy = l.vy < -5 ? -l.vy * .4 : 0; fx.ring(l.x, l.z, .2, 2, 0xffb800, .35); } }
      if (Math.random() < dt * 14) fx.spark(l.x + rand(-.5, .5), .6, l.z + rand(-.5, .5), 0, rand(2, 5), 0, [2.8, 1.8, .3], .2, .6, 0, 1); if (l.t % .55 < dt) { fx.ring(l.x, l.z, .3, 2.1, 0xffb800, .5); fx.seg(l.x, .3, l.z, l.x, 7, l.z, .3, [1.1, .7, .1], .5); }
      if (l.t > .55 && !l.by.length) { const n = Math.random() < .45 ? 2 : 1; for (let i = 0; i < n; i++) { const h = this.nearest(l.x, l.z); if (h) { h.job = { l, st: 0, t: 0, i }; h.run = 0; l.by.push(h); g.audio.play('alert'); } } }
      if (l.t > 14 && !l.by.length) l.dead = 1;
    }
    this.loot = this.loot.filter((l) => !l.dead);
  }
  /** 敢死队：! → 冲出蓝圈 → 抱箱 → 飞扑回圈 */
  runJob(h, dt) {
    const j = h.job, l = j.l, g = this.g, fx = g.fx; j.t += dt; h.pitch += ((j.st ? .3 : 0) - h.pitch) * Math.min(1, dt * 10);
    if (j.st === 0) { h.yaw += angDiff(h.yaw, Math.atan2(l.x - h.x, l.z - h.z)) * Math.min(1, dt * 12); if (j.t > .5 + j.i * .15) { j.st = 1; h.sq = -.3; } return; }
    if (l.dead) { j.st = 2; }
    if (j.st === 1 && l.held && l.held !== h) { const d = Math.hypot(l.held.x - h.x, l.held.z - h.z); if (d < 1.4) j.st = 2; }
    const R = Math.hypot(h.x, h.z) || 1, home = this.lineR - .5, back = j.st === 2, tx = back ? h.x / R * home : l.x + (j.i ? 1 : 0), tz = back ? h.z / R * home : l.z, dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz) || .01, v = Math.min(d / dt, j.t < j.grab ? 0 : back ? 5.4 : 6.4);
    h.x += dx / d * v * dt; h.z += dz / d * v * dt; h.yaw += angDiff(h.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 16);
    if (Math.random() < dt * 22) this.dust(h, 1);
    for (const z of g.horde.query(h.x, h.z, .75)) if (z.st === ST.WALK && z.kind !== 1) { const ex = z.x - h.x, ez = z.z - h.z, e = Math.hypot(ex, ez) || 1; g.horde.knock(z, ex / e * 6, ez / e * 6, 5); }
    if (j.st === 1 && !l.held && Math.hypot(l.x - h.x, l.z - h.z) < .7) { j.st = 2; l.held = h; h.sq = -.35; j.grab = j.t + .28; g.audio.play('grab'); fx.firework(l.x, .6, l.z, 1.6); }
    if (back && R < this.lineR + 1.5 && !j.flip) { j.flip = 1; h.vy = 7.5; h.y = .01; h.flip = .42; }
    if (back && d < .25) { h.job = null; h.a = Math.atan2(h.x, h.z); h.r = R; h.ta = h.a; h.pitch = 0; l.by = l.by.filter((o) => o !== h); if (l.held === h) this.reward(h, l); }
    else if (j.t > 8) { if (l.held === h) this.reward(h, l); this.quit(h); }
  }
  reward(h, l) {
    const g = this.g, fx = g.fx; l.dead = 1; l.held = null; h.user.score += 30; h.user.pop = fx.now; h.cheer = 3; h.say = 2; fx.ring(h.x, h.z, .3, 4, 0xffb800, .5, 0, 2); g.audio.play('jackpot');
    if (l.k === 'gold') { this.gold++; const n = (this.gold - 1) % 3 + 1; h.text = n === 3 ? 'UP!' : `${n}/3`; for (const o of this.list) o.cheer = Math.max(o.cheer, 2.5); this.hopAll(6); if (n === 3) { const k = draw('human', g.modsH, 1)[0]; if (k) g.apply('human', k); } } // 每抢回 3 个金箱兑换一次永久进化
    else { h.text = '💣'; const i = this.heat.indexOf(Math.max(...this.heat)), a = i / NS * TAU, R = this.lineR + 4; g.weapons.pl.push({ st: 0, x: h.x, y: 2, z: h.z, x0: h.x, y0: 2, z0: h.z, tx: Math.sin(a) * R, tz: Math.cos(a) * R, t: 0, life: .6, r: 1.2, h, mini: 1, tnt: 1, a }); }
  }

  dust(h, n = 2) { for (let i = 0; i < n; i++) { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); this.g.fx.cube(h.x - s * .45 + rand(-.25, .25), .12, h.z - c * .45 + rand(-.25, .25), -s * rand(1, 3) + rand(-.6, .6), rand(.8, 2.2), -c * rand(1, 3) + rand(-.6, .6), [.85, .9, 1], .25, rand(.13, .24), rand(.25, .45), 2); } }

  /** 近战莽夫：外沿巡逻 → 旋风冲刺 → 后空翻回防 */
  melee(h, dt) {
    const g = this.g, H = g.horde, fx = g.fx, R0 = this.lineR + 1.05; h.cd -= dt;
    if (h.dash > 0) { h.dash -= dt; h.r += TC.dashSpeed * dt; h.yaw += dt * 30; const sx = Math.sin(h.a), sz = Math.cos(h.a);
      for (const z of H.query(h.x, h.z, 1.35).slice()) if (z.tag !== h.did && !z.doom && z.st !== ST.BITE && z.st !== ST.LEAP) { z.tag = h.did; const ex = z.x - h.x, ez = z.z - h.z, e = Math.hypot(ex, ez) || 1; H.hit(z, z.kind === 1 ? 5 : 4, { kx: sx * 8 + ex / e * 5, kz: sz * 8 + ez / e * 5, up: rand(7, 12), heavy: true, by: h, type: 'melee' }); fx.metal(z.x, 1, z.z, 3); }
      g.events.tryHit(h.x, h.z, 1.3, 1.5, sx, sz); if (h.dash <= 0) { h.flip = .5; h.vy = 8.5; h.y = .01; h.r0 = h.r; fx.ring(h.x, h.z, .3, 2.6, 0xffb800, .3, 0, 2); } return; }
    if (h.flip > 0) { h.r = R0 + (h.r0 - R0) * clamp(h.flip / .5); h.yaw = h.a; return; }
    let i = sec(h.a), hot = this.heat.indexOf(Math.max(...this.heat)); if (Math.random() < dt * .8) h.dir = Math.random() < .65 ? Math.sign(angDiff(h.a, hot / NS * TAU)) || 1 : -h.dir;
    for (const o of this.list) if (o !== h && o.melee && Math.abs(angDiff(h.a, o.a)) < .35) h.dir = -Math.sign(angDiff(h.a, o.a)) || 1;
    h.a += h.dir * dt * 2.5 / h.r; h.ta = h.a; h.r = step(h.r, R0, dt * 4); h.yaw += angDiff(h.yaw, h.a + h.dir * .9) * Math.min(1, dt * 9);
    if (h.cd <= 0 && h.y <= 0) { const sx = Math.sin(h.a), sz = Math.cos(h.a), q = H.query(h.x + sx * 1.8, h.z + sz * 1.8, 1.5); if (q.length > 1 || q[0]?.kind === 1) { h.dash = TC.dashTime; h.did = -1e6 - (this.dc = (this.dc || 0) + 1); h.cd = rand(...TC.dashGap) * (g.fever > 0 ? .5 : 1); g.audio.play('whoosh'); this.dust(h, 4); fx.addShake(.05); } }
  }

  update(dt) {
    const g = this.g, n = this.list.length, play = g.state === 'play', crowd = Math.max(.62, Math.sqrt(n / 11)), boost = (g.phase === 2 ? .75 : 1) * (g.fever > 0 ? .5 : 1); // 人越多越强，但边际递减
    if (play) { if (this.frame++ % 4 === 0) this.sense(); if ((this.tac -= dt) <= 0) { this.tac = TC.shiftEvery; this.shift(); } this.updateLoot(dt); } else if (this.loot.length) { for (const h of this.list) this.quit(h); this.loot = []; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = this.list[i], b = this.list[j]; if (a.melee || b.melee || a.job || b.job || Math.abs(a.r - b.r) > .8) continue; const d = angDiff(a.ta, b.ta), w = 1.02 / a.r - Math.abs(d); if (w > 0) { const s = (d < 0 ? -1 : 1) * w * dt * 2; a.ta -= s; b.ta += s; } } // 站位互相让开
    for (const h of this.list) {
      const px = h.x, pz = h.z;
      if (h.y > 0 || h.vy > 0) { h.vy -= 34 * dt; h.y += h.vy * dt; if (h.y <= 0) { h.y = 0; if (h.vy < -6) { h.sq = -.45; g.fx.ring(h.x, h.z, .2, 1.6, 0x1e90ff, .3); } h.vy = 0; } }
      if (h.hop >= 0 && (h.hop -= dt) < 0 && h.y <= 0) { h.vy = this.hopV; h.y = .01; }
      h.recoil *= Math.exp(-13 * dt); h.mz = Math.max(0, (h.mz || 0) - dt); h.sq *= Math.exp(-8 * dt); h.flash = Math.max(0, h.flash - dt * 9); h.cheer = Math.max(0, h.cheer - dt); h.stun = Math.max(0, h.stun - dt); h.say = Math.max(0, h.say - dt); h.flip = Math.max(0, h.flip - dt); h.rl = Math.max(0, h.rl - dt);
      if (h.rl > 0) h.kick = Math.max(0, h.kick - dt * TC.slide / .34); else if (h.cd < -.25) h.kick *= Math.exp(-6 * dt); h.sl += (h.kick - h.sl) * Math.min(1, dt * 24); // 开火犁地后滑，装填时小跑归位
      if (h.frog > 0) { this.quit(h); h.ph += dt * 8; h.frog -= dt; h.yaw += dt * 9; if (h.y <= 0) h.vy = 7; if (h.frog <= 0) { h.sq = .5; g.fx.ring(h.x, h.z, .2, 1.6, 0x1e90ff, .3); } continue; }
      if (h.job) { h.sl = h.kick = 0; this.runJob(h, dt); if (h.job) { h.mv += (Math.hypot(h.x - px, h.z - pz) / Math.max(dt, .001) - h.mv) * Math.min(1, dt * 14); h.ph += dt * (8 + h.mv * 2.6); continue; } }
      h.pitch *= Math.exp(-10 * dt); let T = null; const free = play && h.stun <= 0;
      if (h.melee && free) this.melee(h, dt);
      else {
        const da = angDiff(h.a, h.ta); h.a += clamp(da, -dt * (h.run ? TC.jog : 1.6) / h.r, dt * (h.run ? TC.jog : 1.6) / h.r); if (h.run && Math.abs(da) < .12) h.run = 0;
        // 呼吸阵线：没怪就压到蓝圈边缘，贴脸就边打边退
        let want = h.tr; if (play && !h.melee) { const s = sec(h.a), P = this.near[s] * .6 + (this.near[(s + 1) % NS] + this.near[(s + NS - 1) % NS]) * .2, k = clamp((P - TC.calm) / (TC.press - TC.calm)); want = this.lineR + TC.push * (h.tr < this.lineR ? .35 : 1) + (Math.max(TC.minR, h.tr - TC.pull) - this.lineR - TC.push * (h.tr < this.lineR ? .35 : 1)) * k + Math.sin(g.fx.now * 1.1 + h.wi * 2.4) * .16; }
        h.r = step(h.r, want, dt * (want < h.r ? 2.9 : 2.2));
      }
      h.x = Math.sin(h.a) * h.r - Math.sin(h.yaw) * h.sl; h.z = Math.cos(h.a) * h.r - Math.cos(h.yaw) * h.sl;
      h.mv += (Math.hypot(h.x - px, h.z - pz) / Math.max(dt, .001) - h.mv) * Math.min(1, dt * 12); h.ph += dt * (8 + Math.min(9, h.mv) * 2.6);
      if (!free) { if (!play) h.yaw += angDiff(h.yaw, h.a + Math.sin(h.ph * .5) * .5) * dt * 6; continue; }
      if (h.melee) continue; h.cd -= dt;
      if (h.run) { h.yaw += angDiff(h.yaw, h.a + Math.sign(angDiff(h.a, h.ta)) * 1.35) * Math.min(1, dt * 12); if (Math.random() < dt * 9) this.dust(h, 1); continue; }
      const w = this.weaponOf(h); if (h.cd <= .05 || !h.T || h.T.alive === false) h.T = g.weapons.target(h, w); T = h.T; let want = h.a;
      if (T) want = Math.atan2(T.x - h.x, T.z - h.z); want = h.a + clamp(angDiff(h.a, want), -.6, .6); // 不向自家房车开火
      h.yaw += angDiff(h.yaw, want) * Math.min(1, dt * 14);
      if (h.cd <= 0 && T && h.y <= 0) {
        const cd = g.weapons.fire(h, w, T) * crowd * boost * (h.cheer > 0 ? .5 : 1) * rand(.88, 1.14); h.recoil = 1; h.cd = cd;
        if (w === 'chicken' && g.fever <= 0) { if (h.mag === 7) this.dust(h, 3); h.kick = Math.min(TC.slide, h.kick + TC.slide / 5); if (--h.mag <= 0) { h.mag = 7; h.cd = h.rl = TC.reload * rand(.9, 1.15); } } // 7 连射 → 0.4 秒装填
        else { h.mag = 7; h.kick = w === 'chicken' ? TC.slide : TC.slide * 1.7; h.rl = Math.min(cd, .5); this.dust(h, w === 'chicken' ? 1 : 4); }
      }
    }
  }
  render(sh) {
    for (const b of this.batches) b.begin(); const g = this.g, party = g.state === 'lobby' || (g.state === 'results' && g.winner === 'human'), bt = U.uBeat.value % 1, bob = Math.sin(bt * Math.PI), sway = Math.cos(bt * TAU) * -.055; // 全员与音响同拍颠步
    for (const h of this.list) {
      const s = SQUAD.scale * (h.cheer > 0 ? 1.12 : 1), trot = h.rl > 0 || h.run || h.job?.st ? Math.abs(Math.sin(h.ph)) * .16 : 0, y = h.y + trot + bob * (party ? .5 : .1), sq = h.sq + sway * (party ? 1.8 : 1) + (h.cheer > 0 ? Math.sin(h.ph * 3) * .05 : 0); sh.push(h.x, h.z, .62, y);
      if (h.frog > 0) { this.bF.push(h.x, y, h.z, .82, h.yaw, 0, 0, h.ph, 0, 0, 0, 0, 1, 1, 1, 1, 0, Math.sin(h.ph * 2) * .2); continue; }
      const c = h.user.rgb, st = h.stun > 0 ? Math.sin(h.ph * 4) * .35 : 0, j = h.recoil > .15 ? h.recoil * .09 : 0, k = h.kick / TC.slide, pitch = h.flip > 0 ? (h.melee ? -1 : 1) * (1 - h.flip / (h.melee ? .5 : .42)) * TAU : h.pitch + (h.rl > 0 ? .16 : -.13 * Math.min(1.4, k)), amp = clamp((h.mv - .5) / 3);
      const a = [h.x + (Math.random() - .5) * j, y, h.z + (Math.random() - .5) * j, s, h.yaw, pitch, st, h.ph, h.flash, 0, 0, 0, c[0], c[1], c[2], amp, Math.max(h.recoil, h.rl > 0 ? 0 : Math.min(.45, k * .4)), sq, party ? 1 : .8];
      this.bH[h.look].push(...a); if (!(h.job && h.job.l.held === h)) this.bG[this.weaponOf(h)].push(...a);
    }
    for (const l of this.loot) { const h = l.held, t = g.fx.now, x = h ? h.x : l.x, z = h ? h.z : l.z, y = h ? h.y + 1.45 : l.y + .12 + Math.sin(t * 4) * .1; this.bL[l.k].push(x, y, z, h ? 1 : 1.4, h ? h.yaw : t * 1.6, 0, 0, 0, Math.sin(t * 12) > .85 ? .4 : 0); sh.push(x, z, .9, y); }
    for (const b of this.batches) b.end();
  }
}
