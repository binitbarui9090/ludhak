// Door ki cheezon ke liye halke model, teen darje: paas poori quality, beech mein halka, door bahut halka.
// Farsh aur paani ki parchhai hamesha halki, aur door ka chhota saamaan us mein hota hi nahi.
import * as THREE from 'three'; import { LITE } from './device.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { boxes, near } from './cull.js'; import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
export const lodReady = () => MeshoptSimplifier.ready;
const made = new Map(), P = new THREE.Vector3(), SM = new THREE.Matrix4(), tris = (g) => (g.index?.count ?? g.attributes.position.count) / 3;
function light(geo, ratio, err) {
  const k = geo.uuid + ratio; if (made.has(k)) return made.get(k); const g = geo.index ? geo : mergeVertices(geo, 1e-5), a = g.attributes.position, pos = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) pos.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
  const src = Uint32Array.from(g.index.array), [idx] = MeshoptSimplifier.simplify(src, pos, 3, Math.max(12, Math.floor((src.length / 3) * ratio)) * 3, err, []); let out = null;
  if (idx.length < src.length * 0.8) { out = new THREE.BufferGeometry(); for (const n in g.attributes) out.setAttribute(n, g.attributes[n]); out.setIndex(new THREE.BufferAttribute(a.count < 65536 ? Uint16Array.from(idx) : idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox(); out.boundingSphere = geo.boundingSphere; out.boundingBox = geo.boundingBox; } made.set(k, out); return out;
}
// ek model ka halka roop (trolley ka door wala mesh isi se)
export const lite = (geo, ratio, err) => light(geo, ratio, err) || geo;
// door se dikhne wali badi cheez: pehle kone jodo (jagah se), phir kaato. Alag-alag tukdon wale mesh ko light() kaat nahi pata
export function afar(geo, ratio, err) {
  const a = geo.attributes.position, ix = geo.index?.array, n = ix ? ix.length : a.count, by = new Map(), pos = [], src = new Uint32Array(n); for (let i = 0; i < n; i++) { const v = ix ? ix[i] : i, x = a.getX(v), y = a.getY(v), z = a.getZ(v), k = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`; let j = by.get(k); if (j === undefined) { by.set(k, (j = pos.length / 3)); pos.push(x, y, z); } src[i] = j; }
  const [idx] = MeshoptSimplifier.simplify(src, Float32Array.from(pos), 3, Math.floor((n / 3) * ratio) * 3, err, []), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); const f = g.toNonIndexed(); f.computeVertexNormals(); return mergeVertices(f, 1e-4);
}
// ek hi kone ko baar-baar rakhne wale mesh: kone saajha karo. Tasveer wahi, vertex kam
export function share(root) { root.traverse((m) => { const g = m.geometry; if (!m.isMesh || g.index || g.attributes.position.count < 2400 || g.morphAttributes.position) return; const s = mergeVertices(g, 1e-6); if (s.attributes.position.count < g.attributes.position.count * 0.8) { s.boundingSphere = g.boundingSphere; s.boundingBox = g.boundingBox; s.name = g.name; m.geometry = s; } }); }
export class Lod {
  constructor(cull, small = []) {
    const tiny = new Set(small); this.all = [...cull.list]; for (const q of this.all) this.prep(q, tiny); this.list = this.all.filter((q) => q.g);
  }
  // bahar ki bhaari cheezein (tyre, dhaki gaadiyan): sirf halka model, chhupana three ka kaam
  more(root) { root.traverse((m) => { const a = m.userData.away; if (a) { const q = { m, out: true, d: 0, many: true, g: [m.geometry, a[0], a[1], a[1]], box: boxes(m, Array.from({ length: m.count }, (_, f) => ({ f }))) }; this.all.push(q); this.list.push(q); return; } if (!m.isInstancedMesh || m.userData.whole || m.count > 300 || tris(m.geometry) < 200 || tris(m.geometry) * m.count < 20000) return; const q = { m, out: true, box: boxes(m, Array.from({ length: m.count }, (_, f) => ({ f }))) }; this.prep(q, new Set()); if (q.g) { this.all.push(q); this.list.push(q); } }); }
  prep(q, tiny) {
      const { m } = q, n = tris(m.geometry); q.d = 0; q.tiny = tiny.has(m); q.glass = m.material.transparent && !m.material.map; q.lamp = m.material.isMeshBasicMaterial || /lantern/.test(m.material.name); q.many = !!m.isInstancedMesh; if (n < 60 || n * (m.count ?? 1) < 4000) return; q.hi = n > 300 && n * (m.count ?? 1) > 60000 ? 2.6 : 5; // bhaari dher: poori detail sirf bilkul paas
      if (q.out) { const a = light(m.geometry, 0.45, 0.008), b = light(m.geometry, 0.25, 0.02) || a; if (a || b) q.g = [m.geometry, a || b, b, b]; q.each = q.box; return; } // bahar ki badi cheez khule mein door se dikhti hai: chhaya-rekha bigadni nahi chahiye
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); let grow = 1; if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, SM); grow = Math.max(grow, SM.getMaxScaleOnAxis()); } const big = m.geometry.boundingSphere.radius * 1.4 * grow, cap = (e, cm) => Math.min(e, cm / 100 / big); // kataai ki hadd asli centimetre mein: badi cheez ka gol kinara kone-daar nahi hona chahiye
      const lo = light(m.geometry, 0.3, cap(0.035, 2)), far = light(m.geometry, 0.1, cap(0.14, 7)) || lo; if (lo || far) q.g = [m.geometry, lo || far, far, (n > 300 && light(m.geometry, 0.025, cap(0.3, 14))) || far];
    if (q.many && m.count > 1 && m.count < 420 && n * m.count > 30000 && q.box.length < m.count) q.each = boxes(m, Array.from({ length: m.count }, (_, f) => ({ f }))); // doori sabse paas wale tukde se, poore dher ke dabbe se nahi
  }
  update(cam) {
    if (this.lock !== undefined) { for (const q of this.all) { q.d = 0; if (q.g) q.m.geometry = q.g[this.lock]; } return; } P.copy(cam.position);
    for (const q of this.all) { if (!q.m.visible) continue; const d = (q.d = near(q.each || q.box, P)) * (LITE ? 2.2 : 1); if (q.g) q.m.geometry = q.g[q.m.userData.loose ? 1 : q.tiny ? (d < 2.2 ? 0 : d < 6.5 ? 1 : 2) : q.out ? (d < 9 ? 0 : d < 24 ? 1 : 2) : d < q.hi ? 0 : d < 12 ? 1 : d < 20 ? 2 : 3]; }
  }
  mid() { for (const q of this.list) { q.was = q.m.geometry; q.m.geometry = q.g[1]; } }
  low() { for (const q of this.all) { if (q.g) { q.was = q.m.geometry; q.m.geometry = q.g[q.d < 6 ? 2 : 3]; } q.v = q.m.visible; if (q.glass || (q.many && !q.lamp && q.d > (q.tiny ? 6 : 13))) q.m.visible = false; } }
  back(seen) { for (const q of this.all) { if (q.g) q.m.geometry = q.was; if (seen) q.m.visible = q.v; } }
}
