// Screen ke saare effect ek jagah. Pehle 5 alag full-screen pass the; ab AO, bloom aur dhund chhoti tasveer mein
// bante hain aur ek hi aakhri pass sab jodta hai: chhaya, dhund, bloom, ACES, rang, sharpen, grain.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'; import { early } from './ready.js';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const M = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...o }), U = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])), v2 = () => new THREE.Vector2();
const POS = 'uniform sampler2D tDepth;uniform mat4 inv;uniform vec2 px,full;varying vec2 v;vec3 pos(vec2 u){u=(floor(u*full)+.5)/full;vec4 q=inv*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return q.xyz/q.w;}';
const AO = POS + `uniform float R,K,scale;
void main(){vec3 p=pos(v);if(p.z<-45.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}vec3 r=pos(v+vec2(px.x,0.)),l=pos(v-vec2(px.x,0.)),t=pos(v+vec2(0.,px.y)),b=pos(v-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));
vec2 g=mod(gl_FragCoord.xy,4.);float ph=(g.x*4.+g.y)*.3927*2.4,s=0.,rad=min(R*scale/-p.z,.22),as=px.y/px.x;for(int i=0;i<9;i++){float a=(float(i)+.5)/9.,th=float(i)*2.399+ph;vec2 o=vec2(cos(th)/as,sin(th))*a*rad;vec3 d=pos(v+o)-p;float vv=dot(d,d),vn=dot(d,n)-.004+p.z*.0012;float f=max(R*R-vv,0.);s+=f*f*f*max(vn/(.0006+vv),0.);}
gl_FragColor=vec4(max(0.,1.-s*K*5./(pow(R,6.)*9.)*R*.55),-p.z,0.,1.);}`;
const AOB = 'uniform sampler2D tAO;uniform vec2 px;varying vec2 v;void main(){vec2 c=texture2D(tAO,v).rg;float s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=texture2D(tAO,v+(vec2(x,y)+.5)*px).rg;float k=max(.0001,1.-abs(q.g-c.g)/(.05+c.g*.03));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}';
// bloom: 1/4 se shuru, neeche jaate hue chhota, wapas aate hue jodte hue
const DOWN = 'uniform sampler2D t0;uniform vec2 px;uniform float th;varying vec2 v;vec3 f(vec2 o){vec3 c=min(texture2D(t0,v+o*px).rgb,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=max(l-th,0.)/max(l,1e-4);c/=1.+l*.12;}return c;}void main(){gl_FragColor=vec4(f(vec2(0.))*.25+(f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.125+(f(vec2(-2.,0.))+f(vec2(2.,0.))+f(vec2(0.,-2.))+f(vec2(0.,2.)))*.0625,1.);}';
const UP = 'uniform sampler2D t0,t1;uniform vec2 px;uniform float k;varying vec2 v;vec3 f(vec2 o){return texture2D(t1,v+o*px).rgb;}void main(){vec3 b=f(vec2(0.))*.25+(f(vec2(-1.,0.))+f(vec2(1.,0.))+f(vec2(0.,-1.))+f(vec2(0.,1.)))*.125+(f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.0625;gl_FragColor=vec4(texture2D(t0,v).rgb+b*k,1.);}';
// dhund: dukaan ki halki dhund, khidki se aati dhoop ki lakeerein (shadow map se), neon aur lantern ka phailav, paani par kohra
const VOL = `uniform sampler2D tDepth;uniform highp sampler2DShadow sh;uniform mat4 inv,cw,sm;uniform vec3 eye,sunD,sunC,amb,mA,mB,rA,rB;uniform float den,t,on;uniform vec4 lp[3];uniform vec3 lc[3];varying vec2 v;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 q=inv*vec4(vec3(v,texture2D(tDepth,v).r)*2.-1.,1.);vec3 rd=(cw*vec4(q.xyz/q.w,1.)).xyz-eye;float D=length(rd);rd/=D;{vec3 w=(mix(rA,rB,step(0.,rd))-eye)/rd;D=min(D,max(.05,min(w.x,min(w.y,w.z))));}float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=exp(-den*D),s=0.;
const int N=10;for(int i=0;i<N;i++){float x=D*(float(i)+j)/float(N);vec4 c=sm*vec4(eye+rd*x,1.);vec3 u=c.xyz/c.w;if(all(lessThan(abs(u-.5),vec3(.5))))s+=texture(sh,vec3(u.xy,u.z-.0008))*exp(-den*x);}s*=D/float(N);
float cs=dot(rd,sunD),ph=.036+.075*pow(max(.5+.5*cs,0.),4.);vec3 I=amb*(1.-T)+sunC*s*den*ph;
for(int i=0;i<3;i++){vec3 L=lp[i].xyz-eye;float b=dot(L,rd),r=sqrt(max(dot(L,L)-b*b,.05));I+=lc[i]*(atan((D-b)/r)+atan(b/r))/r*lp[i].w;}
vec3 a=(mA-eye)/rd,b=(mB-eye)/rd,lo=min(a,b),hi=max(a,b);float t0=max(max(lo.x,lo.y),max(lo.z,0.)),t1=min(min(hi.x,hi.y),min(hi.z,D));if(t1>t0&&on>.5){float o=0.;for(int i=0;i<6;i++){vec3 p=eye+rd*mix(t0,t1,(float(i)+j)/6.);vec2 e=smoothstep(vec2(0.),vec2(1.1),min(p.xz-mA.xz,mB.xz-p.xz));o+=e.x*e.y*exp(-max(p.y,0.)*3.4)*smoothstep(.28,.8,n(p.xz*.9+vec2(t*.11,p.y*1.3-t*.07))*.65+n(p.xz*2.3-vec2(t*.16,0.))*.35);}o=1.-exp(-o*(t1-t0)/6.*.24);I=mix(I,amb*1.15+lc[1]*.05,o);T*=1.-o;}
gl_FragColor=vec4(I,T);}`;
const FIN = `uniform sampler2D t0,tAO,tB,tV;uniform vec2 px,pv;uniform vec3 tint;uniform float ex,bk,ao,vol,con,sat,vig,sharp,t,rush;uniform sampler2D tDepth;uniform mat4 vi,was;uniform vec3 solid[7];varying vec2 v;
vec3 world(vec2 u){vec4 q=vi*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return q.xyz/q.w;}
float still(vec3 w){if(w.y<.014||w.y>1.5)return 1.;for(int i=0;i<7;i++){vec2 d=w.xz-solid[i].xz;if(dot(d,d)<solid[i].y)return 0.;}return 1.;}
vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
vec3 f(vec2 o){vec3 c=texture2D(t0,v+o*px).rgb;return c/(1.+max(c.r,max(c.g,c.b)));}
float leafy(vec3 c){return smoothstep(1.12,1.6,c.g/max(.0004,max(c.r*.96,c.b)));}
float lm(vec3 c){return sqrt(dot(c,vec3(.2126,.7152,.0722)));}
// kinaare: 4x MSAA asli chamak mein milata hai, isliye safed lakeer aur kaali sadak ke beech seedhiyan dikhti hain. Yahan aankh wali chamak mein, kinaare ki disha mein milao
vec3 edge(vec3 c,vec3 lo,vec3 hi){float m=lm(hi),n=lm(lo);if(m-n<.09)return c;float p=lm(f(vec2(-1.,1.))),q=lm(f(vec2(1.,1.))),r=lm(f(vec2(-1.,-1.))),s=lm(f(vec2(1.,-1.)));n=min(n,min(min(p,q),min(r,s)));m=max(m,max(max(p,q),max(r,s)));vec2 g=vec2(r+s-p-q,p+r-q-s);g=clamp(g/(min(abs(g.x),abs(g.y))+max((p+q+r+s)*.03,.008)),-3.,3.);vec3 A=.5*(f(g*-.1667)+f(g*.1667)),B=A*.5+.25*(f(g*-.5)+f(g*.5));float l=lm(B);return mix(c,l<n||l>m?A:B,.72*smoothstep(.09,.24,m-n));}
void main(){vec3 c=f(vec2(0.)),a=f(vec2(1.,0.)),b=f(vec2(-1.,0.)),d=f(vec2(0.,1.)),e=f(vec2(0.,-1.)),lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));c=clamp(c+(c*4.-a-b-d-e)*sharp,lo,hi);c=edge(c,lo,hi);
if(rush>0.){vec3 w=world(v);if(still(w)>0.){vec4 p=was*vec4(w,1.);vec2 m=(v-(p.xy/p.w*.5+.5))*rush;float l=length(m*vec2(px.y/px.x,1.));m*=min(1.,.03/max(l,1e-5));if(l>px.y){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),k=1.;vec3 s=c;for(int i=0;i<7;i++){vec2 o=m*((float(i)+j)/7.-.5),u=v+o;float g=still(world(u));s+=f(o/px)*g;k+=g;}c=s/k;}}}
c/=max(1.-max(c.r,max(c.g,c.b)),.004);
if(ao>.5){float k=texture2D(tAO,v).r,l=dot(c,vec3(.33));k=mix(k,1.,smoothstep(.9,2.5,l));k=mix(k,.55+.45*k,leafy(c));c*=mix(vec3(k),vec3(1.),(1.-k)*c*.35);}
if(vol>.5){vec4 q=.25*(texture2D(tV,v+pv)+texture2D(tV,v-pv)+texture2D(tV,v+pv*vec2(1.,-1.))+texture2D(tV,v+pv*vec2(-1.,1.)));c=c*q.a+q.rgb;}
c=aces((c+texture2D(tB,v).rgb*bk)*tint*ex/.6);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),con);c*=1.-vig*smoothstep(.35,.95,length(v-.5)*1.25);c+=(fract(sin(dot(v*(t+1.),vec2(12.99,78.23)))*43758.5)-.5)*.016;gl_FragColor=vec4(c,1.);}`;

