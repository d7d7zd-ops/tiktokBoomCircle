import { MATCH, FEVER } from '../config.js';
import { HUMAN_CARDS, ZOMBIE_CARDS } from '../game/roguelike.js';
const $ = (s) => document.querySelector(s), el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined) e.textContent = txt; return e; };
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const avatar = (name, color) => { const a = el('i', 'av', [...name][0].toUpperCase()); a.style.background = color; a.style.fontStyle = 'normal'; return a; };

export class Hud {
  constructor(icons, audio) {
    this.ic = icons; this.audio = audio; $('#faceH').src = icons.human; $('#faceZ').src = icons.zombie; $('#joinH').src = icons.humanFull; $('#joinZ').src = icons.zombieFull;
    this.bars = { human: this.bar('.bar.human'), zombie: this.bar('.bar.zombie') }; this.feedQ = []; this.lastCd = -1; this.combo = 0;
  }
  bar(s) { const r = $(s); return { r, fill: r.querySelector('.fill'), ghost: r.querySelector('.ghost'), pct: r.querySelector('.pct'), v: 1, g: 1, t: 0, txt: '' }; }
  hurt(side, big) { const b = this.bars[side]; b.wait = .35; if (big && !b.r.classList.contains('hit')) { b.r.classList.add('hit'); setTimeout(() => b.r.classList.remove('hit'), 170); } if (side === 'human' && big && !(performance.now() - this.fl < 1100)) { this.fl = performance.now(); const f = $('#flashH'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); } }
  frame(g, dt) {
    for (const [s, hp, low] of [['human', g.hpH, g.lowH], ['zombie', g.hpZ, g.lowZ]]) { const b = this.bars[s], v = hp / g.maxHp; b.v += (v - b.v) * Math.min(1, dt * 14); b.wait = (b.wait || 0) - dt; if (b.g < v) b.g = v; if (b.wait <= 0 || b.g - v > .08) b.g += (v - b.g) * Math.min(1, dt * 4); b.fill.style.transform = `scaleX(${b.v.toFixed(4)})`; b.ghost.style.transform = `scaleX(${b.g.toFixed(4)})`; const t = String(Math.ceil(v * 100)); if (t !== b.txt) b.pct.textContent = b.txt = t; b.r.classList.toggle('low', !!low); }
    const T = Math.max(0, Math.ceil(MATCH.length - g.time)), ts = `${T / 60 | 0}:${String(T % 60).padStart(2, '0')}`; if (ts !== this.ts) $('#time').textContent = this.ts = ts;
    let e = 0; if (g.vote) e = g.vote.t / MATCH.voteTime; else if (g.state === 'play') { const p = g.voteIdx ? MATCH.votes[g.voteIdx - 1] + MATCH.voteTime : 0, n = MATCH.votes[g.voteIdx]; e = n ? (g.time - p) / (n - p) : 1; } $('#energy').style.strokeDasharray = `${Math.max(0, Math.min(100, e * 100)).toFixed(1)} 100`;
    const c = $('#combo'); c.classList.toggle('on', g.state === 'play' && !g.vote); c.querySelector('.gauge i').style.transform = `scaleY(${(g.fever > 0 ? g.fever / FEVER.time : g.charge / FEVER.need).toFixed(3)})`;
    if (g.combo !== this.combo) { const up = g.combo > this.combo; this.combo = g.combo; const b = c.querySelector('b'); b.textContent = g.combo; b.parentNode.style.visibility = g.combo > 4 ? '' : 'hidden'; c.style.setProperty('--k', (1 + Math.min(1, g.combo / 600) * .35).toFixed(2)); if (up && !(performance.now() - this.bt2 < 110)) { this.bt2 = performance.now(); b.getAnimations().forEach((a) => a.cancel()); b.animate([{ transform: 'scale(1.32) rotate(-4deg)' }, { transform: 'none' }], { duration: 130, easing: 'ease-out' }); } }
    this.flushFeed(dt);
  }
  fever(on) { $('#combo').classList.toggle('fever', on); }
  /* 大厅 */
  onLobby() { document.querySelectorAll('.mods').forEach((m) => m.replaceChildren()); $('#lobby').className = 'on'; $('#strips').classList.remove('on'); $('#sH').textContent = $('#sZ').textContent = '0'; $('#result').classList.remove('on'); $('#clock').classList.remove('blood'); $('#combo').className = ''; $('#nH').textContent = $('#nZ').textContent = '0'; this.n = { human: 0, zombie: 0 }; this.closeVote(); this.audio.level = 0; }
  onJoin(u) { this.n[u.side]++; $(u.side === 'human' ? '#nH' : '#nZ').textContent = $(u.side === 'human' ? '#sH' : '#sZ').textContent = this.n[u.side]; }
  lobby(t) { const n = Math.max(0, Math.ceil(t)); if (n === this.lastCd) return; this.lastCd = n; const c = $('#cd'); c.textContent = n || ''; c.classList.remove('hot'); if (n <= 3 && n) { void c.offsetWidth; c.classList.add('hot'); this.audio.play('count'); } }
  onStart() { const L = $('#lobby'); L.classList.add('fold'); $('#strips').classList.add('on'); setTimeout(() => L.classList.contains('fold') && (L.className = ''), 260); /* 大方框收拢成血条下的扁横幅 */ this.audio.level = 1; }
  phase(p) { this.audio.level = p + 1; if (p === 2) { $('#clock').classList.add('blood'); this.ban('×2', this.ic.skull, '#ff1f3d', this.ic.fire); } else this.ban('×1.5', this.ic.zombie, '#9d4edd', this.ic.human); }
  ban(text, img, color, img2) { const b = el('div', 'bn'); b.style.setProperty('--b', color); const i = (s) => { const m = new Image(); m.src = s; return m; }; b.append(i(img), el('strong', '', text)); if (img2) b.append(i(img2)); $('#banner').replaceChildren(b); clearTimeout(this.bt); this.bt = setTimeout(() => b.remove(), 2100); }
  banner(kind) { this.ban(kind === 'pig' ? '+2' : '!!!', this.ic[kind], kind === 'pig' ? '#e0a000' : '#ff1f3d', this.ic[kind]); }
  golden(side) { this.ban('+2', this.ic[side], '#e0a000', this.ic.pig); }
  /* 投票 */
  openVote(v, mh, mz) {
    document.body.classList.add('voting'); clearTimeout(this.ct); this.vt = [];
    for (const [side, box, mods, defs] of [['human', $('#cardsH'), mh, HUMAN_CARDS], ['zombie', $('#cardsZ'), mz, ZOMBIE_CARDS]]) {
      box.replaceChildren(...v[side].cards.map((k, i) => { const c = el('div', 'card'); c.style.setProperty('--i', i); c.style.setProperty('--d', side === 'human' ? -1 : 1); c.title = defs[k].name; const im = new Image(); im.src = this.ic[k]; im.alt = defs[k].name; const lv = el('div', 'lv'); for (let j = 0; j < defs[k].max; j++) lv.append(el('s', j < mods[k] + 1 ? 'on' : '')); c.append(el('div', 'fillv'), im, el('kbd', '', 'ABC'[i]), lv, el('div', 'n', '0')); return c; })); const t = el('div', 'vt'); t.append(el('i')); box.append(t); this.vt.push(t.firstChild); box.classList.add('open');
    }
  }
  tickVote(t, a, b) { for (const i of this.vt) i.style.transform = `scaleX(${Math.max(0, t / MATCH.voteTime)})`; for (const [box, n] of [['#cardsH', a], ['#cardsZ', b]]) { const s = Math.max(1, ...n); document.querySelectorAll(box + ' .card').forEach((c, i) => { const x = c.querySelector('.n'); if (x.textContent !== String(n[i])) { x.textContent = n[i]; c.querySelector('.fillv').style.transform = `scaleY(${n[i] / s})`; } }); } }
  onVoteCast() {}
  closeVote(win) { document.body.classList.remove('voting'); const done = () => { for (const s of ['#cardsH', '#cardsZ']) $(s).classList.remove('open'); }; if (!win) return done(); for (const [s, i] of [['#cardsH', win.human], ['#cardsZ', win.zombie]]) { document.querySelectorAll(s + ' .card').forEach((c, j) => c.classList.add(j === i ? 'win' : 'lose')); $(s).querySelector('.vt')?.remove(); } this.ct = setTimeout(done, 940); }
  addMod(side, key, lv) { const box = $('.mods.' + side); let m = box.querySelector(`[data-k=${key}]`); if (!m) { m = el('div', 'mod'); m.dataset.k = key; const i = new Image(); i.src = this.ic[key]; m.append(i, el('u')); box.append(m); } else { m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); } m.title = (side === 'human' ? HUMAN_CARDS : ZOMBIE_CARDS)[key].name; m.querySelector('u').replaceChildren(...Array.from({ length: lv }, () => el('s'))); }
  /* 结算 */
  onFinale() { this.audio.level = -1; this.closeVote(); }
  onResults(w, H, Z) {
    const r = $('#result'); r.className = 'on ' + w; const im = el('img', 'crown'); im.src = this.ic[w === 'human' ? 'humanFull' : 'zombieFull']; const tops = el('div', 'tops');
    for (const [s, l, k] of [['human', H], ['zombie', Z]]) { const o = el('ol', s); for (const u of l) { const li = el('li'); li.append(avatar(u.name, hex(u.hex)), el('span', '', u.name), el('b', '', Math.round(u.score))); o.append(li); } tops.append(o); } r.replaceChildren(im, el('h2', '', 'WIN!'), tops); this.audio.level = 0;
  }
  /* 弹幕流 */
  chat(msg, cmd, u) { this.feedQ.push([msg, cmd, u]); if (this.feedQ.length > 12) this.feedQ.shift(); }
  flushFeed(dt) { this.fq = (this.fq || 0) - dt; if (this.fq > 0 || !this.feedQ.length) return; this.fq = .09; const [m, cmd, u] = this.feedQ.shift(), f = $('#feed'), d = el('div', 'msg' + (cmd ? ' cmd ' : ' ') + (u.side || '')); d.append(avatar(m.user.name, hex(u.hex)), el('b', '', m.user.name), el('span', '', m.text)); f.append(d); while (f.children.length > 7) f.firstChild.remove(); }
}
