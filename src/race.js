// Race: bahar ki sadak par teen lap, teen computer rivals. Rivals bhi wahi physics chalate hain jo tum: sirf haath computer ka hai.
// Bahut aage nikal jaayein to thoda dheeme, peeche reh jaayein to thoda tez, taaki race aakhir tak zinda rahe.
import { along, fence, ring } from './plan.js';
import { Body, pair, walls } from './physics.js';
import { LINE } from './lap.js';
const R = ring(0), LEN = R.len, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (d) => ((((d + LEN / 2) % LEN) + LEN) % LEN) - LEN / 2, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const LAPS = 3, REST = { throttle: 0, brake: 0, steer: 0, slide: false, stop: 1 };
const CAST = [{ name: 'Mirchi', colour: '#e0401f', skill: 1, lane: -0.5 }, { name: 'Nimbu', colour: '#f2b50f', rim: 3, kind: 1, skill: 0.975, lane: 1.1 }, { name: 'Jamun', colour: '#6b3fa0', rim: 1, skill: 0.95, lane: -1.7 }];
export const runner = (b, o = {}) => ({ b, acc: 0, last: 0, lost: 0, back: 0, done: 0, off: 0, lane: 0, skill: 1, inp: { ...REST }, F: {}, ...o });
// har race mein grid ka kram aur kaun tez hai, dono badalte hain
const mix = (a) => { a = [...a]; for (let i = a.length; i > 1;) { const j = (Math.random() * i--) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export class Race {
  // on: { add(rival), drop(rival), count(n), finish(rows), hint(text), crash(b, w) }
  constructor(on) { this.hook = on; this.on = false; this.cars = []; this.phase = ''; this.wins = this.beat = 0; }
  get hold() { return this.on && this.phase === 'count'; }
  get auto() { return this.on && this.phase === 'over'; }
  // line: room mein race ho to khade hone ka kram, [dost ya null (main)]. Dost apni gaadi khud chalate hain, yahan sirf unki jagah ginte hain
  begin(me, car, line) {
    if (this.on) this.end(); this.on = true; this.phase = 'count'; this.t = -3.4; this.said = 4; this.me = runner(me); this.cars = []; this.room = !!line;
    if (line) this.all = line.map((f) => (f ? runner(f.b, { friend: f, id: f.id }) : this.me));
    else { const form = mix(CAST.map((c) => c.skill)); this.cars = mix(CAST).map((c, i) => runner(new Body(), { ...c, id: 'rival' + i, car, skill: form[i] + (Math.random() - 0.5) * 0.02 - (car ? 0.05 : 0.03) + Math.min(0.05, this.beat * 0.0125), // har jeet ke baad rivals thode tez
      lane: c.lane + (Math.random() - 0.5) * 0.9, wave: Math.random() * 9 })); for (const c of this.cars) { c.b.fit(car); this.hook.add(c); } this.all = [...this.cars, this.me]; }
    const gap = car && !line ? 1.25 : 1.9; this.all.forEach((q, i) => { q.last = LINE - 1 - i * gap; q.acc = q.last - LINE; q.off = i % 2 ? 1.1 : -1.1; if (!q.friend) this.put(q); });
  }
  // dost ne apna samay bheja, ya room chhod gaya
  told(id, t) { const q = this.on && this.all.find((c) => c.id === id && c.friend); if (q && !q.done && t > 10 && t < 3600) { q.done = t; if (this.phase === 'over') this.hook.finish(this.rows(), this.place, true); } }
  gone(id) { if (!this.on || !this.room) return; this.all = this.all.filter((q) => q.id !== id || !q.friend); if (this.phase === 'over') this.hook.finish(this.rows(), this.place, true); }
  end() { if (!this.on) return; this.on = false; this.phase = ''; for (const c of this.cars) this.hook.drop(c); this.cars = []; }
  put(q) { const p = R.at(q.last); q.b.set(p.x + p.nx * q.off, p.z + p.nz * q.off, Math.atan2(p.dx, p.dz)); q.lost = q.back = q.stuck = 0; }
  // raaste se bhatke ya phanse: aakhri sahi jagah par wapas, jo khaali ho
  rescue(q) { for (const o of [0, 1.6, -1.6, 3, -3]) { q.off = o; const p = R.at(q.last), x = p.x + p.nx * o, z = p.z + p.nz * o; if (this.all.every((c) => c === q || Math.hypot(c.b.x - x, c.b.z - z) > 1.3)) break; } this.put(q); }
  drive(q, F) {
    const { b } = q, v = b.speed, s = q.last, near = this.me === q ? 0 : q.acc - this.me.acc, k = this.phase === 'over' ? 0.9 : clamp(1 - near * (near > 0 ? 0.0075 : 0.0055), 0.85, 1.07) * q.skill, bend = R.at(s + 1.5 + v * 0.55).bend || R.at(s + 0.5).bend;
    Object.assign(q.F, F, { top: F.top * k, accel: F.accel * Math.min(1, k) }); if (F.far) q.F.far = F.far * k * k; let want = bend ? -1.5 + q.lane * 0.45 : q.lane + Math.sin(this.t * 0.35 + (q.wave || 0)) * 0.5; const here = along(b.x, b.z).off, beside = F.car ? [0.75, 0.55] : [1.3, 0.95];
    for (const o of this.all) { if (o === q) continue; const d = wrap(o.last - s), oo = along(o.b.x, o.b.z).off; if (d > 0 && d < 1.2 + v * 0.25 && Math.abs(oo - here) < 0.75 && o.b.speed < v + 0.6) want = oo + (oo > 0 ? -1.15 : 1.15); if (o !== this.me && Math.abs(d) < beside[0] && Math.abs(oo - here) < beside[1]) want = here + (here === oo ? (q.lane > o.lane ? 1 : -1) : Math.sign(here - oo)) * beside[1]; }
    q.off += clamp(clamp(want, -3, 3) - q.off, -0.02, 0.02); const p = R.at(s + 1.5 + v * (F.car ? 0.3 : 0.36)), e = turn(Math.atan2(p.x + p.nx * q.off - b.x, p.z + p.nz * q.off - b.z) - b.h), cap = bend && F.car ? (F.wet ? 12.2 : 13.4) * k : 99, i = q.inp;
    i.steer = clamp(e * 3.2, -1, 1); i.throttle = v < cap ? (Math.abs(e) > 0.9 ? 0.4 : 1) : 0; i.stop = v > cap + 1.2 ? 1 : 0; i.brake = 0; return i;
  }
  follow(q, dt) { const { s, off } = along(q.b.x, q.b.z), d = wrap(s - q.last); if (off > -6.5 && off < 8 && Math.abs(d) < (q.friend ? 40 : 4)) { q.acc += d; q.last = s; q.lost = 0; q.back = d < -0.002 ? q.back + dt : 0; } else q.lost += dt; if (!q.friend && !q.done && q.acc >= LAPS * LEN) q.done = this.t; }
  // main ke har kadam ke baad. Takkar ki raftaar lautata hai
  // on(b): us gaadi ke neeche ki zameen ke hisaab se handling (ghaas, geeli sadak, dukaan)
  step(dt, on, cols) {
    if (!this.on) return 0; this.t += dt; if (this.phase === 'count') { const n = Math.max(0, Math.ceil(-this.t)); if (n < this.said && n <= 3) { this.said = n; this.hook.count(n); } if (this.t >= 0) this.phase = 'go'; } let h = 0;
    for (const q of this.cars) { const { b } = q, F = on(b), i = this.hold ? REST : this.drive(q, F), n = Math.min(6, Math.ceil((b.speed * dt) / 0.1) || 1), from = { x: b.x, z: b.z, h: b.h, slip: b.slip }; for (let j = 0; j < n; j++) { b.step(dt / n, i, this.hold ? F : q.F); const w = Math.max(walls(b, cols), fence(b)); if (w > 1.1 && b.at) this.hook.crash(b, w); } Object.assign(b.prev, from); const p = pair(this.me.b, b, 0.85); if (p > 0.05) h = Math.max(h, p); }
    for (let a = 0; a < this.cars.length; a++) for (let c = a + 1; c < this.cars.length; c++) pair(this.cars[a].b, this.cars[c].b, 0.9); if (this.hold) return h;
    for (const q of this.all) { this.follow(q, dt); if (!q.friend && (q !== this.me || this.auto)) { q.stuck = q.b.speed < 0.6 ? (q.stuck || 0) + dt : 0; if (q.stuck > 2 || q.lost > 1.5) this.rescue(q); } }
    const m = this.me; if (this.phase === 'go') { if (m.lost > 2.6) { this.rescue(m); this.hook.hint('Back on the road'); this.hook.moved(); } else if (m.back > 1.4) { m.back = -2; this.hook.hint('Wrong way, turn around'); } if (m.done) { this.phase = 'over'; if (this.place === 1 && this.all.length > 1) { this.wins++; if (!this.room) this.beat++; } this.hook.finish(this.rows(), this.place); } } return h;
  }
  order() { return [...this.all].sort((a, b) => (a.done && b.done ? a.done - b.done : a.done ? -1 : b.done ? 1 : b.acc - a.acc)); }
  get place() { return this.order().indexOf(this.me) + 1; }
  get lap() { return clamp(Math.floor(this.me.acc / LEN) + 1, 1, LAPS); }
  // jo abhi nahi pahunche, unka samay unki ab tak ki chaal se
  rows() { return this.order().map((q) => ({ me: q === this.me, name: q.friend ? q.friend.name || 'Friend' : q.name, going: !!q.friend && !q.done, colour: q.colour, t: q.done || this.t + (LAPS * LEN - q.acc) / Math.max(2, q.acc / Math.max(1, this.t)) })); }
}
