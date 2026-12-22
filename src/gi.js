// Asli jaisi parokshi roshni. Dukaan ko mote dabbon mein samajh kar GPU par kirnein chhodte hain: khidki, lights aur
// farsh se takra kar kitni roshni kahan pahunchti hai. Nateeja 3D grid mein, jise har cheez (girti hui bhi) padhti hai.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const CH = THREE.ShaderChunk;
// three ka grid 9 gunaank padhta hai; hamare 4 kaafi hain (3 texture, sasta), aur chamak bhi usi se dabti hai
CH.lightprobes_pars_fragment = /* glsl */`
#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 p, vec3 n, vec3 a, vec3 b, vec3 r ) { return true; }
float giLobe( vec4 c, vec3 n ) { float R0 = max( c.x, 1e-5 ), l = length( c.yzw ), k = min( l / R0, .92 ), q = .5 * ( 1. + dot( c.yzw / max( l, 1e-5 ), n ) ), p = 1. + 2. * k, a = ( 1. - k ) / ( 1. + k ); return R0 * ( a + ( 1. - a ) * ( p + 1. ) * pow( max( q, 0. ), p ) ); }
vec3 giAt( highp sampler3D t, vec3 a, vec3 b, vec3 r, vec3 p, vec3 n ) { vec3 u = clamp( ( p - a ) / ( b - a ), .5 / r, 1. - .5 / r ); float z = ( u.z * r.z ) / ( 3. * r.z + 2. ), s = ( r.z + 1. ) / ( 3. * r.z + 2. ); return vec3( giLobe( textureLod( t, vec3( u.xy, z ), 0. ), n ), giLobe( textureLod( t, vec3( u.xy, z + s ), 0. ), n ), giLobe( textureLod( t, vec3( u.xy, z + 2. * s ), 0. ), n ) ); }
vec3 getLightProbeGridIrradiance( highp sampler3D t, vec3 a, vec3 b, vec3 r, vec3 p, vec3 n ) { return PI * giAt( t, a, b, r, p + n * .22, n ); }
#endif`;
// grid ho to env map sirf chamak de, aur andheri jagah mein chamak bhi kam ho
CH.lights_fragment_maps = CH.lights_fragment_maps.replace('irradiance += getIBLIrradiance( geometryNormal );', '#if NUM_LIGHT_PROBE_GRIDS == 0\nirradiance += getIBLIrradiance( geometryNormal );\n#endif')
  .replace('radiance += iblRadiance;', `#if NUM_LIGHT_PROBE_GRIDS > 0
float giOcc = clamp( pow( dot( giAt( probesSH[ 0 ], probesMin[ 0 ], probesMax[ 0 ], probesResolution[ 0 ], probeWorldPos + probeWorldNormal * .3, transformNormalByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix ) ), vec3( .33 ) ) / probesIntensity[ 0 ], .8 ), .06, 1.25 );
iblRadiance *= giOcc;
#endif
radiance += iblRadiance;`)
  .replace('clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );', `clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness )
#if NUM_LIGHT_PROBE_GRIDS > 0
* giOcc
#endif
;`);
// probesIntensity yahan "khuli jagah ki aam roshni" hai, isliye irradiance par na lage
CH.lights_fragment_begin = CH.lights_fragment_begin.replace('probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];', 'probeWorldPos, probeWorldNormal );');

