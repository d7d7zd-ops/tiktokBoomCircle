import { LEAN } from '../render/batch.js';
/** 头顶昵称 / 血条 / 气泡：独立 2D 画布，不受泛光与动态分辨率影响 */
export class Labels {
  constructor(canvas, stage) { this.cv = canvas; this.c = canvas.getContext('2d'); this.stage = stage; this.cache = new Map(); this.p = {}; this.topT = 0; this.top = new Set(); }
  sprite(text, color, crown) {
    const k = text + color + crown + this.fs, hit = this.cache.get(k); if (hit) return hit; if (this.cache.size > 400) this.cache.clear();
    const f = this.fs, cv = document.createElement('canvas'), c = cv.getContext('2d'); const font = `800 ${f}px system-ui,"PingFang SC","Microsoft YaHei",sans-serif`; c.font = font; const w = Math.ceil(c.measureText(text).width) + f * .8 + (crown ? f * 1.2 : 0), h = Math.ceil(f * 1.5); cv.width = w; cv.height = h; c.font = font; c.textBaseline = 'middle'; c.lineJoin = 'round';
    let x = f * .4; if (crown) { c.fillStyle = '#ffd60a'; c.beginPath(); const y = h * .28, s = f * .9; c.moveTo(x, y); c.lineTo(x + s * .27, y + s * .4); c.lineTo(x + s * .5, y - s * .1); c.lineTo(x + s * .73, y + s * .4); c.lineTo(x + s, y); c.lineTo(x + s * .9, y + s * .75); c.lineTo(x + s * .1, y + s * .75); c.fill(); x += f * 1.2; }
    c.lineWidth = f * .3; c.strokeStyle = '#080914e6'; c.strokeText(text, x, h / 2); c.fillStyle = color; c.fillText(text, x, h / 2); this.cache.set(k, cv); return cv;
  }
  draw(g) {
    const { w, h } = this.stage, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d), c = this.c, now = g.fx.now; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.cache.clear(); } this.fs = Math.round(w * .027 * d); c.clearRect(0, 0, W, H); const P = this.p; this.minY = Math.max(h * .052, 34) + w * .15;
    if ((this.topT -= 1) < 0) { this.topT = 30; this.top = new Set([...g.squad.list].sort((a, b) => b.user.score - a.user.score).slice(0, 3).filter((x) => x.user.score > 0).map((x) => x.user)); }
    const cut = (s, n = 9) => { const a = [...s]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : s; };
    const text = (s, x, y, col, crown) => { const t = this.sprite(s, col, crown); c.drawImage(t, Math.round(x * d - t.width / 2), Math.round(y * d - t.height / 2)); };
    if (g.state !== 'results') for (const u of g.squad.list) { const top = this.top.has(u.user); if (!(top || u.say > 0 || now - u.born < 3.5)) continue; this.stage.project(u.x, u.y + 2.5, u.z - 2.5 * LEAN, P); text(u.say > 0 && u.text ? cut(u.text, 12) : cut(u.user.name), P.x, P.y - w * .012, u.say > 0 ? '#fff' : top ? '#ffd60a' : '#8fe3ff', top && !(u.say > 0)); }
    for (const z of g.horde.list) { if (z.kind !== 1 || !z.user || z.st === 4) continue; const f = z.f, lift = (f.cart ? .62 : f.pogo ? 1.3 : 0) + (z.v === 0 ? 4.5 : 3.7) + (z.shieldMax ? .6 : 0); this.stage.project(z.x, z.y + lift, z.z - lift * LEAN, P); if (P.x < -30 || P.x > w + 30 || P.y < this.minY) continue;
      const say = z.say > now; text(say ? cut(z.text, 12) : cut(z.user.name), P.x, P.y - w * .018, say ? '#fff' : '#b9ff9a'); const bw = w * .085 * d, x = P.x * d - bw / 2, y = P.y * d, bh = w * .009 * d; c.fillStyle = '#080914'; c.fillRect(x - d, y - d, bw + 2 * d, bh + 2 * d); c.fillStyle = '#39ff14'; c.fillRect(x, y, bw * Math.max(0, z.hp / z.max), bh); if (z.shield > 0) { c.fillStyle = '#bfefff'; c.fillRect(x, y, bw * z.shield / z.shieldMax, bh); } }
    const bar = (o, y, k, a, b) => { this.stage.project(o.x, y, o.z, P); const bw = w * .16 * d, bh = w * .017 * d, x = P.x * d - bw / 2, yy = P.y * d; c.fillStyle = '#080914'; c.fillRect(x - 2 * d, yy - 2 * d, bw + 4 * d, bh + 4 * d); c.fillStyle = b; c.fillRect(x, yy, bw, bh); c.fillStyle = a; c.fillRect(x, yy, bw * k, bh); };
    const e = g.events; if (e.pig) bar(e.pig, 3.9 + e.pig.y, Math.max(0, e.pig.hp / e.pig.max), '#ffd60a', '#3a2a10'); if (e.barrel?.x !== undefined && !e.barrel.side) { bar(e.barrel, 4, Math.max(0, Math.min(1, (e.barrel.s - .3) / .66)), '#2ea8ff', '#39ff14'); text(String(Math.ceil(e.barrel.fuse)), P.x, P.y - w * .035, '#ff5a6a'); }
  }
}
