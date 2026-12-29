import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { U } from './shared.js';
import { clamp } from '../util.js';

const FINAL = {
  uniforms: { tDiffuse: { value: null }, uChroma: { value: 0 }, uFlash: { value: 0 }, uFever: U.uFever, uAlarm: U.uAlarm, uBlood: U.uBlood, uReal: U.uReal, uTint: { value: new THREE.Vector3() }, uDesat: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader: /* glsl */`varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uFever,uChroma,uFlash,uAlarm,uBlood,uReal,uDesat; uniform vec3 uTint;
  void main(){ vec2 d=vUv-.5; vec3 c; float k=uChroma*.018;
    if(k>.0004){ c.r=texture2D(tDiffuse,vUv-d*k*2.).r; c.g=texture2D(tDiffuse,vUv).g; c.b=texture2D(tDiffuse,vUv+d*k*2.).b; } else c=texture2D(tDiffuse,vUv).rgb;
    float v=smoothstep(.95,.32,length(d*vec2(1.25,.98))); c*=mix(.42,1.,v);
    c*=mix(1.,.38,smoothstep(.2,.0,vUv.y)); c*=mix(1.,.5,smoothstep(.86,1.,vUv.y));      // 顶/底 UI 衬底
    float ed=(1.-v)*(1.-v); c=mix(c,c*vec3(1.1,.35,.5),ed*uBlood*.7); c+=vec3(.34,.0,.03)*ed*uBlood*(.4+.6*pow(.5+.5*sin(uReal*6.7),3.));                // 血月警报边框
    c+=vec3(.55,.26,.02)*ed*ed*uFever*(.5+.5*sin(uReal*26.8));
    c+=uTint*ed*uAlarm*.55*(.5+.5*sin(uReal*11.));
    c=max(c-.012,0.); c=1.-exp(-c*1.42); c=mix(c,c*c*(3.-2.*c),.35); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.24-uDesat); c=mix(c,vec3(1.),uFlash);
    gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`,
};
const QUALITY = [
  { dpr: 2, msaa: 4, bloom: .5, dens: 1 }, { dpr: 1.5, msaa: 2, bloom: .5, dens: .85 }, { dpr: 1.1, msaa: 0, bloom: .4, dens: .65 }, { dpr: .8, msaa: 0, bloom: .4, dens: .5 },
];

export class Stage {
  constructor(canvas, wrap) {
    this.wrap = wrap;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x05060f);
    this.camera = new THREE.PerspectiveCamera(32, 9 / 16, 20, 220);
    this.D = 90; this.pitch = 58 * Math.PI / 180; this.look = new THREE.Vector3(0, 0, -.8);
    this.zoom = 1; this.q = 0; this.auto = true; this.acc = 0; this.frames = 0; this.good = 0;
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .15, .42, 1.25);
    const set = this.bloom.setSize.bind(this.bloom); this.bloom.setSize = (w, h) => set(w * this.bScale * 1, h * this.bScale * 1);
    this.composer.addPass(this.bloom);
    this.final = new ShaderPass(FINAL); this.composer.addPass(this.final);
    this.fu = this.final.uniforms; this.fu.uAlarm = U.uAlarm; this.fu.uFever = U.uFever; this.fu.uBlood = U.uBlood; this.fu.uReal = U.uReal; this.final.material.uniforms = this.fu;
    this.setQuality(Math.min(devicePixelRatio, 2) >= 2 && innerWidth < 600 ? 1 : 0);
    new ResizeObserver(() => this.resize()).observe(wrap);
  }
  setQuality(q) {
    this.q = clamp(q, 0, 3); const s = QUALITY[this.q]; this.bScale = s.bloom; this.density = s.dens;
    for (const t of [this.composer.renderTarget1, this.composer.renderTarget2]) { t.samples = s.msaa; t.dispose(); }
    this.resize();
  }
  resize() {
    const w = this.wrap.clientWidth || 2, h = this.wrap.clientHeight || 2, s = QUALITY[this.q], dpr = Math.min(devicePixelRatio || 1, s.dpr);
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(dpr); this.composer.setSize(w, h);
    // 固定横向视野：任何竖屏比例下环形火力圈的左右半径都不变
    const t = Math.tan(16 * Math.PI / 180) * (9 / 16); this.camera.aspect = w / h; this.baseFov = 2 * Math.atan(t / (w / h)) * 180 / Math.PI;
    U.uPx.value = h * dpr / (2 * Math.tan(this.baseFov * Math.PI / 360));
  }
  /** 帧率自适应画质 */
  tune(ms) {
    if (!this.auto || document.hidden) return;
    this.acc += ms; if (++this.frames < 90) return;
    const a = this.acc / this.frames; this.acc = this.frames = 0;
    if (a > 21 && this.q < 3) this.setQuality(this.q + 1);
  }
  project(x, y, z, out) { _v.set(x, y, z).project(this.camera); out.x = (_v.x * .5 + .5) * this.w; out.y = (.5 - _v.y * .5) * this.h; return out; }
  render(fx, t, rdt) {
    const c = this.camera, s = fx.shake * fx.shake * .75, D = this.D * this.zoom * (1 - fx.punch * .055);
    c.fov = this.baseFov; c.updateProjectionMatrix();
    const n = (k) => Math.sin(t * 47 + k * 13.7) * .6 + Math.sin(t * 71 + k * 5.1) * .4;
    const sway = Math.sin(t * .22) * .02;
    c.position.set(this.look.x + Math.sin(sway) * D * Math.cos(this.pitch) + n(1) * s, D * Math.sin(this.pitch) + n(2) * s, this.look.z + D * Math.cos(this.pitch) + n(3) * s);
    c.lookAt(this.look.x + n(4) * s * .6, this.look.y, this.look.z + n(5) * s * .6); c.rotateZ(n(6) * s * .012);
    U.uEye.value.copy(c.position); c.updateMatrixWorld();
    this.fu.uChroma.value = clamp(fx.chroma, 0, 1.2); this.fu.uFlash.value = clamp(fx.flash, 0, .85);
    this.composer.render(rdt);
  }
}
const _v = new THREE.Vector3();