const NB = 64;
const frag = (first) => /* glsl */`precision highp float; precision highp sampler3D;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
uniform vec4 A[${NB}], B[${NB}], K[${NB}]; uniform int nb, nl; uniform vec3 mn, mx, res, sunD, sunC, skyT, skyH, skyG; uniform vec4 LP[4], LD[4]; uniform vec3 LC[4]; uniform float seed; uniform sampler3D prev;
float lobe(vec4 c,vec3 n){float R0=max(c.x,1e-5),l=length(c.yzw),k=min(l/R0,.92),q=.5*(1.+dot(c.yzw/max(l,1e-5),n)),p=1.+2.*k,a=(1.-k)/(1.+k);return R0*(a+(1.-a)*(p+1.)*pow(max(q,0.),p));}
vec3 vol(vec3 p,vec3 n){vec3 u=clamp((p-mn)/(mx-mn),.5/res,1.-.5/res);float z=u.z*res.z/(3.*res.z+2.),s=(res.z+1.)/(3.*res.z+2.);return vec3(lobe(textureLod(prev,vec3(u.xy,z),0.),n),lobe(textureLod(prev,vec3(u.xy,z+s),0.),n),lobe(textureLod(prev,vec3(u.xy,z+2.*s),0.),n));}
float hit(vec3 o,vec3 d,out int id,out vec3 n){vec3 iv=1./d;float best=1e9;id=-1;n=vec3(0.);for(int i=0;i<nb;i++){vec3 a=(A[i].xyz-o)*iv,b=(B[i].xyz-o)*iv,l=min(a,b),h=max(a,b);float t0=max(max(l.x,l.y),l.z),t1=min(min(h.x,h.y),h.z);if(t1<t0||t0<1e-4||t0>=best)continue;best=t0;id=i;n=l.x==t0?vec3(-sign(d.x),0.,0.):l.y==t0?vec3(0.,-sign(d.y),0.):vec3(0.,0.,-sign(d.z));}return best;}
bool clear(vec3 o,vec3 d,float far,bool sun){vec3 iv=1./d;for(int i=0;i<nb;i++){if(sun&&K[i].w>.5)continue;vec3 a=(A[i].xyz-o)*iv,b=(B[i].xyz-o)*iv,l=min(a,b),h=max(a,b);float t0=max(max(l.x,l.y),l.z),t1=min(min(h.x,h.y),h.z);if(t1>=max(t0,1e-4)&&t0<far&&t0>-1e-3)return false;}return true;}
void main(){vec2 f=floor(gl_FragCoord.xy);float ix=mod(f.x,res.x),iy=floor(f.x/res.x),iz=f.y;vec3 P=mn+(vec3(ix,iy,iz)+.5)/res*(mx-mn);
for(int i=0;i<nb;i++){if(all(greaterThan(P,A[i].xyz))&&all(lessThan(P,B[i].xyz))){vec3 c=.5*(A[i].xyz+B[i].xyz),h=.5*(B[i].xyz-A[i].xyz),q=P-c,e=h-abs(q);if(e.x<e.z&&e.x<e.y)P.x=c.x+(q.x<0.?-1.:1.)*(h.x+.03);else if(e.z<e.y)P.z=c.z+(q.z<0.?-1.:1.)*(h.z+.03);else P.y=c.y+(q.y<0.?-1.:1.)*(h.y+.03);}}P=clamp(P,mn+.05,mx-.05);
vec4 sr=vec4(0.),sg=vec4(0.),sb=vec4(0.);const int N=128;float ph=fract(seed*.7548+fract(sin(dot(vec3(ix,iy,iz),vec3(12.9,78.2,37.7)))*4375.5)*.35);
for(int i=0;i<N;i++){float y=1.-2.*(float(i)+fract(seed*.569))/float(N),r=sqrt(max(0.,1.-y*y)),a=float(i)*2.39996+ph*6.2832;vec3 d=normalize(vec3(cos(a)*r,y,sin(a)*r)+1e-5);int id;vec3 n;float t=hit(P,d,id,n);vec3 L;
if(id<0)L=d.y>0.?mix(skyH,skyT,sqrt(d.y)):skyG;else{vec3 X=P+d*t+n*.012,al=K[id].rgb,E=vec3(0.);L=al*B[id].w;if(A[id].w<.5){float nl0=dot(n,sunD);if(nl0>0.&&clear(X,sunD,1e8,true))E+=sunC*nl0/3.14159;for(int j=0;j<nl;j++){vec3 q=LP[j].xyz-X;float dd=length(q);q/=dd;float c=dot(n,q),sp=smoothstep(LD[j].w,LD[j].w+.25,dot(-q,LD[j].xyz));if(c*sp>0.&&clear(X,q,dd-.3,false))E+=LC[j]*c*sp/(dd*dd)/3.14159;}${first ? '' : 'E+=vol(X+n*.15,n);'}L+=al*E;}}
sr+=L.r*vec4(1.,d);sg+=L.g*vec4(1.,d);sb+=L.b*vec4(1.,d);}
o0=sr/float(N);o1=sg/float(N);o2=sb/float(N);}`;
const vec = (n, k = 4) => Array.from({ length: n }, () => (k === 4 ? new THREE.Vector4() : new THREE.Vector3()));

