// Gearbox: raftaar se gear aur rpm nikalta hai, aur batata hai ki silencer kab phatega.
// Gaadi ki chaal ko nahi chhedta. Isse sirf awaaz, aag, dhuan aur speed wala dial chalte hain, isliye doston ki gaadi par bhi lagta hai.
export const TOPS = [0, 4.6, 8, 12, 17, 23.5, 32]; // har gear ki aakhri raftaar (m/s). Chhathe ke baad rpm bas dheere chadhta hai
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random;
export class Gears {
  constructor() { this.clear(); }
  clear() { this.g = 1; this.rpm = 0.14; this.cut = 0; this.boost = 0; this.wait = 0; this.queue = []; this.pops = []; this.blow = 0; this.shifted = 0; this.was = { gas: 0, stop: 0 }; this.lim = this.revved = this.grow = 0; this.back = false; this.crackle = 0; this.held = 0; }
  // s: kitna zor (0..1), after: kitni der baad
  pop(s, after = 0) { if (this.queue.length < 14) this.queue.push({ s, t: after }); }
  volley(n, s, over) { for (let i = 0; i < n; i++) this.pop(s * (0.55 + rnd() * 0.45), 0.02 + rnd() * over); }
  // gas na bataya ho (dost ki gaadi) to raftaar badhne se andaaza lagta hai
  update(dt, b, gas = +(b.ax > 0.6 || !!b.dr), stop = b.stop || 0) {
    this.pops.length = 0; this.blow = 0; this.shifted = 0; this.wait = Math.max(0, this.wait - dt); this.cut = Math.max(0, this.cut - dt);
    const vf = b.vx * Math.sin(b.h) + b.vz * Math.cos(b.h), still = b.speed < 0.6 && gas && stop; this.back = vf < -0.25 && !b.dr && !b.nut && !b.wh;
    const ws = b.nut ? 4.5 : (b.dr ? b.speed * 1.12 : Math.abs(vf)), g = this.g; let want;
    if (still) want = 0.93; // brake + gas khade khade: launch control
    else { const r = ws / TOPS[g]; want = 0.14 + 0.82 * (g === 6 && r > 1 ? 1 + Math.log(r) * 0.18 : r); if (gas && ws < 1.2 && g === 1) want = Math.max(want, 0.4); if (this.back) want = 0.16 + clamp(-vf / 9, 0, 1) * 0.6; }
    if (!still && !this.wait && !this.back && !b.nut) {
      if (g < 6 && ws > TOPS[g] * 0.985) this.shift(g + 1, gas); else if (g > 1 && ws < TOPS[g - 1] * 0.74) this.shift(g - 1, gas);
    }
    // limiter: rpm hadd par atak kar kaanpta hai, aur bina jala petrol silencer mein phat-ta hai
    // W + Space jitni der daba rahe, dhamake utne bade aur utne zyada (grow: 0..1, lagbhag 9 second mein poora). Chhodte hi aakhri bada dhamaka
    this.held = still ? this.held + dt : 0; const grow = (this.grow = Math.min(1, this.held / 9));
    if ((still || b.nut) && this.rpm > 0.88 && gas) { this.lim += dt; if (this.lim > 0.085) { this.lim = 0; this.cut = 0.045; if (rnd() < (still ? 0.42 + grow * 0.45 : 0.62)) this.pop(still ? 0.28 + rnd() * 0.3 + grow * (0.55 + rnd() * 0.55) : 0.35 + rnd() * 0.5); if (still && rnd() < grow * 0.13) this.volley(3, 1 + grow * 0.6, 0.14); } } else this.lim = 0;
    if (this.revved > 0.12 && !still && gas && !stop) { this.pop(0.8 + this.revved * 0.8); this.volley(2 + ((this.revved * 5) | 0), 0.7 + this.revved * 0.7, 0.4); } this.revved = still ? grow : 0;
    if (this.cut) want *= 0.82; this.rpm += (clamp(want, 0.13, 1.08) - this.rpm) * (1 - Math.exp(-(this.cut ? 16 : gas ? 13 : 7) * dt));
    this.boost += ((gas && !this.cut ? clamp((this.rpm - 0.3) * 1.7, 0, 1) : 0) - this.boost) * (1 - Math.exp(-(gas ? 2.6 : 11) * dt));
    // achanak gas chhodna ya Space dabana
    if (this.was.gas && !gas) { if (this.boost > 0.35) this.blow = this.boost; if (this.rpm > 0.5) this.volley(1 + (rnd() * 4 | 0), 0.35 + this.rpm * 0.4, 0.5); }
    if (!this.was.stop && stop && b.speed > 2.5) { if (this.boost > 0.25) this.blow = Math.max(this.blow, this.boost); this.pop(1); this.volley(2 + (rnd() * 3 | 0), 0.8, 0.42); }
    // drift mein rpm oonchi rehti hai: beech beech mein chatakta hai
    if (b.dr && gas && !b.nut && (this.crackle -= dt) < 0) { this.crackle = 0.22 + rnd() * 0.75; if (this.rpm > 0.42) this.volley(1 + (rnd() * 2.4 | 0), 0.65, 0.12); }
    this.was.gas = gas; this.was.stop = stop;
    for (let i = this.queue.length; i--;) if ((this.queue[i].t -= dt) <= 0) this.pops.push(this.queue.splice(i, 1)[0].s);
    return this.pops;
  }
  shift(g, gas) { const up = g > this.g; this.g = g; this.wait = up ? 0.34 : 0.26; this.shifted = up ? 1 : -1; if (up && gas) { this.cut = 0.13; this.blow = this.boost * 0.8; this.pop(0.75 + rnd() * 0.25, 0.03); if (rnd() < 0.6) this.pop(0.5, 0.11); } else if (!up && rnd() < 0.35) this.pop(0.5, 0.04); }
}
