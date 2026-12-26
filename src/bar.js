// Kone ka juice stand: lakdi ke takhte, uthla paani, doobe hue patthar, kaagaz ki lanterns aur neon.
// Lakdi, paani, lantern sab code se bante hain (koi download nahi). Asli light koi nahi judti: lantern aur neon ki
// roshni gi.js ke grid mein paki hoti hai, isliye yeh kona sasta padta hai.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { cv, melt, tex, inst, rand } from './kit.js'; import { surf } from './assets.js'; import './sun.js'; // three ke light chunk ko badalta hai, neeche usi par kaam hota hai
const CH = THREE.ShaderChunk, std = (o) => new THREE.MeshStandardMaterial(o);
import { RIP, RIPG } from './ripple.js';
export const clock = { value: 0 }; // sab hilti cheezon ki ek ghadi
const NOISE = 'float h1(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n1(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
// paani se chhan kar aati roshni: hilte hue cells ke kinaare
const CAUSTIC = 'float cell(vec2 p,float t){vec2 i=floor(p),f=fract(p);float d=1.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+19.7));o=.5+.42*sin(t+6.2831*o);d=min(d,length(g+o-f));}return d;}float caustic(vec2 p,float t){float a=cell(p*2.1+vec2(t*.06,0.),t*.9),b=cell(p*2.9+7.-vec2(0.,t*.05),t*1.1+2.);return pow(clamp(min(a,b)*1.62,0.,1.35),5.)*3.4;}';

