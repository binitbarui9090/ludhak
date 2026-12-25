// Chhoti kaali Supra: body Willy Decarpentrie ki, pahiye PedroRB ke (dono CC BY). Model 90 cm ka hai, K use 61 cm karta hai.
// Finishing ka raaz: paint, sheesha aur rim dukaan ki 360 tasveer ko "box projection" se dekhte hain, isliye gaadi
// chalte hi chhat ki lights aur khidkiyan body par sarakti hain, jaise asli mein.
import * as THREE from 'three';
import { A } from './assets.js'; import { cv, tex } from './kit.js';
const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CH = THREE.ShaderChunk;
const WX = 0.1508, WY = 0.0655, ZF = 0.2499, ZR = -0.254, WR = 0.0654; export const K = 0.68;
// gaadi jis hisse mein hai, uski tasveer aur deewarein (main.js chunta hai)
const room = () => ({ rmA: { value: new THREE.Vector3() }, rmB: { value: new THREE.Vector3() }, rmE: { value: new THREE.Vector3() } });
const LOOK = 'textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )', SPOT = 'cameraPosition - vViewPosition * mat3( viewMatrix )';
if (!CH.envmap_physical_pars_fragment.includes(LOOK)) console.warn('car: three ka envmap chunk badal gaya');
// 'punch': halki parchhai aur gehri, tez roshni aur tez, taaki kaala rang sleti na lage
const ENV = CH.envmap_physical_pars_fragment.replace(LOOK, 'punch( textureLod( envMap, envMapRotation * roomVec( reflectVec ), roughnessToMip( roughness ) ) )').replace('#ifdef USE_ENVMAP', `#ifdef USE_ENVMAP
vec4 punch( vec4 c ) { float l = dot( c.rgb, vec3( .2126, .7152, .0722 ) ); return vec4( c.rgb * mix( .78, 2.3, smoothstep( .15, 1.8, l ) ), 1. ); }
uniform vec3 rmA, rmB, rmE;
vec3 roomVec( vec3 d ) { vec3 p = ${SPOT}; vec3 q = 1. / ( d + step( abs( d ), vec3( 1e-5 ) ) * 1e-5 ), a = ( rmA - p ) * q, b = ( rmB - p ) * q, m = max( a, b ); return p + d * min( m.x, min( m.y, m.z ) ) - rmE; }`);
// zameen ke paas aur neeche ki taraf wale hisse andhere mein
const GROUND = `#include <aomap_fragment>
{ vec3 gp = ${SPOT}; vec3 gn = normal * mat3( viewMatrix ); float ga = mix( mix( .5, 1., smoothstep( .0, .068, gp.y ) ), 1., smoothstep( -.8, .05, gn.y ) );
reflectedLight.indirectDiffuse *= ga; reflectedLight.indirectSpecular *= ga;
#ifdef USE_CLEARCOAT
clearcoatSpecularIndirect *= ga;
#endif
}`;
function glossy(m, { glass = false, tail = false } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, m.userData.room); let f = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', ENV).replace('#include <aomap_fragment>', GROUND);
    if (glass) f = f.replace('#include <premultiplied_alpha_fragment>', ''); // chamak poori rahe, sirf peeche ka drishya halka ho
    if (tail) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - smoothstep( .02, .09, diffuseColor.g );'); // sirf laal hissa jalta hai
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'shine' + glass + tail; if (glass) Object.assign(m, { transparent: true, premultipliedAlpha: true, depthWrite: false }); return m;
}
function blob() { const [c, g] = cv(128, 256); g.filter = 'blur(15px)'; g.fillStyle = '#000'; g.beginPath(); g.roundRect(30, 30, 68, 196, 20); g.fill(); g.fill(); g.filter = 'none'; const t = new THREE.CanvasTexture(c); return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.8, depthWrite: false }); }

