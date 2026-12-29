import * as THREE from 'three';
export const NL = 11; // 点光源数量：4 母巢 + 1 房车 + 6 动态爆炸光
/** 全场景共享 uniform */
export const U = {
  uTime: { value: 0 }, uReal: { value: 0 }, uBeat: { value: 0 }, uBlood: { value: 0 }, uAlarm: { value: 0 }, uFever: { value: 0 },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -50, 0, 1)) },
  uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uBeam: { value: [new THREE.Vector4(0, 0, 1, 0), new THREE.Vector4(0, 0, 1, 0)] }, uBeamK: { value: 0 },
  uEye: { value: new THREE.Vector3() }, uDirect: { value: 0 }, uPx: { value: 1 },
};
/** 单个 NaN/Inf 像素会被泛光扩散成整屏黑帧，所有片元输出都要过一遍 */
export const SAFE = `vec4 safe(vec3 c){ return (any(isnan(c))||any(isinf(c)))?vec4(0.,0.,0.,1.):vec4(clamp(c,0.,12.),1.); }\n`;
export const LIGHT_GLSL = SAFE + /* glsl */`
uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform float uBlood; uniform vec3 uEye;
uniform vec4 uBeam[2]; uniform float uBeamK;
vec3 beams(vec2 p){ // 车灯锥光：xy=灯位 zw=朝向
  float k=0.; for(int i=0;i<2;i++){ vec2 d=p-uBeam[i].xy; float l=length(d), a=dot(d/max(l,.01),uBeam[i].zw); k+=smoothstep(.955,.982,a)*(.55+.45*smoothstep(.98,1.,a))*pow(clamp(1.-l/21.,0.,1.),.8)*smoothstep(.0,.8,l); }
  return vec3(1.7,1.14,.3)*k*uBeamK; }
vec3 pointLights(vec3 p, vec3 n){
  vec3 c=vec3(0.);
  for(int i=0;i<${NL};i++){ vec3 d=uLP[i].xyz-p; float l=length(d); float a=clamp(1.-l/uLP[i].w,0.,1.); c+=uLC[i]*a*a*(.25+.75*max(dot(n,d/max(l,.001)),0.)); }
  return c/(1.+.42*max(c.r,max(c.g,c.b)))+beams(p.xz)*.55*(.4+.6*n.y); // 多光叠加时软压缩，避免中心过曝
}
vec3 baseLight(vec3 n){
  vec3 moon=mix(vec3(1.05,1.08,1.35),vec3(1.02,.92,1.0),uBlood);
  vec3 sky=mix(vec3(.50,.52,.86),vec3(.58,.44,.70),uBlood), gr=mix(vec3(.26,.16,.42),vec3(.42,.08,.16),uBlood);
  return moon*max(dot(n,normalize(vec3(.42,.78,.55))),0.)*.78+mix(gr,sky,n.y*.5+.5)*.72;
}`;
const c = new THREE.Color();
export const rgb = (hex, m = 1) => { c.set(hex); return [c.r * m, c.g * m, c.b * m]; };