// ---------- lakdi: GPU par ek hi baar bana texture (rang, normal, roughness) ----------
export function bakeWood(renderer, S = 1024) {
  const rt = new THREE.WebGLRenderTarget(S, S, { count: 3, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 12 });
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position;in vec2 uv;out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: /* glsl */`precision highp float;in vec2 v;layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;layout(location=2) out vec4 oR;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 a,float px){vec2 i=floor(a),f=fract(a);f=f*f*f*(f*(f*6.-15.)+10.);float x0=mod(i.x,px),x1=mod(i.x+1.,px);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
// u: resha ki disha (2m), v: chaudaai (10 takhte)
float H,E,T,ID,NAIL;
void wood(vec2 p){float y=fract(p.y)*10.,id=floor(y),f=fract(y),u=fract(p.x+h(vec2(id,3.7))),sd=h(vec2(id,17.3))*40.;ID=id;
float e=min(f,1.-f)*.2,j=min(u,1.-u)*2.;E=min(e,j);float ku=h(vec2(id,5.1)),kv=.25+.5*h(vec2(id,8.9));vec2 kd=vec2((abs(fract(u-ku+.5)-.5))*2.,(f-kv)*.2);float kn=exp(-dot(kd*vec2(7.,22.),kd*vec2(7.,22.)))*step(.45,h(vec2(id,2.2)));
float w=n(vec2(u*5.,f*1.6+sd),5.)*.6+n(vec2(u*13.,f*4.+sd),13.)*.28+n(vec2(u*37.,f*9.+sd),37.)*.12;
float ring=.5+.5*sin((f*3.1+w*4.4+kn*3.2)*6.2831);ring=pow(ring,1.6);
float fib=n(vec2(u*26.,f*70.+sd*3.),26.)*.55+n(vec2(u*90.,f*190.+sd),90.)*.45;T=clamp(ring*.36+fib*.6+kn*.5,0.,1.3);
NAIL=0.;for(int k=0;k<2;k++){vec2 q=vec2((abs(u-.5)-.478)*2.,(f-(k==0?.24:.76))*.2);NAIL=max(NAIL,1.-smoothstep(.0038,.0055,length(q)));}
H=.0042*smoothstep(0.,.0085,E)+.00055*fib-.0005*ring-.0011*NAIL-.0012*smoothstep(.35,.9,kn);}
void main(){float d=1./${S}.;wood(v+vec2(d,0.));float hx=H;wood(v+vec2(0.,d));float hy=H;wood(v);float k=1./(2.*d);vec3 N=normalize(vec3(-(hx-H)*k,-(hy-H)*k,1.));
float tone=.72+.5*h(vec2(ID,11.));vec3 c=mix(vec3(.40,.275,.18),vec3(.135,.08,.05),T)*tone;c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.,.98,.95),.22+.2*h(vec2(ID,29.)));c*=mix(.16,1.,smoothstep(0.,.012,E));c=mix(c,vec3(.09,.09,.095),NAIL);
oC=vec4(sqrt(c),1.);oN=vec4(N*.5+.5,1.);oR=vec4(1.,clamp(.62+.26*T-.35*NAIL,.05,1.),0.,1.);}` });
  const keep = renderer.getRenderTarget(), q = new FullScreenQuad(m); renderer.setRenderTarget(rt); q.render(renderer); renderer.setRenderTarget(keep); m.dispose(); q.dispose(); return rt.textures;
}
// `wet`: neeche ke takhte. Geele hisse: chikne, gehre, aur unme stand ki parchhai.
export function woodMat([map, normalMap, roughnessMap], { wet = null, rim = 0.35, tint = 0xffffff } = {}) {
  const m = std({ map, normalMap, roughnessMap, roughness: 1, color: tint, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, wet?.share, { uT: clock }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nwP = ( modelMatrix * q ).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP; uniform float uT; ${wet ? 'uniform sampler2D tR; uniform mat4 tM;' : ''} ${NOISE}${CAUSTIC}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\ndiffuseColor.rgb = diffuse * pow2( sampledDiffuseColor.rgb );${wet ? `
float damp = n1( wP.xz * .8 + 3. ) * .55 + n1( wP.xz * 2.1 ) * .3 + n1( wP.xz * 6.3 ) * .15 + .16 * smoothstep( ${(wet.edge - 1.6).toFixed(2)}, ${wet.edge.toFixed(2)}, wP.z ); float puddle = smoothstep( .565, .605, damp ); diffuseColor.rgb *= mix( 1., .42, smoothstep( .45, .6, damp ) );` : ''}`)
      .replace('#include <opaque_fragment>', `float rimF = pow( 1. - saturate( dot( normal, geometryViewDir ) ), 4. ); outgoingLight += radiance * rimF * ${rim.toFixed(2)};
${wet ? `{ vec4 q = tM * vec4( wP.x, .004, wP.z, 1. ); float F = .03 + .97 * pow( 1. - saturate( geometryViewDir.y * 0. + dot( nonPerturbedNormal, geometryViewDir ) ), 5. ); outgoingLight = mix( outgoingLight, outgoingLight * ( 1. - F ) + min( textureLod( tR, q.xy / q.w + ( n1( wP.xz * 9. + uT * .4 ) - .5 ) * .006, .6 ).rgb, vec3( 9. ) ) * F, puddle ); }` : ''}
#include <opaque_fragment>`);
    if (wet) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .06, puddle );').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, nonPerturbedNormal, puddle * .96 ) );');
  }; m.customProgramCacheKey = () => 'wood' + (wet ? wet.edge : '') + rim; return m;
}
// dabba jiska resha hamesha lambi taraf chale, naap metre mein
export function plank(w, h, d, x = 0, y = 0, z = 0, { off = 0, grain = null } = {}) {
  const g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, L = [w, h, d], long = grain ?? L.indexOf(Math.max(...L)); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], ax = [n.getX(i), n.getY(i), n.getZ(i)].findIndex((v) => Math.abs(v) > 0.5), rest = [0, 1, 2].filter((k) => k !== ax), a = rest.includes(long) ? long : rest[0], b = rest.find((k) => k !== a); uv.setXY(i, (q[a] + L[a] / 2) / 2 + off * 0.37, (q[b] + L[b] / 2) / 2 + off * 0.1); } g.translate(x, y, z); return g;
}
// kinaaron ki halki chamak (Fresnel), trolley aur stool ke liye
export function rim(mat, k = 0.5) { if (mat.userData.rim) return mat; mat.userData.rim = k; mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight += radiance * pow( 1. - saturate( dot( normal, geometryViewDir ) ), 3.5 ) * ${k.toFixed(2)};\n#include <opaque_fragment>`); }; mat.customProgramCacheKey = () => 'rim' + k; mat.needsUpdate = true; return mat; }
// paani ke neeche ki cheez: dhoop caustic ban kar girti hai
function under(mat, top) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nwP = ( modelMatrix * q ).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP; uniform float uT; ${NOISE}${CAUSTIC}`).replace('#include <color_fragment>', `#include <color_fragment>\nfloat cau = caustic( wP.xz + wP.y * .35, uT ); float deep = saturate( ( ${top.toFixed(3)} - wP.y ) * 3.2 ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .62, .86, .84 ), deep );`)
      .replace('#include <lights_fragment_begin>', CH.lights_fragment_begin.replace('/*SUN*/', 'directLight.color *= .3 + cau * 1.5;')).replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * cau * .62;\n#include <opaque_fragment>');
  }; m0(mat); return mat;
}
const m0 = (m) => (m.customProgramCacheKey = () => 'under');

