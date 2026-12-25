// Door ki shelfein: ek jaise packet alag alag rack par alag draw maangte the, aur har draw processor ka samay khaata hai.
// 13 meter se door ke sab ek jaise packet yahan ek hi draw mein jud jaate hain. Paas aate hi rack apna asli mesh wapas dikhata hai.
import * as THREE from 'three';
const FAR = 13, NEAR = 12, same = new THREE.Matrix4(), box = new THREE.Box3();
export class Pool {
  constructor(group, list) {
    const by = new Map(); for (const q of list) { const { m } = q; if (!m.isInstancedMesh || m.userData.loose || q.glass || m.material.transparent || !m.matrixWorld.equals(same)) continue; const geo = q.g ? q.g[2] : m.geometry, k = [m.material.uuid, geo.uuid, !!m.instanceColor, m.receiveShadow, m.renderOrder, q.zone ?? ''].join(); by.has(k) ? by.get(k).cells.push(q) : by.set(k, { geo, cells: [q] }); }
    this.all = []; for (const { geo, cells } of by.values()) {
      if (cells.length < 2) continue; const a = cells[0].m, m = new THREE.InstancedMesh(geo, a.material, cells.reduce((s, q) => s + q.m.instanceMatrix.count, 0)); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (a.instanceColor) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3), 3).setUsage(THREE.DynamicDrawUsage);
      m.receiveShadow = a.receiveShadow; m.renderOrder = a.renderOrder; m.layers.set(1); m.matrixAutoUpdate = false; m.visible = false; m.boundingSphere = new THREE.Sphere(); group.add(m); this.all.push({ m, cells, sig: -1 }); // layer 1: farsh ki parchhai ise nahi dekhti
    }
  }
  off() { for (const p of this.all) p.m.visible = false; }
  update() {
    for (const p of this.all) {
      let sig = 0, n = 0; p.cells.forEach((q, i) => { q.far = q.m.visible && !q.m.userData.loose && q.d > (q.far ? NEAR : FAR); if (q.far) { n++; sig = (sig * 33 + i * 1009 + q.m.instanceMatrix.version * 7 + 1) | 0; } }); if (n < 2) { p.m.visible = false; continue; }
      if (sig !== p.sig) { p.sig = sig; this.fill(p); } p.m.visible = p.m.count > 0; for (const q of p.cells) if (q.far) q.m.visible = false;
    }
  }
  fill({ m, cells }) {
    let o = 0; box.makeEmpty(); for (const q of cells) { if (!q.far) continue; const n = q.m.count; m.instanceMatrix.array.set(q.m.instanceMatrix.array.subarray(0, n * 16), o * 16); if (m.instanceColor) m.instanceColor.array.set(q.m.instanceColor.array.subarray(0, n * 3), o * 3); for (const b of q.box) box.union(b); o += n; } m.count = o; box.getBoundingSphere(m.boundingSphere);
    for (const [a, k] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, o * k); a.needsUpdate = true; }
  }
}
