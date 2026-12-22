// Asli trolley jaisi physics: vazan, peeche ke fixed pahiye, seemit grip.
// Drift koi mode nahi hai: grip kam padti hai to trolley khud phisalti hai.
import { SENS } from './config.js';
const BASE = {
  heavy: { top: 9.2, accel: 6.2, brake: 9, grip: 9.5, yaw: 2.15, yawFast: 1.15, resp: 5.2, steerRate: 4.2, roll: 0.32, turn: 1, angle: 1 },
  loose: { top: 12, accel: 9.5, brake: 12, grip: 9.4, yaw: 2.5, yawFast: 1.45, resp: 7, steerRate: 5.6, roll: 0.22, turn: 1.14, angle: 1.14 },
};
export const FEELS = { heavy: {}, loose: {} };
// steering ki tezi: mudne ki speed, haath ki phurti, aur kitni jaldi asar ho
export function setSens(s) { for (const k in BASE) { const b = BASE[k]; Object.assign(FEELS[k], b, { yaw: b.yaw * s, yawFast: b.yawFast * s, resp: b.resp * (1 + (s - 1) * 1.1), steerRate: b.steerRate * (1 + (s - 1) * 1.8), turn: b.turn * (1 + (s - 1.28) * 0.4) }); } }
setSens(SENS);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const LEN = 0.34, RAD = 0.27, REAR = 0.42, K2 = 0.13; // K2: ghoomne ka vazan

