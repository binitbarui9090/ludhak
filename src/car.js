// Chhoti kaali Supra: body Willy Decarpentrie ki, pahiye PedroRB ke (dono CC BY). Model 90 cm ka hai, K use 61 cm karta hai.
// Finishing ka raaz: paint, sheesha aur rim dukaan ki 360 tasveer ko "box projection" se dekhte hain, isliye gaadi
// chalte hi chhat ki lights aur khidkiyan body par sarakti hain, jaise asli mein.
import * as THREE from 'three';
import { A } from './assets.js'; import { cv, melt, pure, rand, tex } from './kit.js'; import { NIGHT, RAIN, TIME } from './night.js'; import { coat, pearl } from './flair.js';
const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CH = THREE.ShaderChunk;
const WX = 0.1508, WY = 0.0655, ZF = 0.2499, ZR = -0.254, WR = 0.0654; export const K = 0.68;
// gaadi jis hisse mein hai, uski tasveer aur deewarein (main.js chunta hai)
const room = () => ({ rmA: { value: new THREE.Vector3() }, rmB: { value: new THREE.Vector3() }, rmE: { value: new THREE.Vector3() }, rmO: { value: 0 }, rmN: { value: new THREE.Color(0, 0, 0) }, rmC: { value: null }, rmK: { value: 0 } });
const LOOK = 'textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )', SPOT = 'cameraPosition - vViewPosition * mat3( viewMatrix )';
if (!CH.envmap_physical_pars_fragment.includes(LOOK)) console.warn('car: three ka envmap chunk badal gaya');
// bahar tasveer dukaan ke saamne se li hai; neeche wala hissa daamar ka neutral rang rakhta hai, warna kaali gaadi jaitooni lagti hai
// 'punch': halki parchhai aur gehri, tez roshni aur tez, taaki kaala rang sleti na lage
const ENV = CH.envmap_physical_pars_fragment.replace(LOOK, 'punch( near( textureLod( envMap, envMapRotation * roomVec( reflectVec ), roughnessToMip( roughness ) ), reflectVec, roughness ), roomVec( reflectVec ) )').replace('#ifdef USE_ENVMAP', `#ifdef USE_ENVMAP
uniform float rmO, rmK; uniform samplerCube rmC;
vec4 near( vec4 c, vec3 d, float r ) { float k = rmK * ( 1. - smoothstep( .12, .5, r ) ); return k > 0. ? mix( c, textureLod( rmC, d, r * 9. ), k * .9 ) : c; }
vec4 punch( vec4 c, vec3 d ) { float l = dot( c.rgb, vec3( .2126, .7152, .0722 ) ); c.rgb = mix( c.rgb, l * vec3( .94, 1., 1.05 ), rmO * .9 * ( 1. - smoothstep( -1., -.2, d.y ) ) ); return vec4( c.rgb * mix( .78, mix( 2.3, 1.05, rmO ), smoothstep( .15, 1.8, l ) ), 1. ); }
uniform vec3 rmA, rmB, rmE, rmN;
vec3 roomVec( vec3 d ) { vec3 p = ${SPOT}; vec3 q = 1. / ( d + step( abs( d ), vec3( 1e-5 ) ) * 1e-5 ), a = ( rmA - p ) * q, b = ( rmB - p ) * q, m = max( a, b ); return p + d * min( m.x, min( m.y, m.z ) ) - rmE; }`);
// zameen ke paas aur neeche ki taraf wale hisse andhere mein
const GROUND = `#include <aomap_fragment>
{ vec3 gp = ${SPOT}; vec3 gn = normal * mat3( viewMatrix ); float ga = mix( mix( .5, 1., smoothstep( .0, .068, gp.y ) ), 1., smoothstep( -.8, .05, gn.y ) );
reflectedLight.indirectDiffuse *= ga; reflectedLight.indirectSpecular *= ga;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= ga;
#endif
${NIGHT ? `#ifdef USE_ENVMAP
float gl = 1. - smoothstep( .0, .15, gp.y ); reflectedLight.indirectDiffuse += rmN * gl * gl * ( .35 + .65 * smoothstep( .55, -.6, gn.y ) ) * ( diffuseColor.rgb * .9 + .035 );
#endif` : ''}
}`; // raat mein neeche ke neon ki roshni pahiyon aur nichle hisse par
// dhaatu ke baareek kan, sirf paas se dikhte hain
const FLAKE = `#include <normal_fragment_maps>
{ vec3 fp = vFl * 2300., fw = fwidth( fp ); float fk = 1. - smoothstep( .45, 1.5, max( fw.x, max( fw.y, fw.z ) ) ); if ( fk > 0. ) { vec3 fi = floor( fp ); vec3 fr = fract( sin( vec3( dot( fi, vec3( 127.1, 311.7, 74.7 ) ), dot( fi, vec3( 269.5, 183.3, 246.1 ) ), dot( fi, vec3( 113.5, 271.9, 124.6 ) ) ) ) * 43758.5453 ) - .5; normal = normalize( normal + fr * .075 * fk ); } }`;
// dhulai ke baareek ghere aur kuch gehri kharonch: sirf upar ki parat (clearcoat) par, tez roshni ke aas paas dikhti hain
const SCRATCH = `#include <clearcoat_normal_fragment_maps>
#ifdef USE_CLEARCOAT
{ float sv = 1. - smoothstep( .9, 2.6, length( vViewPosition ) ); if ( sv > 0. ) { vec3 sp = vFl * 60., sn = vec3( 0. ); for ( int i = 0; i < 4; i ++ ) { float fi = float( i ), a = fi * .83 + .3 + sin( sp.z * .11 + fi ) * .5; vec2 q = vec2( sp.x + sp.y * .7, sp.z + sp.y * .4 ); q = mat2( cos( a ), - sin( a ), sin( a ), cos( a ) ) * q + fi * 7.3; float row = floor( q.y * 9. ), h = fract( sin( row * 91.7 + fi * 13.1 ) * 43758.5 ), len = fract( q.x * .16 + h * 9. ), on = step( .55, h ) * smoothstep( 0., .1, len ) * smoothstep( .1 + h * .45, .04 + h * .35, len ), w = abs( fract( q.y * 9. ) - .5 ), aa = fwidth( q.y * 9. ); on *= smoothstep( .06 + aa, .0, w ) * ( 1. - smoothstep( .3, .9, aa ) ); sn += vec3( - sin( a ), .4, cos( a ) ) * on * ( h > .93 ? 1.6 : .5 ); }
clearcoatNormal = normalize( clearcoatNormal + sn * .16 * sv ); } }
#endif`;
function glossy(m, { glass = false, tail = false, flake = false } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.room, flake ? { uPearl: m.userData.pearl } : null); let f = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', ENV).replace('#include <aomap_fragment>', GROUND);
    if (glass) f = f.replace('#include <premultiplied_alpha_fragment>', ''); // chamak poori rahe, sirf peeche ka drishya halka ho
    if (tail) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - smoothstep( .02, .09, diffuseColor.g );'); // sirf laal hissa jalta hai
    if (flake) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = position;'); f = f.replace('#include <common>', '#include <common>\nvarying vec3 vFl;').replace('#include <normal_fragment_maps>', FLAKE).replace('#include <clearcoat_normal_fragment_maps>', SCRATCH); }
    // kinaaron par aasmaan ki patli chamak: kaali gaadi bhi apna aakaar dikhati hai
    if (flake) f = f.replace('#include <opaque_fragment>', 'outgoingLight += clearcoatRadiance * pow( 1. - saturate( dot( nonPerturbedNormal, geometryViewDir ) ), 3. ) * .28;\n#include <opaque_fragment>');
    // chamak clearcoat ki hai, neeche ka rang gehra hi rahe
    if (flake) f = f.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 *= .3;').replace('#include <common>', '#include <common>\nuniform vec4 uPearl;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, uPearl.rgb, uPearl.a * pow( 1. - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), 1.35 ) );');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'shine' + glass + tail + flake; if (glass) Object.assign(m, { transparent: true, premultipliedAlpha: true, depthWrite: false }); return m;
}
function blob() { const [c, g] = cv(128, 256); g.fillStyle = '#000'; g.beginPath(); g.roundRect(30, 30, 68, 196, 20); g.fill(); melt(c, 15); g.drawImage(c, 0, 0); const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8, depthWrite: false }); }

