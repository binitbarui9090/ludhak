// Paani ki asli lehrein: 12 meter ki khidki khiladi ke saath chalti hai, us mein har frame lehar ka hisaab (wave equation) GPU par.
// Pahiye, boondein aur girti cheezein paani ko dabati hain; gaddhe, taal aur ghaati ka paani isi se hilta hai.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const N = 256, W = 12, D = 12;
export const RIP = { rpT: { value: null }, rpO: { value: new THREE.Vector4(0, 0, 1 / W, 0) } };
// p (duniya ka x, z) par paani ki dhalaan
export const RIPG = /* glsl */`uniform sampler2D rpT; uniform vec4 rpO; vec2 rip( vec2 p ) { if ( rpO.w < .5 ) return vec2( 0. ); vec2 u = ( p - rpO.xy ) * rpO.z, e = abs( u - .5 ); float k = smoothstep( .5, .42, max( e.x, e.y ) ); if ( k <= 0. ) return vec2( 0. ); const float d = 1. / ${N}.; return vec2( texture2D( rpT, u + vec2( d, 0. ) ).r - texture2D( rpT, u - vec2( d, 0. ) ).r, texture2D( rpT, u + vec2( 0., d ) ).r - texture2D( rpT, u - vec2( 0., d ) ).r ) * k * ${(N / W / 2).toFixed(2)}; }`;
const jobs = []; let quiet = 9;
export const press = (x, z, r, k) => { if (jobs.length < 60) jobs.push([x, z, r, k]); };
export class Ripples {
  constructor(r) {
    const o = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.r = r; this.a = new THREE.WebGLRenderTarget(N, N, o); this.b = this.a.clone(); this.x = this.z = 1e6; this.acc = 0;
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, mv: { value: new THREE.Vector2() }, d: { value: Array.from({ length: D }, () => new THREE.Vector4()) }, n: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D t;uniform vec2 mv;uniform vec4 d[${D}];uniform int n;varying vec2 v;vec2 s(vec2 u){vec2 e=abs(u-.5);return max(e.x,e.y)>.5?vec2(0.):texture2D(t,u).rg;}
void main(){vec2 u=v+mv,c=s(u);const float e=1./${N}.;float a=(s(u+vec2(e,0.)).r+s(u-vec2(e,0.)).r+s(u+vec2(0.,e)).r+s(u-vec2(0.,e)).r)*.2+(s(u+vec2(e,e)).r+s(u+vec2(-e,e)).r+s(u+vec2(e,-e)).r+s(u-vec2(e,e)).r)*.05;c.g=(c.g+(a-c.r)*.92)*.982;c.r=(c.r+c.g)*.995;for(int i=0;i<n;i++){vec2 q=(v-d[i].xy)*${W}.;c.r+=d[i].w*exp(-dot(q,q)/(d[i].z*d[i].z));}vec2 k=abs(v-.5);c*=smoothstep(.5,.46,max(k.x,k.y));gl_FragColor=vec4(clamp(c,-.3,.3),0.,1.);}` }); this.q = new FullScreenQuad(this.m); RIP.rpT.value = this.a.texture;
    press(1e5, 1e5, 0.1, 0); press(1e5, 1e5, 0.1, 0); for (let i = 0; i < 3; i++) { jobs.push([1e5, 1e5, 0.1, 0]); this.step(1 / 55, 0, 0, false); } quiet = 9; RIP.rpO.value.w = 0; // shader aur tasveerein abhi bana lo, warna pehle gaddhe par game atakta hai
  }
  // x, z: khidki ka beech. rain: boondein bhi
  step(dt, x, z, rain) {
    if (rain) for (let i = 0; i < 3; i++) if (Math.random() < 0.8) press(x + (Math.random() - 0.5) * W, z + (Math.random() - 0.5) * W, 0.055, 0.022);
    quiet = jobs.length ? 0 : quiet + dt; if (quiet > 5) { RIP.rpO.value.w = 0; return; } this.acc = Math.min(this.acc + dt, 0.034); const T = W / N, u = this.m.uniforms, was = this.r.getRenderTarget();
    while (this.acc >= 1 / 60) {
      this.acc -= 1 / 60; const nx = Math.round((x - W / 2) / T) * T, nz = Math.round((z - W / 2) / T) * T, far = Math.abs(nx - this.x) > W || Math.abs(nz - this.z) > W; u.mv.value.set(far ? 9 : (nx - this.x) / W, far ? 9 : (nz - this.z) / W); this.x = nx; this.z = nz; let n = 0;
      while (n < D && jobs.length) { const [a, b, r, k] = jobs.shift(), U = (a - nx) / W, V = (b - nz) / W; if (U > 0 && U < 1 && V > 0 && V < 1) u.d.value[n++].set(U, V, r, k); } u.n.value = n; u.t.value = this.a.texture; this.r.setRenderTarget(this.b); this.q.render(this.r); [this.a, this.b] = [this.b, this.a];
    }
    this.r.setRenderTarget(was); RIP.rpT.value = this.a.texture; RIP.rpO.value.set(this.x, this.z, 1 / W, 1);
  }
}
