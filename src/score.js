// Drift ka hisaab. Ek lagataar slide = ek "link", links milkar chain. Chain saaf khatam ho to points x multiplier, takkar ho to sirf points.
export const ZONE = [0.42, 0.88]; // sahi angle: 24 se 50 degree
const KEEP = 1.5, MAXX = 8;       // chain itne second zinda rehti hai
export class Drift {
  constructor(best = 0) { this.best = best; this.clear(); }
  clear() { this.total = 0; this.drop(); this.block = 0; this.near = 0; this.say = null; this.perfects = this.donuts = this.close = 0; }
  drop() { this.pts = 0; this.x = 1; this.wait = 0; this.link = null; }
  get live() { return this.pts > 0; }
  get left() { return this.link ? 1 : Math.max(0, this.wait / KEEP); }
  tell(text, big = false) { this.say = { text, big }; }
  bank(clean) { const v = Math.round(this.pts * (clean ? this.x : 1)), rec = v > this.best && v >= 300; this.total += v; if (rec) this.best = v; this.drop(); return { v, rec }; }
  // gap: sabse paas ki deewar ya shelf kitni door hai; hit: is frame ki takkar
  // fell: is waqt tak kitni cheezein giri. Drift mein giraya saamaan bhi points deta hai.
  update(b, dt, gap, hit, fell = 0) {
    this.say = null; this.block = Math.max(0, this.block - dt); this.near = Math.max(0, this.near - dt); const a = Math.abs(b.slip), on = !this.block && b.dr && a > 0.17 && b.speed > 2, n = Math.max(0, fell - (this.fell || 0)); this.fell = fell;
    if (hit > 2.2) { this.block = 0.35; if (this.pts) { const { v } = this.bank(false); this.tell(v >= 100 ? `Crash! ${v.toLocaleString('en')} saved` : 'Crash!'); } return; }
    if (b.did === 'full') { this.pts += 500; this.wait = KEEP; this.x = Math.min(MAXX, this.x + 1); this.tell('Full 360 +500', true); } else if (b.did === 'half') { this.pts += 300; this.wait = KEEP; this.x = Math.min(MAXX, this.x + 1); this.tell('J-turn +300', true); }
    if (on) {
      const k = (this.link ||= { t: 0, good: 0, dr: b.dr, turn: 0 }); if (k.dr !== b.dr) { this.finish(); this.link = { t: 0, good: 0, dr: b.dr, turn: 0 }; this.x = Math.min(MAXX, this.x + 1); if (!this.say) this.tell('Switchback'); }
      const q = this.link, good = (this.good = a > ZONE[0] && a < ZONE[1]); q.t += dt; if (good) q.good += dt; this.pts += b.speed * Math.min(a, 1.2) * (good ? 34 : 17) * dt; this.wait = KEEP; if (n) this.pts += Math.min(20, n) * 6;
      q.turn += Math.abs(b.dw || 0) * dt; if (q.turn > Math.PI * 2) { q.turn -= Math.PI * 2; this.pts += 300; this.donuts++; this.tell('Donut +300', true); }
      if (gap < 0.3 && b.speed > 3.5 && !this.near) { this.near = 1.1; this.pts += 120; this.close++; this.tell('Close one +120'); }
    } else {
      this.good = false; if (this.link) { this.finish(); this.link = null; this.wait = KEEP; }
      if (this.pts) { this.wait -= dt; if (this.wait <= 0) { const { v, rec } = this.bank(true); if (v >= 100) this.tell(rec ? `New best ${v.toLocaleString('en')}` : `+${v.toLocaleString('en')}`, rec); } }
    }
  }
  finish() { const q = this.link; if (q.t < 0.45) return; const k = q.good / q.t; this.x = Math.min(MAXX, this.x + (q.t > 1 ? 1 : 0)); if (q.t > 1.1 && k > 0.72) { this.pts += 250; this.perfects++; this.tell('Perfect drift +250', true); } else if (q.t > 0.8) this.tell(k > 0.5 ? 'Great drift' : 'Nice drift'); }
}