// projector headlight: beech mein tez, phir gehra ghera, kinaare par patli ring
function projector() { const [c, g] = cv(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, v] of [[0, 255], [0.34, 235], [0.5, 70], [0.72, 34], [0.8, 190], [0.92, 170], [1, 20]]) r.addColorStop(p, `rgb(${v * 0.93 | 0},${v * 0.97 | 0},${v})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return tex(c); }

let lampTex, blobMat;
export class Car {
  constructor() {
    const P = A.supra.parts, ROOM = (this.room = room()), shine = (m, o) => { m.userData.room = ROOM; return glossy(m, o); }; this.car = true; this.skid = { x: WX * K, z: -ZR * K, w: 0.0135, smoke: 0.4, size: 1.05 }; this.root = new THREE.Group(); this.rig = new THREE.Group(); this.rig.scale.setScalar(K); this.root.add(this.rig); this.body = new THREE.Group(); this.rig.add(this.body);
    this.paint = shine(phys({ metalness: 0.6, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.035 })); const map = (k) => { const t = P[k].mat.map; t.anisotropy = 8; return t; };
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
    const sh = (this.shade = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.14).rotateX(-Math.PI / 2), (blobMat ||= blob()))); sh.position.y = 0.0075 / K; sh.renderOrder = 3; sh.layers.set(1); this.rig.add(sh); // gaadi ke neeche ka andhera
    this.plate = add(new THREE.PlaneGeometry(0.0593, 0.0288), shine(std({ roughness: 0.35 })), this.body, false); this.plate.position.set(0, 0.1041, -0.4345); this.plate.rotation.y = Math.PI; this.setName('');
    this.front = this.rear = this.turn = this.pitch = this.lean = this.jolt = 0;
  }
  // dukaan ki tez 360 tasveer, sirf gaadi ke liye
  shiny() { return [...Object.values(this.mats), this.plate.material]; }
  env(rooms) { this.rooms = rooms; this.at = -1; this.zone(0); for (const m of [...Object.values(this.mats), this.plate.material]) { m.envMapIntensity = m === this.paint || m.premultipliedAlpha ? 1.75 : m === this.mats.w_Rim || m === this.mats.w_Disc ? 2.1 : 1.25; m.needsUpdate = true; } }
  zone(i) { if (i === this.at) return; this.at = i; const q = this.rooms[i], ROOM = this.room; ROOM.rmA.value.set(...q.min); ROOM.rmB.value.set(...q.max); ROOM.rmE.value.set(...q.eye); for (const m of [...Object.values(this.mats), this.plate.material]) m.envMap = q.tex; }
  colour(c) { if (c === '#24272a') this.paint.color.setRGB(0.0042, 0.0045, 0.0052); else this.paint.color.set(c); } // kaala sach mein kaala ho
  setName(n) { const [c, g] = cv(620, 300); g.fillStyle = '#f4f5f2'; g.fillRect(0, 0, 620, 300); g.strokeStyle = '#15181a'; g.lineWidth = 12; g.beginPath(); g.roundRect(14, 14, 592, 272, 26); g.stroke(); g.fillStyle = '#15181a'; const t = (n || 'LUDHAK').toUpperCase(); let s = 190; g.font = `700 ${s}px "Anek Latin"`; s = Math.min(s, (s * 530) / g.measureText(t).width); g.font = `700 ${s}px "Anek Latin"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 310, 150 + s * 0.06); const m = this.plate.material; m.map?.dispose(); m.map = tex(c); m.needsUpdate = true; }
  update(b, a, dt, t) {
    const p = b.prev, k = (r) => 1 - Math.exp(-r * dt), h = p.h + (b.h - p.h) * a; this.root.position.set(p.x + (b.x - p.x) * a, 0, p.z + (b.z - p.z) * a); this.root.rotation.y = h;
    const vf = b.vx * Math.sin(b.h) + b.vz * Math.cos(b.h), v = Math.min(1, b.speed / 8), side = clamp(b.r * vf, -14, 14); if (b.hit > 1) this.jolt = Math.min(1, b.hit / 6); this.jolt *= Math.exp(-8 * dt);
    // mod mein body baahar jhukti hai, gas par peeche baithti hai, brake par aage
    this.pitch += (clamp(-b.ax, -10, 10) * 0.0036 - this.pitch) * k(8); this.lean += (side * 0.0058 - this.lean) * k(7); const buzz = Math.sin(t * 83) * 0.0011 * v + Math.sin(t * 71) * this.jolt * 0.014; this.body.rotation.set(this.pitch + buzz, 0, this.lean + buzz * 0.6); this.body.position.y = Math.abs(buzz) * 0.4;
    // drift mein agle pahiye raaste ki taraf mudte hain (counter-steer), pichhle tez ghoomte hain
    const want = b.dr ? clamp(b.slip * 0.85 + b.steer * 0.12, -0.72, 0.72) : b.steer * 0.46; this.turn += (want - this.turn) * k(16); this.front += (vf * dt) / (WR * K); this.rear += ((b.dr ? b.speed * 1.55 : vf) * dt) / (WR * K);
    for (const w of this.wheels) { w.w.rotation.x = (w.front ? this.front : this.rear) * w.s; if (w.front) w.p.rotation.y = this.turn; }
    this.tail.emissiveIntensity += ((b.braking ? 7 : 0.6) - this.tail.emissiveIntensity) * k(20);
  }
}
