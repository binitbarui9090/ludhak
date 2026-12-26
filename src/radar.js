// Speed camera: seedhi sadak ke kinaare raftaar dikhane wala board. Paas aate hi raftaar dikhti hai, board se 14 meter pehle flash, taaki chamak saamne dikhe.
// Dono sawari ka sabse tez record browser mein yaad rehta hai. Sirf apni sawari ke liye, doston ko kuch nahi bheja jaata.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EDGE, RING } from './plan.js';
import { cv, tex } from './kit.js';
const X = EDGE.x1 + 0.62, Z = 2, NEAR = 34, SHOT = 14, MIN = 5, box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
// saat dhaariyon wale ank, LED board jaise
const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], BAR = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
export class Radar {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'speed camera'; this.v = -1; this.last = null; this.glow = 0; const [c, g] = cv(256, 160); this.g = g; this.t = tex(c); this.t.generateMipmaps = true;
    const metal = new THREE.MeshStandardMaterial({ color: 0x23292d, roughness: 0.5, metalness: 0.5 }), body = mergeGeometries([box(0.1, 2.05, 0.1, 0, 1.02, 0), box(1.36, 0.88, 0.12, 0, 2.1, 0), box(0.34, 0.26, 0.34, 0, 2.7, 0)]), m = new THREE.Mesh(body, metal); m.castShadow = m.receiveShadow = true; this.group.add(m);
    const face = new THREE.MeshBasicMaterial({ map: this.t, color: new THREE.Color(1.5, 1.5, 1.5) }), a = new THREE.PlaneGeometry(1.26, 0.79), two = mergeGeometries([a.clone().translate(0, 2.1, 0.064), a.clone().rotateY(Math.PI).translate(0, 2.1, -0.064)]); this.group.add(new THREE.Mesh(two, face));
    const l = new THREE.PlaneGeometry(0.24, 0.14); this.lamp = new THREE.MeshBasicMaterial({ color: 0x0c0d0f }); this.group.add(new THREE.Mesh(mergeGeometries([l.clone().translate(0, 2.7, 0.174), l.clone().rotateY(Math.PI).translate(0, 2.7, -0.174)]), this.lamp));
    this.group.position.set(X, 0, Z); this.draw(0);
  }
  draw(v) {
    if (v === this.v) return; this.v = v; const { g } = this; g.fillStyle = '#0b0e10'; g.fillRect(0, 0, 256, 160); g.strokeStyle = '#e8ece9'; g.lineWidth = 5; g.strokeRect(7, 7, 242, 146); const s = v ? String(Math.min(999, v)).padStart(3, ' ') : '   ', col = v >= 200 ? '#ff4a2e' : '#ffb52b'; g.lineCap = 'round'; g.lineWidth = 9;
    [...s].forEach((d, i) => { const x = 32 + i * 70, y = 24, on = d === ' ' ? '' : SEG[+d]; for (const k in BAR) { const [p, q, r, t] = BAR[k]; g.strokeStyle = on.includes(k) ? col : '#191d1f'; const flat = q === t, e = 7; g.beginPath(); g.moveTo(x + p * 48 + (flat ? e : 0), y + q * 42 + (flat ? 0 : e)); g.lineTo(x + r * 48 - (flat ? e : 0), y + t * 42 - (flat ? 0 : e)); g.stroke(); } });
    g.fillStyle = '#e8ece9'; g.font = '700 20px "Anek Latin", sans-serif'; g.textAlign = 'center'; g.fillText('km/h', 128, 144); this.t.needsUpdate = true;
  }
  // lautata hai: flash hua to raftaar (km/h), warna 0
  update(dt, b) {
    const dz = b.z - Z, here = Math.abs(b.x - (RING.x + RING.hx)) < 6.5; this.glow = Math.max(0, this.glow - dt * 7); this.lamp.color.setRGB(0.012 + this.glow * 14, 0.013 + this.glow * 14.5, 0.015 + this.glow * 16);
    this.tick = (this.tick || 0) + dt; if (this.tick > 0.09 || !here) { this.tick = 0; this.draw(here && Math.abs(dz) < NEAR ? Math.round(b.speed * 11) : 0); }
    const was = this.last; this.last = here ? dz : null; if (was === null || !here || Math.abs(was) <= SHOT || Math.abs(dz) > SHOT || Math.abs(was - dz) > 6 || b.speed < MIN) return 0; const v = Math.round(b.speed * 11); this.glow = 1; this.draw(v); this.tick = -1.6; return v;
  }
}
