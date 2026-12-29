import * as THREE from 'three';
import { Batch } from './batch.js';
import { U } from './shared.js';
import * as M from '../voxel/models.js';

/** 启动时把体素模型直接渲染成 UI 图标，保证卡牌与战场是同一套美术 */
export function renderIcons() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // 一次性离屏渲染器，用完即毁
  const size = 200, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 100), cache = {}, out = {};
  const G = (f, ...a) => { const k = f.name + a.join(); return cache[k] ||= f(...a).build(); };
  const Z = (k = 0, x = 0, y = 0, z = 0, s = 1, yaw = .35) => ({ g: G(M.zombieElite, k), x, y, z, s, yaw, tint: [.1, .02, .32] });
  const at = (f, x, y, z, s = 1, yaw = 0, pitch = 0, roll = 0, args = []) => ({ g: G(f, ...args), x, y, z, s, yaw, pitch, roll });
  const num = (t, x, y, z, s = 1) => ({ g: G(M.smallNum, t), x, y, z, s });
  const fan = (n, sc, r, f = M.rubberChicken) => Array.from({ length: n }, (_, i) => { const a = (i / (n - 1) - .5) * 2.3; return at(f, Math.sin(a) * r, Math.cos(a) * r * .8 - .6, 0, sc, .5, -.3, -a * .8); });
  const DEF = {
    human: [{ g: G(M.human, 1), tint: [.013, .28, 1], yaw: .35, x: 0, y: 0, z: 0, s: 1 }], zombie: [Z(0)],
    humanFull: [{ g: G(M.human, 0), tint: [.013, .28, 1], yaw: .5, x: -.2, y: 0, z: 0, s: 1 }, at(M.gunChicken, -.2, 0, 0, 1, .5)], zombieFull: [Z(1, 0, 0, 0, 1, -.45)],
    chicken: [at(M.rubberChicken, 0, 0, 0, 1, .7)], pizza: [at(M.pizza, 0, 0, 0, 1, .4, .75), at(M.flame, 1.0, -.3, -.6, .5)],
    speaker: [at(speakerOnly, 0, 0, 0, 1, .45)], plunger: [at(M.plunger, 0, 0, 0, 1, 1.0, -.7), at(M.burst, .1, .3, -1.2, .62)],
    bounce: [at(M.wallBlock, 1.15, 0, -.3, .9, -.5), at(M.bowlingBall, -.55, .2, .4, .92, .5)],
    size2: [at(M.bowlingBall, -.2, .1, -.3, 1.35, .4), at(M.bowlingBall, -1.35, -.75, 1, .5, .4), num('×2', .65, -1.15, 1.6, 1.15)],
    scatter: [...fan(5, .52, 1.35), num('+4', .1, -1.35, 1.2, 1)], lightning: [at(M.bolt, 0, 0, 0, 1, .35)],
    orbit: [...[0, 1, 2, 3, 4].map((i) => at(M.pizza, Math.sin(i * 1.257) * 1.4, Math.cos(i * 1.257) * 1.25 + .2, 0, .56, 0, .8)), num('+5', 0, -.25, 1.4, 1.05)],
    fire: [at(M.flame, 0, 0, 0, 1, .3)], blackhole: [at(M.blackhole, 0, 0, 0, 1, .2, .6)], freeze: [at(M.iceCube, 0, 0, 0, 1.1, .6)],
    cluster: [at(M.burst, 0, .1, -.6, 1.05), at(M.plunger, 0, .1, .4, .85, .9, -.6)],
    cart: [Z(0, 0, .62, 0, .9, .75), at(M.cart, 0, 0, 0, 1, .75)], pogo: [Z(2, 0, 1.3, 0, 1, .4), at(M.pogo, 0, 0, 0, 1, .4)],
    fridge: [Z(0, 0, 0, 0, 1, .4), at(M.fridgeBody, 0, 0, 0, 1, .4), at(M.fridgeDoor, 0, 0, 0, 1, .4)],
    split: [Z(2, 0, .5, -1.2, 1, .1), ...[-1.6, -.55, .55, 1.6].map((x, i) => ({ g: G(M.zombieSmall, i % 3), x, y: -.35, z: 1.5, s: .62, yaw: x * -.15 }))],
    belly: [Z(1, 0, 0, 0, 1, .35), at(M.discoBelly, 0, 0, 0, 1, .35)],
    pig: [at(M.pig, 0, 0, 0, 1, .7)], barrel: [at(M.barrel, 0, 0, 0, 1, .4, .3), at(M.flame, 1.6, .2, .4, .5)], skull: [Z(2, 0, 0, 0, 1, .2)], rv: [at(M.rvBase, 0, 0, 0, 1, -.5)],
  };
  function speakerOnly() { const v = M.rvBase(), o = new v.constructor(); for (const c of v.m.values()) if (c.x >= -20 && c.x < -10 && c.y >= 20 && c.z >= -5 && c.z < 6) o.m.set(o.m.size, { ...c }); const r = new v.constructor(); for (const c of o.m.values()) r.set(c.x + 15, c.y - 20, c.z, c.c, c.e); return r; }
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.setClearColor(0, 0); U.uDirect.value = 1;
  for (const k in DEF) {
    const parts = DEF[k], batches = [], bb = new THREE.Box3(), v = new THREE.Vector3(), e = new THREE.Euler(), m = new THREE.Matrix4(); scene.clear();
    for (const p of parts) { const b = new Batch(p.g, 1, 0, 0), t = p.tint || [1, 1, 1]; b.begin(); b.push(p.x, p.y, p.z, p.s, p.yaw || 0, p.pitch || 0, p.roll || 0, 0, 0, 0, 0, 0, ...t); b.end(); scene.add(b.mesh); batches.push(b);
      if (p.s > .1) { p.g.computeBoundingBox(); m.makeRotationFromEuler(e.set(p.pitch || 0, p.yaw || 0, p.roll || 0, 'YXZ')); const g = p.g.boundingBox; for (let i = 0; i < 8; i++) { v.set(i & 1 ? g.max.x : g.min.x, i & 2 ? g.max.y : g.min.y, i & 4 ? g.max.z : g.min.z).applyMatrix4(m).multiplyScalar(p.s); v.x += p.x; v.y += p.y; v.z += p.z; bb.expandByPoint(v); } } }
    if (k === 'human' || k === 'zombie' || k === 'skull') bb.min.y = bb.min.y + (bb.max.y - bb.min.y) * (k === 'human' ? .36 : .38);
    const c = bb.getCenter(new THREE.Vector3()), s = bb.getSize(v), R = Math.max(s.x, s.y * 1.02, 1) * .5, d = R / Math.tan(13 * Math.PI / 180) * 1.06 + s.z * .3;
    cam.position.set(c.x, c.y + d * .26, c.z + d * .97); cam.lookAt(c); cam.updateMatrixWorld(); U.uEye.value.copy(cam.position);
    renderer.render(scene, cam); out[k] = renderer.domElement.toDataURL('image/png'); for (const b of batches) { b.mat.dispose(); b.geo.dispose(); }
  }
  for (const g of Object.values(cache)) g.dispose();
  U.uDirect.value = 0; renderer.dispose(); renderer.forceContextLoss(); return out;
}
