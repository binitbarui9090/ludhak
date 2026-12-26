// Gaadi ke aas paas ki zinda parchhai: ek chhota cube, har frame uska ek hi chehra naya banta hai. Ped, khambe, doosri gaadiyan paint par sarakte hain.
import * as THREE from 'three';
const SIZE = 128, TURN = [0, 4, 1, 5, 2, 0, 4, 1, 5, 3]; // neeche wala chehra sabse kam
export class Probe {
  constructor(hdr) { this.rt = new THREE.WebGLCubeRenderTarget(SIZE, { ...hdr, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cam = new THREE.CubeCamera(0.12, 260, this.rt); this.cam.layers.set(0); for (const c of this.cam.children) c.layers.set(0); this.i = 0; this.k = 0; }
  get tex() { return this.rt.texture; }
  // hide: khud gaadi aur farsh ka aaina
  update(r, scene, p, hide, lod) {
    const C = this.cam, face = TURN[this.i % TURN.length]; if (this.far?.distanceToSquared(p) > 9) this.i = this.k = 0; (this.far ||= p.clone()).copy(p); C.position.set(p.x, 0.3, p.z); if (C.coordinateSystem !== r.coordinateSystem) { C.coordinateSystem = r.coordinateSystem; C.updateCoordinateSystem(); } C.updateMatrixWorld(true);
    const was = hide.map((o) => o.visible), t = r.getRenderTarget(), sh = r.shadowMap.autoUpdate; hide.forEach((o) => (o.visible = false)); r.shadowMap.autoUpdate = false; lod?.low(); r.setRenderTarget(this.rt, face); r.render(scene, C.children[face]); r.setRenderTarget(t); lod?.back(true); r.shadowMap.autoUpdate = sh; hide.forEach((o, i) => (o.visible = was[i]));
    this.i++; if (this.i >= TURN.length) this.k = Math.min(1, this.k + 0.08);
  }
}
