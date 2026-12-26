// Jo cheez kisi rack ya deewar ke peeche poori chhupi hai, woh GPU tak jaati hi nahi. Aur ek jaise chhote tukde ek mein jode jaate hain.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const M = new THREE.Matrix4(), none = THREE.Object3D.prototype.onBeforeRender;

// thehri hui akeli cheezein: jinka material aur jagah ek ho unhe ek mesh bana do (190 draw ki jagah ~80)
export function weld(g, split, skip) {
  g.updateMatrixWorld(true); const by = new Map(), box = new THREE.Box3();
  for (const m of g.children) {
    if (!m.isMesh || m.isInstancedMesh || m === skip || m.children.length || m.onBeforeRender !== none || m.userData.solo) continue; box.setFromObject(m); const at = m.geometry.attributes;
    const k = [m.material.uuid, m.layers.mask, m.castShadow, m.receiveShadow, m.renderOrder, box.max.x <= split ? 0 : box.min.x >= split ? 1 : 2, !!m.geometry.index, Object.keys(at).filter((n) => n !== 'uv1').sort()].join('|'); by.has(k) ? by.get(k).push(m) : by.set(k, [m]);
  }
  for (const l of by.values()) { if (l.length < 2) continue; const geo = mergeGeometries(l.map((m) => { const q = m.geometry.clone(); q.deleteAttribute('uv1'); return q.applyMatrix4(m.matrixWorld); })); if (!geo) continue; const o = new THREE.Mesh(geo, l[0].material); o.layers.mask = l[0].layers.mask; o.castShadow = l[0].castShadow; o.receiveShadow = l[0].receiveShadow; o.renderOrder = l[0].renderOrder; for (const m of l) g.remove(m); g.add(o); }
}
// instanced jhund ke asli dabbe. Item par f likha ho to har f ka alag dabba (jaise teen rows ke sire ek hi mesh mein)
export function boxes(m, list) {
  const g = m.geometry; g.boundingBox || g.computeBoundingBox(); if (!m.isInstancedMesh) return [g.boundingBox.clone().applyMatrix4(m.matrixWorld)]; const by = new Map(), b = new THREE.Box3();
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); b.copy(g.boundingBox).applyMatrix4(M.premultiply(m.matrixWorld)); const k = list?.[i]?.f ?? 0; by.has(k) ? by.get(k).union(b) : by.set(k, b.clone()); } return [...by.values()];
}
export class Cull {
  // walls: { x, a, b, h } = x par khadi deewar z a..b tak, ya { z, a, b, h }
  constructor(g, walls, skip) { this.walls = walls; this.list = []; g.traverse((m) => { if (m.isMesh && m !== skip) { this.list.push({ m, box: boxes(m, m.userData.list) }); m.matrixAutoUpdate = false; } }); }
  behind(b, x, y, z) {
    for (const w of this.walls) {
      if (w.x !== undefined) { if (x > w.x ? b.max.x >= w.x : b.min.x <= w.x) continue; if (this.shut(w, b.min.x, b.min.z, b.max.y, x, y, z) && this.shut(w, b.min.x, b.max.z, b.max.y, x, y, z) && this.shut(w, b.max.x, b.min.z, b.max.y, x, y, z) && this.shut(w, b.max.x, b.max.z, b.max.y, x, y, z)) return true; }
      else { if (z > w.z ? b.max.z >= w.z : b.min.z <= w.z) continue; if (this.shut(w, b.min.z, b.min.x, b.max.y, z, y, x) && this.shut(w, b.min.z, b.max.x, b.max.y, z, y, x) && this.shut(w, b.max.z, b.min.x, b.max.y, z, y, x) && this.shut(w, b.max.z, b.max.x, b.max.y, z, y, x)) return true; }
    } return false;
  }
  // kya aankh se is kone tak ki seedh deewar se takrati hai
  shut(w, u, v, top, cu, cy, cv) { const f = ((w.x ?? w.z) - cu) / (u - cu), q = cv + (v - cv) * f; return q > w.a && q < w.b && cy + (top - cy) * f < w.h; }
  // side: kaun sa hissa (purani dukaan / naya hissa) darwazon se dikh raha hai
  // away: aankh dukaan ke bahar hai, tab bahari deewarein (q.shell) hamesha dikhti hain
  update(p, on, away) { for (const q of this.list) q.m.visible = !!q.m.userData.loose || (away && q.shell) || ((q.zone === undefined || on[q.zone]) && !q.box.every((b) => this.behind(b, p.x, p.y, p.z))); }
  all() { for (const q of this.list) { q.was = q.m.visible; q.m.visible = true; } }
  back() { for (const q of this.list) q.m.visible = q.was; }
}
export const near = (box, p) => { let d = 1e9; for (const b of box) d = Math.min(d, b.distanceToPoint(p)); return d; };
