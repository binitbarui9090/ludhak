// Garage: sirf sajaawat, raftaar kuch nahi badalti. Paint ki finish, drift ka dhuan, horn aur sawari ke upar ka khilauna. Doston ko bhi dikhta hai.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { K } from './car.js';
export const SHOP = [
  { id: 'coat', name: 'Paint', items: [{ id: 'gloss', name: 'Gloss', cost: 0 }, { id: 'matt', name: 'Matt', cost: 120 }, { id: 'pearl', name: 'Pearl', cost: 260 }, { id: 'chrome', name: 'Chrome', cost: 450 }, { id: 'gold', name: 'Gold', cost: 800 }] },
  { id: 'smoke', name: 'Drift smoke', items: [{ id: 'white', name: 'White', cost: 0, dot: '#e9edeb' }, { id: 'pink', name: 'Pink', cost: 80, dot: '#f27cab' }, { id: 'blue', name: 'Blue', cost: 80, dot: '#4d9df0' }, { id: 'lime', name: 'Lime', cost: 80, dot: '#8fd14a' }, { id: 'orange', name: 'Orange', cost: 80, dot: '#f58a32' }, { id: 'rainbow', name: 'Rainbow', cost: 400, dot: 'conic-gradient(#f05,#fa0,#6d2,#2bf,#a4f,#f05)' }] },
  { id: 'horn', name: 'Horn', items: [{ id: 'own', name: 'Standard', cost: 0 }, { id: 'truck', name: 'Truck', cost: 100 }, { id: 'clown', name: 'Clown', cost: 150 }, { id: 'tune', name: 'Fanfare', cost: 220 }] },
  { id: 'top', name: 'On the roof', items: [{ id: 'none', name: 'Nothing', cost: 0 }, { id: 'cone', name: 'Cone', cost: 60 }, { id: 'hat', name: 'Party hat', cost: 120 }, { id: 'pine', name: 'Pineapple', cost: 180 }, { id: 'duck', name: 'Rubber duck', cost: 300 }, { id: 'crown', name: 'Crown', cost: 600 }] },
];
// ---------- dhuan ----------
const TINT = [null, [1.5, 0.5, 0.86], [0.38, 0.82, 1.6], [0.72, 1.35, 0.3], [1.55, 0.66, 0.2]], hue = new THREE.Color();
export const smokeOf = (i, t) => (i === 5 ? hue.setHSL((t * 0.45) % 1, 0.95, 0.55).toArray().map((v) => v * 1.6) : TINT[i] || null);
// ---------- khilaune: sab ek hi material, rang har kone (vertex) mein ----------
let mat; const cols = {}, C = (h) => (cols[h] ||= new THREE.Color(h)), col = (g, h, fn) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); const p = q.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = C(fn ? fn(y, i) : h); for (let j = 0; j < 3; j++) k.toArray(a, (i + j) * 3); } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
const ball = (r, x, y, z, h, sx = 1, sy = 1, sz = 1, n = 20) => col(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)).scale(sx, sy, sz).translate(x, y, z), h);
const MAKE = [null,
  () => [col(new THREE.BoxGeometry(0.11, 0.012, 0.11).translate(0, 0.006, 0), '#e8591c'), col(new THREE.CylinderGeometry(0.009, 0.041, 0.13, 24, 9).translate(0, 0.077, 0), '', (y) => ((y > 0.055 && y < 0.083) || (y > 0.1 && y < 0.116) ? '#f6f4ee' : '#e8591c'))],
  () => [col(new THREE.ConeGeometry(0.046, 0.13, 28, 13).translate(0, 0.065, 0), '', (y) => ['#e8447f', '#ffd21f', '#2f9fd6'][Math.floor(y / 0.02) % 3]), ball(0.016, 0, 0.134, 0, '#fff8e6', 1, 1, 1, 12)],
  () => [col(new THREE.SphereGeometry(0.043, 18, 14).scale(1, 1.25, 1).translate(0, 0.05, 0), '', (y, i) => ((i / 3 + Math.floor(y / 0.009)) % 3 ? '#e9a21d' : '#b8701a')), ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, t = 0.16 + (i / 11) * 0.62; return col(new THREE.ConeGeometry(0.009, 0.062, 5).translate(0, 0.03, 0).rotateX(0.75 - t).rotateY(a).translate(Math.sin(a) * 0.008, 0.096 + i * 0.0012, Math.cos(a) * 0.008), i % 2 ? '#2f7d3b' : '#48a04c'); })],
  () => [ball(0.05, 0, 0.04, -0.008, '#ffcf1a', 0.92, 0.78, 1.18), ball(0.033, 0, 0.099, 0.03, '#ffcf1a'), ball(0.017, 0, 0.093, 0.064, '#f27a1a', 1.05, 0.42, 1), ball(0.0055, 0.018, 0.109, 0.055, '#16181a', 1, 1, 1, 8), ball(0.0055, -0.018, 0.109, 0.055, '#16181a', 1, 1, 1, 8), col(new THREE.ConeGeometry(0.02, 0.045, 12).rotateX(-0.9).translate(0, 0.068, -0.064), '#f6c100'), ball(0.03, 0.041, 0.046, -0.012, '#f6c100', 0.35, 0.62, 1.05, 14), ball(0.03, -0.041, 0.046, -0.012, '#f6c100', 0.35, 0.62, 1.05, 14)],
  () => [col(new THREE.CylinderGeometry(0.052, 0.048, 0.03, 30, 1, true).translate(0, 0.015, 0), '#f0b323'), col(new THREE.CylinderGeometry(0.049, 0.045, 0.03, 30, 1, true).scale(-1, 1, 1).translate(0, 0.015, 0), '#b77a10'), ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2, x = Math.sin(a) * 0.052, z = Math.cos(a) * 0.052; return [col(new THREE.ConeGeometry(0.021, 0.05, 4).scale(1, 1, 0.3).rotateY(a).translate(x, 0.052, z), '#f0b323'), ball(0.0085, x * 1.02, 0.08, z * 1.02, i % 2 ? '#d93535' : '#2f86d6', 1, 1, 1, 10), ball(0.0065, Math.sin(a + 0.52) * 0.053, 0.016, Math.cos(a + 0.52) * 0.053, i % 2 ? '#3aa35b' : '#d93535', 1, 1, 1, 8)]; }).flat()],
];
const geos = [], shape = (i) => (geos[i] ||= mergeGeometries(MAKE[i]()));
export const topper = (i) => { mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, side: THREE.DoubleSide }); const m = new THREE.Mesh(shape(i), mat); m.receiveShadow = true; return m; };
// ---------- sab pehnao: v sawari, look: chaar ank ----------
export function dress(v, look, fx, b) {
  v.coat(look[0]); fx.tint.set(b, look[1]); if (v.topAt === look[3]) return; v.topAt = look[3]; if (v.top) v.body.remove(v.top); v.top = null; if (!look[3]) return; const m = (v.top = topper(look[3])); if (v.car) { m.scale.setScalar(0.72 / K); m.position.set(0, 0.2495, -0.045); } else { m.scale.setScalar(1.45); m.position.set(0, 0.758, 0.515); } v.body.add(m);
}
// ek jaisi finish dono sawari par. car: gaadi ka paint, warna trolley ka plastic
const COAT = { car: [[0.75, 0.3, 1, 0.02, 0.35], [0.3, 0.62, 0.05, 0.7, 0.3], [0.7, 0.26, 1, 0.02, 0.4], [1, 0.07, 1, 0.02, 1], [1, 0.2, 1, 0.03, 1]], trolley: [[0, 0.38, 0.5, 0.3, 1], [0, 0.85, 0.02, 0.8, 1], [0.55, 0.28, 1, 0.08, 1], [1, 0.1, 0.6, 0.05, 1], [1, 0.22, 0.6, 0.05, 1]] };
const WHITE = new THREE.Color(0.82, 0.84, 0.87), GOLD = new THREE.Color(1, 0.56, 0.13);
export function coat(m, i, car) { const [metal, rough, cc, ccr, sp] = COAT[car ? 'car' : 'trolley'][i]; Object.assign(m, { metalness: metal, roughness: rough, clearcoat: cc, clearcoatRoughness: ccr, specularIntensity: sp }); if (i === 3) m.color.lerp(WHITE, 0.62); if (i === 4) m.color.copy(GOLD); }
// pearl: tirchhi nazar par doosra rang, paint ke ulte sur ka
const hsl = {}; export function pearl(c, out) { c.getHSL(hsl); const dull = hsl.s < 0.25; out.setHSL(dull ? 0.74 : (hsl.h + 0.42) % 1, 0.85, dull ? 0.3 : 0.5); return out; }
