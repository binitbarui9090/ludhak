// Landing page ka manch: gaadi Dust Basin mein khadi rehti hai, camera neeche se dekhta hai, aur peeche hawa mein bade akshar mein uska naam.
// Khel shuru hote hi (main.js: play) gaadi dukaan ke andar apni asli jagah par chali jaati hai.
import * as THREE from 'three';
// x, z, h: gaadi kahan aur kis taraf. w: camera kis taraf se dekhta hai
export const STAGE = { x: -62, z: 20, h: -0.42, w: 0.2 };
// y: camera ki oonchai, l: kahan dekhta hai, r: doori, f: lens, word: [peeche kitni door, akshar ki oonchai, chhat ki oonchai: akshar ka neeche ka hissa uske peeche chhupta hai]
export const SHOT = { car: { y: 0.15, l: 0.17, r: 1.3, f: 28, word: [0.75, 0.34, 0.205] }, trolley: { y: 0.5, l: 0.62, r: 4.7, f: 28, word: [1.7, 1.12, 0.78] } };
const W = 2048, H = 512;
export class Stage {
  constructor() {
    const c = (this.c = document.createElement('canvas')); c.width = W; c.height = H; this.map = new THREE.CanvasTexture(c); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W / H, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false, fog: false, opacity: 0 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.text = ''; this.a = 0;
  }
  say(t) {
    if (t === this.text) return; const F = '700 100px "Anek Latin"'; if (!document.fonts.check(F, t)) { document.fonts.load(F, t).then((l) => { if (l.length && this.want === t) this.say(t); }, () => {}); this.want = t; return; } this.want = this.text = t; this.a = 0; // font aane se pehle likhein to galat akshar bante hain
    const g = this.c.getContext('2d'); g.clearRect(0, 0, W, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let s = 640; g.font = `700 ${s}px "Anek Latin"`; g.letterSpacing = '-12px'; const w = g.measureText(t).width; this.w = Math.min(w, W - 60) / W; if (w > W - 60) { s *= (W - 60) / w; g.font = `700 ${s}px "Anek Latin"`; } g.fillText(t, W / 2, H - 40); this.map.needsUpdate = true;
  }
  // cam: camera lag chuka hai. on: landing khula hai. bright: is roshni mein safed kitna safed
  update(dt, on, cam, me, kind, bright, gar) {
    const m = this.mesh; m.visible = on; if (!on) { this.a = 0; return; } this.a = Math.min(1, this.a + dt * 1.6); const e = 1 - (1 - this.a) ** 3, [d, s, y] = SHOT[kind].word, dx = me.x - cam.position.x, dz = me.z - cam.position.z, r = Math.hypot(dx, dz) || 1, s1 = Math.min(s, (2 * Math.tan((cam.fov * Math.PI) / 360) * (r + d) * cam.aspect * (innerWidth <= 760 && innerHeight > innerWidth ? 0.9 : gar ? 0.52 : Math.max(0.4, 1 - 590 / innerWidth))) / (4 * this.w)); // patli screen par bhi poora naam dikhe
    m.position.set(me.x + (dx / r) * d, y - s1 * (0.22 + (1 - e) * 0.25), me.z + (dz / r) * d); m.rotation.y = Math.atan2(-dx, -dz); m.scale.setScalar(s1); m.material.opacity = e; m.material.color.setScalar(bright);
  }
}
