// Tumhari kamaai: coins, level, mission ke star, roz ke teen kaam, aur garage mein kya khareeda. Sab isi browser mein yaad rehta hai.
import { ALL, CHAPTERS } from './jobs.js';
import { SHOP as WARES } from './flair.js';
import { rand } from './kit.js';
const DAILY = [
  ['knock', [150, 250, 400], (n) => `Knock over ${n} things`], ['drift', [6000, 10000, 16000], (n) => `Score ${n.toLocaleString('en')} drift points`], ['perfect', [3, 5, 8], (n) => `Land ${n} perfect drifts`], ['dist', [4, 6, 8], (n) => `Drive ${n} km`], ['pay', [8, 14, 20], (n) => `Pay for ${n} things at a checkout`],
  ['race', [1, 2, 2], (n) => (n > 1 ? `Finish ${n} races or contests` : 'Finish a race or a drift contest')], ['jobs', [2, 3, 4], (n) => `Finish ${n} missions`], ['speed', [160, 190, 220], (n) => `Reach ${n} km/h`], ['spin', [3, 5, 8], (n) => `Spin ${n} donuts or 360s`], ['shift', [6, 9, 12], (n) => `Do ${n} jobs in one Rush shift`],
], PAY = [50, 70, 100], BONUS = 100, RANKS = [[1, 'Trainee'], [3, 'Shelf stacker'], [5, 'Night shift'], [8, 'Delivery driver'], [11, 'Drift regular'], [15, 'Shift boss'], [20, 'Legend']];
const today = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, need = (l) => 25 * (l - 1) * (l + 2), json = (t, d) => { try { return JSON.parse(t) ?? d; } catch { return d; } }, whole = (v) => Math.max(0, Math.floor(+v || 0));
export class Profile {
  // on: { day(text, coins), level(n, rank) }
  constructor(store, on, before = 0) {
    this.store = store; this.on = on; const old = store.get('coins', null); this.coins = old === null ? before * 50 : whole(old); this.xp = old === null ? this.coins : whole(store.get('xp', 0)); this.star = {}; for (const [k, v] of Object.entries(json(store.get('stars', '{}'), {}))) if (ALL.some((m) => m.id === k)) this.star[k] = Math.min(3, whole(v));
    this.own = new Set(store.get('own', '').split(',').filter(Boolean)); const l = store.get('look', '').split(',').map(whole); this.look = WARES.map((s, i) => (this.has(i, l[i] || 0) ? l[i] || 0 : 0)); this.best = whole(store.get('shift', 0)); this.run = json(store.get('streak', 'null'), null) || { n: 0, d: '' }; this.day = json(store.get('day', 'null'), null); this.last = {}; this.t = this.w = 0; if (old === null && this.coins) this.save(); this.roll();
  }
  save() { this.store.set('coins', this.coins); this.store.set('xp', this.xp); }
  get level() { let l = 1; while (this.xp >= need(l + 1)) l++; return l; }
  get part() { const l = this.level; return (this.xp - need(l)) / (need(l + 1) - need(l)); }
  get rank() { const l = this.level; return RANKS.filter(([n]) => l >= n).pop()[1]; }
  earn(n) { if (!n) return; const l = this.level; this.coins += n; this.xp += n; this.save(); if (this.level > l) this.on.level(this.level, this.rank); }
  // missions
  get stars() { return ALL.reduce((n, m) => n + (this.star[m.id] || 0), 0); }
  open(i) { return this.stars >= CHAPTERS[i][1]; }
  // naye star ke 30, dobara khelne ke 10
  finish(id, stars) { const was = this.star[id] || 0, coins = Math.max(0, stars - was) * 30 + (stars ? 10 : 0); if (stars > was) { this.star[id] = stars; this.store.set('stars', JSON.stringify(this.star)); } this.count('jobs', 1); this.earn(coins); return { coins, was }; }
  shift(n) { const rec = n > this.best; if (rec) this.store.set('shift', (this.best = n)); this.peak('shift', n); const coins = n * 8 + (rec && n > 4 ? 25 : 0); this.earn(coins); return { coins, rec }; }
  // agla mission jo khula ho aur jismein abhi star baaki hon
  after(id) { const i = ALL.findIndex((m) => m.id === id), rest = [...ALL.slice(i + 1), ...ALL.slice(0, i)].filter((m) => this.open(CHAPTERS.findIndex(([, , l]) => l.includes(m)))); return rest.find((m) => !this.star[m.id]) || rest.find((m) => this.star[m.id] < 3) || rest[0]; }
  spend(n) { if (this.coins < n) return false; this.coins -= n; this.save(); return true; }
  // garage
  has(slot, i) { const q = WARES[slot]?.items[i]; return !!q && (!q.cost || this.own.has(`${WARES[slot].id}.${q.id}`)); }
  buy(slot, i) { const q = WARES[slot].items[i]; if (this.has(slot, i)) return true; if (this.coins < q.cost) return false; this.coins -= q.cost; this.own.add(`${WARES[slot].id}.${q.id}`); this.store.set('own', [...this.own].join(',')); this.save(); return true; }
  wear(slot, i) { this.look[slot] = i; this.store.set('look', this.look.join(',')); }
  // roz ke kaam: tareekh se chune jaate hain, isliye sabko usi din wahi teen milte hain
  roll() {
    const d = today(); if (this.day?.d === d && Array.isArray(this.day.v) && this.day.v.length === 3) return false; let h = 0; for (const c of d) h = (h * 31 + c.charCodeAt(0)) | 0; const R = rand(h), ids = DAILY.map((_, i) => i), k = []; for (let i = 0; i < 3; i++) { const j = ids.splice((R() * ids.length) | 0, 1)[0]; k.push(j); } this.day = { d, k, v: [0, 0, 0], done: [false, false, false] }; if (this.run.d !== today(-1) && this.run.d !== d) this.run = { n: 0, d: this.run.d }; this.keep(); return true;
  }
  keep() { this.store.set('day', JSON.stringify(this.day)); }
  get tasks() { return this.day.k.map((j, i) => { const n = DAILY[j][1][i], v = Math.min(n, this.day.v[i]); return { id: DAILY[j][0], text: DAILY[j][2](n), n, v, done: this.day.done[i], coins: PAY[i] }; }); }
  count(id, n) { this.put(id, (v) => v + n); } peak(id, n) { this.put(id, (v) => Math.max(v, n)); }
  put(id, f) { this.day.k.forEach((j, i) => { if (DAILY[j][0] !== id || this.day.done[i]) return; const was = this.day.v[i], v = (this.day.v[i] = f(was)); if (v !== was) this.dirty = true; if (v < DAILY[j][1][i]) return; this.day.done[i] = true; const all = this.day.done.every(Boolean), coins = PAY[i] + (all ? BONUS : 0); if (all) { this.run = { n: this.run.n + 1, d: this.day.d }; this.store.set('streak', JSON.stringify(this.run)); } this.keep(); this.on.day(DAILY[j][2](DAILY[j][1][i]), coins, all); this.earn(coins); }); }
  // f: abhi ke ank (kuch reset hote rehte hain, isliye sirf badhna ginte hain)
  tick(dt, f) {
    this.t += dt; if (this.t < 0.25) return; const L = this.last; for (const k of ['knock', 'drift', 'perfect', 'spin', 'pay']) { const v = f[k], d = v - (L[k] ?? v); L[k] = v; if (d > 0) this.count(k, d); } this.count('dist', (f.speed * this.t * 11) / 3600); this.peak('speed', Math.floor(f.speed * 11)); this.w += this.t; this.t = 0; if (this.w > 3) { this.w = 0; this.roll(); if (this.dirty) { this.dirty = false; this.keep(); } }
  }
}
