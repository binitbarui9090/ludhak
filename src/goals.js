// Challenges: chhote lakshya jo khelne ki wajah dete hain. Jo ho gaya woh browser mein yaad rehta hai.
const LIST = [
  ['drift', 'Land a perfect drift', 1, (s) => s.score.perfects],
  ['knock', 'Knock over 50 things', 50, (s) => s.count],
  ['donut', 'Spin a donut', 1, (s) => s.score.donuts],
  ['full', 'Do a full 360 at speed', 1, (s) => s.fulls],
  ['catch', 'Catch 8 things in the trolley', 8, (s) => s.held],
  ['till', 'Pay for 10 things at a checkout', 10, (s) => s.paid],
  ['close', 'Drift past a wall without touching it', 1, (s) => s.score.close],
  ['chain', 'Score 2,000 in one drift chain', 2000, (s) => s.score.best],
  ['speed', 'Reach 200 km/h', 200, (s) => s.kmh],
  ['lap', 'Finish a lap outside', 1, (s) => (s.lap ? 1 : 0)],
  ['quick', 'Lap in under 30 seconds', 1, (s) => (s.lap && s.lap < 30 ? 1 : 0)],
  ['race', 'Win a race', 1, (s) => s.wins],
  ['contest', 'Win a gold medal in a drift contest', 1, (s) => s.golds],
  ['stars', 'Earn all 12 corner stars', 12, (s) => s.stars],
  ['big', 'Score 10,000 in one drift chain', 10000, (s) => s.score.best],
  ['photo', 'Save a photo', 1, (s) => s.photos],
  ['tins', 'Find all 10 hidden gold tins', 10, (s) => s.tins],
];
export class Goals {
  constructor(store, done) { this.store = store; this.tell = done; this.t = 0; this.have = new Set(store.get('goals', '').split(',').filter((id) => LIST.some((g) => g[0] === id))); this.most = {}; }
  get size() { return LIST.length; }
  // har chauthai second. Ek baar mein ek hi khabar, baaki agli baar
  update(dt, s) {
    this.t += dt; if (this.t < 0.25) return; this.t = 0; const S = s(); for (const [id, text, goal, get] of LIST) { if (this.have.has(id)) continue; const v = get(S) || 0; if (v > (this.most[id] || 0)) this.most[id] = v; if (v < goal) continue; this.have.add(id); this.store.set('goals', [...this.have].join(',')); this.tell(text, this.have.size, LIST.length); return; }
  }
  rows() { return LIST.map(([id, text, goal]) => ({ text, done: this.have.has(id), note: goal > 1 && !this.have.has(id) ? `${Math.floor(Math.min(this.most[id] || 0, goal)).toLocaleString('en')} / ${goal.toLocaleString('en')}` : '' })); }
}
