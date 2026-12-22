// Konon aur saamaan ke neeche ki halki chhaya. Depth se, aadhi resolution par, phir blur.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const common = 'uniform sampler2D tDepth;uniform mat4 inv;uniform vec2 px;uniform vec2 full;varying vec2 v;vec3 pos(vec2 u){u=(floor(u*full)+.5)/full;vec4 q=inv*vec4(vec3(u,texture2D(tDepth,u).r)*2.-1.,1.);return q.xyz/q.w;}';
export class AOPass extends Pass {
  constructor(cam, { radius = 0.38, strength = 1.15 } = {}) {
    super(); this.cam = cam; const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(4, 4, o); this.b = new THREE.WebGLRenderTarget(4, 4, o);
    const U = () => ({ tDepth: { value: null }, inv: { value: cam.projectionMatrixInverse }, px: { value: new THREE.Vector2() }, full: { value: new THREE.Vector2() } }), M = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false });
    this.m1 = M({ ...U(), R: { value: radius }, K: { value: strength }, scale: { value: 1 } }, common + `uniform float R,K,scale;
void main(){vec3 p=pos(v);if(p.z<-60.){gl_FragColor=vec4(1.,-p.z,0.,1.);return;}vec3 r=pos(v+vec2(px.x,0.)),l=pos(v-vec2(px.x,0.)),t=pos(v+vec2(0.,px.y)),b=pos(v-vec2(0.,px.y));vec3 dx=abs(r.z-p.z)<abs(l.z-p.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(b.z-p.z)?t-p:p-b;vec3 n=normalize(cross(dx,dy));
vec2 g=mod(gl_FragCoord.xy,4.);float ph=(g.x*4.+g.y)*.3927*2.4,s=0.;float rad=min(R*scale/-p.z,.22);float as=px.y/px.x;for(int i=0;i<14;i++){float a=(float(i)+.5)/14.,th=float(i)*2.399+ph;vec2 o=vec2(cos(th)/as,sin(th))*a*rad;vec3 d=pos(v+o)-p;float vv=dot(d,d),vn=dot(d,n)-.004+p.z*.0012;float f=max(R*R-vv,0.);s+=f*f*f*max(vn/(.0006+vv),0.);}
float A=max(0.,1.-s*K*5./(pow(R,6.)*14.)*R*.55);gl_FragColor=vec4(A,-p.z,0.,1.);}`);
    this.m2 = M({ tAO: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D tAO;uniform vec2 px;varying vec2 v;void main(){vec2 c=texture2D(tAO,v).rg;float s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=texture2D(tAO,v+(vec2(x,y)+.5)*px).rg;float k=max(.0001,1.-abs(q.g-c.g)/(.05+c.g*.03));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}');
    this.m3 = M({ tDiffuse: { value: null }, tAO: { value: null } }, 'uniform sampler2D tDiffuse,tAO;varying vec2 v;void main(){vec4 c=texture2D(tDiffuse,v);float a=texture2D(tAO,v).r,l=dot(c.rgb,vec3(.33));a=mix(a,1.,smoothstep(.9,2.5,l));gl_FragColor=vec4(c.rgb*mix(vec3(a),vec3(1.),(1.-a)*c.rgb*.35),1.);}');
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { const x = Math.max(1, w >> 1), y = Math.max(1, h >> 1); this.a.setSize(x, y); this.b.setSize(x, y); this.m1.uniforms.px.value.set(1 / x, 1 / y); this.m1.uniforms.full.value.set(w, h); this.m2.uniforms.px.value.set(1 / x, 1 / y); }
  go(r, m, t) { this.q.material = m; r.setRenderTarget(t); this.q.render(r); }
  render(r, out, src) { const u = this.m1.uniforms; u.tDepth.value = src.depthTexture; u.scale.value = 0.5 / Math.tan((this.cam.fov * Math.PI) / 360); this.go(r, this.m1, this.a); this.m2.uniforms.tAO.value = this.a.texture; this.go(r, this.m2, this.b); this.m3.uniforms.tDiffuse.value = src.texture; this.m3.uniforms.tAO.value = this.b.texture; this.go(r, this.m3, this.renderToScreen ? null : out); }
}
