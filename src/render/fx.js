import * as THREE from 'three';
import { U, NL, LIGHT_GLSL, SAFE, rgb } from './shared.js';
import { rand, irand, TAU, pick } from '../util.js';

/** 环形写入的 GPU 粒子池：CPU 只在出生时写一次，运动全部在着色器里解析求解 */
class Ring {
  constructor(max, attrs, base, mat) {
    this.max = max; this.stride = attrs * 4; this.i = 0; this.dirty = 0;
    this.data = new Float32Array(max * this.stride);
    for (let i = 0; i < max; i++) this.data[i * this.stride + 3] = -999;
    this.points = !base;
    const g = this.points ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry();
    this.buf = this.points ? new THREE.InterleavedBuffer(this.data, this.stride) : new THREE.InstancedInterleavedBuffer(this.data, this.stride, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    if (base) { g.index = base.index; for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.instanceCount = max; }
    for (let i = 0; i < attrs; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4));
    if (this.points) g.setAttribute('position', new THREE.InterleavedBufferAttribute(this.buf, 3, 0));
    this.mesh = this.points ? new THREE.Points(g, mat) : new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  slot() { const o = this.i * this.stride; this.i = (this.i + 1) % this.max; this.dirty = Math.min(this.max, this.dirty + 1); return o; }
  flush() {
    if (!this.dirty) return;
    const s = this.i - this.dirty, S = this.stride;
    if (s >= 0) this.buf.addUpdateRange(s * S, this.dirty * S);
    else { this.buf.addUpdateRange((s + this.max) * S, -s * S); if (this.i) this.buf.addUpdateRange(0, this.i * S); }
    this.buf.needsUpdate = true; this.dirty = 0;
  }
}

const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const CUBE_V = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uTime; varying vec3 vC; varying float vE; varying vec3 vN; varying vec3 vW;
${LIGHT_GLSL}
mat3 rot(vec3 k,float a){float c=cos(a),s=sin(a);vec3 t=(1.-c)*k;return mat3(t.x*k.x+c,t.x*k.y+s*k.z,t.x*k.z-s*k.y,t.y*k.x-s*k.z,t.y*k.y+c,t.y*k.z+s*k.x,t.z*k.x+s*k.y,t.z*k.y-s*k.x,t.z*k.z+c);}
void main(){
  float age=uTime-a0.w, life=a1.w; if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
  float k=age/life, s=a3.x, g=a3.y; vec3 p; float spin; vC=a2.rgb; vE=a2.a;
  if(a3.z<.5){ // 弹跳碎块：解析两次落地反弹
    float fl=s*.5, h=max(a0.y-fl,0.), vy=a1.y, t1=(vy+sqrt(vy*vy+2.*g*h))/g, vi=sqrt(vy*vy+2.*g*h);
    vec2 v=a1.xz; vec2 xz; float y;
    float v1=vi*.46,T1=2.*v1/g,v2=vi*.2,T2=2.*v2/g;
    if(age<t1){ y=h+vy*age-.5*g*age*age; xz=v*age; spin=age; }
    else if(age<t1+T1){ float t=age-t1; y=v1*t-.5*g*t*t; xz=v*(t1+t*.6); spin=t1+t*.6; }
    else if(age<t1+T1+T2){ float t=age-t1-T1; y=v2*t-.5*g*t*t; xz=v*(t1+T1*.6+t*.3); spin=t1+T1*.6+t*.3; }
    else { y=0.; xz=v*(t1+T1*.6+T2*.3); spin=t1+T1*.6+T2*.3; }
    p=vec3(a0.x+xz.x,y+fl,a0.z+xz.y); s*=1.-smoothstep(.72,1.,k); spin*=7.+a3.w*9.;
  } else { // 火球 → 浓烟
    float d=(1.-exp(-3.5*age))/3.5; p=a0.xyz+a1.xyz*d+vec3(0.,-g*age*age*.5,0.); p.y=max(p.y,s*.3);
    s*=smoothstep(0.,.12,k)*(1.-smoothstep(.35,1.,k))*(1.+k*.7); spin=age*2.5+a3.w*6.;
    if(a3.z<1.5){ vC=mix(a2.rgb,vec3(.035,.035,.05),smoothstep(.12,.5,k)); vE=a2.a*(1.-smoothstep(.05,.42,k)); } else { vC=mix(a2.rgb,a2.rgb*vec3(.7,.22,.3),smoothstep(.2,.8,k)); vE=a2.a*(1.-k*.75); s*=1.-k*.5; }
  }
  mat3 m=rot(normalize(vec3(sin(a3.w*40.),cos(a3.w*23.)+.3,sin(a3.w*71.+1.))),spin);
  vec3 w=p+m*(position*s); vN=m*normal; vW=w;
  vC=vC*(baseLight(vN)+pointLights(w,vN)*.8)+vC*vE; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const CUBE_F = SAFE + `varying vec3 vC; void main(){ gl_FragColor=safe(vC);} `;

const SPARK_V = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uTime,uPx; varying vec4 vC;
void main(){ float age=uTime-a0.w, life=a1.w; if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  float k=age/life, dr=a3.z; vec3 p=a0.xyz+a1.xyz*(1.-exp(-dr*age))/dr-vec3(0.,a3.y*age*age*.5,0.);
  if(a3.y>0.) p.y=max(p.y,.06);
  vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
  gl_PointSize=max(1.,a3.x*(1.-k*k)*uPx/-mv.z); vC=vec4(a2.rgb*(1.-k)*(1.+.6*sin(age*40.+a3.w*50.)*step(.5,a3.w)),1.); }`;
const SPARK_F = SAFE + `varying vec4 vC; void main(){ gl_FragColor=safe(vC.rgb);} `;

const DECAL_V = /* glsl */`
attribute vec4 a0,a1,a2; uniform float uTime; varying vec2 vP; varying vec4 vC; varying float vK,vS,vR;
void main(){ float age=uTime-a0.w, life=a1.w; if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
  vK=age/life; vS=a2.z; vR=a2.w; float r=mix(a2.x,a2.y,vS>2.5?smoothstep(0.,.03,vK):1.-pow(1.-vK,vS>1.5?1.:2.6)); vC=vec4(a1.rgb,r);
  vP=position.xy*r; gl_Position=projectionMatrix*viewMatrix*vec4(a0.x+position.x*r,a0.y,a0.z+position.y*r,1.); }`;
const RING_F = SAFE + /* glsl */`
varying vec2 vP; varying vec4 vC; varying float vK,vS,vR; uniform float uTime;
void main(){ vec2 q=(floor(vP/.125)+.5)*.125; float d=length(q)/vC.a, a=0.;
  if(d>1.) discard;
  if(vS<.5){ float w=mix(.34,.1,vK); a=smoothstep(1.-w,1.-w*.35,d)*step(d,.985)*(1.-vK)*1.6; a+=smoothstep(.2,1.,d)*.16*(1.-vK); }
  else if(vS<1.5){ a=(1.-d)*(1.-vK)*(1.-vK)*1.5; }
  else { float an=atan(q.y,q.x); a=pow(max(0.,.5+.5*sin(an*3.+log(d+.02)*7.+uTime*13.)),2.5)*smoothstep(0.,.25,d)*(1.-d)*3.*smoothstep(0.,.15,vK)*(1.-smoothstep(.85,1.,vK)); }
  gl_FragColor=safe(vC.rgb*a); }`;
const GOO_F = /* glsl */`
varying vec2 vP; varying vec4 vC; varying float vK,vS,vR;
void main(){ vec2 q=(floor(vP/.125)+.5)*.125; float an=atan(q.y,q.x), d=length(q)/vC.a;
  float e=.62+.16*sin(an*3.+vR*9.)+.13*sin(an*7.+vR*31.); if(d>e) discard; float a=(1.-smoothstep(.85,1.,vK));
  float edge=smoothstep(e-.22,e,d); gl_FragColor=vec4(vC.rgb*(.34+edge*.55),a*.8); }`;

const SEG_V = /* glsl */`
attribute vec4 a0,a1,a2,a3; uniform float uTime; varying vec3 vC;
void main(){ float age=uTime-a0.w, life=a3.x; if(age<0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 A=a0.xyz,B=a1.xyz,d=B-A; float L=max(length(d),.001); vec3 z=d/L, x=normalize(cross(abs(z.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),z)), y=cross(z,x);
  float k=age/life, w=a1.w*(1.-k*k); vec3 p=A+z*(position.z+.5)*L+(x*position.x+y*position.y)*w;
  vC=a2.rgb*(1.-k); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;

/** 逐帧填充的发光条带：曳光拖尾 / 激光 / 十字枪口焰。kind 0 = 头亮尾淡，1 = 两端对称 */
class Trails {
  constructor(scene, max = 1100) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);
    this.d = new Float32Array(max * 12); this.b = new THREE.InstancedInterleavedBuffer(this.d, 12, 1).setUsage(THREE.DynamicDrawUsage); ['a0', 'a1', 'a2'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.b, 4, i * 4)));
    this.g = g; this.max = max; this.n = 0; g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...ADD, vertexShader: `attribute vec4 a0,a1,a2; varying vec2 v; varying vec4 c; void main(){ v=position.xy; c=a2; vec2 d=a1.xy, p=a0.xz-d*a1.z*position.y+vec2(d.y,-d.x)*position.x*a1.w; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,a0.y,p.y,1.); }`,
      fragmentShader: SAFE + `varying vec2 v; varying vec4 c; void main(){ float x=abs(v.x), l=c.a<.5?pow(1.-v.y,1.6):pow(max(0.,1.-abs(v.y*2.-1.)),1.4); float core=smoothstep(.42,.05,x), halo=pow(1.-x,2.2); gl_FragColor=safe((c.rgb*halo*.75+(c.rgb*.5+vec3(1.1))*core)*l); }` }));
    m.frustumCulled = false; m.renderOrder = 8; scene.add(m);
  }
  begin() { this.n = 0; }
  /** (x,y,z) 为头部，(dx,dz) 为单位飞行方向 */
  push(x, y, z, dx, dz, len, w, r, g, b, kind = 0) { if (this.n >= this.max) return; const d = this.d; let o = this.n++ * 12; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 4] = dx; d[o + 5] = dz; d[o + 6] = len; d[o + 7] = w; d[o + 8] = r; d[o + 9] = g; d[o + 10] = b; d[o + 11] = kind; }
  end() { this.g.instanceCount = this.n; if (this.n) { this.b.addUpdateRange(0, this.n * 12); this.b.needsUpdate = true; } }
}

