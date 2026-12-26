// Drift ke nishaan aur halki dhool
import * as THREE from 'three';
import { cv, pure, rand } from './kit.js'; import { onLawn } from './grass.js';
const N = 900, SM = 260, P = SM + 260; // pehle SM tukde dhuan, baaki paani ki boondein: chheente dhuan ko nahi mitate
// dhuen ka ek tukda: gol gubbaara nahi, kinaaron se phata hua badal. Har puff ise alag ghuma kar dikhata hai
function cloud() {
  const S = 128, [c, q] = cv(S), im = q.createImageData(S, S), R = rand(31), G = 17, g = Float32Array.from({ length: G * G }, R), at = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, f = u * u * (3 - 2 * u), h = v * v * (3 - 2 * v), n = (i, j) => g[((Y + j) % G) * G + ((X + i) % G)]; return (n(0, 0) * (1 - f) + n(1, 0) * f) * (1 - h) + (n(0, 1) * (1 - f) + n(1, 1) * f) * h; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = x / S, Y = y / S, d = Math.hypot(X - 0.5, Y - 0.5) * 2, n = at(X * 4, Y * 4) * 0.55 + at(X * 8 + 3, Y * 8 + 5) * 0.29 + at(X * 15, Y * 15 + 2) * 0.16, k = Math.min(1, Math.max(0, (1 - d - (n - 0.5) * -1.15) / 0.8)), rim = Math.min(1, Math.max(0, (0.98 - d) / 0.25)); im.data.set([255, 255, 255, 255 * 0.82 * k * k * (3 - 2 * k) * rim * (0.55 + 0.75 * n)], (y * S + x) * 4); }
  q.putImageData(im, 0, 0); return c;
}
export class Fx {
  constructor() {
    this.group = new THREE.Group(); const g = new THREE.BufferGeometry(), ix = []; this.sp = new Float32Array(N * 12); this.sc = new Float32Array(N * 16); for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.sc, 4)); this.sg = g;
    const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); s.frustumCulled = false; s.renderOrder = 4; this.group.add(s); this.n = 0; this.last = new Map(); this.t = 0; this.pace = 1; // dhuan samay ke hisaab se nikle, frame ke nahi (1 = 100 fps)
   
    const c = cloud();
    const d = new THREE.BufferGeometry(); this.dp = new Float32Array(P * 3).fill(-9); this.dc = new Float32Array(P * 4); d.setAttribute('position', new THREE.BufferAttribute(this.dp, 3)); d.setAttribute('color', new THREE.BufferAttribute(this.dc, 4)); this.ds = new Float32Array(P).fill(1); d.setAttribute('aS', new THREE.BufferAttribute(this.ds, 1)); this.dg = d; this.dv = Array.from({ length: P }, () => [0, 0, 0, 0]); const pm = new THREE.PointsMaterial({ map: pure(c), size: 0.36, vertexColors: true, transparent: true, depthWrite: false }); pm.onBeforeCompile = (s) => { s.vertexShader = 'attribute float aS; varying vec2 vT;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aS; { float id = float( gl_VertexID ), t = id * 2.4 + aS * ( mod( id, 2. ) - .5 ) * 1.6; vT = vec2( cos( t ), sin( t ) ); }').replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\nfloat nr = smoothstep( .45, 1.5, - mvPosition.z ); vColor.a *= nr; gl_PointSize = nr < .02 ? 0. : min( gl_PointSize, scale * .42 );'); s.fragmentShader = 'varying vec2 vT;\n' + s.fragmentShader.replace('#include <map_particle_fragment>', 'vec2 pq = gl_PointCoord - .5; diffuseColor *= texture2D( map, vec2( pq.x * vT.x - pq.y * vT.y, pq.x * vT.y + pq.y * vT.x ) + .5 );'); }; this.pm = pm; const pt = new THREE.Points(d, pm); pt.frustumCulled = false; pt.renderOrder = 5; this.group.add(pt); this.k = 0;
  }
  still() { for (const d of this.dv) d[3] = 0; this.last.clear(); }
  dim(k) { this.pm.color.setScalar(k); }
  puff(x, y, z, vx, vz, smoke = 0.3, size = 0.5) { const e = this.k++ % SM; this.dp.set([x, y, z], e * 3); this.dv[e] = [vx + (Math.random() - 0.5) * 0.3, 0.12 + Math.random() * 0.25, vz + (Math.random() - 0.5) * 0.3, 1, smoke, size * (0.75 + Math.random() * 0.5)]; }
  // mitti ka dhela: upar uchhalta hai aur wapas girta hai
  clod(x, z, vx, vz) { const e = this.k++ % SM; this.dp.set([x, 0.03, z], e * 3); this.dv[e] = [vx + (Math.random() - 0.5) * 0.9, 0.7 + Math.random() * 1.3, vz + (Math.random() - 0.5) * 0.9, 1, 0.95, 0.09 + Math.random() * 0.12, 1]; }
  // paani ki boond
  drip(x, z, vx, vy, vz) { const e = SM + (this.wet = ((this.wet || 0) + 1) % (P - SM)); this.dp.set([x, 0.03, z], e * 3); this.dv[e] = [vx, vy, vz, 1, 0.8, 0.022 + Math.random() ** 2 * 0.06, 3]; }
  clear() { this.sc.fill(0); this.dc.fill(0); this.sg.attributes.color.needsUpdate = this.dg.attributes.color.needsUpdate = true; this.last.clear(); }
  // ek gaadi ke nishaan aur dhuan. Har gaadi ki apni pichhli jagah yaad rehti hai
  trail(b, dark, sk, again) {
    let last = this.last.get(b); if (!last) this.last.set(b, (last = [null, null]));
    const s = Math.sin(b.h), c = Math.cos(b.h), on = b.scrub > 0.3 && (b.speed > 1.6 || b.nut); let ch = false;
    for (const i of [0, 1]) { const o = i ? sk.x : -sk.x, x = b.x + c * o - s * sk.z, z = b.z - s * o - c * sk.z, L = last[i], soil = b.speed > 1.2 && onLawn(x, z); if (soil && Math.random() < (on ? 0.5 : b.speed * 0.012) * this.pace) this.clod(x, z, b.vx * 0.35 - s * 0.7, b.vz * 0.35 - c * 0.7); if (!on) { last[i] = null; continue; } if (!L) { last[i] = { x, z, a: 0, px: 0, pz: 0 }; continue; } const dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz); if (l < 0.045) continue; const nx = (-dz / l) * sk.w, nz = (dx / l) * sk.w, a = Math.min(0.5, b.scrub * dark), px = L.a ? L.px : nx, pz = L.a ? L.pz : nz, k = ((again ? 0 : this.n++) % N) * 12, q = (k / 12) * 16; if (!again) { this.sp.set([L.x + px, 0.0065, L.z + pz, L.x - px, 0.0065, L.z - pz, x + nx, 0.0065, z + nz, x - nx, 0.0065, z - nz], k); for (let v = 0; v < 4; v++) this.sc.set(soil ? [0.045, 0.03, 0.016, (v < 2 ? L.a : a) * 1.25] : [0.03, 0.032, 0.035, v < 2 ? L.a : a], q + v * 4); } last[i] = { x, z, a, px: nx, pz: nz }; ch = true;
      if (Math.random() < 0.62 * sk.size * Math.max(0.5, this.pace)) { const e = this.k++ % SM; this.dp.set([x, 0.09, z], e * 3); this.dv[e] = [b.vx * 0.12 + (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.35, b.vz * 0.12 + (Math.random() - 0.5) * 0.6, 1, 0.72 * sk.smoke * (soil ? 0.7 : dark < 0.3 ? 0.5 : 1), sk.size * (0.75 + Math.random() * 0.5), soil ? 2 : 0]; } }
    if (ch) this.ch = true;
  }
  // again: replay. Nishaan pehle se bane hain, sirf dhuan dobara uthta hai
  update(b, dt, dark, sk, again) {
    this.pace = Math.min(3, dt * 100);
    this.trail(b, dark, sk, again); let ch = this.ch; this.ch = false;
    if (!again) this.t += dt; if (this.t > 0.2) { this.t = 0; for (let i = 3; i < this.sc.length; i += 4) this.sc[i] *= 0.985; ch = true; } if (ch) { this.sg.attributes.position.needsUpdate = this.sg.attributes.color.needsUpdate = true; }
    for (let i = 0; i < P; i++) { const d = this.dv[i]; if (d[3] <= 0) continue; d[3] -= dt * (d[5] > 1.1 ? 1.05 : 1.6); const heavy = d[6] === 1 || d[6] === 3; if (heavy) d[1] -= 6 * dt; for (let k = 0; k < 3; k++) this.dp[i * 3 + k] += d[k] * dt; if (heavy && this.dp[i * 3 + 1] < 0) d[3] = 0; const u = 1 - Math.max(0, d[3]), a = Math.max(0, d[3]) * Math.min(1, u * 7) * d[4]; this.ds[i] = heavy ? d[5] : d[5] * (0.7 + u * 1.9); // uthte hue phailta hai
      this.dc.set(d[6] === 3 ? [0.95, 1.08, 1.18, a] : d[6] === 1 ? [0.075, 0.05, 0.028, a] : d[6] ? [0.42, 0.33, 0.22, a] : [1.25, 1.27, 1.3, a], i * 4); } this.dg.attributes.position.needsUpdate = this.dg.attributes.color.needsUpdate = this.dg.attributes.aS.needsUpdate = true;
  }
}
