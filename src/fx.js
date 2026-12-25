// Drift ke nishaan aur halki dhool
import * as THREE from 'three';
import { cv, tex } from './kit.js';
const N = 900, P = 150;
export class Fx {
  constructor() {
    this.group = new THREE.Group(); const g = new THREE.BufferGeometry(), ix = []; this.sp = new Float32Array(N * 12); this.sc = new Float32Array(N * 16); for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.sc, 4)); this.sg = g;
    const s = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); s.frustumCulled = false; s.renderOrder = 4; this.group.add(s); this.n = 0; this.last = new Map(); this.t = 0;
    const [c, q] = cv(64), r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64);
    const d = new THREE.BufferGeometry(); this.dp = new Float32Array(P * 3).fill(-9); this.dc = new Float32Array(P * 4); d.setAttribute('position', new THREE.BufferAttribute(this.dp, 3)); d.setAttribute('color', new THREE.BufferAttribute(this.dc, 4)); this.ds = new Float32Array(P).fill(1); d.setAttribute('aS', new THREE.BufferAttribute(this.ds, 1)); this.dg = d; this.dv = Array.from({ length: P }, () => [0, 0, 0, 0]); const pm = new THREE.PointsMaterial({ map: tex(c), size: 0.36, vertexColors: true, transparent: true, depthWrite: false }); pm.onBeforeCompile = (s) => { s.vertexShader = 'attribute float aS;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * aS;').replace('#include <logdepthbuf_vertex>', '#include <logdepthbuf_vertex>\nfloat nr = smoothstep( .45, 1.5, - mvPosition.z ); vColor.a *= nr; gl_PointSize = nr < .02 ? 0. : min( gl_PointSize, scale * .42 );'); }; const pt = new THREE.Points(d, pm); pt.frustumCulled = false; pt.renderOrder = 5; this.group.add(pt); this.k = 0;
  }
  clear() { this.sc.fill(0); this.dc.fill(0); this.sg.attributes.color.needsUpdate = this.dg.attributes.color.needsUpdate = true; this.last.clear(); }
  // ek gaadi ke nishaan aur dhuan. Har gaadi ki apni pichhli jagah yaad rehti hai
  trail(b, dark, sk) {
    let last = this.last.get(b); if (!last) this.last.set(b, (last = [null, null]));
    const s = Math.sin(b.h), c = Math.cos(b.h), on = b.scrub > 0.3 && b.speed > 1.6; let ch = false;
    for (const i of [0, 1]) { const o = i ? sk.x : -sk.x, x = b.x + c * o - s * sk.z, z = b.z - s * o - c * sk.z, L = last[i]; if (!on) { last[i] = null; continue; } if (!L) { last[i] = { x, z, a: 0, px: 0, pz: 0 }; continue; } const dx = x - L.x, dz = z - L.z, l = Math.hypot(dx, dz); if (l < 0.045) continue; const nx = (-dz / l) * sk.w, nz = (dx / l) * sk.w, a = Math.min(0.5, b.scrub * dark), px = L.a ? L.px : nx, pz = L.a ? L.pz : nz, k = (this.n++ % N) * 12, q = (k / 12) * 16; this.sp.set([L.x + px, 0.0065, L.z + pz, L.x - px, 0.0065, L.z - pz, x + nx, 0.0065, z + nz, x - nx, 0.0065, z - nz], k); for (let v = 0; v < 4; v++) this.sc.set([0.03, 0.032, 0.035, v < 2 ? L.a : a], q + v * 4); last[i] = { x, z, a, px: nx, pz: nz }; ch = true;
      if (Math.random() < 0.36 * sk.size) { const e = this.k++ % P; this.dp.set([x, 0.09, z], e * 3); this.dv[e] = [b.vx * 0.12 + (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.35, b.vz * 0.12 + (Math.random() - 0.5) * 0.6, 1, sk.smoke, sk.size * (0.75 + Math.random() * 0.5)]; } }
    if (ch) this.ch = true;
  }
  update(b, dt, dark, sk) {
    this.trail(b, dark, sk); let ch = this.ch; this.ch = false;
    this.t += dt; if (this.t > 0.2) { this.t = 0; for (let i = 3; i < this.sc.length; i += 4) this.sc[i] *= 0.985; ch = true; } if (ch) { this.sg.attributes.position.needsUpdate = this.sg.attributes.color.needsUpdate = true; }
    for (let i = 0; i < P; i++) { const d = this.dv[i]; if (d[3] <= 0) continue; d[3] -= dt * (d[5] > 1.1 ? 1.05 : 1.6); for (let k = 0; k < 3; k++) this.dp[i * 3 + k] += d[k] * dt; const u = 1 - Math.max(0, d[3]), a = Math.max(0, d[3]) * Math.min(1, u * 7) * d[4]; this.ds[i] = d[5] * (0.45 + u * 1.7); // uthte hue phailta hai
      this.dc.set([1.25, 1.27, 1.3, a], i * 4); } this.dg.attributes.position.needsUpdate = this.dg.attributes.color.needsUpdate = this.dg.attributes.aS.needsUpdate = true;
  }
}
