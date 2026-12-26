// Bhaagti gaadi: race wala hi driver, par yeh ruk kar line nahi banati, bas bhaagti hai. Peeche se thoko to ek pal tez ho jaati hai.
import { Body, pair, walls } from './physics.js';
import { fence } from './plan.js';
import { LINE } from './lap.js';
import { Race, runner } from './race.js';
export class Chase extends Race {
  constructor(on) { super(on); this.bumps = 0; }
  begin(me, car, skill) { this.end(); this.on = true; this.phase = 'go'; this.t = 0; this.bumps = 0; this.cool = this.dash = 0; this.me = runner(me); const c = runner(new Body(), { id: 'runaway', name: 'Runaway', colour: '#f2b50f', rim: 0, car, skill, lane: 0, wave: 2 }); c.b.fit(car); this.cars = [c]; this.all = [this.me, c]; this.me.last = LINE - 2; this.me.acc = 0; c.last = LINE + 6; c.acc = 8; c.off = 0; this.hook.add(c); this.put(c); }
  back() { this.rescue(this.me); }
  // takkar ki raftaar lautata hai
  step(dt, on, cols) {
    if (!this.on) return 0; this.t += dt; this.cool -= dt; this.dash = Math.max(0, this.dash - dt); const q = this.cars[0], { b } = q; q.lane = Math.sin(this.t * 0.9) * 1.9; const F = on(b), i = this.drive(q, F); if (this.dash) { q.F.top *= 1.16; q.F.accel *= 1.6; if (q.F.far) q.F.far *= 1.3; } if (this.free) i.throttle = i.steer = 0;
    const n = Math.min(6, Math.ceil((b.speed * dt) / 0.1) || 1), from = { x: b.x, z: b.z, h: b.h, slip: b.slip }; for (let j = 0; j < n; j++) { b.step(dt / n, i, q.F); const w = Math.max(walls(b, cols), fence(b)); if (w > 1.1 && b.at) this.hook.crash(b, w); } Object.assign(b.prev, from);
    const p = pair(this.me.b, b, 0.85); if (p > 0.35 && this.cool <= 0) { this.cool = 1.3; this.dash = 1.1; this.bumps++; this.hook.bump(this.bumps, b); } this.follow(this.me, dt); this.follow(q, dt); this.me.done = q.done = 0; q.stuck = b.speed < 0.6 ? (q.stuck || 0) + dt : 0; if (q.stuck > 1.6 || q.lost > 1.5) this.rescue(q); return p;
  }
}
