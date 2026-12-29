import * as THREE from 'three';
import { U, LIGHT_GLSL } from './shared.js';
import { Batch } from './batch.js';
import * as M from '../voxel/models.js';
import { ARENA } from '../config.js';

/** 像素画路面：压暗的柏油十字路口 #0D101A */
function groundTexture() {
  const W = 384, H = 480, S = 8, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d');
  const X = (x) => Math.round(W / 2 + x * S), Z = (z) => Math.round((z + 34) * S);
  const R = (x, z, w, d, c) => { g.fillStyle = c; g.fillRect(X(x), Z(z), Math.round(w * S), Math.round(d * S)); };
  const speck = (x0, z0, w, d, cols, n) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(X(x0 + Math.random() * w), Z(z0 + Math.random() * d), 1 + (Math.random() * 3 | 0), 1 + (Math.random() * 2 | 0)); } };
  g.fillStyle = '#0d101a'; g.fillRect(0, 0, W, H); speck(-24, -34, 48, 60, ['#10131f', '#0b0d16', '#121522', '#0c0f18', '#0f121d'], 15000);
  // 四角人行道
  for (const [x, z, w, d] of [[-24, -34, 18.6, 22.5], [5.4, -34, 18.6, 22.5], [-24, 7.4, 18.6, 20], [5.4, 7.4, 18.6, 20]]) {
    R(x, z, w, d, '#10131f');
    for (let i = 0; i < w; i += 1.5) for (let j = 0; j < d; j += 1.5) { const v = Math.random(); R(x + i + .06, z + j + .06, 1.38, 1.38, v < .1 ? '#0c0f19' : v < .55 ? '#131726' : '#111523'); }
    const ex = x < 0 ? x + w - .4 : x, ez = z < 0 ? z + d - .4 : z; R(ex, z, .4, d, '#1d2236'); R(x, ez, w, .4, '#1d2236'); R(x < 0 ? ex + .4 : ex - .2, z, .2, d, '#0d0f18');
  }
  // 斑马线与车道线（低对比）
  for (let i = -4.8; i < 4.6; i += 1.5) { R(i, -10.9, .8, 2.6, '#191d2e'); R(i, 9.2, .8, 2.6, '#191d2e'); }
  for (let i = -10.6; i < 7; i += 1.5) { R(-9.2, i, 2.3, .8, '#181b2b'); R(6.9, i, 2.3, .8, '#181b2b'); }
  for (let z = -33; z < -12; z += 2.6) R(-.15, z, .3, 1.4, '#25232a'); for (let z = 12.6; z < 26; z += 2.6) R(-.15, z, .3, 1.4, '#25232a');
  // 井盖、裂缝、弹坑
  const disc = (x, z, r, c) => { g.fillStyle = c; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (i * i + j * j <= r * r) g.fillRect(X(x) + i, Z(z) + j, 1, 1); };
  for (const [x, z] of [[2.6, -14], [-3, 13.4], [9.4, -2.6]]) { disc(x, z, 7, '#0e1018'); disc(x, z, 6, '#171a29'); for (let i = -4; i <= 4; i += 2) { g.fillStyle = '#0c0e17'; g.fillRect(X(x) - 4, Z(z) + i, 9, 1); } }
  for (let k = 0; k < 26; k++) { let x = Math.random() * W, y = Math.random() * H; g.fillStyle = '#080a11'; for (let i = 0; i < 30; i++) { g.fillRect(x | 0, y | 0, 2, 1); x += Math.random() * 4 - 1.6; y += Math.random() * 4 - 1.8; } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  return t;
}
const GV = `varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`;
const GF = /* glsl */`
varying vec3 vW; uniform sampler2D uTex; uniform float uTime,uReal,uBeat,uRing;
${LIGHT_GLSL}
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 hue(float a){return .5+.5*cos(6.2831*(a+vec3(0.,.33,.67)));}
void main(){
  vec3 p=vW; vec2 px=(floor(p.xz*8.)+.5)/8.; vec3 q=vec3(px.x,0.,px.y);
  vec3 alb=texture2D(uTex,vec2((p.x/1.35+24.)/48.,1.-(p.z/1.35+34.)/60.)).rgb;
  float wet=smoothstep(.56,.70,ns(px*.33+7.)*.7+ns(px*.9)*.3);
  vec3 n=vec3(0.,1.,0.), V=normalize(uEye-p), c=alb*(baseLight(n)*1.25+vec3(.10))*(1.-wet*.45);
  vec3 R=reflect(-V,normalize(vec3((ns(p.xz*2.+uTime*.3)-.5)*.10,1.,(ns(p.zx*2.-uTime*.3)-.5)*.10)));
  for(int i=0;i<${11};i++){ vec3 d=uLP[i].xyz-q; float l=length(d), a=clamp(1.-l/uLP[i].w,0.,1.); a*=a; vec3 L=d/l;
    c+=uLC[i]*a*(alb*2.1+.012)*(.3+.7*L.y); vec3 L2=normalize(uLP[i].xyz-p); c+=uLC[i]*a*pow(max(dot(R,L2),0.),18.)*(.04+wet*.4); }
  c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.55,.42,.78)+vec3(.016,.0,.007),uBlood*.55); c+=wet*mix(vec3(.001,.002,.005),vec3(.012,.001,.004),uBlood);
  // 防守圈内：微亮的深蓝金属网格地台；圈外保持漆黑
  float r=length(px); 
  if(r<uRing+.35){ vec2 f=abs(fract(p.xz*1.25)-.5); float seam=smoothstep(.40,.5,max(f.x,f.y)), bolt=step(.36,min(f.x,f.y))*step(max(f.x,f.y),.46);
    float k=h(floor(p.xz*1.25)), pulse=1.-fract(uBeat), inn=1.-smoothstep(uRing-.12,uRing,r);
    vec3 plate=mix(vec3(.018,.060,.155),vec3(.030,.092,.22),k)*(1.+.35*(1.-r/uRing));
    plate+=vec3(.05,.22,.55)*seam*(.35+.35*pulse)+vec3(.2,.4,.7)*bolt*.25; plate+=vec3(.30,.17,.03)*pow(max(0.,1.-r/(uRing*.85)),1.5)*(.8+.3*pulse);
    c=mix(c,plate,inn); c+=vec3(.10,.50,1.25)*smoothstep(.17,.05,abs(r-uRing))*(.75+.35*pulse); }
  c+=vec3(.02,.09,.24)*exp(-max(r-uRing,0.)*2.2)*step(uRing,r);
  gl_FragColor=safe(c);
}`;

