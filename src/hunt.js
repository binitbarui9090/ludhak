// Khazana: das sone ke tin poore map mein chhupe hain. Chhuo to mil gaya, aur browser yaad rakhta hai.
// Sab mil jaayein to Supra ke silencer se neeli aag nikalti hai. Har jagah aisi hai jahan gaadi aur trolley dono pahunchte hain.
import * as THREE from 'three';
import { cv, pure } from './kit.js';
import { NIGHT } from './night.js';
export const TINS = [[-11.25, -20.5], [38.25, -27.5], [35.5, 20.5], [11.25, 28.5], [3, -31.75], [-25, -44.5], [53.5, 73], [30.25, 54.5], [-14.5, 14.5], [43, 21.5]];
const v = (a, b) => new THREE.Vector2(a, b);
export class Hunt {
  constructor(store) {
    this.store = store; this.got = new Set(store.get('tins', '').split(',').filter((s) => s !== '').map(Number).filter((n) => TINS[n])); this.t = 0; this.fly = new Map(); this.group = new THREE.Group(); this.o = new THREE.Object3D();
    const R = 0.085, H = 0.23, p = [v(0, 0.004), v(R - 0.012, 0.004), v(R - 0.006, 0), v(R + 0.003, 0.003), v(R + 0.003, 0.01), v(R, 0.014)]; for (let i = 0; i <= 14; i++) p.push(v(R - (i % 2 ? 0.0035 : 0), 0.03 + (i / 14) * (H - 0.06))); p.push(v(R, H - 0.014), v(R + 0.003, H - 0.01), v(R + 0.003, H - 0.003), v(R - 0.006, H), v(R - 0.012, H - 0.004), v(0, H - 0.004));
    const n = TINS.length, m = (this.m = new THREE.InstancedMesh(new THREE.LatheGeometry(p, 28).translate(0, -H / 2, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(1, 0.6, 0.16), metalness: 1, roughness: 0.24, emissive: new THREE.Color(0.32, 0.15, 0.015), envMapIntensity: 1.5 }), n));
    const [c, g] = cv(64), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(0.4, 'rgba(0,0,0,.34)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const f = (this.f = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pure(c), color: new THREE.Color(1, 0.55, 0.1).multiplyScalar(NIGHT ? 0.55 : 0.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), n)); f.renderOrder = 4;
    for (const q of [m, f]) { q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; this.group.add(q); } this.draw();
  }
  get all() { return this.got.size === TINS.length; }
  // b: meri sawari. Naya mila to uski jagah lautao
  step(dt, b) {
    this.t += dt; let hit = null; TINS.forEach(([x, z], i) => { if (!this.got.has(i) && Math.hypot(b.x - x, b.z - z) < (b.car ? 0.42 : 0.62)) { this.got.add(i); this.fly.set(i, 0); this.store.set('tins', [...this.got].join(',')); hit = { x, z, n: this.got.size }; } });
    for (const [i, t] of this.fly) if (t + dt > 0.7) this.fly.delete(i); else this.fly.set(i, t + dt); return hit;
  }
  draw() {
    const { o } = this; TINS.forEach(([x, z], i) => {
      const t = this.fly.get(i), gone = this.got.has(i) && t === undefined, u = t === undefined ? 0 : t / 0.7; o.position.set(x, 0.24 + Math.sin(this.t * 2.1 + i) * 0.025 + u * 0.9, z); o.rotation.set(0.16, this.t * 1.5 + i + u * 14, 0); o.scale.setScalar(gone ? 0 : 1 - u * u); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix);
      o.position.y = 0.014; o.rotation.set(0, 0, 0); o.scale.setScalar(gone ? 0 : (0.62 + Math.sin(this.t * 2.1 + i) * 0.05) * (1 + u * 1.6) * (1 - u)); o.updateMatrix(); this.f.setMatrixAt(i, o.matrix);
    }); this.m.instanceMatrix.needsUpdate = this.f.instanceMatrix.needsUpdate = true;
  }
}
