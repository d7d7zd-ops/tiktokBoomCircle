import { MATCH, FEVER, ARENA, DMG, BPM } from '../config.js';
import { U, rgb } from '../render/shared.js';
import { Horde } from './horde.js';
import { Squad } from './squad.js';
import { Weapons } from './weapons.js';
import { Events } from './events.js';
import { RV } from './rv.js';
import { draw, newMods, HUMAN_CARDS, ZOMBIE_CARDS } from './roguelike.js';
import { rand, TAU, clamp, pick, hash } from '../util.js';

// 个人配色只在本阵营色盘内变化
const PALETTE = { human: [0x1e90ff, 0x1878e0, 0x3aa4ff, 0x1668c8], zombie: [0x3b2854, 0x5a2a9a, 0x2e2c38, 0x7a2fc4], none: [0x5a607a] };
const DEAL = { h: 1, z: 2.9 }; // 两阵营基础输出的平衡系数（用批量模拟对局校准）

export class Game {
  constructor({ scene, fx, words, env, audio, ui, stage }) {
    Object.assign(this, { scene, fx, words, env, audio, ui, stage }); this.maxHp = MATCH.hp; this.deal = DEAL; this.users = new Map(); this.timeScale = 1; this.matchNo = 0;
    this.rv = new RV(this, scene); this.squad = new Squad(this, scene); this.horde = new Horde(this, scene); this.weapons = new Weapons(this, scene); this.events = new Events(this, scene); this.toLobby();
  }
  get phase() { return this.state !== 'play' && this.state !== 'finale' ? 0 : this.time >= MATCH.phase3 ? 2 : this.time >= MATCH.phase2 ? 1 : 0; }

  /* ── 流程 ── */
  toLobby() {
    this.state = 'lobby'; this.t = MATCH.lobby; this.time = 0; this.hpH = this.hpZ = this.maxHp; this.modsH = newMods('human'); this.modsZ = newMods('zombie'); this.vote = null; this.voteIdx = 0; this.winner = null; this.combo = 0; this.fever = 0; this.charge = 0; this.chargeCap = 0; this.megaAt = 1; this.comboT = 0; this.kills = 0; this.lastPhase = 0; this.eventAt = rand(...MATCH.eventWindow); this.finT = 0; this.raw = 0; this.rate = 90;
    this.users.clear(); this.squad.reset(); this.horde.reset(); this.weapons.reset(); this.events.reset(); this.rv.reset(); this.timeScale = 1; this.ui.onLobby(); this.matchNo++;
  }
  start() { this.state = 'play'; this.time = 0; this.ui.onStart(); this.audio.play('start'); this.fx.flash += .16; this.fx.punch = 2.6; // 镜头下压推近
    this.fx.addShake(.4); this.fx.ring(0, 0, 1, 14, 0x1e90ff, .8, 0, 2); }
  finish(winner) {
    if (this.state !== 'play') return; this.state = 'finale'; this.winner = winner; this.finT = 0; this.seq = 0; this.vote = null; this.ui.onFinale(winner); this.audio.play('finale'); this.fx.flash += .6; this.fx.chroma += 1.2; this.fx.hitstop = .12; this.events.reset();
    if (winner === 'human') { this.horde.doomAll(); this.weapons.pulse(); }
  }
  results() {
    this.state = 'results'; this.t = MATCH.results; const top = (s, k) => [...this.users.values()].filter((u) => u.side === s).sort((a, b) => b[k] - a[k]).slice(0, 3);
    this.ui.onResults(this.winner, top('human', 'score'), top('zombie', 'score'), this.kills); this.audio.play(this.winner === 'human' ? 'win' : 'zwin');
  }