// photo mode ka gehra focus: gaadi saaf, peeche ka dhundhla. Khelte waqt yeh pass chalta hi nahi
const DOF = `uniform sampler2D t0,tDepth,tAO;uniform float ao;uniform mat4 inv;uniform vec2 px;uniform float focus,amt,near;varying vec2 v;
float z(vec2 u){vec4 q=inv*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return -q.z/q.w;}
float coc(float d){float e=max(abs(d-focus)-near,0.);return min(e/max(d,.05)*amt,1.);}
float leafy(vec3 c){return smoothstep(1.12,1.6,c.g/max(.0004,max(c.r*.96,c.b)));}
vec3 col(vec2 u){vec3 c=min(texture2D(t0,u).rgb,vec3(40.));if(ao>.5){float k=mix(texture2D(tAO,u).r,1.,smoothstep(.9,2.5,dot(c,vec3(.33))));k=mix(k,.55+.45*k,leafy(c));c*=mix(vec3(k),vec3(1.),(1.-k)*c*.35);}return c;}
void main(){float zc=z(v),c0=coc(zc);vec3 s=col(v);float w=1.,R=.022,as=px.x/px.y;float a0=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;
for(int i=1;i<72;i++){float r=sqrt(float(i)/72.),a=float(i)*2.39996+a0*.12;vec2 o=vec2(cos(a)*as,sin(a))*r*R;float zi=z(v+o),ci=coc(zi);float reach=zi>zc-.02?min(ci,max(c0,ci*step(zi,zc))):ci;float k=smoothstep(r-.12,r+.02,reach);vec3 q=col(v+o);float l=max(q.r,max(q.g,q.b));k*=1.+min(l,6.)*.35;s+=q*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;
// upar wale ke nishaan (dot, tukde) ko utne hi chhote daayre mein mila do jitna do sample ke beech ka faasla tha
const SOFT = DOF.slice(0, DOF.indexOf('void main')) + `void main(){float zc=z(v),c0=coc(zc);vec3 s=texture2D(t0,v).rgb;float w=1.,as=px.x/px.y;for(int i=0;i<18;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.5)/18.);vec2 o=vec2(cos(a)*as,sin(a))*r*.0052*c0;float ci=coc(z(v+o)),k=smoothstep(0.,.25,min(ci,c0));s+=texture2D(t0,v+o).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`;

export class Post {
  constructor(r, scene, cam) {
    this.r = r; this.scene = scene; this.cam = cam; this.q = new FullScreenQuad(); this.ao = this.vol = true; this.samples = 4;
    // 32-bit HDR rang: aadhi memory, MSAA mein bahut sasta. Jis phone mein na ho wahan 16-bit float.
    const small = r.extensions.has('EXT_color_buffer_float'), hdr = small ? { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } : { type: THREE.HalfFloatType }, T = (o) => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }); this.hdr = hdr;
    this.main = T({ ...hdr, depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }); const rg = { type: THREE.HalfFloatType, format: THREE.RGFormat }; this.a = T(rg); this.b = T(rg); this.v = T({ type: THREE.HalfFloatType }); this.dn = [0, 1, 2, 3, 4].map(() => T(hdr)); this.up = [0, 1, 2, 3].map(() => T(hdr));
    this.mAO = M(U({ tDepth: this.main.depthTexture, inv: cam.projectionMatrixInverse, px: v2(), full: v2(), R: 0.38, K: 1.2, scale: 1 }), AO); this.mAOB = M(U({ tAO: this.a.texture, px: v2() }), AOB); this.mD = M(U({ t0: null, px: v2(), th: 0 }), DOWN); this.mU = M(U({ t0: null, t1: null, px: v2(), k: 0.7 }), UP);
    this.mV = M(U({ tDepth: this.main.depthTexture, sh: null, inv: cam.projectionMatrixInverse, cw: cam.matrixWorld, sm: new THREE.Matrix4(), eye: cam.position, sunD: new THREE.Vector3(0, 1, 0), sunC: new THREE.Vector3(), amb: new THREE.Vector3(), mA: new THREE.Vector3(), mB: new THREE.Vector3(), rA: new THREE.Vector3(-60, 0, -60), rB: new THREE.Vector3(60, 9, 60), den: 0.007, t: 0, on: 0, lp: [0, 1, 2].map(() => new THREE.Vector4()), lc: [0, 1, 2].map(() => new THREE.Vector3()) }), VOL);
    this.mF = M(U({ t0: this.main.texture, tAO: this.b.texture, tB: this.up[0].texture, tV: this.v.texture, px: v2(), pv: v2(), tint: new THREE.Vector3(1, 1, 1), ex: 1, bk: 0.1, ao: 1, vol: 1, con: 0, sat: 1, vig: 0.2, sharp: 0.12, t: 0, rush: 0, tDepth: this.main.depthTexture, vi: new THREE.Matrix4(), was: new THREE.Matrix4(), solid: Array.from({ length: 7 }, () => new THREE.Vector3(0, -1, 0)) }), FIN); this.vp = new THREE.Matrix4(); this.fast = 0; this.th = 1.4;
  }
  setSize(w, h, samples) {
    w = Math.max(8, Math.round(w)); h = Math.max(8, Math.round(h)); if (this.main.samples !== samples) { this.main.samples = samples; this.main.dispose(); } this.main.setSize(w, h); const s = (d) => [Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d))], hw = s(2), qw = s(4);
    this.a.setSize(...hw); this.b.setSize(...hw); this.v.setSize(...qw); this.dn.forEach((t, i) => t.setSize(...s(4 << i))); this.up.forEach((t, i) => t.setSize(...s(4 << i))); this.mAO.uniforms.px.value.set(1 / hw[0], 1 / hw[1]); this.mAO.uniforms.full.value.set(w, h); this.mAOB.uniforms.px.value.set(1 / hw[0], 1 / hw[1]); this.mF.uniforms.px.value.set(1 / w, 1 / h); this.mF.uniforms.pv.value.set(1 / qw[0], 1 / qw[1]);
  }
  // shaders pehle se: aakhri pass seedha screen par jaata hai, isliye alag
  warm() { early(this.r, [this.mAO, this.mAOB, this.mD, this.mU, this.mV], this.a); early(this.r, [this.mF], null); }
  go(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.q.render(this.r); }
  // 0..1 kitna dhundhla, focus: metre. 0 par sab wapas pehle jaisa
  lens(amt, focus = 1, near = 0.3) { this.deep = amt > 0.01; if (!this.deep) return; if (!this.mL) { this.mL = M(U({ t0: this.main.texture, tAO: this.b.texture, ao: 1, tDepth: this.main.depthTexture, inv: this.cam.projectionMatrixInverse, px: v2(), focus: 1, amt: 1, near: 0.3 }), DOF); this.l = new THREE.WebGLRenderTarget(4, 4, { ...this.hdr, depthBuffer: false }); this.l2 = this.l.clone(); this.mS = M({ ...this.mL.uniforms, t0: { value: this.l.texture } }, SOFT); } const u = this.mL.uniforms; u.focus.value = focus; u.near.value = near; u.amt.value = amt * 1.5; }
  // raftaar ka dhundhlapan: har pixel pichhle frame mein kahan tha, usi disha mein. cars: jo camera ke saath chal rahe hain, woh saaf rehte hain
  blur(k, cars) { this.fast = k; if (!k) return; const s = this.mF.uniforms.solid.value; for (let i = 0; i < 7; i++) { const c = cars[i]; if (c) s[i].set(c.b.x, c.v?.car ? 0.2 : 0.6, c.b.z); else s[i].y = -1; } }
  // skip: dhund pichhle frame wali hi chalegi
  render(time, skip) {
    const { r, mAO, mD, mU, mV, mF, dn, up, main } = this; r.setRenderTarget(main); r.render(this.scene, this.cam);
    if (this.ao) { mAO.uniforms.scale.value = 0.5 / Math.tan((this.cam.fov * Math.PI) / 360); this.go(mAO, this.a); this.go(this.mAOB, this.b); }
    if (this.deep) { this.mL.uniforms.ao.value = this.ao ? 1 : 0; const { width: w, height: h } = main; if (this.l.width !== w || this.l.height !== h) { this.l.setSize(w, h); this.l2.setSize(w, h); } this.mL.uniforms.px.value.set(1 / w, 1 / h); this.go(this.mL, this.l); this.go(this.mS, this.l2); } mF.uniforms.t0.value = this.deep ? this.l2.texture : main.texture; let src = main; dn.forEach((d, i) => { const u = mD.uniforms; u.t0.value = src.texture; u.px.value.set((i ? 1 : 1.5) / src.width, (i ? 1 : 1.5) / src.height); u.th.value = i ? 0 : this.th; this.go(mD, d); src = d; });
    for (let i = 3; i >= 0; i--) { const u = mU.uniforms, lo = i === 3 ? dn[4] : up[i + 1]; u.t0.value = dn[i].texture; u.t1.value = lo.texture; u.px.value.set(1 / lo.width, 1 / lo.height); this.go(mU, up[i]); }
    const vol = this.vol && mV.uniforms.sh.value; if (vol && !skip) { mV.uniforms.t.value = time; this.go(mV, this.v); } mF.uniforms.ao.value = this.ao && !this.deep ? 1 : 0; mF.uniforms.vol.value = vol ? 1 : 0; mF.uniforms.t.value = time % 7; { const { vi, was, rush } = mF.uniforms, dt = time - this.at; was.value.copy(this.vp); this.vp.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); vi.value.copy(this.vp).invert(); rush.value = dt > 0.002 && dt < 0.1 ? (this.fast * (1 / 140)) / dt : 0; this.at = time; } this.go(mF, null);
  }
}