export class Env {
  constructor(scene) {
    this.scene = scene;
    const g = new THREE.PlaneGeometry(64.8, 81); g.rotateX(-Math.PI / 2); g.translate(0, 0, -5.4);
    this.ring = { value: 4.2 };
    this.ground = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: GV, fragmentShader: GF, uniforms: { ...U, uTex: { value: groundTexture() }, uRing: this.ring } }));
    scene.add(this.ground);
    const K = 1.35; // 场景随镜头一起外扩
    const put = (vox, list, vs) => { const b = new Batch(vox.build(vs), list.length); b.begin(); for (const [x, y, z, s = 1, yaw = 0] of list) b.push(x * K, y * K, z * K, s * (vs ? K : 1.1), yaw); b.end(); scene.add(b.mesh); return b; };
    // 楼群
    [[-11.5, -25.5, 18, 15, 12], [-3.4, -28.5, 13, 21, 12], [4.2, -28.2, 14, 17, 12], [12, -25.8, 18, 18, 12], [-15.6, -12, 12, 12, 20], [15.6, -11, 12, 14, 20], [-15.2, 4, 12, 9, 16], [15.2, 4.5, 12, 8, 16], [-14.6, 15, 12, 7, 14], [14.6, 15.5, 12, 7, 14]]
      .forEach(([x, z, w, h, d], i) => put(M.building(i + 3, w, h, d), [[x, 0, z]], .5));
    put(M.neonSign('BOOM', 0x4a3a66, 0x3a2e54), [[-10.4, 8.8, -21.9, 1, 0]], .17);
    put(M.neonSign('PIZZA', 0x5a5a78, 0x44465f), [[11.0, 9.3, -22.2, 1, 0]], .15);
    put(M.neonSign('DISCO', 0x44607e, 0x3a4668), [[4.4, 10.3, -24.7, 1, 0]], .15);
    // 街道小物
    put(M.lamp(0x6a7aa8), [[-5.9, 0, -12.3, 1, .6], [5.9, 0, -12.3, 1, -.6]]); put(M.lamp(0x6a7aa8), [[-10.6, 0, 7.9, .9, 2.4], [10.6, 0, 7.9, .9, -2.4]]);
    put(M.wreck(0x2a2438), [[-10.6, 0, -5.4, 1, 1.2]]); put(M.wreck(0x1f2a3c), [[10.4, 0, 3.2, 1, -1.9]]); put(M.wreck(0x2a2a34), [[3.8, 0, -21.5, 1, .5]]);
    put(M.barrier(), [[-2.6, 0, 16.6, 1, .15], [1.2, 0, 17.2, 1, -.2], [4.8, 0, 16.2, 1, .3], [-6, 0, 17.4, 1, -.3], [-4.6, 0, -20.5, 1, .2], [0, 0, -21.5, 1, -.1], [10.6, 0, -8.8, .9, 1.4], [-10.9, 0, 1.6, .9, 1.7]]);
    put(M.hydrant(), [[-10.6, 0, -11.6], [6.0, 0, 8.4], [-6.0, 0, 13.8]]); put(M.trash(), [[10.7, 0, -11.2, 1, -1.4], [-10.9, 0, 12.8, 1, 1.2]]);
    put(M.rubble(1), [[-9.6, 0, 6.4], [9.8, 0, -7.2, 1, 2], [-3.4, 0, 18.3, 1.2, 1], [7.4, 0, 17.6, 1.2, 3]]); put(M.rubble(5), [[2.8, 0, 18.6, 1.3, 2], [-8.6, 0, 16.9, 1.2], [9.9, 0, 13.6, 1, 1]]);
    // 母巢
    this.nests = new Batch(M.nest().build(.14), 4); scene.add(this.nests.mesh);
    this.nestFx = ARENA.nests.map(() => ({ flash: 0, sq: 0 }));
    // 影子
    this.shadow = new Shadows(scene); this.ringT = 4.2;
  }
  update(dt, t, beat) {
    this.ring.value += (this.ringT - this.ring.value) * Math.min(1, dt * 4); this.nests.begin();
    ARENA.nests.forEach((n, i) => { const f = this.nestFx[i]; f.flash = Math.max(0, f.flash - dt * 9); f.sq *= Math.exp(-6 * dt); f.w = (f.w || 0) + dt * 24;
      this.nests.push(n.x, 0, n.z, 1, Math.atan2(-n.x * .55, Math.abs(n.z) * (n.z > 0 ? .5 : 1)), 0, 0, 0, f.flash, 0, 0, 0, 1, 1, 1, 0, 0, Math.sin(f.w) * f.sq * .22 + Math.sin(t * 2 + i) * .012); });
    this.nests.end();
  }
}