export class FX {
  constructor(scene) {
    const box = new THREE.BoxGeometry(1, 1, 1); box.deleteAttribute('uv');
    const quad = new THREE.BufferGeometry(); // XZ 平面，朝上
    quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 2, 1, 0, 3, 2]);
    const M = (v, f, o = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: U, ...o });
    this.cubes = new Ring(8000, 4, box, M(CUBE_V, CUBE_F));
    this.sparks = new Ring(6000, 4, null, M(SPARK_V, SPARK_F, ADD));
    this.goo = new Ring(1100, 3, quad, M(DECAL_V, GOO_F, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    this.rings = new Ring(140, 3, quad, M(DECAL_V, RING_F, ADD));
    this.segs = new Ring(900, 4, box, M(SEG_V, CUBE_F, ADD));
    this.pools = [this.goo, this.cubes, this.rings, this.segs, this.sparks];
    this.pools.forEach((p, i) => { p.mesh.renderOrder = p === this.cubes ? 0 : 5 + i; scene.add(p.mesh); });
    this.lights = Array.from({ length: NL - 5 }, () => ({ t: 0, life: 1, i: 0, c: [0, 0, 0] }));
    this.trails = new Trails(scene); this.budget = 400;
    this.density = 1; this.calm = 1; // calm: 后期尸海密集时收敛碎块数量
    this.shake = 0; this.chroma = 0; this.flash = 0; this.punch = 0; this.hitstop = 0;
  }
  get now() { return U.uTime.value; }

  cube(x, y, z, vx, vy, vz, c, e, size, life, grav = 22, mode = 0) {
    const d = this.cubes.data; let o = this.cubes.slot();
    d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = this.now; d[o++] = vx; d[o++] = vy; d[o++] = vz; d[o++] = life;
    d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = e; d[o++] = size; d[o++] = grav; d[o++] = mode; d[o] = Math.random();
  }
  spark(x, y, z, vx, vy, vz, c, size, life, grav = 0, drag = 2) {
    const d = this.sparks.data; let o = this.sparks.slot();
    d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = this.now; d[o++] = vx; d[o++] = vy; d[o++] = vz; d[o++] = life;
    d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = 1; d[o++] = size; d[o++] = grav; d[o++] = drag; d[o] = Math.random();
  }
  /** style: 0 冲击环 1 光斑 2 漩涡 */
  ring(x, z, r0, r1, hex, life = .5, style = 0, m = 1.4, y = .09) {
    const d = this.rings.data, c = rgb(hex, m); let o = this.rings.slot();
    d[o++] = x; d[o++] = y; d[o++] = z; d[o++] = this.now; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = life; d[o++] = r0; d[o++] = r1; d[o++] = style; d[o] = Math.random();
  }
  splat(x, z, r, hex = 0x39ff14, life = 2.2) {
    const d = this.goo.data, c = rgb(hex, .42); let o = this.goo.slot();
    d[o++] = x; d[o++] = .05 + Math.random() * .02; d[o++] = z; d[o++] = this.now; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = life; d[o++] = r * .3; d[o++] = r; d[o++] = 3; d[o] = Math.random();
  }
  seg(ax, ay, az, bx, by, bz, w, c, life) {
    const d = this.segs.data; let o = this.segs.slot();
    d[o++] = ax; d[o++] = ay; d[o++] = az; d[o++] = this.now; d[o++] = bx; d[o++] = by; d[o++] = bz; d[o++] = w; d[o++] = c[0]; d[o++] = c[1]; d[o++] = c[2]; d[o++] = 0; d[o] = life;
  }
  light(x, y, z, hex, i = 3, r = 7, life = .35) {
    let b = this.lights[0], bs = 1e9;
    for (const l of this.lights) { const s = l.t > 0 ? l.i * l.t / l.life : -1; if (s < bs) { bs = s; b = l; } }
    if (bs > i) return;
    Object.assign(b, { x, y, z, r, i, life, t: life, c: rgb(hex) });
  }
  addShake(a) { this.shake = Math.min(1.5, this.shake + a); }

  /* ── 组合特效 ── */
  goreColors = [rgb(0x39ff14), rgb(0x2ecc71), rgb(0x1fa63a), rgb(0x7a2fc4)];
  jelly(x, y, z, n, power = 1, kx = 0, kz = 0, size = .2) {
    n = n * this.density | 0; if (this.budget < n) n = 4; this.budget -= n; // 每秒碎块预算：尸海成片爆裂时自动降到每只 4 颗
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(1, 4.5) * power, k = rand(.35, 1.5), bone = Math.random() < .16;
      this.cube(x + rand(-.3, .3), y + rand(.2, .9), z + rand(-.3, .3), Math.cos(a) * s + kx * k, rand(3, 11) * power ** .5, Math.sin(a) * s + kz * k,
        bone ? [.95, .95, .88] : pick(this.goreColors), bone ? .15 : .55, size * rand(.6, 1.45), rand(.9, 1.7));
    }
    for (let i = 0; i < n * .3; i++) { const a = rand(TAU), s = rand(2, 8) * power; this.spark(x, y + .6, z, Math.cos(a) * s + kx, rand(1, 6), Math.sin(a) * s + kz, [.25, 1.6, .12], .2, rand(.25, .5), 6, 3); }
  }
  explode(x, y, z, r, hex = 0xff7a1a, { smoke = true, light = true } = {}) {
    const n = (10 + r * 9) * this.density | 0, c = rgb(hex), toxic = c[1] > c[0] * 2 || c[2] > c[1] * 2.5, hot = rgb(toxic ? 0xb6ff3a : 0xffd23a); // 绿/紫 = 丧尸爆炸，其余为人类金橙
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), el = rand(-.1, 1.3), s = rand(1.5, 5.2) * r;
      this.cube(x, y + .3, z, Math.cos(a) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(a) * Math.cos(el) * s, i % 3 ? c : hot, 2.3, rand(.3, .62) * Math.sqrt(r), rand(.35, smoke ? .85 : .55), -1.5, smoke && i % 5 < 2 ? 1 : 2);
    }
    for (let i = 0; i < n * 1.3; i++) { const a = rand(TAU), s = rand(3, 10) * Math.sqrt(r); this.spark(x, y + .4, z, Math.cos(a) * s, rand(2, 11), Math.sin(a) * s, i % 2 ? (toxic ? [.7, 2.2, .3] : [2.4, 1.5, .4]) : [c[0] * 2.5, c[1] * 2.5, c[2] * 2.5], rand(.14, .3), rand(.35, .9), 9, 2); }
    this.ring(x, z, r * .3, r * 1.7, hex, .42); this.ring(x, z, r * 1.3, r * 1.5, toxic ? 0x8bff5a : 0xffd890, .16, 1, 1.6);
    if (light) this.light(x, y + 1.5, z, hex, 3 + r * .8, 5 + r * 2.4, .38);
  }
  firework(x, y, z, r) {
    const cols = [0xffb800, 0xff8a00, 0xffffff, 0xffd873];
    for (let k = 0; k < 2; k++) { const c = rgb(pick(cols), 2.4), n = 26 * this.density | 0;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, el = rand(.05, 1.2), s = r * rand(3.2, 4.4); this.spark(x, y + .6, z, Math.cos(a) * Math.cos(el) * s, Math.sin(el) * s, Math.sin(a) * Math.cos(el) * s, c, .27, rand(.5, .95), 3.5, 2.8); } }
    const n = 12 * this.density; for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(1, 5) * r * .6; this.cube(x, y + .4, z, Math.cos(a) * s, rand(4, 10), Math.sin(a) * s, rgb(pick(cols)), .9, rand(.12, .24), rand(.8, 1.4)); }
  }
  lightning(ax, ay, az, bx, by, bz, c = [.35, 2.3, 3]) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.min(7, L * 1.4 | 0)); let px = ax, py = ay, pz = az;
    for (let i = 1; i <= n; i++) { const t = i / n, j = i === n ? 0 : .42; const x = ax + (bx - ax) * t + rand(-j, j), y = ay + (by - ay) * t + rand(-j, j) + Math.sin(t * 3.14) * .5, z = az + (bz - az) * t + rand(-j, j);
      this.seg(px, py, pz, x, y, z, .13, c, .2); px = x; py = y; pz = z; }
  }
  pillar(x, z, hex, w = 1.1, h = 16) {
    const c = rgb(hex, 1.1); this.seg(x, 0, z, x, h, z, w, c, .55); this.seg(x, 0, z, x, h, z, w * .4, [1.4, 1.4, 1.4], .4);
    this.ring(x, z, .2, w * 1.9, hex, .5); for (let i = 0; i < 12; i++) this.spark(x + rand(-w, w) * .5, rand(.2, 1), z + rand(-w, w) * .5, 0, rand(3, 9), 0, rgb(hex, 2), .2, rand(.4, .8), 0, 1.4);
  }
  ice(x, y, z, n = 12) { n = n * this.density | 0; for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(2, 6.5); this.cube(x, y + .6, z, Math.cos(a) * s, rand(3, 9), Math.sin(a) * s, i % 3 ? [.3, .75, 1] : [.95, 1, 1], .7, rand(.13, .34), rand(.8, 1.4)); } }
  metal(x, y, z, n = 8, hex = 0xffd23a) { const c = rgb(hex, 2.2); for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(3, 9); this.spark(x, y, z, Math.cos(a) * s, rand(1, 7), Math.sin(a) * s, c, .15, rand(.2, .45), 10, 2); } }

  update(dt, rdt) {
    this.budget = Math.min(500, this.budget + 1700 * this.density * dt);
    for (let i = 0; i < this.lights.length; i++) { const l = this.lights[i], k = i + 5; l.t = Math.max(0, l.t - dt); const f = l.t > 0 ? l.i * (l.t / l.life) : 0; if (f) U.uLP.value[k].set(l.x, l.y, l.z, l.r); U.uLC.value[k].set(l.c[0] * f, l.c[1] * f, l.c[2] * f); }
    this.shake = Math.max(0, this.shake - rdt * (1.2 + this.shake * 2.2)); this.chroma = Math.min(1.1, this.chroma) * Math.exp(-9 * rdt); this.flash *= Math.exp(-7 * rdt); this.punch *= Math.exp(-7 * rdt); this.hitstop = Math.max(0, this.hitstop - rdt);
    for (const p of this.pools) p.flush();
  }
}