// projector headlight: beech mein tez, phir gehra ghera, kinaare par patli ring
function projector() { const [c, g] = cv(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, v] of [[0, 255], [0.34, 235], [0.5, 70], [0.72, 34], [0.8, 190], [0.92, 170], [1, 20]]) r.addColorStop(p, `rgb(${v * 0.93 | 0},${v * 0.97 | 0},${v})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }

// headlight ki roshni zameen par
function beam() { const [c, g] = cv(128, 256); for (const x of [44, 84]) { const r = g.createLinearGradient(0, 250, 0, 20); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.35, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(x - 7, 246); g.lineTo(x + 7, 246); g.lineTo(x + 26, 24); g.lineTo(x - 26, 24); g.fill(); } melt(c, 9); return new THREE.MeshBasicMaterial({ map: pure(c, undefined, false), color: new THREE.Color(0.34, 0.36, 0.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); }

// silencer: moti titanium nali, sira garmi se neela-bhoora. Aag do kaate hue parde hain jin par shor (noise) lapat banata hai
const TIP = [-0.083, 0.057, -0.444], FIRE = `varying vec2 vU; uniform float uT, uK, uS, uB;
float h2( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i ), h2( i + vec2( 1., 0. ) ), f.x ), mix( h2( i + vec2( 0., 1. ) ), h2( i + 1. ), f.x ), f.y ); }
void main() { float y = vU.y, x = abs( vU.x - .5 ) * 2., n = n2( vec2( vU.x * 5. + uS, y * 4. - uT * 26. ) ) * .65 + n2( vec2( vU.x * 11., y * 9. - uT * 41. + uS ) ) * .35;
float w = mix( .34, .8, smoothstep( 0., .35, y ) ) * ( 1. - smoothstep( .45, 1.02, y ) ), a = smoothstep( w, w * .25, x + ( n - .5 ) * ( .25 + y * .9 ) ) * smoothstep( 1., .55, y + ( n - .5 ) * .7 );
vec3 c = mix( vec3( .25, .6, 2.6 ), vec3( 2.6, .85, .13 ), smoothstep( .04, .34, y + n * .1 ) ); c = mix( c, vec3( 4., 2.6, 1. ), smoothstep( .5, .0, x ) * smoothstep( .5, .1, y ) * .8 ); c = mix( c, mix( vec3( 1.9, 1.5, 3. ), vec3( .16, .62, 3.1 ), smoothstep( .02, .3, x * .5 + y * .4 ) ), uB ); gl_FragColor = vec4( c * a * uK * smoothstep( 1., .72, y ), 1. ); }`;
// antenna asal mein 1 mm ka hai: chhoti gaadi par pixel se bhi patla, isliye tukdon mein dikhta tha. Ek baar mota karo
let aerialDone = false; const aerial = (P) => { if (aerialDone) return; aerialDone = true; for (const { geo } of Object.values(P)) { const p = geo.attributes.position, n = geo.attributes.normal; if (!n) continue; for (let i = 0; i < p.count; i++) if (p.getX(i) < -0.126 && p.getX(i) > -0.132 && p.getY(i) > 0.19 && p.getZ(i) < -0.312 && p.getZ(i) > -0.317) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.0011, p.getY(i) + n.getY(i) * 0.0006, p.getZ(i) + n.getZ(i) * 0.0011); p.needsUpdate = true; } };
let pipeGeo, flameGeo, glowTex; const steelTip = () => { if (pipeGeo) return pipeGeo; const v = (a, b) => new THREE.Vector2(a, b); pipeGeo = new THREE.LatheGeometry([v(0.0135, 0.1), v(0.0165, 0.095), v(0.0165, 0.012), v(0.0195, 0.002), v(0.0195, 0), v(0.0168, 0), v(0.0148, 0.012), v(0.0135, 0.06), v(0, 0.06)], 26).rotateX(Math.PI / 2); const p = pipeGeo.attributes.position, c = new Float32Array(p.count * 3), C = [[0, [0.74, 0.74, 0.75]], [0.006, [0.7, 0.71, 0.74]], [0.016, [0.4, 0.45, 0.6]], [0.03, [0.62, 0.52, 0.42]], [0.05, [0.68, 0.67, 0.66]], [1, [0.68, 0.67, 0.66]]]; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), rr = Math.hypot(p.getX(i), p.getY(i)); let k = 0; while (z > C[k + 1][0]) k++; const u = (z - C[k][0]) / (C[k + 1][0] - C[k][0]); for (let j = 0; j < 3; j++) c[i * 3 + j] = rr < 0.0152 && z > 0.01 ? 0.01 : C[k][1][j] + (C[k + 1][1][j] - C[k][1][j]) * u; } pipeGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return pipeGeo; };
const flame = () => { if (flameGeo) return flameGeo; const P = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3, x = Math.cos(a) * 0.034, y = Math.sin(a) * 0.034, o = k * 4; P.push(-x, -y, 0, x, y, 0, -x, -y, -0.2, x, y, -0.2); U.push(0, 0, 1, 0, 0, 1, 1, 1); I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } flameGeo = new THREE.BufferGeometry(); flameGeo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); flameGeo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); flameGeo.setIndex(I); return flameGeo; };
const glow = () => { if (glowTex) return glowTex; const [c, g] = cv(64, 64), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return (glowTex = pure(c, undefined, false)); };

// geeli sadak par tail light ki do laal lakeerein
function wetTail() { const [c, g] = cv(128, 256); for (const x of [36, 92]) { const r = g.createLinearGradient(0, 8, 0, 250); r.addColorStop(0, 'rgba(255,40,24,.8)'); r.addColorStop(0.3, 'rgba(255,24,14,.3)'); r.addColorStop(1, 'rgba(255,16,8,0)'); g.fillStyle = r; g.fillRect(x - 9, 14, 18, 230); } return pure(melt(c, 13), [255, 28, 17]); }
// raat mein gaadi ke neeche neon: kinaron par tez nali jaisi roshni jo farsh par failti hai
function neonGlow() { const R = rand(12); const [c, g] = cv(192, 288), ring = (w, a) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.roundRect(56, 68, 80, 152, 18); g.stroke(); }; ring(40, 0.34); let t = melt(c, 20); const [c2, g2] = cv(192, 288); g2.drawImage(t, 0, 0); g2.strokeStyle = 'rgba(255,255,255,.55)'; g2.lineWidth = 9; g2.beginPath(); g2.roundRect(60, 72, 72, 144, 16); g2.stroke(); const m = melt(c2, 5), q = m.getContext('2d'), d = q.getImageData(0, 0, m.width, m.height); for (let i = 3; i < d.data.length; i += 4) { const v = R(); d.data[i] = Math.min(255, d.data[i] * (v > 0.93 ? 1.9 : 0.55 + v * 0.75)); } q.putImageData(d, 0, 0); return pure(m); } // daane: roshni daamar ke kankar par padti hai
const PC = new THREE.Color(); let neonTex, lampTex, blobMat, beamMat, tailTex, plain;
// pahiye: [naam, kitne challenge par khulte hain, rang, dhaatu, khurdurapan]. Pehla model ka apna: kaala, laal kinara
export const RIMS = [['Black', 0], ['Silver', 4, [0.66, 0.68, 0.71], 1, 0.2], ['Gold', 8, [0.86, 0.5, 0.13], 1, 0.24], ['White', 12, [0.78, 0.78, 0.76], 0, 0.28]];
export class Car {
  constructor() {
    const P = A.supra.parts; aerial(P); const ROOM = (this.room = room()), shine = (m, o) => { m.userData.room = ROOM; return glossy(m, o); }; this.car = true; this.skid = { x: WX * K, z: -ZR * K, w: 0.0135, smoke: 0.4, size: 1.05 }; this.root = new THREE.Group(); this.rig = new THREE.Group(); this.rig.scale.setScalar(K); this.root.add(this.rig); this.body = new THREE.Group(); this.rig.add(this.body);
    this.paint = shine(phys({ metalness: 0.75, roughness: 0.3, specularIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.02 }), { flake: true }); this.paint.userData.pearl = { value: new THREE.Vector4(0, 0, 0, 0) }; this.fin = 0; const map = (k) => { const t = P[k].mat.map; t.anisotropy = 8; return t; };
    this.tail = shine(phys({ map: map('Tail'), emissiveMap: map('Tail'), emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02 }), { tail: true });
    const M = this.mats = { Paint: this.paint, Tail: this.tail, Black: shine(std({ color: 0x08090a, roughness: 0.5, metalness: 0.1 })), Grey: shine(std({ color: 0x8b9094, roughness: 0.22, metalness: 0.95 })), Cabin: shine(std({ color: 0x1a1b1d, roughness: 0.8 })), Lamp: shine(std({ color: 0x9aa0a6, roughness: 0.1, metalness: 0.8, emissive: 0xffffff, emissiveMap: (lampTex ||= projector()), emissiveIntensity: 6 })),
      Window: shine(phys({ color: 0x020303, roughness: 0.015, metalness: 0, opacity: 0.68, ior: 1.7 }), { glass: true }), Lens: shine(phys({ color: 0x0a0b0c, roughness: 0.01, opacity: 0.08, ior: 1.6 }), { glass: true }),
      w_Tyre: shine(std({ color: 0x0e0e0f, roughness: 0.78 })), w_Rim: shine(phys({ map: map('w_Rim'), color: new THREE.Color(5, 5.1, 5.3), metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04 })), w_Bolt: shine(std({ color: 0xa7abae, metalness: 1, roughness: 0.25 })), w_Disc: shine(std({ map: map('w_Disc'), color: new THREE.Color(2, 2, 2), metalness: 0.3, roughness: 0.35 })), c_Caliper: shine(phys({ color: 0xe01208, emissive: 0x5a0602, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 })) };
    const add = (g, m, p, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
    for (const k of ['Paint', 'Black', 'Grey', 'Cabin', 'Lamp', 'Tail', 'Window', 'Lens']) { const o = add(P[k].geo, M[k], this.body, k === 'Paint' || k === 'Black' || k === 'Window'); if (k === 'Window') o.renderOrder = 6; if (k === 'Lens') o.renderOrder = 7; if (k === 'Cabin' || k === 'Lens') o.layers.set(1); }
    this.wheels = []; for (const [x, z] of [[WX, ZF], [-WX, ZF], [WX, ZR], [-WX, ZR]]) {
      const p = new THREE.Group(), side = new THREE.Group(), w = new THREE.Group(); p.position.set(x, WY, z); if (x < 0) side.rotation.y = Math.PI; p.add(side); side.add(w); this.rig.add(p);
      for (const k of ['w_Tyre', 'w_Rim', 'w_Bolt', 'w_Disc']) { const o = add(P[k].geo, M[k], w, k === 'w_Tyre'); if (k === 'w_Bolt' || k === 'w_Disc') o.layers.set(1); } const c = add(P.c_Caliper.geo, M.c_Caliper, side, false); c.layers.set(1); if (x < 0) c.rotation.x = Math.PI;
      this.wheels.push({ p, w, s: x < 0 ? -1 : 1, front: z > 0 });
    }
    const sh = (this.shade = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.14).rotateX(-Math.PI / 2), (blobMat ||= blob()))); sh.position.y = 0.0075 / K; sh.renderOrder = 3; sh.layers.set(1); this.rig.add(sh); { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.7).rotateX(-Math.PI / 2).rotateY(Math.PI), (this.beam = (beamMat ||= beam()).clone())); b.position.set(0, 0.0085 / K, 0.43 + 0.86); b.renderOrder = 4; b.layers.set(1); this.rig.add(b); } // gaadi ke neeche ka andhera
    if (RAIN) { const r = (this.red = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.25).rotateX(-Math.PI / 2).rotateY(Math.PI).scale(1, 1, -1), new THREE.MeshBasicMaterial({ map: (tailTex ||= wetTail()), color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); r.position.set(0, 0.009 / K, -0.44 - 0.6); r.renderOrder = 4; r.layers.set(1); this.rig.add(r); }
    this.plate = add(new THREE.PlaneGeometry(0.0593, 0.0288), shine(std({ roughness: 0.35 })), this.body, false); this.plate.position.set(0, 0.1041, -0.4345); this.plate.rotation.y = Math.PI; this.setName('');
    { const o = add(steelTip(), (M.Pipe = shine(std({ vertexColors: true, metalness: 0.8, roughness: 0.44 }))), this.body); o.position.set(...TIP); const m = (this.fire = new THREE.Mesh(flame(), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 0 }, uS: { value: 0 }, uB: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: FIRE, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); m.position.set(TIP[0], TIP[1], TIP[2] - 0.002); m.renderOrder = 8; m.layers.set(1); m.frustumCulled = false; this.body.add(m);
      const mat = () => new THREE.MeshBasicMaterial({ map: glow(), color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), s = (this.puffGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))); s.scale.set(0.13, 0.13, 1); s.position.set(TIP[0], TIP[1], TIP[2] - 0.03); s.renderOrder = 8; s.layers.set(1); this.body.add(s); const f = (this.floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), mat())); f.position.set(TIP[0], 0.01 / K, TIP[2] - 0.12); f.renderOrder = 4; f.layers.set(1); this.rig.add(f); this.heat = this.burst = 0; }
    if (NIGHT) { const n = (this.neon = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 1.41).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: (neonTex ||= neonGlow()), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }))); n.position.y = 0.011 / K; n.renderOrder = 4; n.layers.set(1); this.rig.add(n); this.neonHue = new THREE.Color(1, 0.05, 0.03); }
    this.front = this.rear = this.turn = this.pitch = this.lean = this.jolt = 0;
  }
  // dukaan ki tez 360 tasveer, sirf gaadi ke liye
  shiny() { return [...Object.values(this.mats), this.plate.material]; }
  env(rooms) { this.rooms = rooms; for (const m of [...Object.values(this.mats), this.plate.material]) { m.shineK = m === this.paint || m.premultipliedAlpha ? 1.75 : m === this.mats.w_Rim || m === this.mats.w_Disc ? 2.1 : 1.25; m.needsUpdate = true; } this.at = -1; this.zone(0); }
  zone(i) { if (i === this.at) return; this.at = i; const q = this.rooms[i], ROOM = this.room; ROOM.rmA.value.set(...q.min); ROOM.rmB.value.set(...q.max); ROOM.rmE.value.set(...q.eye); ROOM.rmO.value = +(i === 2); this.beam.color.setRGB(0.3, 0.32, 0.36).multiplyScalar(i === 2 ? TIME.beam : NIGHT ? 0.35 : 0.8); for (const m of [...Object.values(this.mats), this.plate.material]) { m.envMap = q.tex; m.envMapIntensity = (m.shineK || 1) * (NIGHT && i === 2 ? 2.6 : 1); } }
  // finish: gloss, matt, pearl, chrome, gold (flair.js)
  coat(i) { this.fin = i; this.colour(this.tone || '#24272a'); }
  colour(c) { this.tone = c; if (c === '#24272a') this.paint.color.setRGB(0.0042, 0.0045, 0.0052); else this.paint.color.set(c); if (this.neon) { if (c === '#24272a') this.neonHue.setRGB(1, 0.05, 0.03); else { this.neonHue.set(c); const m = Math.max(this.neonHue.r, this.neonHue.g, this.neonHue.b); this.neonHue.multiplyScalar(1 / (m || 1)); } } const P = this.paint.userData.pearl.value; if (this.fin === 2) { pearl(this.paint.color, PC); P.set(PC.r, PC.g, PC.b, 0.9); } else P.w = 0; coat(this.paint, this.fin, true); } // kaala sach mein kaala ho
  rims(i) { const m = this.mats.w_Rim, q = RIMS[i]; if (!q) return; if (!q[2]) { m.map = A.supra.parts.w_Rim.mat.map; m.color.setRGB(5, 5.1, 5.3); m.metalness = 0.5; m.roughness = 0.3; return; } if (!plain) { plain = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); plain.colorSpace = THREE.SRGBColorSpace; plain.needsUpdate = true; } m.map = plain; m.color.setRGB(...q[2]); m.metalness = q[3]; m.roughness = q[4]; }
  setName(n) { const [c, g] = cv(620, 300); g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, 620, 300); g.strokeStyle = '#15181a'; g.lineWidth = 12; g.beginPath(); g.roundRect(14, 14, 592, 272, 26); g.stroke(); g.fillStyle = '#15181a'; const t = (n || 'LUDHAK').toUpperCase(); let s = 190; g.font = `700 ${s}px "Anek Latin"`; s = Math.min(s, (s * 530) / g.measureText(t).width); g.font = `700 ${s}px "Anek Latin"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 310, 150 + s * 0.06); const m = this.plate.material; m.map?.dispose(); m.map = tex(c); m.needsUpdate = true; }
  // ek dhamaka: s 0..1
  bang(s) { this.burst = Math.max(this.burst, 0.35 + s * 0.65); this.fire.material.uniforms.uS.value = Math.random() * 40; this.fire.rotation.z = Math.random() * 3; this.fire.scale.set(0.7 + s * 0.5, 0.7 + s * 0.5, 0.45 + s * 0.85); }
  // silencer ka muh duniya mein kahan hai (dhuan yahin se)
  tip(b) { const s = Math.sin(b.h), c = Math.cos(b.h), x = TIP[0] * K, z = (TIP[2] - 0.05) * K; return [b.x + c * x + s * z, TIP[1] * K, b.z - s * x + c * z]; }
  blaze(dt, t) { const k = (this.burst *= Math.exp(-13 * dt)), on = k > 0.03; this.fire.visible = this.puffGlow.visible = this.floorGlow.visible = on; if (!on) return; this.fire.material.uniforms.uT.value = t; this.fire.material.uniforms.uK.value = Math.min(1, k * 1.7); const b = this.fire.material.uniforms.uB.value; this.puffGlow.material.color.setRGB((b ? 0.16 : 1.1) * k, (b ? 0.42 : 0.5) * k, (b ? 1.4 : 0.16) * k); this.floorGlow.material.color.setRGB((b ? 0.03 : 0.3) * k, (b ? 0.1 : 0.12) * k, (b ? 0.4 : 0.03) * k); }
  // khazane ka inaam: neeli aag
  blue(on) { this.fire.material.uniforms.uB.value = on ? 1 : 0; }
  update(b, a, dt, t) {
    this.blaze(dt, t); if (this.neon) { this.neon.material.color.copy(this.neonHue).multiplyScalar(this.at === 2 ? 0.72 : 0.42); this.room.rmN.value.copy(this.neonHue).multiplyScalar(this.at === 2 ? 0.95 : 1.1); }
    const p = b.prev, k = (r) => 1 - Math.exp(-r * dt), h = p.h + (b.h - p.h) * a; this.root.position.set(p.x + (b.x - p.x) * a, 0, p.z + (b.z - p.z) * a); this.root.rotation.y = h;
    const vf = b.vx * Math.sin(b.h) + b.vz * Math.cos(b.h), v = Math.min(1, b.speed / 8), side = clamp(b.r * vf, -14, 14); if (b.hit > 1) this.jolt = Math.min(1, b.hit / 6); this.jolt *= Math.exp(-8 * dt);
    // mod mein body baahar jhukti hai, gas par peeche baithti hai, brake par aage
    this.pitch += (clamp(-b.ax, -10, 10) * 0.0036 - this.pitch) * k(8); this.lean += (side * 0.0058 - this.lean) * k(7); const buzz = Math.sin(t * 83) * 0.0011 * v + Math.sin(t * 71) * this.jolt * 0.014; this.body.rotation.set(this.pitch + buzz, 0, this.lean + buzz * 0.6); this.body.position.y = Math.abs(buzz) * 0.4;
    // drift mein agle pahiye raaste ki taraf mudte hain (counter-steer), pichhle tez ghoomte hain
    const want = b.dr ? clamp(b.slip * 0.85 + b.steer * 0.12, -0.72, 0.72) : b.steer * 0.46; this.turn += (want - this.turn) * k(16); this.front += (vf * dt) / (WR * K); this.rear += ((b.nut ? 9 : b.dr ? b.speed * 1.55 : b.stop && b.gas && b.speed < 0.6 ? 7 : b.stop ? 0 : vf) * dt) / (WR * K);
    for (const w of this.wheels) { w.w.rotation.x = (w.front ? this.front : this.rear) * w.s; if (w.front) w.p.rotation.y = this.turn; }
    this.tail.emissiveIntensity += ((b.braking ? 7 : 0.6) - this.tail.emissiveIntensity) * k(20); if (this.red) { this.red.visible = this.at === 2; this.red.material.color.setScalar((NIGHT ? 0.2 : 0.13) + this.tail.emissiveIntensity * (NIGHT ? 0.13 : 0.08)); }
  }
}