// ---------- paani ----------
function water(w, d, share) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false, uniforms: { ...share, ...RIP, uT: clock, amb: { value: new THREE.Vector3(0.3, 0.42, 0.42) } }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `uniform sampler2D tR;uniform mat4 tM;uniform float uT;uniform vec3 amb;varying vec3 w;${NOISE}${RIPG}
float H(vec2 p){float t=uT,a=n1(p*2.2+vec2(t*.35,t*.12))*.5+n1(p*4.7-vec2(t*.3,t*.42))*.28+n1(p*10.3+vec2(-t*.5,t*.37))*.12;for(int i=0;i<3;i++){float s=t*.42+float(i)*.37,k=floor(s),f=fract(s);vec2 c=vec2(${(-w / 2).toFixed(2)}+${w.toFixed(2)}*h1(vec2(k,float(i))),${(-d / 2).toFixed(2)}+${d.toFixed(2)}*h1(vec2(float(i),k+4.)));float r=length(p-c),e=r-f*1.5;a+=sin(e*46.)*exp(-e*e*70.)*(1.-f)*(1.-f)*.32;}return a;}
uniform vec2 ctr;void main(){vec2 p=w.xz-ctr;float e=.012,h=H(p);vec2 g=vec2(H(p+vec2(e,0.))-h,H(p+vec2(0.,e))-h)/e*.026+rip(w.xz)*1.1;vec3 V=cameraPosition-w;float D=length(V);V/=D;vec3 N=normalize(vec3(-g.x,1.,-g.y));
vec4 q=tM*vec4(w.x,.004,w.z,1.);vec2 s=q.xy/q.w+g*vec2(.5,.8)/(1.+D*.12);vec3 R=min(textureLod(tR,s,.4).rgb,vec3(12.));float F=.055+.945*pow(1.-max(dot(V,N),0.),5.);float a=1.-exp(-.34/max(V.y,.16)*.42);
gl_FragColor=vec4(R*F+amb*vec3(.10,.30,.28)*a*(1.-F),1.-(1.-a)*(1.-F));}` });
  m.uniforms.ctr = { value: new THREE.Vector2() }; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m;
}