/** 脚底贴花：0 软影 · 1 人类实心蓝光圈 · 2 丧尸绿毒圈 */
class Shadows {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.d = new Float32Array(480 * 4); this.a = new THREE.InstancedBufferAttribute(this.d, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('i0', this.a); this.g = g; this.n = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime },
      vertexShader: `attribute vec4 i0; varying vec2 v; varying float a,k; void main(){v=position.xz;k=floor(i0.w);a=fract(i0.w);gl_Position=projectionMatrix*viewMatrix*vec4(i0.x+position.x*i0.z,.04+k*.01,i0.y+position.z*i0.z,1.);}`,
      fragmentShader: `varying vec2 v; varying float a,k; uniform float uTime; void main(){ float d=length(v); if(d>1.) discard;
        if(k<.5) gl_FragColor=vec4(.0,.002,.01,smoothstep(1.,.45,d)*a);
        else if(k<1.5) gl_FragColor=vec4(mix(vec3(.02,.20,.75),vec3(.25,.75,1.5),smoothstep(.68,.9,d)),a);
        else { float w=.82+.10*sin(atan(v.y,v.x)*5.+uTime*4.); if(d>w) discard; float e=smoothstep(w-.26,w-.06,d); gl_FragColor=vec4(mix(vec3(.01,.10,.02),vec3(.18,1.35,.08),e),a*(.55+.45*e)); } }` }));
    m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  }
  begin() { this.n = 0; }
  push(x, z, r, y = 0, kind = 0) { if (this.n >= 480) return; const o = this.n++ * 4; this.d[o] = x; this.d[o + 1] = z; this.d[o + 2] = r; this.d[o + 3] = kind + Math.min(.95, (kind ? .92 : .72) / (1 + Math.max(0, y) * .45)); }
  end() { this.g.instanceCount = this.n; this.a.addUpdateRange(0, this.n * 4); this.a.needsUpdate = true; }
}
