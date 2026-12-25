// Door ki cheezon ke liye halke model, teen darje: paas poori quality, beech mein halka, door bahut halka.
// Farsh aur paani ki parchhai hamesha halki, aur door ka chhota saamaan us mein hota hi nahi.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { near } from './cull.js'; import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
export const lodReady = () => MeshoptSimplifier.ready;
const made = new Map(), P = new THREE.Vector3(), tris = (g) => (g.index?.count ?? g.attributes.position.count) / 3;
function light(geo, ratio, err) {
  const k = geo.uuid + ratio; if (made.has(k)) return made.get(k); const g = geo.index ? geo : mergeVertices(geo, 1e-5), a = g.attributes.position, pos = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) pos.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
  const src = Uint32Array.from(g.index.array), [idx] = MeshoptSimplifier.simplify(src, pos, 3, Math.max(12, Math.floor((src.length / 3) * ratio)) * 3, err, []); let out = null;
  if (idx.length < src.length * 0.8) { out = new THREE.BufferGeometry(); for (const n in g.attributes) out.setAttribute(n, g.attributes[n]); out.setIndex(new THREE.BufferAttribute(a.count < 65536 ? Uint16Array.from(idx) : idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox(); out.boundingSphere = geo.boundingSphere; out.boundingBox = geo.boundingBox; } made.set(k, out); return out;
}
// ek model ka halka roop (trolley ka door wala mesh isi se)
export const lite = (geo, ratio, err) => light(geo, ratio, err) || geo;
export class Lod {
  constructor(cull, small = []) {
    const tiny = new Set(small); this.all = cull.list; for (const q of this.all) {
      const { m } = q, n = tris(m.geometry); q.d = 0; q.tiny = tiny.has(m); q.glass = m.material.transparent && !m.material.map; q.lamp = m.material.isMeshBasicMaterial || /lantern/.test(m.material.name); q.many = !!m.isInstancedMesh; if (n < 60 || n * (m.count ?? 1) < 4000) continue; q.hi = n > 700 && n * (m.count ?? 1) > 60000 ? 2.6 : 5; // bhaari dher: poori detail sirf bilkul paas
      const lo = light(m.geometry, 0.3, 0.035), far = light(m.geometry, 0.1, 0.14) || lo; if (lo || far) q.g = [m.geometry, lo || far, far, (n > 300 && light(m.geometry, 0.025, 0.3)) || far];
    } this.list = this.all.filter((q) => q.g);
  }
  update(cam) {
    if (this.lock !== undefined) { for (const q of this.all) { q.d = 0; if (q.g) q.m.geometry = q.g[this.lock]; } return; } P.copy(cam.position);
    for (const q of this.all) { if (!q.m.visible) continue; const d = (q.d = near(q.box, P)); if (q.g) q.m.geometry = q.g[q.m.userData.loose ? 1 : q.tiny ? (d < 2.2 ? 0 : d < 6.5 ? 1 : 2) : d < q.hi ? 0 : d < 12 ? 1 : d < 20 ? 2 : 3]; }
  }
  mid() { for (const q of this.list) { q.was = q.m.geometry; q.m.geometry = q.g[1]; } }
  low() { for (const q of this.all) { if (q.g) { q.was = q.m.geometry; q.m.geometry = q.g[q.d < 6 ? 2 : 3]; } q.v = q.m.visible; if (q.glass || (q.many && !q.lamp && q.d > (q.tiny ? 6 : 13))) q.m.visible = false; } }
  back(seen) { for (const q of this.all) { if (q.g) q.m.geometry = q.was; if (seen) q.m.visible = q.v; } }
}