  /* ── 弹幕入口 ── */
  user(u) { let o = this.users.get(u.id); if (!o) { const h = hash(u.id); o = { id: u.id, name: u.name, avatar: u.avatar, side: null, look: h >>> 4, h, hex: PALETTE.none[0], rgb: rgb(PALETTE.none[0]), born: -9, pop: -9, gift: -99, score: 0, kills: 0, boost: 0, cd: 0 }; this.users.set(u.id, o); } return o; }
  onChat(msg) {
    const u = this.user(msg.user), s = msg.text.trim().normalize('NFKC').toUpperCase(); let cmd = null;
    if (s === '1' || s === 'H' || s === 'HUMAN') cmd = 'human'; else if (s === '2' || s === 'Z' || s === 'ZOMBIE') cmd = 'zombie'; else if (s === 'A' || s === 'B' || s === 'C') cmd = s;
    if (cmd === 'human' || cmd === 'zombie') {
      if (this.state === 'finale' || this.state === 'results') return cmd;
      if (!u.side) { u.side = cmd; u.hex = PALETTE[cmd][u.h % 4]; u.rgb = rgb(u.hex); if (cmd === 'human') { this.squad.join(u); } else this.horde.joinElite(u); this.ui.onJoin(u); }
      else if (u.side === cmd) this.cheer(u); // 重复扣自己阵营 = 应援爆发
    } else if (cmd && this.vote && u.side) { this.vote[u.side].by.set(u.id, 'ABC'.indexOf(cmd)); this.ui.onVoteCast(u.side); }
    else if (!cmd) { const h = this.squad.list.find((h) => h.user === u); if (h) { h.say = 2.6; h.text = msg.text; } const z = this.horde.list.find((z) => z.user === u); if (z) { z.say = this.fx.now + 2.6; z.text = msg.text; } }
    return cmd;
  }
  /** 礼物：昵称常驻 10 秒；丧尸玩家 45 秒内重生升格为巨尸 */
  onGift(msg) { this.user(msg.user).gift = this.fx.now; }
  cheer(u) {
    if (u.cd > this.fx.now) return; u.cd = this.fx.now + 6;
    if (u.side === 'human') { const h = this.squad.list.find((h) => h.user === u); if (h) { h.cheer = 3.5; h.say = 1.5; h.text = '🔥'; this.fx.pillar(h.x, h.z, 0xffb800, .6, 6); } else { u.boost = 1; this.squad.join(u); } }
    else { const z = this.horde.list.find((z) => z.user === u); if (z) { z.hp = Math.min(z.max, z.hp + z.max * .35); z.spd = Math.min(1.8, z.spd * 1.25); z.sq = .4; this.fx.pillar(z.x, z.z, 0x39ff14, .9, 7); } else { u.boost = 1; const q = this.horde.queue.find((q) => q.user === u); if (q) q.t -= 1.5; } }
  }
  onBench() {} // 轮换下场者保留积分，再次扣 1 可重返

  /* ── 战斗结算 ── */
  /**
   * 自动增益节奏器：用近 8 秒双方平均输出速率归一化，使血量沿目标曲线下降，
   * 因此房间里 20 人还是 2000 人，单局都在约 3 分钟；双方相对强弱（人数、流派）仍决定胜负。
   */
  pace(side) {
    const h = this.hpH / this.maxHp, z = this.hpZ / this.maxHp, T = MATCH.paceEnd, t = Math.max(6, this.time), e = Math.max(0, 1 - (this.time / T) ** MATCH.paceExp);
    const want = this.maxHp * MATCH.paceExp / T * (t / T) ** (MATCH.paceExp - 1) * clamp(1 + (Math.min(h, z) - e) * 7, .25, 4), gain = clamp(want / Math.max(20, this.rate), .05, 4);
    const lead = side === 'human' ? h - z : z - h; return gain * clamp(1 - lead * .8, .5, 1.5);
  }
  hitRV(d, x, y, z, user, big) { if (big) d /= this.deal.z; if (this.state !== 'play') return; d *= this.deal.z; this.raw += big ? 0 : d / 2; const v = d * (big ? 1 : this.pace('zombie')); this.hpH = Math.max(0, this.hpH - v); if (user) user.score += v; this.rv.hurt(x, y, z, d > 60); this.ui.hurt('human', d > 60); this.dealt && (this.dealt.z += d); if (this.hpH <= 0) this.finish('zombie'); }
  drainZ(d, user, big) { if (this.state !== 'play') return; d *= this.deal.h; this.raw += big ? 0 : d / 2; const v = d * (big ? 1 : this.pace('human')); this.hpZ = Math.max(0, this.hpZ - v); if (user) user.score += v; this.ui.hurt('zombie', d > 40); this.dealt && (this.dealt.h += d); if (this.hpZ <= 0) this.finish('human'); }
  onKill(z) { this.kills++; this.combo++; if (this.fever <= 0) this.charge = Math.min(this.chargeCap, this.charge + 1); const u = z.by?.user; if (u) { u.kills++; if (z.kind === 1) u.pop = this.fx.now; } // 击杀精英时飘名 2 秒
    if (z.kind === 1 || z.kind === 3) this.squad.drop(z);
     this.drainZ(z.kind === 1 ? DMG.eliteKill : z.kind === 2 ? DMG.smallKill * .6 : DMG.smallKill, u); }
  hitNest(i, d, user, big) {
    const n = ARENA.nests[i], f = this.env.nestFx[i], fx = this.fx; if (!n) return; f.flash = 1; f.sq = 1.2; f.w = 0; this.drainZ(d, user, big); fx.explode(n.x, 2, n.z + .4, 1.7, 0x9d4edd); fx.jelly(n.x, 1.5, n.z, 16, 1.5); fx.ring(n.x, n.z, .5, 5, 0x9d4edd, .45); fx.addShake(.2); this.words.pop('BOOM!', n.x * .82, 5, n.z, 1, .45, fx.now); this.audio.play('nest');
  }
  /* ── 肉鸽 ── */
  startVote() {
    const mk = (s, m) => ({ cards: draw(s, m), by: new Map() }); this.vote = { t: MATCH.voteTime, human: mk('human', this.modsH), zombie: mk('zombie', this.modsZ) };
    this.ui.openVote(this.vote, this.modsH, this.modsZ); this.audio.play('vote');
  }
  tally(side) { const v = this.vote[side], n = v.cards.map(() => 0); for (const i of v.by.values()) if (i < n.length) n[i]++; return n; }
  endVote() {
    const v = this.vote; this.vote = v; const win = {};
    for (const s of ['human', 'zombie']) { const n = this.tally(s), m = Math.max(...n, 0), c = n.map((x, i) => (x === m ? i : -1)).filter((i) => i >= 0); const i = pick(c); win[s] = i; if (v[s].cards[i]) this.apply(s, v[s].cards[i]); }
    this.vote = null; this.ui.closeVote(win); this.audio.play('upgrade'); this.rv.drift();
  }
  apply(side, key) {
    const m = side === 'human' ? this.modsH : this.modsZ, def = (side === 'human' ? HUMAN_CARDS : ZOMBIE_CARDS)[key]; if (!def || m[key] >= def.max) return; m[key]++; this.ui.addMod(side, key, m[key]);
    if (side === 'human') { this.rv.setStage(Object.values(m).reduce((a, b) => a + b, 0)); for (const h of this.squad.list) { h.sq = .5; h.flash = .8; } this.fx.ring(0, 0, 1, 9, 0x1e90ff, .6, 0, 2); }
    else for (let i = 0; i < 4; i++) { const n = ARENA.nests[i]; this.env.nestFx[i].sq = 1.2; this.env.nestFx[i].w = 0; this.fx.pillar(n.x, n.z, 0x39ff14, 1.8, 16); }
  }
  golden(side) { this.ui.golden(side); const m = side === 'human' ? this.modsH : this.modsZ; let d = draw(side, m, 2); for (const k of d) this.apply(side, k); }

