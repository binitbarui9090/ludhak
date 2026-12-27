// Girey hue patte: sadak ke kinaare aur pedon ke neeche pade rehte hain. Gaadi paas se guzre to udte hain, uske peeche kheenchte hain
// aur dheere dheere jhoolte hue wapas baithte hain. Sirf dekhne ke liye: takkar aur multiplayer se inka koi lena dena nahi.
import * as THREE from 'three';
import { rand } from './kit.js';
import { SHOP, outdoors, ring } from './plan.js';
import { RAIN } from './night.js'; import { LITE } from './device.js';
const N = LITE ? 350 : 1200, rnd = Math.random, TONE = [[0.42, 0.2, 0.035], [0.5, 0.31, 0.05], [0.3, 0.12, 0.03], [0.55, 0.4, 0.09], [0.24, 0.26, 0.05]], REST = 0.007;
// ek patta: beech ki nas par halka muda, dono sire nukile
function shape() {
  const P = [], I = [], S = [[0, 0], [0.26, 0.3], [0.55, 0.36], [0.82, 0.2], [1, 0]]; S.forEach(([t, w], i) => { const y = Math.sin(t * 3.14) * 0.1; P.push(-w, y + w * 0.34, t - 0.5, 0, y, t - 0.5, w, y + w * 0.34, t - 0.5); if (i) { const a = i * 3 - 3; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class Leaves {
  // trees: [x, z] jinke neeche patte girte hain
  constructor(trees) {
    const R = rand(61), r = ring(0), m = (this.m = new THREE.InstancedMesh(shape(), new THREE.MeshStandardMaterial({ roughness: RAIN ? 0.35 : 0.8, side: THREE.DoubleSide, envMapIntensity: 0.6 }), N)), c = new THREE.Color(); m.name = 'leaves on the road';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.live = new Set(); this.gust = 2; this.all = [];
    // hawa patton ko kuch jagah jama karti hai, baaki sadak par ikka dukka
    const heap = Array.from({ length: 44 }, () => [R() * r.len, R() < 0.5 ? -1 : 1]);
    for (let i = 0; i < N; i++) {
      let x, z; const q = i % 10; if (q < 3) { const [a, b] = trees[(R() * trees.length) | 0], t = R() * 6.283, d = 0.5 + R() * 3.4; x = a + Math.cos(t) * d; z = b + Math.sin(t) * d; } else { const [s, k] = heap[(R() * heap.length) | 0], p = r.at(q < 8 ? s + (R() + R() - 1) * 5 : R() * r.len), off = q < 8 ? k * (4.1 - R() ** 2 * 1.7) : (R() * 2 - 1) * 4; x = p.x + p.nx * off; z = p.z + p.nz * off; }
      this.all.push({ x, y: REST, z, vx: 0, vy: 0, vz: 0, a: R() * 6.283, p: (R() - 0.5) * 0.3, w: (R() - 0.5) * 0.3, s: 0.042 + R() * 0.03, ph: R() * 6, sp: 0, hold: 0 }); const t = TONE[(R() ** 1.3 * TONE.length) | 0], k = (RAIN ? 0.5 : 0.8) + R() * 0.45; m.setColorAt(i, c.setRGB(t[0] * k, t[1] * k, t[2] * k)); this.put(i);
    }
  }
  put(i) { const q = this.all[i], { o } = this; o.position.set(q.x, q.y, q.z); o.rotation.set(q.p, q.a, q.w); o.scale.setScalar(q.s); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.instanceMatrix.needsUpdate = true; }
  // carts: [{ b, car }]. t: ghadi
  update(dt, carts, t) {
    if (dt <= 0) return; const fast = carts.filter(({ b }) => b.speed > 1.5 && outdoors(b.x, b.z)), wet = RAIN ? 0.4 : 1;
    for (const { b, car } of fast) {
      const v = b.speed, dx = b.vx / v, dz = b.vz / v, side = car ? 0.42 : 0.6, tail = car ? 0.9 : 1.2, hard = Math.min(1, v / 14) * wet * (b.dr ? 1.35 : 1); if (hard < 0.12) continue;
      this.all.forEach((q, i) => {
        const ex = q.x - b.x, ez = q.z - b.z; if (Math.abs(ex) > 2 || Math.abs(ez) > 2 || q.hold > t) return; const along = ex * dx + ez * dz, out = -ex * dz + ez * dx; if (along > side || along < -tail || Math.abs(out) > side * 1.25) return;
        const k = hard * (0.55 + rnd() * 0.7); q.hold = t + 0.16; q.vx += dx * v * 0.24 * k + -dz * Math.sign(out || 1) * (0.5 + rnd()) * k; q.vz += dz * v * 0.24 * k + dx * Math.sign(out || 1) * (0.5 + rnd()) * k; q.vy = Math.max(q.vy, (0.7 + rnd() * 1.5) * k); q.sp = (rnd() - 0.5) * 16 * k; this.live.add(i);
      });
    }
    // kabhi kabhi hawa ka jhonka kuch patton ko thoda sarkaata hai
    if (!RAIN && (this.gust -= dt) < 0) { this.gust = 0.5 + rnd() * 1.6; const i = (rnd() * N) | 0, a = this.all[i]; this.all.forEach((q, j) => { if (Math.abs(q.x - a.x) > 2.2 || Math.abs(q.z - a.z) > 2.2 || rnd() < 0.5) return; q.vx += 0.5 + rnd() * 0.9; q.vz += 0.2 + rnd() * 0.5; q.vy += rnd() * 0.35; q.sp = (rnd() - 0.5) * 7; this.live.add(j); }); }
    for (const i of this.live) {
      const q = this.all[i], air = q.y > REST + 0.004, d = Math.exp(-dt * (air ? 1.7 : 7)); q.vx *= d; q.vz *= d; q.sp *= Math.exp(-dt * (air ? 0.7 : 9)); q.a += q.sp * dt;
      if (air || q.vy > 0) { q.vy = Math.max(-0.42, q.vy - 2.6 * dt); q.ph += dt * 5; q.x += Math.cos(q.ph) * 0.22 * dt; q.z += Math.sin(q.ph * 0.8) * 0.22 * dt; q.p = Math.sin(q.ph) * 0.9; q.w = Math.cos(q.ph * 1.3) * 0.8; } else { const k = Math.exp(-dt * 14); q.p *= k; q.w *= k; }
      q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (q.y <= REST) { q.y = REST; q.vy = 0; if (Math.hypot(q.vx, q.vz) < 0.03 && Math.abs(q.p) + Math.abs(q.w) < 0.05) this.live.delete(i); }
      if (!outdoors(q.x, q.z)) { const l = q.x - SHOP.x0, r = SHOP.x1 - q.x, n = q.z - SHOP.z0, s = SHOP.z1 - q.z, m = Math.min(l, r, n, s); if (m === l) q.x = SHOP.x0; else if (m === r) q.x = SHOP.x1; else if (m === n) q.z = SHOP.z0; else q.z = SHOP.z1; q.vx = q.vz = 0; } // dukaan ke andar nahi ghuste
      this.put(i);
    }
  }
}
