// Drift corners: sadak ke chaaron mod. Jitni door tak, jitne angle par phislo, utne ank. Har mod par teen star tak, aur sabse achha yaad rehta hai.
import { along, ring } from './plan.js';
const R = ring(0), LEN = R.len, LEAD = 6; // mod se itne meter pehle aur baad tak ginti
const SPAN = []; { let a = 0; R.L.forEach((l, i) => { if (i & 1) SPAN.push([a - LEAD, a + l + LEAD]); a += l; }); }
const STARS = { car: [150, 300, 480], trolley: [120, 240, 390] }, COLOUR = ['rgba(255,255,255,.5)', '#ffe49a', '#ffc400', '#35c979'];
const rate = (v, ride) => STARS[ride].filter((k) => v >= k).length;
const inside = (s) => SPAN.findIndex(([a, b]) => (s > a && s < b) || (s - LEN > a && s - LEN < b));
export class Corners {
  // say(text): khabar, drawn(): naksha dobara banao
  constructor(store, say, drawn) { this.store = store; this.say = say; this.drawn = drawn; this.best = {}; this.i = -1; this.pts = 0; }
  of(ride) { return (this.best[ride] ||= [0, 1, 2, 3].map((i) => Math.max(0, +this.store.get('corner.' + ride, '').split(',')[i] || 0))); }
  stars(ride) { return this.of(ride).reduce((t, v) => t + rate(v, ride), 0); }
  drop() { this.i = -1; this.pts = 0; }
  step(b, dt, ride, hit) {
    const { s, off } = along(b.x, b.z), i = off > -6 && off < 7.6 ? inside(s) : -1; if (i !== this.i) { if (this.i >= 0) this.done(ride); this.i = i; this.pts = 0; this.lost = false; } if (i < 0) return;
    if (hit > 2.2 && this.pts > 60) this.lost = true; if (b.dr && Math.abs(b.slip) > 0.17) this.pts += b.speed * dt * Math.min(Math.abs(b.slip), 1.2) * 30 * Math.min(1.5, Math.max(0.5, b.speed / 8));
  }
  done(ride) {
    const v = Math.round(this.pts), B = this.of(ride), old = B[this.i], n = rate(v, ride), name = 'Corner ' + (this.i + 1); if (v < 60) return; if (this.lost) return this.say(name + ': crashed, no stars'); if (v > old) { B[this.i] = v; this.store.set('corner.' + ride, B.join(',')); if (n !== rate(old, ride)) this.drawn(); }
    this.say(`${name}  ${'\u2605'.repeat(n)}${'\u2606'.repeat(3 - n)}  ${v}${v > old ? (old ? ', new best' : '') : ', best ' + old}`);
  }
  // naksha par chaar mod, star ke rang mein
  paint(g, ride, w) { const B = this.of(ride); g.lineCap = 'round'; g.lineWidth = w; SPAN.forEach(([a, b], i) => { g.strokeStyle = COLOUR[rate(B[i], ride)]; g.beginPath(); for (let s = a + LEAD; s <= b - LEAD; s += 1) { const p = R.at(s); g.lineTo(p.x, p.z); } g.stroke(); }); g.lineCap = 'butt'; }
}
