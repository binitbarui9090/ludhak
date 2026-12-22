// Door ki cheezon ke liye halke model. Paas aate hi poori quality; farsh ki parchhai hamesha halki.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
export const lodReady = () => MeshoptSimplifier.ready;
const made = new Map(), P = new THREE.Vector3();
function light(geo, ratio, err) {
  const k = geo.uuid; if (made.has(k)) return made.get(k); const g = geo.index ? geo : mergeVertices(geo, 1e-5), a = g.attributes.position, pos = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) pos.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
  const src = Uint32Array.from(g.index.array), [idx] = MeshoptSimplifier.simplify(src, pos, 3, Math.max(24, Math.floor((src.length / 3) * ratio)) * 3, err, []); let out = null;
  if (idx.length < src.length * 0.8) { out = new THREE.BufferGeometry(); for (const n in g.attributes) out.setAttribute(n, g.attributes[n]); out.setIndex(new THREE.BufferAttribute(a.count < 65536 ? Uint16Array.from(idx) : idx, 1)); geo.computeBoundingSphere(); geo.computeBoundingBox(); out.boundingSphere = geo.boundingSphere; out.boundingBox = geo.boundingBox; } made.set(k, out); return out;
}
export class Lod {
  constructor(group, near = 6) {
    this.near = near; this.list = []; group.traverse((m) => { if (!m.isInstancedMesh) return; const n = (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; if (n < 90 || n * m.count < 6000) return; const lo = light(m.geometry, 0.3, 0.035); if (!lo) return; m.computeBoundingBox(); this.list.push({ m, hi: m.geometry, lo, box: m.boundingBox.clone() }); });
  }
  update(cam) { P.copy(cam.position); for (const q of this.list) q.m.geometry = q.box.distanceToPoint(P) > this.near ? q.lo : q.hi; }
  low() { for (const q of this.list) { q.was = q.m.geometry; q.m.geometry = q.lo; } }
  back() { for (const q of this.list) q.m.geometry = q.was; }
}
