import * as THREE from 'three';
import { U, LIGHT_GLSL } from './shared.js';

const VERT = /* glsl */`
attribute vec3 color; attribute vec4 aData;
attribute vec4 iPos,iRot,iFx,iCol,iAux;
uniform vec3 uPiv[8]; uniform vec3 uCenter; uniform float uH,uVs,uTime,uLean; uniform int uAnim;
varying vec3 vCol,vN,vVox,vVN,vLit,vW; varying vec4 vFx; varying float vE,vAO;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
${LIGHT_GLSL}
void main(){
  vec3 p=position,n=normal; int part=int(aData.y+.5); float ph=iRot.w, amp=iCol.w;
  vVox=position/uVs; vVN=normal;
  vec3 pv=uPiv[part];
  if(uAnim==1){ // 丧尸：甩腿、晃臂、歪头
    float a=0.;
    if(part==4||part==5) a=sin(ph+(part==5?3.14159:0.))*1.0*amp;
    else if(part==2||part==3) a=sin(ph*.9+(part==3?2.2:0.))*.5-.15;
    if(a!=0.){ mat2 m=R(a); p.yz=pv.yz+m*(p.yz-pv.yz); n.yz=m*n.yz; }
    if(part==1){ mat2 m=R(sin(ph*.5)*.24+.14); p.xy=pv.xy+m*(p.xy-pv.xy); n.xy=m*n.xy; }
  } else if(uAnim==2){ // 人类：后坐力 + 蹦迪
    float rc=iAux.x;
    if(part==6||part==7) { p.z-=rc*.55; mat2 m=R(-rc*.32); p.yz=pv.yz+vec2(.6,0.)+m*(p.yz-pv.yz-vec2(.6,0.)); }
    if(part==7){ mat2 m=R(ph*3.); p.xy=pv.xy+m*(p.xy-pv.xy); n.xy=m*n.xy; }
    if(part==1){ mat2 m=R(sin(ph)*.12*(1.+iAux.z)); p.xy=pv.xy+m*(p.xy-pv.xy); n.xy=m*n.xy; p.z-=rc*.12; }
    if(part==4||part==5){ float q=ph+(part==5?3.14159:0.); p.y+=max(0.,sin(q))*.12; if(amp>0.){ mat2 m=R(sin(q)*1.05*amp); p.yz=pv.yz+m*(p.yz-pv.yz); n.yz=m*n.yz; } }
    if(part==2||part==3) p.z-=rc*.3;
  } else if(uAnim==3){ // 四足小猪
    if(part==4||part==5){ mat2 m=R(sin(ph+p.z*3.+(part==5?3.14159:0.))*.9); p.yz=pv.yz+m*(p.yz-pv.yz); n.yz=m*n.yz; }
    if(part==7){ mat2 m=R(ph); p.xy=pv.xy+m*(p.xy-pv.xy); n.xy=m*n.xy; }
    if(part==1) p.y+=sin(ph)*.08;
  }
  // 充气鼓胀
  float inf=iFx.y;
  if(inf>0.){ vec3 d=p-vec3(0.,uH*.45,0.); p+=d*inf*.55*(1.2-.6*length(d)/uH); p.xz*=1.+inf*.25; }
  float sq=1.+iAux.y; p.y*=sq; p.xz*=sq<1.?2.-sq:1./sqrt(sq);
  // 翻滚（绕身体中心） → 朝向
  float cy=uH*.45; mat2 Rz=R(iRot.z),Rx=R(iRot.y),Ry=R(-iRot.x);
  if(uAnim!=0) p.y-=cy; 
  p.xy=Rz*p.xy; n.xy=Rz*n.xy; p.yz=Rx*p.yz; n.yz=Rx*n.yz; 
  if(uAnim!=0) p.y+=cy;
  p.xz=Ry*p.xz; n.xz=Ry*n.xz;
  vec3 w=p*iPos.w; w.z-=w.y*uLean; w+=iPos.xyz; vW=w; vN=n;
  vCol=mix(color,color*iCol.rgb,step(.5,aData.z)); vE=aData.x; vAO=aData.w; vFx=iFx;
  vLit=pointLights(w,n);
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const FRAG = /* glsl */`
varying vec3 vCol,vN,vVox,vVN,vLit,vW; varying vec4 vFx; varying float vE,vAO; uniform float uDirect,uTime,uBeat,uZ;
${LIGHT_GLSL}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.72)))*43758.5453);}
void main(){
  vec3 n=normalize(vN), V=normalize(uEye-vW);
  // 每颗体素的棱边与色差
  vec3 q=vVox-vVN*.5, c=abs(fract(vVox)-.5), an=abs(vVN);
  vec2 e=an.x>.5?c.yz:an.y>.5?c.xz:c.xy; float m=max(e.x,e.y);
  vec3 fw3=fwidth(vVox); float fw=max(fw3.x,max(fw3.y,fw3.z));
  float bev=smoothstep(.36,.5,m)*clamp(1.15-fw*2.6,0.,1.);
  vec3 alb=vCol*(1.+(h3(floor(q))-.5)*.16);
  alb*=1.-bev*.42;
  vec3 lit=baseLight(n)*vAO+vLit*(.4+.6*vAO);
  float rim=pow(1.-max(dot(n,V),0.),3.);
  vec3 col=alb*lit+rim*mix(vec3(.18,.24,.5),vec3(.3,.16,.4),uBlood)*vAO*.6;
  col+=vCol*vE*.62*(1.-bev*.3);
  // 冰冻 / 灼烧染色 / 受击闪白
  float ice=vFx.z; if(ice>0.){ vec3 ic=mix(vec3(.18,.62,1.),vec3(.9,1.,1.),smoothstep(.55,1.,h3(floor(q*.5))))*(lit*.7+.35); col=mix(col,ic,ice*.85); }
  col=mix(col,col*.4+vec3(.34,.12,.0),vFx.w);
  col=mix(col,vec3(1.7),vFx.x);
  if(uDirect>.5){ col=1.-exp(-col*1.5); col=pow(col,vec3(1./2.2)); }
  gl_FragColor=safe(col);
}`;

/** 角色后倾剪切：58° 俯视下让正脸朝向镜头，地面与弹道不受影响 */
export const LEAN = .38;
const STRIDE = 20;
/** 一种模型一次 draw call。每帧 begin → push* → end */
export class Batch {
  constructor(geo, max, anim = 0, lean = LEAN, zombie = 0) {
    const g = new THREE.InstancedBufferGeometry();
    g.index = geo.index; for (const k of ['position', 'normal', 'color', 'aData']) g.setAttribute(k, geo.attributes[k]);
    this.data = new Float32Array(max * STRIDE);
    this.buf = new THREE.InstancedInterleavedBuffer(this.data, STRIDE, 1).setUsage(THREE.DynamicDrawUsage);
    ['iPos', 'iRot', 'iFx', 'iCol', 'iAux'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.instanceCount = 0;
    const ud = geo.userData;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { ...U, uPiv: { value: ud.pivots }, uCenter: { value: new THREE.Vector3(...ud.center) }, uH: { value: ud.height }, uVs: { value: ud.vs }, uAnim: { value: anim }, uLean: { value: lean }, uZ: { value: zombie } // 丧尸受击闪毒绿白，避免整只闪成人类的白
      },
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.max = max; this.n = 0; this.geo = g; this.ud = ud;
  }
  begin() { this.n = 0; }
  push(x, y, z, s = 1, yaw = 0, pitch = 0, roll = 0, ph = 0, flash = 0, infl = 0, ice = 0, burn = 0, r = 1, g = 1, b = 1, amp = 0, recoil = 0, sq = 0, dance = 0) {
    if (this.n >= this.max) return;
    const d = this.data; let o = this.n++ * STRIDE;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = s; d[o + 4] = yaw; d[o + 5] = pitch; d[o + 6] = roll; d[o + 7] = ph;
    d[o + 8] = flash; d[o + 9] = infl; d[o + 10] = ice; d[o + 11] = burn; d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = amp;
    d[o + 16] = recoil; d[o + 17] = sq; d[o + 18] = dance;
  }
  end() {
    this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0;
    if (this.n) { this.buf.addUpdateRange(0, this.n * STRIDE); this.buf.needsUpdate = true; }
  }
}
