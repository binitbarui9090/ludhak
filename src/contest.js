// Drift contest: 60 second, jitne drift points utna accha. Akele ho to medal ke liye, room mein ho to sabse zyada wala jeeta.
// Points wahi hain jo hamesha milte hain (score.js). Yahan sirf ghadi, medal aur natija hai.
export const TIME = 60;
const MEDALS = { car: [['Gold', 20000], ['Silver', 10000], ['Bronze', 3500]], trolley: [['Gold', 20000], ['Silver', 9000], ['Bronze', 2500]] };
// plaza ke gol phool-daan ke chaaron taraf khade hote hain, ghere ki disha mein munh karke
const MID = [27, 3], FAR = 8.6;
export const spot = (i, n) => { const a = Math.PI + (i / Math.max(1, n)) * Math.PI * 2; return [MID[0] + Math.sin(a) * FAR, MID[1] + Math.cos(a) * FAR, a + Math.PI / 2]; };
export class Contest {
  // on: { count(n), over(result), hint(text) }
  constructor(store, on) { this.store = store; this.hook = on; this.on = false; this.phase = ''; this.golds = 0; }
  get hold() { return this.on && this.phase === 'count'; }
  get auto() { return this.on && this.phase === 'over'; }
  get left() { return this.phase === 'go' ? Math.ceil(TIME - this.t) : this.phase === 'over' ? 0 : TIME; }
  // friends: is baar saath khelne wale. Khaali ho to medal wala khel
  begin(car, friends = []) { this.on = true; this.phase = 'count'; this.t = -3.4; this.said = 4; this.car = car; this.pts = 0; this.friends = friends.map((f) => ({ f, id: f.id, done: null })); this.room = friends.length > 0; }
  end() { this.on = false; this.phase = ''; this.friends = []; }
  told(id, pts) { const q = this.on && this.friends.find((o) => o.id === id); if (!q || q.done !== null) return; q.done = pts; if (this.phase === 'over') this.hook.over(this.result(), true); }
  gone(id) { if (!this.on || !this.room) return; this.friends = this.friends.filter((o) => o.id !== id); if (this.phase === 'over') this.hook.over(this.result(), true); }
  step(dt, score) {
    if (!this.on || this.phase === 'over') return; this.t += dt;
    if (this.phase === 'count') { score.clear(); const n = Math.max(0, Math.ceil(-this.t)); if (n < this.said && n <= 3) { this.said = n; this.hook.count(n); } if (this.t >= 0) { this.phase = 'go'; this.said = 4; } return; }
    const n = Math.ceil(TIME - this.t); if (n <= 3 && n > 0 && n < this.said) { this.said = n; this.hook.count(n, true); }
    if (this.t < TIME) return; if (score.live) score.bank(true); this.pts = score.total; this.phase = 'over'; // chalta hua drift bhi poora gina jaata hai
    const k = 'contest.' + (this.car ? 'car' : 'trolley'), old = +this.store.get(k, 0) || 0; this.record = this.pts > old && this.pts > 0; this.best = Math.max(old, this.pts); if (this.record) this.store.set(k, this.pts); if (this.pts >= this.medals[0][1]) this.golds++; this.hook.over(this.result(), false);
  }
  get medals() { return MEDALS[this.car ? 'car' : 'trolley']; }
  // akele mein agla medal jo abhi baaki hai
  next(total) { return this.room ? null : [...this.medals].reverse().find(([, v]) => total < v) || null; }
  // natije ki line: sabse upar sabse zyada points. Akele mein medal ki hadd bhi isi list mein dikhti hai
  result() {
    const me = { me: true, pts: this.pts }; if (this.room) { const rows = [me, ...this.friends.map((q) => ({ name: q.f.name || 'Friend', pts: q.done ?? q.f.pts, going: q.done === null }))].sort((a, b) => b.pts - a.pts); const place = rows.indexOf(me); return { rows, title: rows.length < 2 ? 'Time is up' : rows.some((r) => r.going) ? 'Time is up' : ['You won', 'Second place', 'Third place', 'Fourth place', 'Fifth place', 'Sixth place'][place], won: !place }; }
    const got = this.medals.find(([, v]) => this.pts >= v); return { rows: [...this.medals.map(([name, pts]) => ({ name, pts, medal: name.toLowerCase() })), me].sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1)), title: got ? got[0] + ' medal' : 'No medal this time', won: !!got };
  }
}
