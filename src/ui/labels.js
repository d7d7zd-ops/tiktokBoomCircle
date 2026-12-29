import { LEAN } from '../render/batch.js';
/** 头顶昵称 / 血条 / 气泡：独立 2D 画布，不受泛光与动态分辨率影响 */
export class Labels {
  constructor(canvas, stage) { this.cv = canvas; this.c = canvas.getContext('2d'); this.stage = stage; this.cache = new Map(); this.p = {}; }
  sprite(text, color, crown) {
    const k = text + color + crown + this.fs, hit = this.cache.get(k); if (hit) return hit; if (this.cache.size > 400) this.cache.clear();
    const f = this.fs, cv = document.createElement('canvas'), c = cv.getContext('2d'); const font = `800 ${f}px system-ui,"PingFang SC","Microsoft YaHei",sans-serif`; c.font = font; const w = Math.ceil(c.measureText(text).width) + f * .8 + (crown ? f * 1.2 : 0), h = Math.ceil(f * 1.5); cv.width = w; cv.height = h; c.font = font; c.textBaseline = 'middle'; c.lineJoin = 'round';
    let x = f * .4; if (crown) { c.fillStyle = '#ffd60a'; c.beginPath(); const y = h * .28, s = f * .9; c.moveTo(x, y); c.lineTo(x + s * .27, y + s * .4); c.lineTo(x + s * .5, y - s * .1); c.lineTo(x + s * .73, y + s * .4); c.lineTo(x + s, y); c.lineTo(x + s * .9, y + s * .75); c.lineTo(x + s * .1, y + s * .75); c.fill(); x += f * 1.2; }
    c.lineWidth = f * .3; c.strokeStyle = '#080914e6'; c.strokeText(text, x, h / 2); c.fillStyle = color; c.fillText(text, x, h / 2); this.cache.set(k, cv); return cv;
  }
  draw(g) {
    const { w, h } = this.stage, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d), c = this.c, now = g.fx.now; if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.cache.clear(); } this.fs = Math.round(w * .026 * d); c.clearRect(0, 0, W, H); const P = this.p; this.minY = Math.max(h * .052, 34) + w * .27;
    const cut = (t, n = 9) => { const a = [...t]; return a.length > n ? a.slice(0, n - 1).join('') + '…' : t; };
    const text = (t, x, y, col, crown) => { const b = this.sprite(t, col, crown); c.drawImage(b, Math.round(x * d - b.width / 2), Math.round(y * d - b.height / 2)); };
    /* 降噪：单边超过 8 人时，只显示 刚入场/重生 3 秒、送礼 10 秒、击杀精英 2 秒、贡献前 5 的玩家 */
    const boxes = [], sides = [g.squad.list, g.horde.list.filter((z) => z.user)];
    if (g.state !== 'results') sides.forEach((list, side) => {
      const crowded = list.length > 8, top = [...list].sort((a, b) => b.user.score - a.user.score).slice(0, 5).filter((o) => o.user.score > 0), show = [];
      for (const o of list) { const u = o.user, fresh = now - u.born < 3, gift = now - u.gift < 10, pop = now - u.pop < 2, r = top.indexOf(o); if (crowded && !fresh && !gift && !pop && !o.job && r < 0) continue; show.push([o.job ? -1 : gift ? 0 : r === 0 ? 1 : fresh ? 2 : pop ? 3 : r > 0 ? 3 + r : 9, o, r === 0]); }
      show.sort((a, b) => a[0] - b[0]);
      for (const [, o, crown] of show) {
        if (side && o.st === 4) continue; const f = o.f || {}, lift = side ? ((f.cart ? .62 : f.pogo ? 1.3 : 0) + (o.v === 0 ? 4.5 : 3.7)) * o.s : 1.9; this.stage.project(o.x, o.y + lift, o.z - lift * LEAN, P);
        const say = side ? o.say > now : o.say > 0, name = say && o.text ? cut(o.text, 12) : cut(o.user.name), b = this.sprite(name, side ? '#6dff4a' : '#8fd4ff', crown), x = P.x, y = P.y - w * .014, hw = b.width / d / 2 + 2, hh = w * .022;
        if (x - hw < 0 || x + hw > w || y < this.minY || boxes.some((q) => Math.abs(q[0] - x) < q[2] + hw && Math.abs(q[1] - y) < q[3] + hh)) continue; // 互相重叠时让位给优先级更高者
        boxes.push([x, y, hw, hh]); text(name, x, y, side ? '#6dff4a' : '#8fd4ff', crown);
        if (side) { const bw = w * .06 * d, bx = P.x * d - bw / 2, by = P.y * d, bh = w * .008 * d; c.fillStyle = '#080914'; c.fillRect(bx - d, by - d, bw + 2 * d, bh + 2 * d); c.fillStyle = '#39ff14'; c.fillRect(bx, by, bw * Math.max(0, o.hp / o.max), bh); if (o.shield > 0) { c.fillStyle = '#9d4edd'; c.fillRect(bx, by, bw * o.shield / o.shieldMax, bh); } }
      }
    });
    for (const h of g.squad.list) if (h.job && h.job.t < 1.1) { const k = Math.min(1, h.job.t / .14) * (1 + .7 * Math.max(0, 1 - h.job.t / .3)), q = w * .0085 * d * k; this.stage.project(h.x, h.y + 2, h.z - 2 * LEAN, P); const x = P.x * d, y = P.y * d - w * .062 * d; const B = (a, b2, ww, hh, col) => { c.fillStyle = col; c.fillRect(x + a * q, y + b2 * q, ww * q, hh * q); }; B(-4, -5, 8, 10, '#1b0b2e'); B(-3, -4, 6, 8, '#ffd60a'); B(-1, 4, 2, 2, '#ffd60a'); B(-.8, -3, 1.6, 3.8, '#e0201b'); B(-.8, 1.8, 1.6, 1.4, '#e0201b'); } // 敢死队出动
    const bar = (o, y, k, a, b) => { this.stage.project(o.x, y, o.z, P); const bw = w * .16 * d, bh = w * .017 * d, x = P.x * d - bw / 2, yy = P.y * d; c.fillStyle = '#080914'; c.fillRect(x - 2 * d, yy - 2 * d, bw + 4 * d, bh + 4 * d); c.fillStyle = b; c.fillRect(x, yy, bw, bh); c.fillStyle = a; c.fillRect(x, yy, bw * k, bh); };
    const e = g.events; if (e.pig) bar(e.pig, 3.9 + e.pig.y, Math.max(0, e.pig.hp / e.pig.max), '#ffd60a', '#3a2a10'); if (e.barrel?.x !== undefined && !e.barrel.side) { bar(e.barrel, 4, Math.max(0, Math.min(1, (e.barrel.s - .3) / .66)), '#2ea8ff', '#39ff14'); text(String(Math.ceil(e.barrel.fuse)), P.x, P.y - w * .035, '#ff5a6a'); }
  }
}
