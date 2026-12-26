// Photo mode: khel thehar jaata hai, camera gaadi ke chaaron taraf ghoomta hai. Kheencho to ghoome, wheel ya do ungli se paas-door.
import { outdoors } from './plan.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Photo {
  constructor(el) {
    this.on = false; this.el = el; this.pt = new Map(); this.blur = 0.5; const spread = () => { const [a, b] = [...this.pt.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    el.addEventListener('pointerdown', (e) => { if (!this.on) return; el.setPointerCapture(e.pointerId); this.pt.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.pt.size === 2) this.gap = spread(); });
    el.addEventListener('pointermove', (e) => { const p = this.pt.get(e.pointerId); if (!this.on || !p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; if (this.pt.size === 1) { this.yaw -= dx * 0.006; this.up = clamp(this.up + dy * 0.0045, 0.015, 1.35); } else if (this.pt.size === 2) { const g = spread(); this.zoom(this.gap / Math.max(1, g)); this.gap = g; } });
    for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, (e) => this.pt.delete(e.pointerId)); el.addEventListener('wheel', (e) => { if (!this.on) return; e.preventDefault(); this.zoom(Math.exp(clamp(e.deltaY, -60, 60) * 0.004)); }, { passive: false });
  }
  zoom(k) { this.far = clamp(this.far * k, this.min, this.min * 9); }
  start(cam, me, car) { const dx = cam.position.x - me.x, dz = cam.position.z - me.z; this.on = true; this.pt.clear(); this.car = car; this.min = car ? 0.55 : 1.25; this.yaw = Math.atan2(dx, dz) + 0.62; this.far = car ? 1.35 : 2.9; this.up = 0.22; this.s = { yaw: Math.atan2(dx, dz), far: Math.hypot(dx, dz), up: 0.4, d: 9 }; }
  stop() { this.on = false; this.pt.clear(); }
  // cols: deewar aur shelf ke andar camera na jaaye
  place(cam, me, cols, dt) {
    const s = this.s, k = 1 - Math.exp(-11 * dt), ly = this.car ? 0.13 : 0.55, need = this.car ? 0.8 : 1.5;
    // is disha mein camera kitni door tak khuli jagah mein reh sakta hai
    const room = (yaw, up, far) => { const dx = Math.sin(yaw) * Math.cos(up), dz = Math.cos(yaw) * Math.cos(up), rise = Math.sin(up); for (let d = 0.2; d < far; d += 0.1) { const x = me.x + dx * d, z = me.z + dz * d, y = ly + rise * d; if (cols.some((c) => y < (c.top ?? 9) + 0.08 && (c.r ? Math.hypot(x - c.x, z - c.z) < c.r + 0.14 : Math.abs(x - c.x) < c.hx + 0.14 && Math.abs(z - c.z) < c.hz + 0.14))) return d - 0.1; } return far; };
    // shelf se sat kar khade ho to us taraf jagah hi nahi: sabse paas wali khuli disha lo
    let yaw = this.yaw; if (room(yaw, this.up, need) < need) for (let i = 1; i <= 16; i++) { const o = [1, -1].map((g) => yaw + g * i * 0.2).find((y) => room(y, this.up, need) >= need); if (o !== undefined) { yaw = o; break; } }
    s.yaw += (yaw - s.yaw) * k; s.far += (this.far - s.far) * k; s.up += (this.up - s.up) * k; const dx = Math.sin(s.yaw), dz = Math.cos(s.yaw), flat = Math.cos(s.up), rise = Math.sin(s.up), D = Math.max(0.3, room(s.yaw, s.up, s.far));
    s.d = Math.min(D, s.d + dt * 6); const top = outdoors(me.x, me.z) ? 40 : 4.6; cam.position.set(me.x + dx * flat * s.d, clamp(ly + rise * s.d, 0.05, top), me.z + dz * flat * s.d); cam.up.set(0, 1, 0); cam.lookAt(me.x, ly, me.z); if (cam.fov !== 36) { cam.fov = 36; cam.updateProjectionMatrix(); } this.focus = cam.position.distanceTo({ x: me.x, y: ly, z: me.z });
  }
}
