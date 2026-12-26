// Race ke baad TV wala camera: sadak kinare khada hokar gaadi ko guzarte dekhta hai, phir agli jagah kat karta hai.
import { along, ring } from './plan.js';
const R = ring(0), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LEN = R.len, wrap = (d) => ((((d + LEN / 2) % LEN) + LEN) % LEN) - LEN / 2;
// [ring se kitna bahar, oonchai, kitna aage]. null: gaadi ke aage chalta camera
const SHOTS = [[5.9, 0.42, 1], null, [-5.6, 2.3, 1.15], [5.7, 1.15, 0.85], null, [-5.2, 0.34, 0.9]];
export class Tv {
  constructor() { this.i = -1; this.on = false; }
  stop() { this.on = false; }
  cut(b, cols, s) {
    this.i = (this.i + 1) % SHOTS.length; this.t = 0; this.on = true; this.shot = SHOTS[this.i]; if (!this.shot) { this.side = this.i % 4 === 1 ? 1 : -1; return; }
    const [off, y, k] = this.shot; let best = null; // khambe, ped ya cone ke andar khada mat ho
    for (const d of [0, 1.5, -1.5, 3, -3, 4.5]) { const at = s + (8 + b.speed * 1.15) * k + d, p = R.at(at), x = p.x + p.nx * off, z = p.z + p.nz * off, free = cols.every((c) => Math.hypot(x - c.x, z - c.z) > (c.r || Math.hypot(c.hx, c.hz)) + 0.7); best ||= { x, y, z, s: at }; if (free) { best = { x, y, z, s: at }; break; } }
    this.p = best;
  }
  // C.p, C.l bharo aur camera ka fov lautao. x, z: gaadi ki dikhti jagah
  aim(C, b, x, z, cols, dt, car) {
    const { s } = along(x, z); this.t = (this.t || 0) + dt; const gone = this.shot && this.p && wrap(s - this.p.s) > 7 + b.speed * 0.4; if (!this.on || gone || this.t > (this.shot ? 8 : 5)) this.cut(b, cols, s); const y = car ? 0.13 : 0.55, k = car ? 1 : 1.75;
    if (!this.shot) { const f = R.at(s + 0.4), r = 1.75 * k, q = this.side * (0.75 + this.t * 0.09) * k; C.p.set(x + f.dx * r + f.nx * q, (0.3 + this.t * 0.035) * k, z + f.dz * r + f.nz * q); C.l.set(x, y, z); return 40; }
    const { p } = this, d = Math.hypot(p.x - x, p.z - z); C.p.set(p.x, p.y + (car ? 0 : 0.25), p.z); C.l.set(x, y, z); return clamp((Math.atan((1.15 * k) / Math.max(1, d)) * 360) / Math.PI, 13, 46);
  }
}
