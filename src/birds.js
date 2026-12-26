// Kabootaron ke jhund: car park aur footpath par daana chugte hain. Gaadi paas aaye, horn baje ya silencer phate to ud jaate hain,
// chhat ke oopar chakkar lagate hain aur kisi khaali jagah wapas baithte hain. Sirf sajawat: takkar nahi hoti, doston ko bheja nahi jaata.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cv, pure, rand } from './kit.js';
import { NIGHT, RAIN } from './night.js';
// har ilaake ki apni baithne ki jagahein [x, z, ghera] aur udne ka chakkar [x, z, radius, unchai], taaki koi dukaan ke andar se na guzre
const LAND = [
  { sites: [[12, 33.4, 1.5], [20, 47.4, 2.2], [-9, 47.4, 2.2], [38, 47.4, 2.2], [15, 65, 1.9], [1, 56.5, 2], [30, 56.5, 2]], ring: [14, 60, 14, 9.5] },
  { sites: [[46, 12, 1.8], [46, -8, 1.8], [46, -26, 1.8], [46.5, 27, 1.6]], ring: [57, -4, 9, 9] },
];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, C = new THREE.Color();
// muh +z ki taraf, chonch se poonchh tak lagbhag 33 cm. wg = [taraf, kandhe se doori 0..1, chaudai -1..1]
function shape() {
  const list = [], add = (g, c, neck = false, leg = false) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { C.set(c); if (neck) { const y = g.attributes.position.getY(i); C.lerp(new THREE.Color(0x2f6b58), clamp((y - 0.125) * 18, 0, 1) * clamp((0.185 - y) * 26, 0, 1)); } C.toArray(col, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('wg', new THREE.BufferAttribute(new Float32Array(n * 3).fill(leg ? -1 : 0).map((v, i) => (i % 3 === 1 ? v : 0)), 3)); g.deleteAttribute('uv'); list.push(g); };
  const ball = (r, sx, sy, sz, x, y, z, rx = 0, seg = 10) => new THREE.SphereGeometry(r, seg, 7).scale(sx, sy, sz).rotateX(rx).translate(x, y, z);
  add(ball(1, 0.052, 0.055, 0.112, 0, 0.115, -0.005, -0.2), 0x7b848e); add(ball(1, 0.036, 0.062, 0.042, 0, 0.158, 0.078, 0.42), 0x59646c, true); add(ball(1, 0.026, 0.026, 0.031, 0, 0.212, 0.106), 0x59636d);
  add(new THREE.ConeGeometry(0.0075, 0.03, 5).rotateX(Math.PI / 2).translate(0, 0.207, 0.146), 0x3a3634); for (const s of [-1, 1]) { add(new THREE.SphereGeometry(0.0052, 6, 5).translate(s * 0.0225, 0.217, 0.115), 0xc2521c); add(new THREE.CylinderGeometry(0.0042, 0.0042, 0.066, 5).translate(s * 0.02, 0.033, 0), 0x8f5650, false, true); add(new THREE.BoxGeometry(0.022, 0.004, 0.036).translate(s * 0.02, 0.003, 0.009), 0x8f5650, false, true); }
  add(new THREE.BoxGeometry(0.056, 0.008, 0.1).rotateX(0.12).translate(0, 0.1, -0.142), 0x5c656f); add(new THREE.BoxGeometry(0.058, 0.009, 0.022).rotateX(0.12).translate(0, 0.094, -0.186), 0x2b3036);
  for (const side of [-1, 1]) { const P = [], W = [], K = []; const S = 6, Q = 3, at = (i, j) => { const s = i / S, c = (j / Q) * 2 - 1; P.push(side * 0.05, 0.13, 0); W.push(side, s, c); const bar = c < -0.55 || (s > 0.72 && c < 0.6), stripe = !bar && c < -0.1 && c > -0.6 && s < 0.6; C.set(bar ? 0x30353b : stripe ? 0x474e56 : 0x949da6).toArray(K, K.length); };
    for (let i = 0; i < S; i++) for (let j = 0; j < Q; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) at(i + a, j + b);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('wg', new THREE.Float32BufferAttribute(W, 3)); list.push(g); }
  return mergeGeometries(list);
}
// aF = [pankh ka pal, kitne khule 0..1, daana chugne ka jhukaav]. Band pankh badan se sate rehte hain, jhukte waqt taangein seedhi
const WING = `#include <begin_vertex>
if ( wg.x != 0. ) { float s = wg.y, c = wg.z, o = aF.y, ph = aF.x, a = ( .22 + .95 * sin( ph ) ) * o, b = a + .55 * o * sin( ph - .9 ) * s; float w = mix( .062, .02, s * s ) * c - .055 * s * s;
vec3 on = vec3( wg.x * ( .036 + s * .275 * cos( b ) ), .142 + s * .275 * sin( b ), .022 + w ), off = vec3( wg.x * ( .046 + .008 * sin( s * 3.1 ) - .02 * s ), .15 - ( .5 - c * .5 ) * .052 + .006 * s, .058 - s * .205 );
transformed = mix( off, on, smoothstep( 0., 1., o ) ); }
if ( wg.y < 0. ) { float up = smoothstep( .3, 1., aF.y ); transformed.yz = mix( transformed.yz, vec2( .068 + transformed.z * .2, - .04 - ( .066 - transformed.y ) * .9 ), up ); }
if ( wg.y >= 0. && aF.z != 0. ) { float cs = cos( aF.z ), sn = sin( aF.z ); vec2 q = transformed.yz - vec2( .075, 0. ); transformed.yz = vec2( q.x * cs - q.y * sn, q.x * sn + q.y * cs ) + vec2( .075, 0. ); }`;
export class Birds {
  constructor() {
    this.group = new THREE.Group(); this.all = []; this.flocks = []; this.t = 0; this.fled = null; if (NIGHT) return; const R = rand(9);
    (RAIN ? [[0, 0, 5]] : [[0, 1, 9], [0, 4, 8], [1, 0, 8]]).forEach(([land, site, n]) => { const f = { land, site, up: false, a: R() * 6, t: 0, stay: 9, birds: [] }; this.flocks.push(f); for (let i = 0; i < n; i++) { const b = { f, p: new THREE.Vector3(), v: new THREE.Vector3(), h: R() * 6.28, st: 0, wait: 0, spot: [0, 0], off: [(R() - 0.5) * 4, (R() - 0.5) * 1.8, (R() - 0.5) * 4], ph: R() * 6, open: 0, act: 0, till: R() * 2, peck: 0, roll: 0, pace: 0.9 + R() * 0.2 }; f.birds.push(b); this.all.push(b); } });
    const n = this.all.length, geo = shape(); geo.setAttribute('aF', (this.aF = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage))); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide }); mat.onBeforeCompile = (s) => { s.vertexShader = 'attribute vec3 wg; attribute vec3 aF;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif ( wg.y >= 0. ) { float nc = cos( aF.z ), ns = sin( aF.z ); objectNormal.yz = vec2( objectNormal.y * nc - objectNormal.z * ns, objectNormal.y * ns + objectNormal.z * nc ); }').replace('#include <begin_vertex>', WING); };
    const m = (this.m = new THREE.InstancedMesh(geo, mat, n)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; this.all.forEach((_, i) => { const q = R(), k = 0.82 + R() * 0.35; m.setColorAt(i, q < 0.12 ? C.setRGB(1.75, 1.7, 1.6) : q < 0.26 ? C.setRGB(1.25 * k, 0.92 * k, 0.72 * k) : C.setRGB(k, k, k)); });
    const [c, g] = cv(32), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(0.55, 'rgba(0,0,0,.4)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const d = (this.d = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pure(c, [4, 6, 9]), transparent: true, depthWrite: false, opacity: 0.8 }), n)); d.instanceMatrix.setUsage(THREE.DynamicDrawUsage); d.frustumCulled = false; d.renderOrder = 3; this.group.add(m, d); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ';
  }
  // cols: takkar wali cheezein, taaki koi khambe ke andar na baithe
  settle(cols) { if (!this.all.length) return; this.cols = cols; for (const f of this.flocks) for (const b of f.birds) { b.spot = this.seat(f); b.p.set(b.spot[0], 0, b.spot[1]); } this.write(); }
  seat(f) { const [x, z, r] = LAND[f.land].sites[f.site]; for (let i = 0; i < 30; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (this.free(X, Z) && f.birds.every((b) => Math.hypot(b.spot[0] - X, b.spot[1] - Z) > 0.3)) return [X, Z]; } return [x + rnd() - 0.5, z + rnd() - 0.5]; }
  free(x, z) { return this.cols.every((c) => (c.r ? Math.hypot(x - c.x, z - c.z) > c.r + 0.2 : Math.abs(x - c.x) > c.hx + 0.2 || Math.abs(z - c.z) > c.hz + 0.2)); }
  // tez awaaz: horn ya dhamaka
  scare(x, z, r) { for (const f of this.flocks) if (!f.up && f.birds.some((b) => Math.hypot(b.p.x - x, b.p.z - z) < r)) this.rise(f, x, z); }
  rise(f, x, z) { f.up = true; f.down = false; f.t = 0; f.stay = 9 + rnd() * 7; const [cx, cz] = LAND[f.land].ring; let mx = 0, mz = 0; for (const b of f.birds) { mx += b.p.x / f.birds.length; mz += b.p.z / f.birds.length; const dx = b.p.x - x, dz = b.p.z - z, l = Math.hypot(dx, dz) || 1; b.st = 1; b.wait = Math.min(0.5, l * 0.05) * (0.4 + rnd()); b.v.set((dx / l) * 2.6 + (rnd() - 0.5) * 1.6, 2.6 + rnd() * 1.4, (dz / l) * 2.6 + (rnd() - 0.5) * 1.6); } f.a = Math.atan2(mx - cx, mz - cz) + 0.9; this.fled = { x: mx, z: mz }; }
  // carts: [{x, z, v}] chalti gaadiyan
  update(dt, carts) {
    if (!this.all.length || !this.cols) return; this.t += dt; this.fled = null; dt = Math.min(dt, 0.05);
    for (const f of this.flocks) {
      const L = LAND[f.land], [cx, cz, R, H] = L.ring; if (!f.up) { for (const c of carts) if (c.v > 0.6 && f.birds.some((b) => Math.hypot(b.p.x - c.x, b.p.z - c.z) < 1.5 + c.v * 0.3)) { this.rise(f, c.x, c.z); break; } }
      else { f.t += dt; f.a += (dt * 7.6) / R; const near = (s, d) => carts.some((c) => Math.hypot(c.x - s[0], c.z - s[1]) < d); if (!f.down && f.t > f.stay) { const ok = L.sites.map((s, i) => i).filter((i) => i !== f.site && !near(L.sites[i], 12) && !this.flocks.some((o) => o !== f && o.land === f.land && o.site === i)); if (ok.length) { f.site = ok[(rnd() * ok.length) | 0]; f.down = true; for (const b of f.birds) b.spot = [1e3, 1e3]; for (const b of f.birds) b.spot = this.seat(f); } else f.stay += 2; } else if (f.down && near(L.sites[f.site], 4.5)) { f.down = false; f.stay = f.t + 5; for (const b of f.birds) if (b.st === 0) { b.st = 1; b.wait = rnd() * 0.25; b.v.set((rnd() - 0.5) * 3, 3, (rnd() - 0.5) * 3); } } if (f.down && f.birds.every((b) => b.st === 0)) f.up = f.down = false; }
      for (const b of f.birds) {
        if (b.st === 0) { this.graze(b, dt); continue; } if (b.wait > 0) { b.wait -= dt; b.open = Math.min(1, b.open + dt * 7); continue; }
        // udaan: bhaagte waqt seedha oopar, phir jhund ke chakkar mein, aur baithte waqt apni jagah ki taraf
        const land = f.down && f.t - f.stay > (b.off[0] + 2) * 0.35; let tx, ty, tz, sp = 7.8 * b.pace; if (land) { const d = Math.hypot(b.spot[0] - b.p.x, b.spot[1] - b.p.z); tx = b.spot[0]; tz = b.spot[1]; ty = Math.min(H, Math.max(0, d - 0.5) * 0.5); sp = Math.min(sp, 0.7 + (d + b.p.y) * 1.25); if (d < 0.14 && b.p.y < 0.07) { b.st = 0; b.p.y = 0; b.v.set(0, 0, 0); b.till = 0.4 + rnd(); b.act = 0; continue; } } else { tx = cx + Math.sin(f.a) * R + b.off[0]; tz = cz + Math.cos(f.a) * R + b.off[2]; ty = H + b.off[1] + Math.sin(this.t * 0.6 + f.a) * 0.8; }
        const dx = tx - b.p.x, dy = ty - b.p.y, dz = tz - b.p.z, l = Math.hypot(dx, dy, dz) || 1, k = 1 - Math.exp(-(land ? 3.4 : f.t < 1.1 ? 0.7 : 1.9) * dt); if (!land && l < 6) sp *= 0.75 + l * 0.05; b.v.x += ((dx / l) * sp - b.v.x) * k; b.v.y += ((dy / l) * sp * (land ? 1 : 0.8) - b.v.y) * k; b.v.z += ((dz / l) * sp - b.v.z) * k; b.p.addScaledVector(b.v, dt); if (b.p.y < 0) b.p.y = 0;
        const go = Math.hypot(b.v.x, b.v.z), turn = go > 0.4 ? wrap(Math.atan2(b.v.x, b.v.z) - b.h) : 0; b.h += turn * (1 - Math.exp(-9 * dt)); b.roll += (clamp(-turn * 2.2, -0.9, 0.9) - b.roll) * (1 - Math.exp(-5 * dt)); const work = f.t < 2 || (land && b.p.y < 2.5) || b.v.y > 0.8, glide = !work && Math.sin(this.t * 0.9 + b.ph * 0.02 + b.off[0]) > 0.45; b.ph += dt * (work ? 46 : 27) * b.pace; b.beat = (b.beat ?? 1) + ((glide ? 0 : 1) - (b.beat ?? 1)) * (1 - Math.exp(-7 * dt)); b.open = Math.min(1, b.open + dt * 7);
      }
    }
    this.write();
  }
  // zameen par: do kadam, daana, idhar udhar dekhna
  graze(b, dt) { b.open = Math.max(0, b.open - dt * 4); b.roll = 0; if ((b.till -= dt) <= 0) { const q = rnd(); b.act = q < 0.45 ? 1 : q < 0.8 ? 2 : 0; b.till = b.act === 1 ? 0.6 + rnd() * 1.5 : 0.5 + rnd() * 1.4; if (b.act === 1) b.to = Math.atan2(b.spot[0] + (rnd() - 0.5) * 2 - b.p.x, b.spot[1] + (rnd() - 0.5) * 2 - b.p.z); }
    const want = b.act === 2 ? Math.max(0, Math.sin(b.till * 13)) : 0; b.peck += (want - b.peck) * (1 - Math.exp(-22 * dt)); if (b.act === 1) { b.h += wrap(b.to - b.h) * (1 - Math.exp(-6 * dt)); const s = 0.3 * dt * (0.55 + 0.45 * Math.sin(this.t * 19 + b.off[0])), x = b.p.x + Math.sin(b.h) * s, z = b.p.z + Math.cos(b.h) * s; if (this.free(x, z)) { b.p.x = x; b.p.z = z; } else b.to += 2; } }
  write() {
    const { o, m, d, aF } = this; this.all.forEach((b, i) => {
      const air = b.st === 1 && b.wait <= 0, go = Math.hypot(b.v.x, b.v.z); o.position.copy(b.p); if (air) o.position.y += 0.02; o.rotation.set(air ? clamp(-b.v.y * 0.13, -0.7, 0.45) + (go < 2 ? -0.35 : 0) : 0, b.h, b.roll); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const w = b.beat ?? 1; aF.setXYZ(i, b.ph, b.open * (0.35 + 0.65 * w), air ? 0 : b.peck * 1.05);
      const h = b.p.y; o.position.y = 0.012; o.rotation.set(0, b.h, 0); o.scale.setScalar(h > 3 ? 0 : 1 + h * 0.5); if (h) o.scale.multiplyScalar(1 - h / 3); o.updateMatrix(); d.setMatrixAt(i, o.matrix);
    }); m.instanceMatrix.needsUpdate = d.instanceMatrix.needsUpdate = aF.needsUpdate = true;
  }
}
