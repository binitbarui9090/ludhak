// Asli trolley jaisi physics: vazan, peeche ke fixed pahiye, seemit grip.
// Drift koi mode nahi hai: grip kam padti hai to trolley khud phisalti hai.
import { SENS } from './config.js';
const BASE = {
  heavy: { top: 9.2, accel: 6.2, brake: 9, grip: 14, yaw: 2.1, yawFast: 1.3, resp: 7.8, steerRate: 4.5, roll: 0.32, turn: 1, angle: 1, rev: 3.6 },
  loose: { top: 12, accel: 9.5, brake: 12, grip: 17, yaw: 2.4, yawFast: 1.35, resp: 8.8, steerRate: 5.1, roll: 0.22, turn: 1.14, angle: 1.1, rev: 4.2 },
  // chhoti gaadi: zyada pakad, zyada dum, aur khadi khadi nahi ghoomti. far: 'top' ke baad bhi itni raftaar badhti rehti hai, koi aakhri speed nahi
  heavyCar: { top: 11, accel: 9.5, brake: 14, grip: 19, yaw: 2.5, yawFast: 1.45, resp: 9.8, steerRate: 5.2, roll: 0.35, turn: 1.26, angle: 1.02, car: 1, rev: 7.5, far: 1.9 },
  looseCar: { top: 13.5, accel: 12.5, brake: 15, grip: 21, yaw: 2.75, yawFast: 1.5, resp: 10.4, steerRate: 5.6, roll: 0.28, turn: 1.42, angle: 1.12, car: 1, rev: 9, far: 2.5 },
};
export const FEELS = { heavy: {}, loose: {}, heavyCar: {}, looseCar: {} };
// s: steering ki tezi (mudne ki speed, haath ki phurti, pakad). d: drift kitna tirchha ho
export function setSens(s, d = 1) { for (const k in BASE) { const b = BASE[k]; Object.assign(FEELS[k], b, { yaw: b.yaw * s, yawFast: b.yawFast * s, grip: b.grip * (1 + (s - 1.28) * 0.6), resp: b.resp * (1 + (s - 1) * 1.1), steerRate: b.steerRate * (1 + (s - 1) * 1.8), turn: b.turn * (1 + (s - 1.28) * 0.4), angle: b.angle * d }); } }
setSens(SENS);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TILT = 0.46; // 360 ke baad gaadi kitni tedhi rehti hai (radian, ~26 degree), A ya D ki taraf
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
export const LEN = 0.34, RAD = 0.27, REAR = 0.42, K2 = 0.13; // K2: ghoomne ka vazan

