import * as THREE from 'three';
import { VS } from '../config.js';

// 部件编号：顶点着色器据此做肢体动画
export const PART = { BODY: 0, HEAD: 1, ARM_L: 2, ARM_R: 3, LEG_L: 4, LEG_R: 5, GUN: 6, SPIN: 7 };

const _c = new THREE.Color();
const K = (x, y, z) => (x + 128) | ((y + 128) << 8) | ((z + 128) << 16);

/** 程序化体素模型：填格子 → 面剔除 + AO + 贪心合并 → 单一 BufferGeometry */
export class Vox {
  constructor() { this.m = new Map(); this.p = 0; this.t = 0; this.pivots = []; }
  part(p, pivot) { this.p = p; if (pivot) this.pivots[p] = pivot; return this; }
  tint(t) { this.t = t; return this; }
  set(x, y, z, c, e = 0) { this.m.set(K(x, y, z), { x, y, z, c, e, p: this.p, t: this.t }); return this; }
  del(x, y, z, w = 1, h = 1, d = 1) {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) this.m.delete(K(i, j, k));
    return this;
  }
  has(x, y, z) { return this.m.has(K(x, y, z)); }
  box(x, y, z, w, h, d, c, e = 0) {
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++)
      this.set(i, j, k, typeof c === 'function' ? c(i, j, k) : c, e);
    return this;
  }
  /** 去掉四条竖棱（或全部棱）的盒子，轮廓更圆润 */
  rbox(x, y, z, w, h, d, c, e = 0) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) {
      const n = (i === 0 || i === w - 1) + (j === 0 || j === h - 1) + (k === 0 || k === d - 1);
      if (n >= 2) continue;
      this.set(x + i, y + j, z + k, typeof c === 'function' ? c(x + i, y + j, z + k) : c, e);
    }
    return this;
  }
  ball(cx, cy, cz, r, c, e = 0, sy = 1) {
    const R = Math.ceil(r);
    for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) for (let k = -R; k < R; k++) {
      const a = i + .5, b = (j + .5) / sy, d = k + .5;
      if (a * a + b * b + d * d <= r * r) {
        const x = cx + i, y = cy + j, z = cz + k;
        this.set(x, y, z, typeof c === 'function' ? c(x, y, z, a, b, d) : c, e);
      }
    }
    return this;
  }
  /** 圆柱 axis: 'x' | 'y' | 'z'；ri 为内孔半径 */
  cyl(cx, cy, cz, r, len, axis, c, e = 0, ri = 0) {
    const R = Math.ceil(r);
    for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) {
      const a = i + .5, b = j + .5, d = a * a + b * b;
      if (d > r * r || d < ri * ri) continue;
      for (let l = 0; l < len; l++) {
        const [x, y, z] = axis === 'y' ? [cx + i, cy + l, cz + j] : axis === 'x' ? [cx + l, cy + i, cz + j] : [cx + i, cy + j, cz + l];
        this.set(x, y, z, typeof c === 'function' ? c(x, y, z, l, Math.sqrt(d)) : c, e);
      }
    }
    return this;
  }
  /** 合入另一个模型 */
  add(o, dx = 0, dy = 0, dz = 0, part) {
    for (const v of o.m.values()) this.m.set(K(v.x + dx, v.y + dy, v.z + dz), { ...v, x: v.x + dx, y: v.y + dy, z: v.z + dz, p: part ?? v.p });
    return this;
  }

  build(vs = VS) {
    let mn = [999, 999, 999], mx = [-999, -999, -999];
    for (const v of this.m.values()) {
      mn = [Math.min(mn[0], v.x), Math.min(mn[1], v.y), Math.min(mn[2], v.z)];
      mx = [Math.max(mx[0], v.x), Math.max(mx[1], v.y), Math.max(mx[2], v.z)];
    }
    const pos = [], nor = [], col = [], dat = [], idx = [];
    const get = (a) => this.m.get(K(a[0], a[1], a[2]));
    const AO = [0.5, 0.7, 0.86, 1];
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3;
      const nu = mx[u] - mn[u] + 1, nw = mx[w] - mn[w] + 1;
      for (const s of [1, -1]) for (let d = mn[ax]; d <= mx[ax]; d++) {
        const mask = new Array(nu * nw).fill(null);
        for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
          const a = [0, 0, 0]; a[ax] = d; a[u] = mn[u] + i; a[w] = mn[w] + j;
          const v = get(a); if (!v) continue;
          const b = a.slice(); b[ax] += s;
          const nb = get(b); if (nb && nb.p === v.p) continue;
          const occ = (du, dw) => { const q = b.slice(); q[u] += du; q[w] += dw; const o = get(q); return o && o.p === v.p ? 1 : 0; };
          const l = occ(-1, 0), r = occ(1, 0), dn = occ(0, -1), up = occ(0, 1);
          const f = (p, q, c) => (p && q ? 0 : 3 - p - q - c);
          const ao = [f(l, dn, occ(-1, -1)), f(r, dn, occ(1, -1)), f(r, up, occ(1, 1)), f(l, up, occ(-1, 1))];
          const flat = ao[0] === ao[1] && ao[1] === ao[2] && ao[2] === ao[3];
          mask[j * nu + i] = { v, ao, key: flat ? `${v.c},${v.e},${v.p},${v.t},${ao[0]}` : null };
        }
        for (let j = 0; j < nw; j++) for (let i = 0; i < nu; i++) {
          const q = mask[j * nu + i]; if (!q) continue;
          let W = 1, H = 1;
          if (q.key) {
            while (i + W < nu && mask[j * nu + i + W]?.key === q.key) W++;
            outer: while (j + H < nw) {
              for (let k = 0; k < W; k++) if (mask[(j + H) * nu + i + k]?.key !== q.key) break outer;
              H++;
            }
          }
          for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) mask[(j + b) * nu + i + a] = null;
          const base = pos.length / 3, face = d + (s > 0 ? 1 : 0);
          _c.set(q.v.c);
          for (const [a, b, k] of [[0, 0, 0], [W, 0, 1], [W, H, 2], [0, H, 3]]) {
            const p = [0, 0, 0]; p[ax] = face; p[u] = mn[u] + i + a; p[w] = mn[w] + j + b;
            pos.push(p[0] * vs, p[1] * vs, p[2] * vs);
            const n = [0, 0, 0]; n[ax] = s; nor.push(...n);
            col.push(_c.r, _c.g, _c.b);
            dat.push(q.v.e, q.v.p, q.v.t, AO[q.ao[k]]);
          }
          const flip = q.ao[0] + q.ao[2] < q.ao[1] + q.ao[3];
          const t = flip ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
          if (s < 0) t.reverse();
          idx.push(...t.map((k) => k + base));
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aData', new THREE.Float32BufferAttribute(dat, 4));
    g.setIndex(idx);
    g.userData = {
      vs, height: (mx[1] - Math.min(0, mn[1]) + 1) * vs,
      center: [(mn[0] + mx[0] + 1) / 2 * vs, (mn[1] + mx[1] + 1) / 2 * vs, (mn[2] + mx[2] + 1) / 2 * vs],
      size: Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) * vs,
      pivots: Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(this.pivots[i] || [0, 0, 0])).multiplyScalar(vs)),
    };
    return g;
  }
}