// boxes: [x, y, z, hx, hy, hz, rang, { glow, noSun }]
export function bakeLight(renderer, { min, max, cell = 0.7, boxes, sun, sky, lights = [], ref = 0.5, bounces = 4, rounds = 2 }) {
  const mn = new THREE.Vector3(...min), mx = new THREE.Vector3(...max), sz = mx.clone().sub(mn), nx = Math.round(sz.x / cell), ny = Math.round(sz.y / cell), nz = Math.round(sz.z / cell), W = nx * ny, D = 3 * nz + 2, data = new Uint16Array(nx * ny * D * 4), tex = new THREE.Data3DTexture(data, nx, ny, D);
  Object.assign(tex, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1 }); tex.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(W, nz, { count: 3, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), a = vec(NB), b = vec(NB), k = vec(NB), c = new THREE.Color();
  if (boxes.length > NB) console.warn('gi: zyada dabbe', boxes.length); boxes.slice(0, NB).forEach(([x, y, z, hx, hy, hz, rgb, o = {}], i) => { a[i].set(x - hx, y - hy, z - hz, o.black ? 1 : 0); b[i].set(x + hx, y + hy, z + hz, o.glow || 0); c.set(rgb); k[i].set(c.r, c.g, c.b, o.noSun ? 1 : 0); });
  const col = (v, s = 1) => { c.set(v); return new THREE.Vector3(c.r * s, c.g * s, c.b * s); }, LP = vec(4), LD = vec(4), LC = vec(4, 3); lights.forEach((l, i) => { LP[i].set(...l.p, 0); LD[i].set(...new THREE.Vector3(...l.d).normalize().toArray(), l.cos); LC[i].copy(col(l.c, l.k)); });
  const U = { A: { value: a }, B: { value: b }, K: { value: k }, nb: { value: Math.min(NB, boxes.length) }, nl: { value: lights.length }, mn: { value: mn }, mx: { value: mx }, res: { value: new THREE.Vector3(nx, ny, nz) }, sunD: { value: new THREE.Vector3(...(sun?.d || [0, 1, 0])).normalize() }, sunC: { value: sun ? col(sun.c, sun.k) : new THREE.Vector3() }, skyT: { value: col(sky.top, sky.k) }, skyH: { value: col(sky.side, sky.k) }, skyG: { value: col(sky.ground, sky.k) }, LP: { value: LP }, LD: { value: LD }, LC: { value: LC }, seed: { value: 0 }, prev: { value: tex } };
  const mat = (f) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: frag(f), depthTest: false, depthWrite: false }), M = [mat(true), mat(false)], quad = new FullScreenQuad(M[0]), sum = new Float32Array(W * nz * 4 * 3), buf = new Uint16Array(W * nz * 4), half = THREE.DataUtils, keep = renderer.getRenderTarget(), t0 = performance.now();
  for (let p = 0; p < bounces; p++) {
    sum.fill(0); quad.material = M[p ? 1 : 0]; for (let r = 0; r < rounds; r++) { U.seed.value = p * 7 + r + 1; rt.scissorTest = true; const S = 12; for (let s = 0; s < S; s++) { const y0 = Math.floor((nz * s) / S), y1 = Math.floor((nz * (s + 1)) / S); rt.scissor.set(0, y0, W, y1 - y0); renderer.setRenderTarget(rt); quad.render(renderer); renderer.getContext().flush(); } for (let t = 0; t < 3; t++) { renderer.readRenderTargetPixels(rt, 0, 0, W, nz, buf, undefined, t); const o = t * W * nz * 4; for (let i = 0; i < buf.length; i++) sum[o + i] += half.fromHalfFloat(buf[i]) / rounds; } }
    for (let t = 0; t < 3; t++) for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const s = (t * W * nz + z * W + y * nx + x) * 4, d = ((t * (nz + 1) + z) * ny * nx + y * nx + x) * 4; for (let q = 0; q < 4; q++) data[d + q] = half.toHalfFloat(sum[s + q]); }
    for (let t = 0; t < 2; t++) data.copyWithin(((t + 1) * (nz + 1) - 1) * nx * ny * 4, ((t + 1) * (nz + 1) - 2) * nx * ny * 4, ((t + 1) * (nz + 1) - 1) * nx * ny * 4); tex.needsUpdate = true;
  }
  renderer.setRenderTarget(keep); rt.dispose(); M.forEach((m) => m.dispose()); quad.dispose();
  const L = new THREE.Light(0xffffff, ref); L.isLightProbeGrid = true; Object.assign(L, { texture: tex, boundingBox: new THREE.Box3(mn, mx), resolution: new THREE.Vector3(nx, ny, nz), priority: 0 }); L.userData.ms = Math.round(performance.now() - t0); L.userData.at = (x, y, z) => { const i = [x - mn.x, y - mn.y, z - mn.z].map((v, q) => Math.max(0, Math.min([nx, ny, nz][q] - 1, Math.floor((v / [sz.x, sz.y, sz.z][q]) * [nx, ny, nz][q])))); return [0, 1, 2].map((t) => +half.fromHalfFloat(data[((t * (nz + 1) + i[2]) * ny * nx + i[1] * nx + i[0]) * 4]).toFixed(3)); }; return L;
}
// asli jagah ki 360 tasveer: steel, tin aur plastic par wahi jhalakta hai jo sach mein aas paas hai
export function capture(renderer, scene, at, hide = []) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.1, 120, rt); cc.position.set(...at); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; hide.forEach((o) => (o.visible = false)); cc.layers.enable(1); cc.children.forEach((c) => c.layers.enable(1)); cc.update(renderer, scene); hide.forEach((o) => (o.visible = true)); renderer.toneMapping = tm; const p = new THREE.PMREMGenerator(renderer), t = p.fromCubemap(rt.texture).texture; p.dispose(); rt.dispose(); return t;
}