export class Body {
  constructor(x = 0, z = 0, h = 0) { this.prev = {}; this.hot = 0; /* silencer: pipe.js */ this.fit(false); this.set(x, z, h); }
  set(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vz: 0, r: 0, steer: 0, sv: 0, slip: 0, scrub: 0, ax: 0, hit: 0, dr: 0, dw: 0, bt: 0, out: 0, outT: 0, flip: 0, touch: 0, at: null, nut: 0, wh: null, whT: 0, did: '', gas: 0, stop: 0, lean: 0, turned: 0 }); this.save(); }
  fit(car) { this.car = car; this.len = car ? 0.177 : LEN; this.rad = car ? 0.129 : RAD; } // takkar ka naap: do gol, aage aur peeche
  save() { const p = this.prev; p.x = this.x; p.z = this.z; p.h = this.h; p.slip = this.slip; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  // inp null ho to trolley khaali khadi hai (dhakka lage to ludhakti hai)
  step(dt, inp, F) {
    this.save(); this.touch = Math.max(0, this.touch - dt);
    const fx = Math.sin(this.h), fz = Math.cos(this.h);
    let vf = this.vx * fx + this.vz * fz, vl = this.vx * fz - this.vz * fx; const v0 = vf;
    this.gas = inp?.throttle ? 1 : 0; this.stop = inp?.stop ? 1 : 0; this.did = ''; this.whT = Math.max(0, this.whT - dt);
    this.braking = !!inp && ((!!inp.stop && this.speed > 0.05) || (!!inp.brake && vf > 0.3)); let grip = 6;
    if (inp) {
      this.hand(dt, inp.steer, F);
      // Shift + Space + mudna: poora 360. Peeche jaate hue yahi J-turn ban jaata hai (180). Raasta wahi rehta hai, sirf gaadi ghoomti hai.
      if (!inp.stop) this.turned = 0; if (F.car && !this.wh && !this.whT && !this.turned && inp.slide && inp.stop && inp.steer && this.speed > 3.4) this.spin(Math.sign(inp.steer));
      if (this.wh) return this.whirl(dt, inp, v0);
      // 360 ho gaya: jis taraf ki key dabi hai gaadi usi taraf tedhi phisalti rehti hai. Key chhodo to narmi se seedhi, Shift pakde raho to poora drift
      if (this.lean) { this.lean += dt; const same = inp.steer * this.dr; if (!this.dr || (inp.slide && !inp.stop && this.lean > 0.6)) this.lean = 0; else if (same < 0 || this.speed < 1.5 || (!same && this.lean > 0.45)) { this.lean = 0; if (!inp.slide) this.endDrift(); } }
      if (this.turned && (this.turned += dt) < 1.9) inp = { ...inp, stop: 0 }; // Space 360 ke liye daba tha, brake ke liye nahi
      // khadi gaadi mein Shift + W + mudna: donut
      if (F.car && !this.dr && inp.slide && inp.throttle && inp.steer && !inp.stop && vf > -0.6 && this.speed < 3) { this.dr = Math.sign(inp.steer); this.nut = 1; this.out = 0; this.flip = 0; this.bt = clamp(-this.slip * this.dr, 0, 0.9); if (this.speed < 0.4) { this.vx = fx * 0.4; this.vz = fz * 0.4; this.slip = 0; } }
      // Shift + mudna = drift. Chhodo to trolley bas seedhi ho jaati hai, koi boost nahi.
      if (inp.slide && !this.dr && vf > 2 && inp.steer && inp.steer * this.steer > 0.05) { const d = Math.sign(inp.steer); this.bt = this.out ? this.bt * this.out * d : clamp(-this.slip * d, -0.3, 0.6); this.dr = d; this.out = 0; this.flip = 0; this.nut = 0; this.vin = vf; }
      if (this.dr && !this.lean && (!inp.slide || (this.nut ? !inp.throttle || inp.stop : this.speed < 1.5))) this.endDrift(); if (Math.abs(this.slip) > 1.45) this.dr = this.out = 0;
      if (this.dr || this.out) return this.slide(dt, inp, F, v0);
      const t = clamp(Math.abs(vf) / F.top, 0, 1);
      if (inp.throttle && vf < F.top) vf += F.accel * inp.throttle * (vf < 0 ? 1.6 : 1 - t * t * 0.92) * dt;
      if (vf >= F.top) { if (!F.far) vf -= (vf - F.top) * 1.8 * dt; else if (inp.throttle) vf += F.far * Math.sqrt(F.top / vf) * dt; } // gaadi: dheere dheere, par hamesha badhti hai
      // S: pehle dheema, phir peeche. Space: seedha brake, kabhi peeche nahi
      if (inp.stop) vf -= clamp(vf, -F.brake * 1.45 * dt, F.brake * 1.45 * dt); else if (inp.brake) vf = vf > 0.15 ? Math.max(0, vf - F.brake * 0.9 * dt) : vf - F.accel * 0.8 * clamp(1 + vf / F.rev, 0, 1) * dt;
      const want = this.aim(vf, F);
      // zyada tirchhi ho to haath apne aap sambhaal leta hai, taaki spin out na ho
      const over = want * -this.slip > 0 ? clamp((Math.abs(this.slip) - 0.5) / 0.45, 0, 1) : 0;
      this.r += (want * (1 - over * 0.85) - this.r) * (1 - Math.exp(-F.resp * (Math.abs(want) < Math.abs(this.r) ? 1.7 : 1) * dt)); // chhodne par jaldi seedha
      grip = F.grip;
      vf *= Math.exp(-(inp.throttle ? 0.03 : F.roll) * dt); if (F.soft && vf > F.top) vf -= (vf - F.top) * 0.6 * dt;
    } else { vf *= Math.exp(-0.75 * dt); vf -= clamp(vf, -0.25 * dt, 0.25 * dt); this.r *= Math.exp(-3.2 * dt); }
    // Peeche ke pahiye side mein nahi ludhakte. Friction ki ek hadd hai, uske baad phisalna.
    const side = vl - this.r * REAR * 0.35, need = side * 14, f = clamp(need, -grip, grip);
    vl -= f * dt; this.scrub += ((Math.abs(need) > grip ? clamp(Math.abs(side) / 2.5, 0, 1) : 0) - this.scrub) * (1 - Math.exp(-14 * dt));
    if (inp?.stop) this.scrub = Math.max(this.scrub, clamp((this.speed - 1.2) / 4, 0, 0.75)); // jaam pahiye
    // phisalte waqt friction thodi speed bhi khaata hai
    if (Math.abs(vf) > 0.5) vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(f) * Math.min(0.55, Math.abs(vl) / (Math.abs(vf) + 0.01)) * 0.42 * dt);
    this.ax += ((vf - v0) / dt - this.ax) * (1 - Math.exp(-10 * dt));
    this.h += this.r * dt;
    // velocity duniya mein rehti hai, sirf trolley ghoomti hai. dw: raasta kitni tezi se mud raha hai (drift yahin se shuru hota hai)
    const va = Math.atan2(this.vx, this.vz); this.vx = fx * vf + fz * vl; this.vz = fz * vf - fx * vl; this.dw = this.speed > 1 ? clamp(wrap(Math.atan2(this.vx, this.vz) - va) / dt, -4, 4) : this.r;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.slip = Math.atan2(vl, Math.max(0.8, Math.abs(vf))); this.hit = 0;
  }
  // haath: key dabate hi poora mod nahi, narmi se badhta hai. Chhodo ya ulta mudo to jaldi laut aata hai
  hand(dt, to, F) { const w = F.steerRate * (to * this.steer < 0 || Math.abs(to) < Math.abs(this.steer) ? 3.1 : 2.2); this.sv += (w * w * (to - this.steer) - 2 * w * this.sv) * dt; this.steer = clamp(this.steer + this.sv * dt, -1, 1); }
  // is speed par kitna mudna hai. Pakad se zyada kabhi nahi maangte, isliye bina Shift ke trolley apne aap nahi phisalti
  aim(vf, F) { const v = Math.abs(vf), slow = F.car ? clamp(v / 1.3, 0, 1) : 0.45 + 0.55 * clamp(v / 2, 0, 1), y = lerp(F.yaw, F.yawFast, Math.sqrt(clamp(v / F.top, 0, 1))) * (this.touch ? Math.max(slow, 0.95) : slow); // deewar se sati ho to khadi khadi bhi ghoom kar nikal jaati hai
    return this.steer * (vf < -0.2 ? -1 : 1) * Math.min(y, (F.grip * 0.92) / Math.max(v, 1)); }
  endDrift() { this.out = this.dr; this.dr = 0; this.outT = 0; this.nut = 0; }
  // 360: raaste (velocity) ke hisaab se muh ek poora chakkar lagata hai aur phir raaste ki taraf hi rukta hai
  spin(d) {
    const va = Math.atan2(this.vx, this.vz), b0 = wrap(this.h - va); let a = (((-b0 * d) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); if (a < 1.2) a += Math.PI * 2; const full = a > 4.6; if (full) a += TILT; this.turned = 0.001;
    this.wh = { d, b0, a, t: 0, T: 0.34 + (a / (Math.PI * 2)) * 0.72, r0: (this.r * d) / a, va, full }; this.dr = d; this.out = this.nut = this.flip = 0; this.did = 'spin';
  }
  whirl(dt, inp, v0) {
    const w = this.wh; w.t = Math.min(w.T, w.t + dt); const p = w.t / w.T, m = w.r0 * w.T, s = p * p * (3 - 2 * p) + m * p * (1 - p) * (1 - p), ds = (6 * p * (1 - p) + m * (1 - p) * (1 - 3 * p)) / w.T; // shuru ki ghoomne ki raftaar se bina jhatke judta hai
    this.dw = inp.steer * 0.35; w.va += this.dw * dt; const sp = this.speed * Math.exp(-(inp.throttle ? 0.16 : 0.42) * dt);
    this.h = w.va + w.b0 + w.d * w.a * s; this.r = w.d * w.a * ds + this.dw; this.vx = Math.sin(w.va) * sp; this.vz = Math.cos(w.va) * sp; this.x += this.vx * dt; this.z += this.vz * dt; this.slip = wrap(w.va - this.h); this.hit = 0;
    this.scrub += (1 - this.scrub) * (1 - Math.exp(-14 * dt)); this.ax += (0 - this.ax) * (1 - Math.exp(-6 * dt)); this.bt = 0; void v0;
    if (p >= 1) { this.wh = null; this.whT = 0.25; this.out = 0; this.r = this.dw; this.did = w.full ? 'full' : 'half'; if (w.full) { this.dr = w.d; this.lean = 0.001; this.bt = TILT; this.vin = sp; } else this.dr = 0; }
  }
  // Drift aur uske baad seedha hona, dono ek hi hisaab se. Raaste aur muh ke beech ka angle (beta) ek narm spring par hai:
  // shuru, khatam ya ulta mod, kahin bhi raftaar uchhalti nahi. Steering angle badalti hai, throttle use zinda rakhta hai,
  // aur ulta mod kar pakde raho to drift doosri taraf jhool jaata hai (switchback).
  slide(dt, inp, F, v0) {
    const on = !!this.dr, d = this.dr || this.out, gas = inp.throttle ? 1 : 0, inn = this.steer * d; let sp = this.speed, va = Math.atan2(this.vx, this.vz); const beta = wrap(this.h - va) * d;
    let B, W, share, w; // chahiye wala angle, mudne ki raftaar, aur angle badalne mein muh ka hissa (baaki raaste ka)
    if (on) { B = (0.58 + 0.38 * inn) * F.angle * (0.8 + 0.2 * gas); W = d * (inn > 0 ? lerp(1.2, 2.15, inn) : lerp(1.2, 0.3, -inn)) * F.turn * clamp(8 / Math.max(sp, 1), 0.92, 1.6); share = 1; w = 11;
      if (this.lean) { B = TILT * (0.85 + 0.15 * clamp(inn, 0, 1)); W = d * lerp(0.25, 1, clamp(inn, 0, 1)) * F.turn; }
      if (this.nut) { const k = clamp(inn, 0, 1); if (inn < 0.35 && sp > 2) this.nut = 0; B = lerp(B, 1.08, k); W = lerp(W, d * 3.35, k); } }
    else { W = this.aim(sp, F); B = clamp(W * d * 0.09, -0.16, 0.16); share = 0.35; w = 11; }
    this.bt += clamp((B - this.bt) * 14, -5, 5) * dt; let m = (1 - share) * this.r + share * this.dw; m += (W - m) * (1 - Math.exp(-7.5 * dt));
    let bd = (this.r - this.dw) * d; bd = clamp(bd + (w * w * (this.bt - beta) - 2 * w * bd) * dt, -7, 7); this.r = m + share * d * bd; this.dw = m - (1 - share) * d * bd;
    // poora mod = tang chakkar aur thodi kam speed, halka mod = lamba tez drift
    if (F.soft && sp > F.top) sp -= (sp - F.top) * 0.5 * dt;
    if (on) { const base = F.slideTop ?? F.top, top = base + (F.far ? Math.max(0, Math.min(this.vin || 0, F.slideTop ? base * 1.25 : 1e9) - base) * 0.85 : 0), goal = this.nut ? 2.7 : gas * top * (this.lean ? 0.95 : inn > 0 ? lerp(0.92, 0.6, inn) : 0.92); sp += (goal - sp) * (this.nut ? 2.4 : gas ? 1.25 : 0.55) * dt; }
    else if (gas) { const t = clamp(sp / F.top, 0, 1); sp += F.accel * (1 - t * t * 0.92) * clamp(1 - Math.abs(beta) * 1.6, 0, 1) * dt; } else sp *= Math.exp(-F.roll * dt);
    if (inp.stop || inp.brake) sp = Math.max(0, sp - F.brake * (inp.stop ? 1.2 : on ? 0.7 : 0.9) * dt);
    this.h += this.r * dt; va += this.dw * dt; this.vx = Math.sin(va) * sp; this.vz = Math.cos(va) * sp; this.x += this.vx * dt; this.z += this.vz * dt; this.slip = wrap(va - this.h); this.hit = 0;
    this.scrub += (clamp(Math.abs(this.slip) * 2 - (on ? 0 : 0.25), 0, 1) - this.scrub) * (1 - Math.exp(-14 * dt)); this.ax += ((sp * Math.cos(this.slip) - v0) / dt - this.ax) * (1 - Math.exp(-10 * dt));
    if (on) { this.flip = inn < -0.55 && inp.steer * d < 0 ? this.flip + dt : 0; if (this.flip > 0.13 && sp > 2.4) { this.dr = -d; this.bt = -this.bt; this.flip = 0; } }
    else if ((this.outT += dt) > 0.8 || sp < 1 || (Math.abs(beta - B) < 0.03 && Math.abs(bd) < 0.25)) this.out = 0;
  }
  // point par impulse: takkar se trolley ghoomti bhi hai
  impulse(px, pz, nx, nz, e, mu = 0.12) {
    const rx = px - this.x, rz = pz - this.z, vx = this.vx + this.r * rz, vz = this.vz - this.r * rx, vn = vx * nx + vz * nz; if (vn >= 0) return 0;
    const rn = rz * nx - rx * nz, j = (-(1 + e) * vn) / (1 + (rn * rn) / K2), tx = -nz, tz = nx, vt = vx * tx + vz * tz, rt = rz * tx - rx * tz, jt = clamp(-vt / (1 + (rt * rt) / K2), -mu * j, mu * j);
    this.vx += nx * j + tx * jt; this.vz += nz * j + tz * jt; this.r = clamp(this.r + (rn * j + rt * jt) / K2 * 0.6, -6, 6); return -vn;
  }
  // tirchhi takkar mein muh deewar ke saath seedha hota hai, warna trolley baar baar usi mein ghusti rehti hai
  graze(nx, nz) { const s = Math.sin(this.h), c = Math.cos(this.h), into = -(s * nx + c * nz); if (into < 0.02 || into > 0.9) return; this.r += (Math.sign(s * nz - c * nx || 1) * -into * 9 - this.r) * 0.2 * clamp(this.speed / 3, 0, 1); }
  ends() { const l = this.len, s = Math.sin(this.h) * l, c = Math.cos(this.h) * l; return [[this.x + s, this.z + c], [this.x - s, this.z - c]]; }
}