export class Body {
  constructor(x = 0, z = 0, h = 0) { this.prev = {}; this.set(x, z, h); }
  set(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vz: 0, r: 0, steer: 0, slip: 0, scrub: 0, ax: 0, hit: 0, dr: 0, dw: 0, flip: 0, align: 0, at: null }); this.save(); }
  save() { const p = this.prev; p.x = this.x; p.z = this.z; p.h = this.h; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  // inp null ho to trolley khaali khadi hai (dhakka lage to ludhakti hai)
  step(dt, inp, F) {
    this.save();
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * fz - this.vz * fx; const v0 = vf;
    let grip = 6; this.align = Math.max(0, this.align - dt);
    if (inp) {
      // Shift + mudna = drift. Chhodo to trolley bas seedhi ho jaati hai, koi boost nahi.
      if (inp.slide && !this.dr && vf > 2.3 && Math.abs(this.steer) > 0.22) { this.dr = Math.sign(this.steer); this.dw = this.r * 0.6; this.flip = 0; }
      if (this.dr && (!inp.slide || this.speed < 1.5 || Math.abs(this.slip) > 1.45)) this.endDrift();
      if (this.dr) return this.drift(dt, inp, F, v0);
      this.steer += clamp(inp.steer - this.steer, -F.steerRate * dt, F.steerRate * dt);
      const t = clamp(Math.abs(vf) / F.top, 0, 1);
      if (inp.throttle && vf < F.top) vf += F.accel * inp.throttle * (vf < 0 ? 1.6 : 1 - t * t * 0.92) * dt; if (vf > F.top) vf -= (vf - F.top) * 1.8 * dt;
      if (inp.brake) vf = vf > 0.15 ? Math.max(0, vf - F.brake * dt) : Math.max(-2.6, vf - F.accel * 0.6 * dt);
      // haath handle par hai: yaw ek target ki taraf jaata hai, jhatke se nahi
      const dir = vf < -0.2 ? -1 : 1, want = this.steer * dir * lerp(F.yaw, F.yawFast, Math.sqrt(t)) * (0.45 + 0.55 * clamp(Math.abs(vf) / 2, 0, 1));
      // zyada tirchhi ho to haath apne aap sambhaal leta hai, taaki spin out na ho
      const over = want * -this.slip > 0 ? clamp((Math.abs(this.slip) - 0.5) / 0.45, 0, 1) : 0;
      this.r += (want * (1 - over * 0.85) - this.r) * (1 - Math.exp(-F.resp * dt));
      grip = F.grip;
      vf *= Math.exp(-(inp.throttle ? 0.03 : F.roll) * dt);
    } else { vf *= Math.exp(-0.75 * dt); vf -= clamp(vf, -0.25 * dt, 0.25 * dt); this.r *= Math.exp(-3.2 * dt); }
    // drift ke baad speed gawaye bina seedha ho jao
    if (this.align > 0) { const sp = Math.hypot(vf, vl), a = Math.atan2(vl, vf) * Math.exp(-7.5 * dt); vf = Math.cos(a) * sp; vl = Math.sin(a) * sp; }
    // Peeche ke pahiye side mein nahi ludhakte. Friction ki ek hadd hai, uske baad phisalna.
    const side = vl - this.r * REAR * 0.35, need = side * 14, f = clamp(need, -grip, grip);
    vl -= f * dt; this.scrub += ((Math.abs(need) > grip ? clamp(Math.abs(side) / 2.5, 0, 1) : 0) - this.scrub) * (1 - Math.exp(-14 * dt));
    // phisalte waqt friction thodi speed bhi khaata hai
    if (Math.abs(vf) > 0.5) vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(f) * Math.min(0.55, Math.abs(vl) / (Math.abs(vf) + 0.01)) * 0.42 * dt);
    this.ax += ((vf - v0) / dt - this.ax) * (1 - Math.exp(-10 * dt));
    this.h += this.r * dt;
    // velocity duniya mein rehti hai, sirf trolley ghoomti hai: isi se drift nikalta hai
    this.vx = fx * vf + fz * vl; this.vz = fz * vf - fx * vl;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.slip = Math.atan2(vl, Math.max(0.8, Math.abs(vf))); this.hit = 0;
  }
  endDrift() { this.dr = 0; this.align = 0.42; }
  // Drift: raasta (velocity) aur trolley ka muh alag alag mudte hain. Steering angle ko chauda ya tang karti hai,
  // ulta mod to angle band hota hai, aur dabaye rakho to drift doosri taraf palat jaata hai.
  drift(dt, inp, F, v0) {
    this.steer += clamp(inp.steer - this.steer, -F.steerRate * 1.3 * dt, F.steerRate * 1.3 * dt);
    let sp = this.speed, va = Math.atan2(this.vx, this.vz); const inn = this.steer * this.dr, beta = wrap(this.h - va) * this.dr;
    const wantB = (inn > 0 ? lerp(0.5, 0.84, inn) : lerp(0.5, 0.12, -inn)) * F.angle, wantW = this.dr * (inn > 0 ? lerp(1.1, 1.95, inn) : lerp(1.1, 0.1, -inn)) * F.turn * clamp(7 / Math.max(sp, 1), 0.82, 1.45);
    this.dw += (wantW - this.dw) * (1 - Math.exp(-6.5 * dt)); va += this.dw * dt;
    const goal = inp.throttle ? F.top * 0.88 : 0; sp += (goal - sp) * (inp.throttle ? 1.1 : 0.5) * dt; if (inp.brake) sp = Math.max(0, sp - F.brake * 0.7 * dt);
    const wantR = this.dw + (wantB - beta) * this.dr * 5.4; this.r += (wantR - this.r) * (1 - Math.exp(-13 * dt)); this.h += this.r * dt;
    this.vx = Math.sin(va) * sp; this.vz = Math.cos(va) * sp; this.x += this.vx * dt; this.z += this.vz * dt; this.slip = wrap(va - this.h); this.hit = 0;
    this.scrub += (clamp(Math.abs(this.slip) * 2, 0, 1) - this.scrub) * (1 - Math.exp(-14 * dt)); this.ax += ((sp * Math.cos(this.slip) - v0) / dt - this.ax) * (1 - Math.exp(-10 * dt));
    this.flip = inn < -0.9 && beta < 0.26 ? this.flip + dt : 0; if (this.flip > 0.09) { this.dr = -this.dr; this.flip = 0; }
  }
  // point par impulse: takkar se trolley ghoomti bhi hai
  impulse(px, pz, nx, nz, e, mu = 0.12) {
    const rx = px - this.x, rz = pz - this.z, vx = this.vx + this.r * rz, vz = this.vz - this.r * rx, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const rn = rz * nx - rx * nz, j = (-(1 + e) * vn) / (1 + (rn * rn) / K2), tx = -nz, tz = nx, vt = vx * tx + vz * tz, rt = rz * tx - rx * tz, jt = clamp(-vt / (1 + (rt * rt) / K2), -mu * j, mu * j);
    this.vx += nx * j + tx * jt; this.vz += nz * j + tz * jt; this.r = clamp(this.r + (rn * j + rt * jt) / K2 * 0.6, -6, 6); return -vn;
  }
  ends() { const s = Math.sin(this.h), c = Math.cos(this.h); return [[this.x + s * LEN, this.z + c * LEN], [this.x - s * LEN, this.z - c * LEN]]; }
}

