import { BPM } from '../config.js';
/** 全合成音效与 128BPM 街机蹦迪乐，无任何外部素材 */
export class Audio {
  constructor() { this.last = {}; this.on = true; this.level = 0; }
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; this.master = c.createGain(); this.master.gain.value = this.on ? .75 : 0; this.master.connect(comp); comp.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = .34; this.mus.connect(this.master); this.sfx = c.createGain(); this.sfx.gain.value = .8; this.sfx.connect(this.master);
    const b = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.step = Math.ceil(performance.now() / 1000 / this.sd); setInterval(() => this.sched(), 40);
  }
  toggle(v = !this.on) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? .75 : 0, this.ctx.currentTime, .03); return v; }
  get sd() { return 60 / BPM / 4; }
  tone(f0, f1, t, { type = 'square', g = .2, at = 0, out = this.sfx, a = .003 } = {}) { const c = this.ctx, T = (at || c.currentTime), o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(Math.max(20, f0), T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + t); v.gain.setValueAtTime(0.0001, T); v.gain.linearRampToValueAtTime(g, T + a); v.gain.exponentialRampToValueAtTime(.0008, T + t); o.connect(v).connect(out); o.start(T); o.stop(T + t + .02); }
  noise(t, f0, f1, { g = .3, q = 1, type = 'lowpass', at = 0, out = this.sfx } = {}) { const c = this.ctx, T = at || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.nb; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + t); v.gain.setValueAtTime(g, T); v.gain.exponentialRampToValueAtTime(.0008, T + t); s.connect(f).connect(v).connect(out); s.start(T, Math.random() * .5); s.stop(T + t + .02); }
  arp(ns, dt, o) { ns.forEach((n, i) => this.tone(440 * 2 ** (n / 12), 440 * 2 ** (n / 12), dt * 1.8, { ...o, at: this.ctx.currentTime + i * dt })); }
  play(n) {
    if (!this.ctx || !this.on || this.mute) return; const now = this.ctx.currentTime, gap = { chicken: .07, pop: .045, squeak: .09, pin: .05, bite: .09, slice: .06, clang: .1, boom: .09, splat: .1, crackle: .06, zap: .12, launch: .1, laser: .05, keg: .1, plop: .08, ice: .06, bump: .08, boing: .1, nest: .12, join: .1, elite: .15 }[n] ?? .05; if (now - (this.last[n] || -9) < gap) return; this.last[n] = now; const r = 1 + (Math.random() - .5) * .3;
    switch (n) {
      case 'chicken': this.tone(700 * r, 1150 * r, .07, { type: 'sawtooth', g: .045 }); break;
      case 'squeak': this.tone(1500 * r, 620 * r, .13, { type: 'sawtooth', g: .06 }); this.noise(.08, 2600, 500, { g: .13 }); break;
      case 'pop': this.tone(420 * r, 120, .09, { type: 'triangle', g: .17 }); this.noise(.06, 3000, 600, { g: .1 }); break;
      case 'pin': this.noise(.05, 5200 * r, 1800, { g: .3, type: 'bandpass', q: 3 }); this.tone(900 * r, 500, .06, { type: 'triangle', g: .2 }); break;
      case 'strike': for (let i = 0; i < 9; i++) this.noise(.06, 4500 + Math.random() * 3000, 1500, { g: .32, type: 'bandpass', q: 4, at: now + Math.random() * .22 }); this.arp([3, 7, 10, 15], .06, { g: .1 }); break;
      case 'slice': this.noise(.1, 6000, 1400, { g: .13, type: 'bandpass', q: 2 }); break;
      case 'saw': this.tone(160, 420, .5, { type: 'sawtooth', g: .07 }); break;
      case 'zap': this.tone(2400 * r, 180, .16, { type: 'sawtooth', g: .1 }); this.noise(.12, 8000, 2500, { g: .1, type: 'highpass' }); break;
      case 'launch': this.tone(260, 60, .2, { type: 'triangle', g: .28 }); this.noise(.16, 900, 120, { g: .25 }); break;
      case 'plop': this.tone(300, 900, .1, { type: 'sine', g: .2 }); break;
      case 'stick': this.tone(700, 160, .16, { type: 'sine', g: .3 }); break;
      case 'boom': this.noise(.5, 1400 * r, 60, { g: .55 }); this.tone(130 * r, 34, .4, { type: 'sine', g: .5 }); break;
      case 'crackle': this.noise(.18, 5200 * r, 700, { g: .16 }); this.tone(800 * r, 260, .12, { type: 'triangle', g: .08 }); break;
      case 'nest': this.noise(.35, 1000, 80, { g: .4 }); this.tone(210, 48, .38, { type: 'sawtooth', g: .2 }); break;
      case 'mega': this.noise(1.6, 2600, 40, { g: .95 }); this.tone(110, 22, 1.4, { type: 'sine', g: .9 }); this.tone(70, 25, 1, { type: 'sawtooth', g: .3 }); break;
      case 'bass': this.tone(150, 32, .55, { type: 'sine', g: .8 }); this.tone(75, 36, .5, { type: 'square', g: .16 }); this.noise(.12, 700, 90, { g: .3 }); break;
      case 'hole': this.tone(60, 480, .95, { type: 'sawtooth', g: .09 }); this.tone(900, 90, .95, { type: 'sine', g: .1 }); break;
      case 'ice': this.noise(.16, 9000, 4200, { g: .16, type: 'highpass' }); this.tone(2600 * r, 1700, .12, { type: 'sine', g: .1 }); break;
      case 'splat': this.noise(.24, 900, 160, { g: .4, q: 4 }); this.tone(190, 60, .2, { type: 'square', g: .11 }); break;
      case 'bite': this.noise(.05, 1700 * r, 500, { g: .17, type: 'bandpass', q: 2 }); this.tone(230 * r, 150, .05, { g: .06 }); break;
      case 'clang': this.tone(1250 * r, 1180 * r, .16, { g: .05 }); this.tone(1810 * r, 1790 * r, .2, { type: 'triangle', g: .1 }); break;
      case 'crash': this.noise(.5, 5200, 300, { g: .38 }); [1100, 1530, 2210].forEach((f) => this.tone(f, f * .96, .5, { type: 'triangle', g: .09 })); break;
      case 'laser': this.tone(1900 * r, 320, .1, { type: 'sawtooth', g: .07 }); break;
      case 'keg': this.noise(.7, 2200, 45, { g: .8 }); this.tone(120, 26, .6, { type: 'sine', g: .8 }); break;
      case 'fever': this.tone(60, 30, 1.2, { type: 'sine', g: 1 }); this.noise(.9, 7000, 200, { g: .4 }); this.arp([0, 7, 12, 19, 24, 31], .05, { g: .15 }); break;
      case 'loot': this.arp([19, 24], .07, { g: .1, type: 'triangle' }); break;
      case 'alert': this.tone(880, 1500, .12, { g: .14 }); break;
      case 'grab': this.arp([12, 19, 24], .045, { g: .12 }); break;
      case 'whoosh': this.noise(.22, 900, 5200, { g: .2, type: 'bandpass', q: 2 }); break;
      case 'skid': this.noise(.95, 3400, 1500, { g: .26, type: 'bandpass', q: 7 }); this.tone(980, 640, .8, { type: 'sawtooth', g: .05 }); this.tone(70, 190, .9, { type: 'sawtooth', g: .14 }); break;
      case 'ping': this.tone(680, 1100, .12, { type: 'triangle', g: .24 }); break;
      case 'bump': this.tone(170 * r, 80, .07, { type: 'triangle', g: .2 }); break;
      case 'boing': this.tone(150, 620, .22, { type: 'sine', g: .28 }); break;
      case 'rev': this.tone(70, 340, .8, { type: 'sawtooth', g: .14 }); break;
      case 'frog': this.tone(210, 120, .09, { g: .15 }); this.tone(250, 130, .12, { g: .15, at: now + .13 }); break;
      case 'join': this.arp([12, 19], .06, { g: .07, type: 'triangle' }); break;
      case 'elite': this.tone(85, 210, .4, { type: 'sawtooth', g: .14 }); break;
      case 'event': this.arp([0, 0, 7, 12], .1, { g: .13 }); break;
      case 'tick': this.tone(1000, 1000, .05, { g: .09 }); break;
      case 'jackpot': this.arp([12, 16, 19, 24, 28, 31, 36], .065, { g: .13 }); this.noise(.5, 7000, 900, { g: .2 }); break;
      case 'vote': this.arp([7, 12, 16], .08, { g: .11, type: 'triangle' }); break;
      case 'upgrade': case 'build': this.arp([0, 4, 7, 12, 16, 19], .05, { g: .11 }); break;
      case 'count': this.tone(660, 660, .14, { g: .16 }); break;
      case 'start': this.arp([12, 12, 24], .1, { g: .16 }); this.noise(.8, 6000, 200, { g: .3 }); break;
      case 'blood': for (let i = 0; i < 4; i++) this.tone(i % 2 ? 440 : 620, i % 2 ? 430 : 610, .28, { type: 'sawtooth', g: .15, at: now + i * .3 }); this.tone(55, 28, 1.6, { type: 'sawtooth', g: .4 }); break;
      case 'finale': this.tone(900, 40, 2.4, { type: 'sawtooth', g: .22 }); this.noise(2.2, 4000, 50, { g: .7 }); break;
      case 'win': this.arp([0, 4, 7, 12, 7, 12, 16, 19, 24], .11, { g: .16 }); break;
      case 'zwin': this.arp([12, 11, 8, 5, 3, 0, -4, -12], .14, { g: .17, type: 'sawtooth' }); break;
    }
  }
  /** level: 0 大厅 1/2/3 战斗阶段 -1 静场 */
  sched() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const off = c.currentTime - performance.now() / 1000, sd = this.sd; const nowS = performance.now() / 1000 / sd; if (this.step < nowS - 4) this.step = Math.ceil(nowS);
    while (this.step < nowS + 1.6) {
      const s = this.step++, at = Math.max(c.currentTime, s * sd + off + .01), i = s % 16, bar = (s / 16 | 0) % 8, L = this.level, o = { out: this.mus, at }; if (L < 0) continue;
      const root = [0, 0, -4, -4, 3, 3, -2, L > 2 ? -1 : -2][bar] - 24;
      if (i % 4 === 0) { this.tone(165, 38, .22, { type: 'sine', g: .95, ...o }); this.noise(.02, 3000, 900, { g: .2, ...o }); }
      if (i % 4 === 2 || (L > 1 && i % 2)) this.noise(.04, 9000, 7000, { g: i % 4 === 2 ? .22 : .08, type: 'highpass', ...o });
      if (i % 8 === 4) this.noise(.14, 2600, 1100, { g: .4, type: 'bandpass', q: .8, ...o });
      if (i % 4 !== 0 && (L > 0 || i % 4 === 2)) { const f = 440 * 2 ** ((root + (i % 8 === 7 ? 12 : 0)) / 12); this.tone(f, f, .11, { type: 'sawtooth', g: .3, ...o }); }
      const ar = [0, 7, 12, 15, 12, 7, 3, 7, 0, 7, 12, 19, 15, 12, 7, 3][i]; if (L > 0 ? (L > 1 || i % 2 === 0) : i % 4 === 0) { const f = 440 * 2 ** ((root + 24 + ar) / 12); this.tone(f, f, .1, { type: 'square', g: L > 2 ? .13 : .09, ...o }); }
      if (L > 2 && i % 8 === 0) { const f = 440 * 2 ** ((root + 36 + [0, 3, 7, 6][bar % 4]) / 12); this.tone(f, f * .98, .42, { type: 'sawtooth', g: .11, ...o }); }
    }
  }
}
