// Mission ke nishaan: roshni ka khamba aur ghera, gate, zameen par teer, aur saamaan ka dabba. Kisi cheez se takrate nahi.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cv, pure, tex } from './kit.js';
import { NIGHT } from './night.js';
import { ahead } from './nav.js';
const flat = (w, h) => new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), N = 9;
const paint = (w, h, fn) => { const [c, g] = cv(w, h); fn(g); return pure(c); }, basic = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, ...o });
export class Marks {
  constructor() {
    const g = (this.group = new THREE.Group()); g.name = 'marks'; const k = NIGHT ? 0.85 : 1.05, yel = (a = k) => new THREE.Color(1, 0.62, 0.03).multiplyScalar(a), add = (geo, mat, order = 5) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = order; m.frustumCulled = false; m.visible = false; g.add(m); return m; };
    const ring = paint(256, 256, (q) => { q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 15; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.stroke(); const r = q.createRadialGradient(128, 128, 20, 128, 128, 112); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,.34)'); q.fillStyle = r; q.beginPath(); q.arc(128, 128, 112, 0, 7); q.fill(); });
    this.ring = add(flat(2, 2), basic({ map: ring, color: yel() }), 4);
    const veil = paint(8, 128, (q) => { const r = q.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,.62)'); q.fillStyle = r; q.fillRect(0, 0, 8, 128); });
    this.beam = add(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0), basic({ map: veil, color: yel(), side: THREE.DoubleSide }), 6);
    // gate: do khambe, neeche patti
    const post = mergeGeometries([-1.3, 1.3].flatMap((x) => [new THREE.CylinderGeometry(0.035, 0.035, 1.15, 14).translate(x, 0.575, 0), new THREE.CylinderGeometry(0.12, 0.14, 0.03, 20).translate(x, 0.015, 0), new THREE.SphereGeometry(0.06, 16, 10).translate(x, 1.18, 0)])), line = paint(256, 32, (q) => { q.fillStyle = '#fff'; for (let i = 0; i < 16; i++) q.fillRect(i * 16, i % 2 ? 0 : 16, 16, 16); q.fillStyle = 'rgba(255,255,255,.28)'; q.fillRect(0, 0, 256, 32); });
    this.gates = [0, 1].map((i) => { const o = new THREE.Group(), p = new THREE.Mesh(post, basic({ color: yel(i ? 0.42 : k), transparent: false, depthWrite: true })), l = new THREE.Mesh(flat(2.5, 0.3).translate(0, 0.012, 0), basic({ map: line, color: yel(i ? 0.42 : k), opacity: i ? 0.5 : 0.95 })); l.renderOrder = 4; p.frustumCulled = l.frustumCulled = false; o.add(p, l); o.visible = false; g.add(o); return o; });
    // zameen ke teer: raaste ke saath behte hain
    const chev = paint(96, 96, (q) => { q.fillStyle = '#fff'; q.beginPath(); q.moveTo(48, 12); q.lineTo(88, 52); q.lineTo(88, 82); q.lineTo(48, 42); q.lineTo(8, 82); q.lineTo(8, 52); q.fill(); });
    this.way = new THREE.InstancedMesh(flat(0.34, 0.34).rotateY(Math.PI), basic({ map: chev, color: yel(k * 0.95), opacity: 0.85 }), N); this.way.renderOrder = 4; this.way.frustumCulled = false; this.way.visible = false; this.way.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(this.way);
    const [c, q] = cv(256, 256); this.q = q; this.lab = tex(c); const card = new THREE.MeshStandardMaterial({ map: this.lab, roughness: 0.8 }); this.box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.24), card); this.box.castShadow = false; this.box.receiveShadow = true; this.box.visible = false; g.add(this.box); this.write('LUDHAK'); this.o = new THREE.Object3D(); this.t = 0; this.held = null; this.spot = null; this.at = null; this.path = null;
  }
  write(t) { if (t === this.said) return; this.said = t; const { q } = this; q.fillStyle = '#b98a57'; q.fillRect(0, 0, 256, 256); q.fillStyle = 'rgba(70,42,16,.13)'; for (let i = 0; i < 256; i += 5) q.fillRect(0, i, 256, 1.5); q.fillStyle = 'rgba(236,214,170,.85)'; q.fillRect(0, 26, 256, 34); q.fillStyle = '#2b1d10'; let s = 62; q.font = `700 ${s}px "Anek Latin"`; s = Math.min(s, (s * 224) / q.measureText(t).width); q.font = `700 ${s}px "Anek Latin"`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, 128, 150); q.fillRect(16, 206, 224, 5); this.lab.needsUpdate = true; }
  target(g, next) { this.at = g; this.next = next; }
  // spot: dabba wahan rakha hai. null aur bina 'drop': gayab
  load(t, spot) { if (t) this.write(t); this.held = t && !spot ? t : null; this.spot = t && spot ? spot : null; if (spot === 'drop') { this.gone = 0.6; this.spot = this.was; } else this.gone = 0; }
  // v: meri sawari, b: uska sharir
  draw(dt, b, v, path) {
    this.t += dt; const { at, t, o } = this, pulse = 0.5 + 0.5 * Math.sin(t * 4.2), gate = !!at?.gate, x = v.root.position.x, z = v.root.position.z;
    this.ring.visible = this.beam.visible = !!at && !gate; if (at && !gate) { const r = at.halt ? 1.15 : 0.95; this.ring.position.set(at.x, 0.014, at.z); this.ring.scale.setScalar(r * (1 + pulse * 0.05)); this.ring.rotation.y = t * 0.5; const near = Math.min(1, Math.hypot(at.x - x, at.z - z) / 5); this.beam.position.set(at.x, 0.01, at.z); this.beam.scale.set(r * 0.93, 0.5 + near * 2.6, r * 0.93); this.beam.material.opacity = 0.35 + near * 0.65; this.was = [at.x, at.z]; }
    const [a, c] = this.gates; a.visible = gate; c.visible = gate && !!this.next; if (gate) { a.position.set(at.x, 0, at.z); if (at !== this.set) { this.set = at; const p = path?.p, e = p && p.length > 1 ? [p.at(-1)[0] - p.at(-2)[0], p.at(-1)[1] - p.at(-2)[1]] : [at.x - x, at.z - z], n = this.next ? [this.next[0] - at.x, this.next[1] - at.z] : e, le = Math.hypot(...e) || 1, ln = Math.hypot(...n) || 1; a.rotation.y = Math.atan2(e[0] / le + n[0] / ln, e[1] / le + n[1] / ln); if (this.next) { c.position.set(this.next[0], 0, this.next[1]); c.rotation.y = Math.atan2(n[0], n[1]); } } }
    // teer
    const on = (this.way.visible = !!at && !!path); if (on) { const car = v.car, gap = car ? 0.95 : 1.25, first = car ? 0.85 : 1.45, run = (t * (1.1 + b.speed * 0.12)) % gap; for (let i = 0; i < N; i++) { const s = first + i * gap + run, p = ahead(path.p, s), u = (i + run / gap) / N; if (!p || p.end || path.len - s < 1) o.scale.setScalar(0); else { o.position.set(p.x, 0.0135, p.z); o.rotation.set(0, Math.atan2(p.dx, p.dz), 0); { const k = (car ? 0.85 : 1.4) * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.06)) ** 0.6; o.scale.set(k, 1, k * 1.75); } } o.updateMatrix(); this.way.setMatrixAt(i, o.matrix); } this.way.instanceMatrix.needsUpdate = true; }
    // dabba: zameen par ghoomta hua, sawari par rakha hua, ya pahunch kar gayab hota hua
    const m = this.box, r = v.root.rotation.y; m.visible = !!(this.held || this.spot); if (this.gone > 0) { this.gone -= dt; if (this.gone <= 0) { this.spot = null; m.visible = false; } } if (!m.visible) return;
    if (this.held) { const car = v.car, up = car ? 0.247 : 0.66, back = car ? -0.03 : 0.13, k = car ? 0.72 : 1; m.scale.setScalar(k); m.position.set(x + Math.sin(r) * back, up + (v.jolt || 0) * Math.abs(Math.sin(t * 40)) * 0.03, z + Math.cos(r) * back); m.rotation.set(v.pitch || 0, r + Math.PI, -(v.lean || 0)); }
    else { const u = this.gone > 0 ? this.gone / 0.6 : 1; m.scale.setScalar(1.35 * u); m.position.set(this.spot[0], 0.42 + Math.sin(t * 2.4) * 0.04 + (1 - u) * 0.8, this.spot[1]); m.rotation.set(0, t * 1.4, 0); }
  }
}