export function walls(b, cols) {
  let best = 0;
  for (const c of cols) {
    if (Math.abs(b.x - c.x) > c.br + 1 || Math.abs(b.z - c.z) > c.br + 1) continue;
    for (const [px, pz] of b.ends()) {
      let nx, nz, d;
      if (c.r) { nx = px - c.x; nz = pz - c.z; const l = Math.hypot(nx, nz) || 1; d = c.r + RAD - l; nx /= l; nz /= l; }
      else {
        const dx = px - c.x, dz = pz - c.z, qx = clamp(dx, -c.hx, c.hx), qz = clamp(dz, -c.hz, c.hz); nx = dx - qx; nz = dz - qz; const l = Math.hypot(nx, nz);
        if (l > 1e-5) { d = RAD - l; nx /= l; nz /= l; } else if (c.hx - Math.abs(dx) < c.hz - Math.abs(dz)) { nx = Math.sign(dx) || 1; nz = 0; d = c.hx - Math.abs(dx) + RAD; } else { nx = 0; nz = Math.sign(dz) || 1; d = c.hz - Math.abs(dz) + RAD; }
      }
      if (d <= 0) continue; b.x += nx * d; b.z += nz * d; { const cx = px - nx * RAD, cz = pz - nz * RAD, k = b.impulse(cx, cz, nx, nz, 0.22); if (k > best) { best = k; b.at = { x: cx, z: cz, nx, nz }; } }
    }
  }
  if (best > 2.2 && b.dr) b.endDrift(); b.hit = Math.max(b.hit, best); return best;
}
export function pair(a, b) {
  if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.z - b.z) > 1.5) return 0; let best = 0;
  for (const [ax, az] of a.ends()) for (const [bx, bz] of b.ends()) {
    let nx = bx - ax, nz = bz - az; const l = Math.hypot(nx, nz) || 1, d = RAD * 2 - l; if (d <= 0) continue; nx /= l; nz /= l; a.x -= nx * d / 2; a.z -= nz * d / 2; b.x += nx * d / 2; b.z += nz * d / 2;
    const px = (ax + bx) / 2, pz = (az + bz) / 2, vn = (b.vx + b.r * (pz - b.z) - a.vx - a.r * (pz - a.z)) * nx + (b.vz - b.r * (px - b.x) - a.vz + a.r * (px - a.x)) * nz; if (vn >= 0) continue;
    const ra = (pz - a.z) * nx - (px - a.x) * nz, rb = (pz - b.z) * nx - (px - b.x) * nz, ia = 0.45, ib = 1, j = (-1.35 * vn) / (ia * (1 + ra * ra / K2) + ib * (1 + rb * rb / K2)); // chalti trolley bhaari hai
    a.vx -= nx * j * ia; a.vz -= nz * j * ia; a.r -= ra * j * ia / K2 * 0.5; b.vx += nx * j * ib; b.vz += nz * j * ib; b.r += rb * j * ib / K2 * 0.7; best = Math.max(best, -vn);
  }
  return best;
}