export function walls(b, cols) {
  let best = 0; const RAD = b.rad;
  for (const c of cols) {
    if (Math.abs(b.x - c.x) > c.br + 1 || Math.abs(b.z - c.z) > c.br + 1) continue;
    for (const [px, pz] of b.ends()) {
      let nx, nz, d;
      if (c.r) { nx = px - c.x; nz = pz - c.z; const l = Math.hypot(nx, nz) || 1; d = c.r + RAD - l; nx /= l; nz /= l; }
      else {
        const dx = px - c.x, dz = pz - c.z, qx = clamp(dx, -c.hx, c.hx), qz = clamp(dz, -c.hz, c.hz); nx = dx - qx; nz = dz - qz; const l = Math.hypot(nx, nz);
        if (l > 1e-5) { d = RAD - l; nx /= l; nz /= l; } else if (c.hx - Math.abs(dx) < c.hz - Math.abs(dz)) { nx = Math.sign(dx) || 1; nz = 0; d = c.hx - Math.abs(dx) + RAD; } else { nx = 0; nz = Math.sign(dz) || 1; d = c.hz - Math.abs(dz) + RAD; }
      }
      if (d <= 0) continue; b.touch = 0.2; b.x += nx * d; b.z += nz * d; { const cx = px - nx * RAD, cz = pz - nz * RAD, k = b.impulse(cx, cz, nx, nz, 0.22); if (k > 0) b.graze(nx, nz); if (k > best) { best = k; b.at = { x: cx, z: cz, nx, nz }; } }
    }
  }
  if (best > 2.2) { b.dr = b.out = b.nut = 0; b.wh = null; } // zor ki takkar: drift wahin khatam
   b.hit = Math.max(b.hit, best); return best;
}
// sabse paas ki deewar ya shelf kitni door hai
export function gap(b, cols) {
  let m = 9; for (const c of cols) { if (Math.abs(b.x - c.x) > c.br + 1.6 || Math.abs(b.z - c.z) > c.br + 1.6) continue; for (const [x, z] of b.ends()) m = Math.min(m, (c.r ? Math.hypot(x - c.x, z - c.z) - c.r : Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz))) - b.rad); }
  return m;
}
export function pair(a, b, ia = 0.45) {
  if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.z - b.z) > 1.5) return 0; let best = 0;
  for (const [ax, az] of a.ends()) for (const [bx, bz] of b.ends()) {
    let nx = bx - ax, nz = bz - az; const l = Math.hypot(nx, nz) || 1, d = a.rad + b.rad - l; if (d <= 0) continue; nx /= l; nz /= l; a.x -= nx * d / 2; a.z -= nz * d / 2; b.x += nx * d / 2; b.z += nz * d / 2;
    const px = (ax + bx) / 2, pz = (az + bz) / 2, vn = (b.vx + b.r * (pz - b.z) - a.vx - a.r * (pz - a.z)) * nx + (b.vz - b.r * (px - b.x) - a.vz + a.r * (px - a.x)) * nz; if (vn >= 0) continue;
    const ra = (pz - a.z) * nx - (px - a.x) * nz, rb = (pz - b.z) * nx - (px - b.x) * nz, ib = 1, j = (-1.35 * vn) / (ia * (1 + ra * ra / K2) + ib * (1 + rb * rb / K2)); // chalti trolley bhaari hai
    a.vx -= nx * j * ia; a.vz -= nz * j * ia; a.r -= ra * j * ia / K2 * 0.5; b.vx += nx * j * ib; b.vz += nz * j * ib; b.r += rb * j * ib / K2 * 0.7; best = Math.max(best, -vn);
  }
  return best;
}
