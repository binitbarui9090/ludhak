// Trolley: MehraN ka model (CC BY), pahiye alag kiye hue taaki ghoomein, rang aur naam tumhara.
import * as THREE from 'three';
import { A } from './assets.js'; import { cv, tex } from './kit.js'; import { rim } from './bar.js'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { lite } from './lod.js'; import { coat } from './flair.js';
export const plastic = (c) => rim(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3 }), 0.4);
export const steel = () => rim(A.trolley.parts.body.mat, 0.55);
const parkedPlastic = plastic('#8b1e1a'); const CAST = [[-0.2146, 0.3886], [0.2146, 0.3886], [-0.2146, -0.4], [0.2146, -0.4]];
// door khadi trolley: 10 ki jagah 3 mesh, pahiye wahin jame hue
let whole; export const far = () => { if (whole) return whole; const P = A.trolley.parts, at = (g, y, z0) => CAST.map(([x, z]) => g.clone().translate(x, y, z + z0)); return (whole = [mergeGeometries([lite(P.body.geo, 0.16, 0.05), ...at(lite(P.fork.geo, 0.2, 0.08), 0.16, 0)].map(pure)), lite(P.accent.geo, 0.3, 0.05), mergeGeometries(at(lite(P.wheel.geo, 0.15, 0.08), 0.065, -0.04).map(pure))]); }, pure = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };

export class Trolley {
  // mine: apna rang aur naam. far: door se halka model (dost aur khadi trolleys)
  constructor(mine = false, far3 = !mine) {
    const P = A.trolley.parts; this.skid = { x: 0.2146, z: 0.44, w: 0.017, smoke: 0.2, size: 1.1 }; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.plastic = mine ? plastic('#d43a1e') : parkedPlastic;
    const add = (g, m, p = this.body) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    add(P.body.geo, steel()); add(P.accent.geo, this.plastic); this.cast = [];
    for (const [x, z] of CAST) { const p = new THREE.Group(); p.position.set(x, 0.16, z); this.root.add(p); const w = new THREE.Group(); w.position.set(0, -0.095, -0.04); p.add(w); add(P.fork.geo, steel(), p); add(P.wheel.geo, P.wheel.mat, w); this.cast.push({ p, w, front: z > 0, a: 0, av: 0 }); }
    if (mine) {
      this.plate = add(new THREE.PlaneGeometry(0.27, 0.085), new THREE.MeshStandardMaterial({ roughness: 0.45 })); this.plate.position.set(0, 0.93, -0.462); this.plate.rotation.set(0.35, Math.PI, 0, 'YXZ'); this.setName('');
    }
    if (far3) { this.full = []; this.root.traverse((o) => o.isMesh && this.full.push(o)); const [a, b, c] = far(); this.easy = [[a, steel()], [b, this.plastic], [c, P.wheel.mat]].map(([g, m]) => { const o = add(g, m); o.castShadow = false; o.visible = false; return o; }); }
    this.sp = 0; this.pitch = this.lean = this.jolt = 0; this.ph = Math.random() * 9;
  }
  // kitni door se dekha ja raha hai
  detail(near) { if (!this.easy || near === this.isNear) return; this.isNear = near; for (const o of this.full) o.visible = near; for (const o of this.easy) o.visible = !near; }
  colour(c) { this.tone = c; this.plastic.color.set(c); coat(this.plastic, this.fin || 0, false); }
  coat(i) { if (this.plastic === parkedPlastic) return; this.fin = i; this.colour(this.tone || '#d43a1e'); }
  setName(n) { const [c, g] = cv(640, 200); g.fillStyle = '#fdfbf4'; g.fillRect(0, 0, 640, 200); g.fillStyle = '#1b1a17'; const t = n || 'LUDHAK'; let s = 150; g.font = `700 ${s}px "Anek Latin"`; s = Math.min(s, (s * 580) / g.measureText(t).width); g.font = `700 ${s}px "Anek Latin"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 320, 100 + s * 0.06); const m = this.plate.material; m.map?.dispose(); m.map = tex(c); m.needsUpdate = true; }
  update(b, a, dt, t) {
    const p = b.prev, k = (r) => 1 - Math.exp(-r * dt), h = p.h + (b.h - p.h) * a; this.root.position.set(p.x + (b.x - p.x) * a, 0, p.z + (b.z - p.z) * a); this.root.rotation.y = h;
    const sp = b.speed, vf = b.vx * Math.sin(b.h) + b.vz * Math.cos(b.h), vl = b.vx * Math.cos(b.h) - b.vz * Math.sin(b.h), side = b.r * vf;
    this.pitch += (-b.ax * 0.0022 - this.pitch) * k(9); this.lean += (Math.max(-9, Math.min(9, side)) * 0.0034 - this.lean) * k(7); if (b.hit > 1) this.jolt = Math.min(1, b.hit / 6); this.jolt *= Math.exp(-7 * dt);
    const v = Math.min(1, sp / 6), buzz = (Math.sin(t * 97 + this.ph) + Math.sin(t * 61)) * 0.0011 * v + Math.sin(t * 74) * this.jolt * 0.012; this.body.rotation.set(this.pitch + buzz, Math.sin(t * 58) * this.jolt * 0.02, this.lean + buzz * 0.8); this.body.position.y = Math.abs(buzz) * 0.8;
    this.sp += (vf * dt) / 0.065;
    for (const c of this.cast) { c.w.rotation.x = this.sp; if (!c.front) continue; const w = Math.atan2(vl + b.r * 0.4, vf || 0.001); let d = w - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (sp > 0.15) { c.av += (d * 260 - c.av * 15) * dt; c.a += c.av * dt; } c.p.rotation.y = c.a + Math.sin(t * 46 + c.p.position.x * 20) * 0.09 * Math.max(0, v - 0.45); }
  }
}