// ---------- kaagaz ki lantern: roshni andar se kaagaz ke paar aati hai (subsurface) ----------
export function lanterns(list, R = 0.19, HH = 0.23) {
  const pts = []; for (let i = 0; i <= 44; i++) { const a = -1 + (2 * i) / 44, y = a * HH * 0.94; pts.push(new THREE.Vector2(Math.sqrt(Math.max(0, 1 - (y / HH) ** 2)) * R * 0.92 + 0.012 + Math.abs(Math.sin(i * 0.5 * Math.PI)) * 0.0045, y)); }
  const m = std({ name: 'lantern', color: 0xf3e6cf, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.4 }); m.onBeforeCompile = (s) => {
    s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP, lP, lC; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlP = transformed; { float ph = instanceMatrix[3].x * 2.3; transformed.x += ( .5 - transformed.y ) * sin( uT * .9 + ph ) * .035; transformed.z += ( .5 - transformed.y ) * sin( uT * .7 + ph * 1.7 ) * .028; wP = ( modelMatrix * instanceMatrix * vec4( transformed, 1. ) ).xyz; lC = ( modelMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ) ).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP, lP, lC; ${NOISE}`).replace('#include <emissivemap_fragment>', `
{ vec3 rd = normalize( wP - cameraPosition ), oc = lC - cameraPosition; float b = length( oc - rd * dot( oc, rd ) ), nv = abs( dot( normal, normalize( vViewPosition ) ) );
float thick = .32 / max( nv, .22 ), core = exp( - b * b / .0052 ), fall = exp( - lP.y * lP.y / .034 ), fib = .82 + .36 * n1( vec2( atan( lP.x, lP.z ) * 26., lP.y * 260. ) ) * n1( vec2( atan( lP.x, lP.z ) * 9., lP.y * 40. ) );
vec3 sss = exp( - vec3( .5, 1.15, 2.4 ) * thick ) * ( .3 + .75 * fall + 2.4 * core ); float hoop = smoothstep( .0, .16, abs( fract( lP.y * ${(22 / (HH * 1.88)).toFixed(2)} + .5 ) - .5 ) );
totalEmissiveRadiance += vec3( 1., .83, .62 ) * sss * fib * mix( .42, 1., hoop ) * 2.6; }`);
  }; m.customProgramCacheKey = () => 'lantern'; const body = inst(new THREE.LatheGeometry(pts, 28), m, list, { cast: false }), cap = mergeGeometries([new THREE.CylinderGeometry(0.075, 0.075, 0.035, 18).translate(0, HH * 0.95, 0), new THREE.CylinderGeometry(0.065, 0.065, 0.03, 18).translate(0, -HH * 0.95, 0), new THREE.CylinderGeometry(0.004, 0.004, 0.34, 5).translate(0, HH + 0.16, 0)]); return [body, inst(cap, std({ color: 0x15110e, roughness: 0.5 }), list, { cast: false })];
}

// ---------- neon ----------
function neon(txt) {
  const [c, g] = cv(1536, 384); g.font = '700 250px "Anek Latin"'; g.letterSpacing = '10px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round'; const ring = (col, a, b) => { const [d, q] = cv(1536, 384); for (const k of ['font', 'letterSpacing', 'textAlign', 'textBaseline', 'lineJoin', 'lineCap']) q[k] = g[k]; q.strokeStyle = col; q.lineWidth = a; q.strokeText(txt, 768, 208); q.globalCompositeOperation = 'destination-out'; q.lineWidth = b; if (b) q.strokeText(txt, 768, 208); q.fillText(txt, 768, 208); return d; }; g.globalAlpha = 0.5; { const [d, q] = cv(384, 96); q.drawImage(ring('#ff2f4e', 26, 0), 0, 0, 384, 96); g.drawImage(melt(d, 2.25), 0, 0, 1536, 384); } g.globalAlpha = 1; g.drawImage(ring('#ff2c4c', 22, 0), 0, 0); g.drawImage(ring('#ffc3c8', 15, 6), 0, 0); return tex(c);
}

// bx: stand ka beech. Neeche ke saare number metre mein.
export function juiceBar(g, renderer, ref, { B, cols, solids, face, crate }) {
  const T = bakeWood(renderer), bx = -8.5, x0 = -12.62, x1 = -4.55, zb = -29.75, zd = -25.45, zp = -22.9, W = x1 - x0, cx = (x0 + x1) / 2, Dy = 0.14, R = rand(77), add = (geo, mat, cast = true, layer = 0) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; if (layer) m.layers.set(layer); g.add(m); return m; };
  const dry = woodMat(T), deck = woodMat(T, { wet: { share: ref.share, edge: zd } }), dark = woodMat(T, { tint: 0x8d8580, rim: 0.3 }), iron = rim(std({ color: 0x1b1c1d, roughness: 0.38, metalness: 0.8 }), 0.6), stone = std({ color: 0x9a9c9b, map: surf('wall_d', 4, 0.2, true), normalMap: surf('wall_n', 4, 0.2), roughness: 0.75 });
  // deck aur paani par chhota pul (upar ki satah parchhai mein nahi aati, warna apni hi tasveer padhegi)
  add(mergeGeometries([plank(W, Dy, zd - zb, cx, Dy / 2 - 0.001, (zd + zb) / 2, { grain: 0 }), plank(1.3, 0.07, zp - zd + 0.36, bx + 0.05, Dy - 0.036, (zp + zd) / 2 + 0.1, { grain: 0, off: 3 })]), deck, true, 1);
  add(mergeGeometries([plank(W, 0.6, 0.04, cx, Dy - 0.3, zd + 0.022, { off: 2 }), plank(1.3, 0.09, 0.04, bx + 0.05, 0.085, zp + 0.3, { off: 4 }), ...[-0.62, 0.72].map((o) => plank(0.05, 0.1, zp - zd + 0.3, bx + o, 0.08, (zp + zd) / 2 + 0.1, { off: 5 }))]), dark);
  // hauz: kinaare ke patthar, tala, doobe patthar
  const depth = 0.34, top = -0.02, curb = []; for (let x = x0 + 0.4; x < x1; x += 0.807) curb.push(new THREE.BoxGeometry(0.795, 0.46, 0.26).translate(x, -0.09 + R() * 0.012, zp + 0.02)); curb.push(new THREE.BoxGeometry(W - 0.1, 0.42, 0.22).translate(cx, -0.09, zp + 0.02)); add(mergeGeometries(curb), stone); add(mergeGeometries([new THREE.BoxGeometry(0.2, 0.5, zp - zd).translate(x1 - 0.1, -0.1, (zp + zd) / 2), new THREE.BoxGeometry(0.12, 0.5, zp - zd).translate(x0 + 0.05, -0.1, (zp + zd) / 2)]), stone);
  const bed = under(std({ color: 0x9b917a, map: surf('floor_d', 3.4, 1.1, true), normalMap: surf('wall_n', 3.2, 1.1), normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.8 }), top); add(new THREE.PlaneGeometry(W, zp - zd).rotateX(-Math.PI / 2).translate(cx, -depth, (zp + zd) / 2), bed, false, 1);
  const rock = under(std({ color: 0xffffff, roughness: 0.42, normalMap: surf('wall_n', 2, 1), normalScale: new THREE.Vector2(0.8, 0.8) }), top), greys = [0x4b504f, 0x5f5e56, 0x3b4042, 0x756d5e, 0x54483d, 0x676d6d]; for (let k = 0; k < 3; k++) { const ico = new THREE.IcosahedronGeometry(1, 5); ico.deleteAttribute('uv'); ico.deleteAttribute('normal'); const geo = mergeVertices(ico, 1e-4), p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const s = 0.82 + 0.2 * Math.sin(v.x * 2.3 + k * 4) * Math.cos(v.z * 2.9 - k) + 0.09 * Math.sin(v.y * 5 + v.x * 4 + k * 2); v.multiplyScalar(s); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); { const n = geo.attributes.normal, uv = new Float32Array(n.count * 2); for (let i = 0; i < n.count; i++) uv.set([p.getX(i) * 0.5 + p.getY(i) * 0.3, p.getZ(i) * 0.5 + p.getY(i) * 0.4], i * 2); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); } const l = []; for (let i = 0; i < 46; i++) { const big = i < 9, s = big ? 0.1 + R() * 0.1 : 0.03 + R() * 0.05, z = zd + 0.12 + R() * (zp - zd - 0.36), x = x0 + 0.3 + R() * (W - 0.6), sy = s * (0.5 + R() * 0.25); l.push({ x, y: Math.min(-depth + sy * 0.45, top - 0.035 - sy), z, ry: R() * 6, sx: s * (0.9 + R() * 0.5), sy, sz: s, c: greys[(R() * 6) | 0] }); } const m = inst(geo, rock, l, { cast: false }); m.layers.set(1); g.add(m); }
  const wm = water(W, zp - zd, ref.share); wm.uniforms.ctr.value.set(cx, (zp + zd) / 2); const pool = add(new THREE.PlaneGeometry(W - 0.2, zp - zd - 0.08).rotateX(-Math.PI / 2).translate(cx, top, (zp + zd) / 2), wm, false, 1); pool.receiveShadow = false; pool.renderOrder = 4;

  // stand: khambe, counter, peeche ki deewar, chhat
  const cz = -27.2, hw = 2.75, post = [], P = (w, h, d, x, y, z, o) => post.push(plank(w, h, d, x, y, z, { off: post.length * 1.7, ...o })); for (const sx of [-1, 1]) for (const z of [-26.55, -29.35]) P(0.13, 2.75, 0.13, bx + sx * hw, Dy + 1.375, z); P(hw * 2 + 0.5, 0.17, 0.09, bx, Dy + 2.56, -26.5); P(hw * 2 + 0.3, 0.12, 0.09, bx, Dy + 2.5, -29.35); for (const sx of [-1, 1]) { P(0.09, 0.14, 3.1, bx + sx * hw, Dy + 2.68, -27.95); P(0.07, 0.7, 0.07, bx + sx * (hw - 0.28), Dy + 2.24, -26.5); }
  add(mergeGeometries(post), dark); add(mergeGeometries([plank(hw * 2 - 0.12, 2.5, 0.05, bx, Dy + 1.25, -29.38, { off: 6 }), plank(hw * 2 - 0.2, 0.98, 0.06, bx, Dy + 0.49, cz + 0.02, { grain: 1, off: 9 }), ...[-1, 1].map((s) => plank(0.06, 0.98, 0.6, bx + s * (hw - 0.13), Dy + 0.49, cz - 0.3, { grain: 1, off: 11 }))]), dry); add(mergeGeometries([plank(hw * 2 + 0.12, 0.055, 0.74, bx, Dy + 1.01, cz - 0.17, { off: 1 }), plank(hw * 2 - 0.3, 0.035, 0.3, bx, Dy + 1.02, -29.18, { off: 13 }), plank(hw * 2 - 0.3, 0.035, 0.3, bx, Dy + 1.5, -29.18, { off: 14 })]), dry);
  const roof = add(plank(hw * 2 + 0.9, 0.07, 3.75, 0, 0, 0, { grain: 2, off: 5 }), dark); roof.position.set(bx, Dy + 2.92, -27.85); roof.rotation.x = 0.13; const sign = add(plank(3.7, 0.86, 0.05, bx, Dy + 3.12, -26.12, { off: 8 }), woodMat(T, { tint: 0x4c4643, rim: 0.2 })); sign.rotation.x = 0;
  face(bx, -29.18, -Math.PI / 2, hw * 2 - 0.5, 0.15, [Dy + 1.04, Dy + 1.52], 'bar', [0.44, 0.44]);
  // bamboo ka parda: khidki ki dhoop yahan kam, taaki lantern aur neon dikhein
  const slat = []; for (let y = 2.75; y < 5.02; y += 0.068) slat.push({ x: -12.66, y, z: -25.6, sx: 0.018, sy: 0.052, sz: 8.3 }); const bm = std({ color: 0x85765f, roughness: 0.75 }); g.add(inst(new THREE.BoxGeometry(1, 1, 1), bm, slat)); B(-12.66, 3.9, -25.6, 0.03, 1.15, 4.15, 0x85765f);
  // stool
  const leg = []; for (let i = 0; i < 4; i++) { const a = (i + 0.5) * Math.PI / 2, q = new THREE.CylinderGeometry(0.011, 0.013, 0.68, 8).rotateZ(0.13).translate(0.155, 0.335, 0).rotateY(a); leg.push(q); } leg.push(new THREE.TorusGeometry(0.17, 0.008, 6, 24).rotateX(Math.PI / 2).translate(0, 0.24, 0), new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24).translate(0, 0.665, 0)); const seat = new THREE.CylinderGeometry(0.185, 0.175, 0.05, 32); { const p = seat.attributes.position, uv = seat.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2 + 0.2, (p.getZ(i) + p.getY(i)) * 0.2 + 0.35); } seat.translate(0, 0.698, 0);
  const st = [-1.95, -1.05, 1.05, 1.95].map((o, i) => ({ x: bx + o, y: Dy, z: -26.3 + (i % 2) * 0.07, ry: i * 0.7 })); g.add(inst(mergeGeometries(leg), iron, st), inst(seat, dry, st));
  // counter: juice ke glass aur phal ke crate
  const glass = [], fill = [], jc = [0xff6a1a, 0xd4153c, 0x8fc93a, 0xffb52e, 0xff6a1a, 0xc0143a]; for (let i = 0; i < 6; i++) { const x = bx - 0.62 + i * 0.17 + (R() - 0.5) * 0.03, z = cz + 0.03 - R() * 0.12; glass.push({ x, y: Dy + 1.04, z }); fill.push({ x, y: Dy + 1.046, z, c: jc[i] }); } g.add(inst(new THREE.CylinderGeometry(0.036, 0.029, 0.11, 20).translate(0, 0.055, 0), std({ color: 0xffffff, roughness: 0.25, emissive: 0xffffff, emissiveIntensity: 0 }), fill, { cast: false })); const gl = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.03, depthWrite: false }); g.add(inst(new THREE.CylinderGeometry(0.041, 0.032, 0.15, 20, 1, true).translate(0, 0.075, 0), gl, glass, { cast: false }));
  crate(bx - 1.75, Dy + 1.04, cz - 0.16, 'anaar'); crate(bx + 1.2, Dy + 1.04, cz - 0.16, 'lime'); crate(bx + 1.85, Dy + 1.04, cz - 0.16, 'lemon');
  // lantern ki ladi aur neon
  const ll = [-2.25, -1.35, -0.45, 0.45, 1.35, 2.25].map((o, i) => ({ x: bx + o, y: Dy + 2.02 - (i % 2) * 0.05, z: -26.34, s: 0.96 + (i % 3) * 0.05 })); g.add(...lanterns(ll));
  const nm = new THREE.MeshBasicMaterial({ map: neon('fresh juice'), transparent: true, depthWrite: false, color: new THREE.Color(5.2, 5.2, 5.2), blending: THREE.AdditiveBlending }), np = add(new THREE.PlaneGeometry(2.9, 0.725), nm, false); np.position.set(bx - 0.32, Dy + 3.12, -26.07); np.receiveShadow = false;
  const lime = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 6.2, 1.2) }), sx = bx + 1.42, sy = Dy + 3.12, tube = [new THREE.TorusGeometry(0.25, 0.011, 8, 44), new THREE.TorusGeometry(0.2, 0.007, 8, 40)]; for (let i = 0; i < 4; i++) tube.push(new THREE.CylinderGeometry(0.007, 0.007, 0.36, 6).rotateZ((i * Math.PI) / 4)); add(mergeGeometries(tube.map((q) => q.index ? q.toNonIndexed() : q)).translate(sx, sy, -26.05), lime, false).receiveShadow = false;
  // roshni ka grid
  B(cx, Dy / 2, (zd + zb) / 2, W / 2, Dy / 2, (zd - zb) / 2, 0x6e5442); B(cx, -0.05, (zp + zd) / 2, W / 2, 0.06, (zp - zd) / 2, 0x3c5450); B(bx, Dy + 0.5, cz - 0.1, hw, 0.5, 0.2, 0x7d5f49); B(bx, Dy + 1.25, -29.45, hw, 1.25, 0.08, 0x7d5f49); B(bx, Dy + 2.92, -27.85, hw + 0.45, 0.06, 1.85, 0x5f4a3b); B(bx, Dy + 2.02, -26.34, 2.45, 0.07, 0.05, 0xffc58a, { glow: 9, black: 1, noSun: 1 }); B(bx, Dy + 3.12, -26.04, 1.5, 0.16, 0.02, 0xff4a5c, { glow: 7, black: 1, noSun: 1 });
  cols.push({ x: cx, z: (zb + zp) / 2 + 0.07, hx: W / 2, hz: (zp - zb) / 2 + 0.08, br: Math.hypot(W / 2, (zp - zb) / 2 + 0.1), top: 0.16, low: true, open: true }); solids.push([cx, Dy / 2, (zd + zb) / 2, W / 2, Dy / 2, (zd - zb) / 2], [cx, 0.05, zp + 0.02, W / 2, 0.09, 0.13], [bx, 0.6, cz - 0.1, hw, 0.55, 0.36], [bx + 0.05, 0.07, (zp + zd) / 2 + 0.1, 0.65, 0.07, (zp - zd) / 2 + 0.18]);
  return { T, lights: [[[bx - 1.4, Dy + 2.02, -26.3], [1, 0.74, 0.46], 0.012], [[bx + 1.4, Dy + 2.02, -26.3], [1, 0.74, 0.46], 0.012], [[bx, Dy + 3.12, -26], [1, 0.16, 0.22], 0.03]], mist: [[x0, -0.02, zb], [x1 + 0.3, 1.3, zp + 0.8]], hole: [x0, x1, zd, zp] };
}