  /* ── 主循环 ── */
  update(dt, rdt) {
    this.fx.calm = [1, .8, .6][this.phase]; const fx = this.fx, low = (v) => v / this.maxHp < .25 && v > 0 && this.state === 'play';
    if (this.state === 'lobby') {
      this.t -= dt; this.ui.lobby(this.t); if (this.t <= 0) this.start(); const e = this.horde.count(true), q = this.horde.queue; if (q.length && e < 14) { const z = this.horde.spawnElite(q.shift().user); z.f = {}; }
    } else if (this.state === 'play') {
      this.time += dt; this.rate += (this.raw / Math.max(dt, .001) - this.rate) * Math.min(1, dt / 8); this.raw = 0; if (this.time >= MATCH.length) { this.finish(this.hpH >= this.hpZ ? 'human' : 'zombie'); this[this.winner === 'human' ? 'hpZ' : 'hpH'] = 0; }
      if (this.phase !== this.lastPhase) { this.lastPhase = this.phase; this.ui.phase(this.phase); if (this.phase === 2) { fx.flash += .5; fx.addShake(.7); this.audio.play('blood'); } else this.audio.play('event'); }
      if (this.vote) { this.vote.t -= dt; this.ui.tickVote(this.vote.t, this.tally('human'), this.tally('zombie')); if (this.vote.t <= 0) this.endVote(); }
      else if (this.voteIdx < MATCH.votes.length && this.time >= MATCH.votes[this.voteIdx]) { this.voteIdx++; this.startVote(); }
      if (this.time > this.eventAt) { this.eventAt = 1e9; this.events.start(); }
      // 濒死：四角母巢喷发紫焰
      if (low(this.hpZ)) for (const n of ARENA.nests) if (Math.random() < .5) fx.cube(n.x + rand(-1, 1), 1, n.z, rand(-1, 1), rand(8, 16), rand(-1, 1), pick([[.6, .2, 1], [.35, .1, .9], [.3, 1, .2]]), 2.2, rand(.5, 1), rand(.6, 1), -1, 2);
    } else if (this.state === 'finale') {
      this.finT += rdt; const k = Math.floor(this.finT / .22); if (k !== this.seq && this.finT < 2.6) { this.seq = k;
        if (this.winner === 'human') { const n = ARENA.nests[k % 4]; fx.explode(n.x + rand(-1, 1), rand(1, 3), n.z, 3.4, k % 2 ? 0x9d4edd : 0x39ff14); fx.jelly(n.x, 2, n.z, 40, 2); this.env.nestFx[k % 4].flash = 1; }
        else { fx.explode(rand(-2, 2), rand(.5, 2.4), rand(-1.4, 1.4), rand(2, 4), pick([0xff5a1a, 0xff2a54, 0xffd23a])); this.rv.flash = 1; if (k === 7) { this.rv.destroy(); fx.explode(0, 1, 0, 6, 0xff5a1a); fx.explode(0, 3, 0, 5, 0xffd23a); fx.firework(0, 2, 0, 6); fx.ring(0, 0, 1, 18, 0xff5a2a, 1, 0, 2.4); fx.flash += .7; this.words.pop('BOOM!', 0, 6, 0, 2.4, 0, fx.now); for (const h of this.squad.list) { h.vy = rand(12, 20); h.frog = 6; } } }
        fx.addShake(.35); fx.chroma += .3; this.audio.play('boom'); }
      if (this.finT > 4) this.results();
    } else { this.t -= dt; if (this.t <= 0) this.toLobby(); else if (Math.random() < dt * 2.6 && this.winner === 'human') { fx.firework(rand(-10, 10), rand(3, 6), rand(-16, 12), rand(3, 5)); this.audio.play('crackle'); } }
    if (this.state === 'play') this.feverTick(dt, rdt); else { this.fever = 0; U.uFever.value = 0; }
    this.squad.update(dt); this.horde.update(dt); this.weapons.update(dt); this.events.update(dt); this.rv.update(dt, fx.now);
    this.timeScale = this.state === 'finale' && this.finT < 3 ? .3 : 1; if (fx.hitstop > 0) this.timeScale = Math.min(this.timeScale, .08);
    this.lowH = low(this.hpH); this.lowZ = low(this.hpZ);
  }
  /** 连杀狂热：蓄满 → 全屏音浪 → 4 秒过载；结束后连击清零重新蓄力 */
  feverTick(dt, rdt) {
    if (this.megaAt && this.time > this.megaAt) { this.megaAt = 0; this.weapons.launchMega(); }
    const fx = this.fx;
    if (this.fever > 0) {
      const b0 = Math.floor(this.fever / .234); this.fever -= dt; if (Math.floor(this.fever / .234) !== b0) { this.rv.thump = .9; fx.punch = Math.max(fx.punch, .3); fx.ring(0, 0, 1, 7.5, 0xffb800, .3, 0, 1.4); this.audio.play('bass'); }
      fx.shake = Math.max(fx.shake, .3); if (this.fever <= 0) { this.fever = 0; this.combo = 0; this.charge = this.chargeCap = 0; this.ui.fever(false); this.audio.level = this.phase + 1; }
    } else { this.chargeCap = Math.min(FEVER.need, this.chargeCap + FEVER.maxRate * dt); if (this.charge >= FEVER.need && !this.vote) { this.fever = FEVER.time; for (const h of this.squad.list) h.cd = Math.min(h.cd, rand(0, .15)); this.weapons.megaPulse(); this.rv.drift(); this.ui.fever(true); this.words.pop('FEVER!', 0, 5, -9, 2, 0, fx.now); fx.punch += 1.6; fx.addShake(.7); fx.flash += .22; fx.chroma += .6; fx.hitstop = .06; this.audio.play('fever'); this.audio.level = 3; } }
    U.uFever.value += ((this.fever > 0 ? 1 : 0) - U.uFever.value) * Math.min(1, rdt * 9);
  }
  /** 环境灯光 */
  lights(t, rdt) {
    const L = U.uLP.value, C = U.uLC.value, beat = U.uBeat.value, p = Math.exp(-(beat % 1) * 4), tgt = this.phase === 2 ? 1 : 0; U.uBlood.value += (tgt - U.uBlood.value) * Math.min(1, rdt * 1.6); const b = U.uBlood.value;
    ARENA.nests.forEach((n, i) => { L[i].set(n.x * .93, 1.6, n.z * .93 + .8, 8); const f = 1.5 + Math.sin(t * 3 + i * 2) * .3 + (this.lowZ ? Math.sin(t * 22 + i) * 1.1 : 0); C[i].set((.62 + b * .5) * f, .16 * f + (i % 2 ? .5 : .15), (1.15 - b * .45) * f); });
    const hue = Math.floor(beat) % 4, D = [[1.5, 1.1, .5], [.5, 1, 1.9], [1.5, 1.2, .7], [.4, .9, 1.8]][hue]; L[4].set(0, 4.6, 1, 8); const k = this.rv.dead ? .1 : .5 + p * .75 + (this.lowH ? .6 * (Math.sin(t * 18) > 0) : 0); if (this.lowH) C[4].set(2.2 * k, .5 * k, .2 * k); else C[4].set(D[0] * k, D[1] * k, D[2] * k);
  }
  render(t) { const sh = this.env.shadow; sh.begin(); this.squad.render(sh); this.horde.render(sh); this.weapons.render(sh); this.events.render(sh); this.rv.render(sh, t); sh.end(); }
}
