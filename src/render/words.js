import * as THREE from 'three';
import { Batch } from './batch.js';
import { voxText } from '../voxel/font.js';
import { elasticOut, rand } from '../util.js';

const DEF = {
  'BOOM!': [0xfff05a, 0xff5a00], 'ZAP!': [0xbff6ff, 0x4a7bff], 'STRIKE!': [0xffffff, 0xff2f92], 'POW!': [0xffe14a, 0xff2a54],
  'CHOMP!': [0xd8ff5a, 0x1fc43a], 'SPLAT!': [0xe4ff8a, 0x39e014], 'FREEZE!': [0xffffff, 0x2ea8ff], 'CLANG!': [0xffffff, 0x8fa4c8], 'CRASH!': [0xffc04a, 0xff1f3d], 'BOING!': [0xffb0f5, 0x9d4edd],
};
/** 3D 弹出式街机漫画拟声字 */
export class Words {
  constructor(scene) {
    this.b = {}; this.list = []; this.cool = {};
    const clr = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    clr.frustumCulled = false; clr.renderOrder = 100; clr.onBeforeRender = (r) => r.clearDepth(); scene.add(clr);
    for (const k in DEF) { const b = new Batch(voxText(k, { top: DEF[k][0], bottom: DEF[k][1], e: .8, bold: true }).build(.095), 5, 0, 0); b.mat.transparent = true; b.mesh.renderOrder = 101; scene.add(b.mesh); this.b[k] = b; }
  }
  pop(w, x, y, z, s = 1, cool = .5, now = 0) {
    if (this.list.some((p) => p.t < .5 && Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 3) && cool) return; // 不叠字
    if ((this.cool[w] || -9) + cool > now || this.list.length > 3) return; this.cool[w] = now;
    s *= .98; const lim = 9 - w.length * .67 * s; x = Math.max(-lim, Math.min(lim, x));
    this.list.push({ w, x, y, z, s, t: 0, r: rand(-.24, .24), life: .85 });
  }
  update(dt) {
    for (const k in this.b) this.b[k].begin();
    this.list = this.list.filter((p) => {
      p.t += dt; if (p.t > p.life) return false;
      const k = p.t < .35 ? elasticOut(p.t / .35) : p.t > p.life - .16 ? (p.life - p.t) / .16 : 1;
      this.b[p.w].push(p.x, p.y + p.t * 1.6, p.z, p.s * Math.max(.01, k), 0, -1.0, p.r, 0, p.t < .05 ? .35 : 0); return true;
    });
    for (const k in this.b) this.b[k].end();
  }
}
