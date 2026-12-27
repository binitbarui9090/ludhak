// Missions. Har mission chhote kaamon (goal) ki ek line hai: kahin pahuncho, itna giraao, itna drift karo, bhaagti gaadi pakdo.
// "Rush shift" mein yahi kaam bina ruke aate rehte hain aur har kaam ghadi mein samay jodta hai. Screen ka kuch bhi yahan nahi hai.
import { ring } from './plan.js';
import { ahead } from './nav.js';
import { LINE } from './lap.js';
// naam: [x, z, kya kehna hai]
export const PLACES = { juice: [-8.5, -21.5, 'the juice stand'], tills: [5.3, 19.4, 'the checkouts'], door: [-6.5, 26.6, 'the front door'], fruit: [-6.6, 6, 'the fruit crates'], fridge: [3.6, -26, 'the fridges'], racks: [21, -19, 'the warehouse racks'], deep: [37.4, -24, 'the back of the warehouse'], plaza: [27, -5.6, 'the drift plaza'], garden: [29, 23.6, 'the garden'], gate: [26.4, 27.6, 'the garden door'], park: [0, 46, 'the car park'], south: [22, 74, 'the south road'], east: [55, 15, 'the east road'], west: [-27, 15, 'the west road'], north: [14, -44, 'the north road'], bay: [6, -33.6, 'the loading bay'], basin: [-58, 15, 'the dust basin'], pool: [-65.2, -3.6, 'the desert pool'], wreck: [-72, 27.4, 'the burning wreck'] };
const go = (p, o = {}) => ({ k: 'go', p, r: 1.35, ...o }), pick = (p, load) => go(p, { load }), drop = (p) => go(p, { halt: true, drop: true, r: 1.6 }), gate = (x, z) => ({ k: 'go', at: [x, z], r: 1.55, gate: true }), R = ring(0);
const loop = (n, side = 1.4) => Array.from({ length: n }, (_, i) => { const q = R.at(LINE + ((i + 1) * R.len) / n - 4), o = q.bend ? 0 : i % 2 ? side : -side; return gate(q.x + q.nx * o, q.z + q.nz * o); });
// tight: kitna kam samay. steps: 1, 2, 3 star ke liye kitna chahiye. care: kitni takkar jhel sakta hai
export const CHAPTERS = [
  ['First day', 0, [
    { id: 'first', name: 'First delivery', text: 'Take oranges from the juice stand to the checkouts', ride: 'trolley', goals: [pick('juice', 'ORANGES'), drop('tills')] },
    { id: 'wake', name: 'Wake the shop', text: 'Knock over as much as you can in 30 seconds', time: 30, k: 'knock', steps: [30, 60, 100] },
    { id: 'round', name: 'Round the plaza', text: 'Drive through all 6 gates in the plaza', ride: 'car', from: [18.5, 3, 0], goals: [gate(21, 10), gate(29, 11.4), gate(35.4, 5), gate(32, -5), gate(22.4, -4.6), gate(18.4, 3)] },
    { id: 'slide', name: 'Learn to slide', text: 'Hold Shift in a turn to drift. Score points for 40 seconds', ride: 'car', from: [27, 11.6, 1.57], time: 40, k: 'drift', steps: [1200, 3000, 6000] },
    { id: 'eggs', name: 'Eggs, carefully', text: 'Carry eggs to the front door. Hit things 3 times and they break', ride: 'trolley', care: 3, tight: 1.15, goals: [pick('fridge', 'EGGS'), drop('door')] },
    { id: 'out', name: 'Out the door', text: 'Drive from the checkouts out to the road', ride: 'car', from: 'tills', goals: [go('door'), go('park'), go('south'), go('west')] }]],
  ['Dust basin', 4, [
    { id: 'dust', name: 'Into the dust', text: 'Drive through the gap in the west road, into the desert', ride: 'car', from: 'south', goals: [go('west'), go('basin'), go('wreck')] },
    { id: 'dunes', name: 'Sand slide', text: 'Score drift points on the sand for 45 seconds', ride: 'car', from: [-50, 15, -1.57], time: 45, k: 'drift', steps: [1500, 3500, 7000] },
    { id: 'fires', name: 'Round the fires', text: 'Drive through all 8 gates around the desert', ride: 'car', from: [-47, 15, -1.57], goals: [gate(-52.6, 26), gate(-56.6, 41), gate(-73, 40), gate(-80.4, 27), gate(-80.4, 8), gate(-78, -5.4), gate(-65, -13), gate(-50.6, 1)] },
    { id: 'fuel', name: 'Fuel run', text: 'Carry fuel from the wreck to the loading bay. 2 hits and it leaks', ride: 'car', care: 2, tight: 1.1, goals: [pick('wreck', 'FUEL'), go('west'), drop('bay')] }]],
  ['Busy hours', 7, [
    { id: 'three', name: 'Three stops', text: 'Deliver bread, rice and milk to three places', ride: 'trolley', goals: [pick('fruit', 'BREAD'), drop('garden'), pick('racks', 'RICE'), drop('juice'), pick('fridge', 'MILK'), drop('tills')] },
    { id: 'runaway', name: 'Catch the runaway', text: 'Chase the yellow car and hit it 3 times', ride: 'car', chase: 0.87, time: 75, k: 'chase', n: 3 },
    { id: 'weekly', name: 'Weekly shop', text: 'Catch falling things in the trolley, then pay at a checkout', ride: 'trolley', time: 90, k: 'pay', steps: [5, 10, 16] },
    { id: 'hot', name: 'Too hot to stop', text: 'Stay above 70 km/h for 35 seconds', ride: 'car', from: 'ring', time: 35, k: 'hold', v: 70 },
    { id: 'camera', name: 'Smile for the camera', text: 'Pass the speed camera on the east road as fast as you can', ride: 'car', from: 'ring', time: 60, k: 'speed', steps: [130, 170, 210] },
    { id: 'slalom', name: 'Warehouse slalom', text: 'Drive through all 8 gates between the warehouse racks', from: [15.4, -7.6, 3.14], goals: [gate(15.6, -20), gate(21, -26.6), gate(21, -14), gate(26, -8), gate(26, -20), gate(31.4, -26.4), gate(31.4, -12), gate(27, -5)] }]],
  ['Night shift', 18, [
    { id: 'glass', name: 'Glass, no touching', text: 'Deliver glass twice. One hit breaks it', care: 1, tight: 1.25, goals: [pick('deep', 'GLASS'), drop('plaza'), pick('garden', 'GLASS'), drop('door')] },
    { id: 'hour', name: 'Clearance sale', text: 'Knock over as much as you can in 45 seconds', time: 45, k: 'knock', steps: [80, 140, 220] },
    { id: 'spin', name: 'Donut break', text: 'Spin as many donuts and 360s as you can in 40 seconds', ride: 'car', from: [27, 11.6, 1.57], time: 40, k: 'spin', steps: [2, 4, 7] },
    { id: 'haul', name: 'The long way round', text: 'Carry compost from the warehouse, along the road, to the garden', ride: 'car', tight: 0.92, goals: [pick('deep', 'COMPOST'), go('gate'), go('east'), go('north'), go('west'), go('south'), drop('garden')] },
    { id: 'getaway', name: 'Getaway', text: 'Chase a faster car and hit it 4 times', ride: 'car', chase: 0.9, time: 100, k: 'chase', n: 4 },
    { id: 'show', name: 'Plaza show', text: 'Score drift points in the plaza for one minute', ride: 'car', from: [27, 11.6, 1.57], time: 60, k: 'drift', steps: [5000, 10000, 18000] }]],
  ['Legend', 34, [
    { id: 'lap', name: 'Ten gate lap', text: 'Drive one lap of the road through all 10 gates', ride: 'car', from: 'ring', tight: 0.78, goals: loop(10) },
    { id: 'boil', name: 'Boiling over', text: 'Stay above 120 km/h for 50 seconds', ride: 'car', from: 'ring', time: 50, k: 'hold', v: 120 },
    { id: 'big', name: 'Party order', text: 'Pay for as much shopping as you can in 2 minutes', ride: 'trolley', time: 120, k: 'pay', steps: [12, 22, 32] },
    { id: 'wreck', name: 'Wrecking crew', text: 'Knock over as much as you can in one minute', time: 60, k: 'knock', steps: [150, 260, 380] },
    { id: 'cake', name: 'The wedding cake', text: 'Carry a cake across the whole map. 2 hits and it is ruined', ride: 'car', care: 2, tight: 1.1, goals: [pick('fridge', 'CAKE'), go('door'), go('west'), go('north'), go('east'), go('gate'), drop('garden')] },
    { id: 'last', name: 'The last chase', text: 'Chase the fastest car and hit it 5 times', ride: 'car', chase: 0.93, time: 120, k: 'chase', n: 5 }]],
];
export const ALL = CHAPTERS.flatMap(([, , l]) => l), find = (id) => ALL.find((m) => m.id === id);
const pace = (car) => (car ? 7.6 : 5.2), KNOCK = 2.2;
const rnd = (a, b) => a + Math.random() * (b - a), any = (a) => a[(Math.random() * a.length) | 0];
export class Jobs {
  // on: { target(goal, next), load(text, at), tell(text, big), over(result), hurt(left) }
  constructor(on) { this.on_ = on; this.on = false; this.phase = ''; this.def = null; }
  get over() { return this.on && this.phase === 'over'; }
  // clock: ghadi tab chalti hai jab tum hilte ho
  begin(def, nav, car, b, start) {
    this.on = true; this.phase = 'ready'; this.def = def; this.nav = nav; this.car = car; this.t = 0; this.i = -1; this.n = this.had = 0; this.care = def.care || 0; this.broke = 0; this.safe = 0; this.heat = 1; this.done = 0; this.time = def.time || 0; this.top = 0; this.warm = this.carrying = false; this.low = this.was = this.d = undefined; this.goals = def.shift ? [] : def.goals || [def]; this.start = start; this.base = null; this.on_.load(null);
    if (def.shift) { this.time = 30; this.done = 0; this.deck = []; } else if (def.goals) { let [x, z] = start, sum = 1.2; this.par = 0; for (const g of def.goals) { const [X, Z] = this.where(g); nav.aim(X, Z); sum += this.cost(nav.path(x, z)?.len ?? 40, g); [x, z] = [X, Z]; } this.par = sum * (def.tight || 1); this.time = Math.ceil(this.par * 1.75 + 4); }
    this.next(b);
  }
  end() { if (!this.on) return; this.on = false; this.phase = ''; this.on_.target(null); this.on_.load(null); }
  where(g) { return g.at || PLACES[g.p]; }
  cost(len, g) { return len / pace(this.car) + (g.halt ? 2 : 0.7); }
  get goal() { return this.goals[this.i]; }
  get left() { return Math.max(0, this.time - this.t); }
  next(b) {
    this.i++; if (this.def.shift && !this.goals[this.i]) this.deal(b); const g = this.goal; this.base = null; if (!g) return this.finish(true); if (g.k === 'go') { const [x, z] = this.where(g); this.nav.aim(x, z); const f = this.goals[this.i + 1]; this.on_.target({ ...g, x, z }, f?.k === 'go' && f.gate ? this.where(f) : null); if (g.load) this.on_.load(g.load, [x, z]); } else this.on_.target(null);
  }
  // Rush shift ka agla kaam. Jitne ho gaye, utna kam samay milta hai
  deal(b) {
    const n = this.done, k = Math.max(0.6, 1.12 - n * 0.022), car = this.car; if (!this.deck.length) this.deck = ['run', 'knock', 'run', car ? 'drift' : 'pay', 'run', car ? 'spin' : 'knock', 'fast'].filter((q) => q !== 'fast' || car).sort(() => Math.random() - 0.5); let q = this.deck.pop(); if (!n) q = 'run'; if (q === this.was) q = 'run'; this.was = q; let add = 0;
    if (q === 'run') { const near = (x, z, a, c) => Object.keys(PLACES).filter((p) => { const d = Math.hypot(PLACES[p][0] - x, PLACES[p][1] - z); return d > a && d < c && (car || PLACES[p][1] < 40) && !['east', 'west', 'south', 'north', 'basin', 'pool', 'wreck'].includes(p); }), p1 = any(near(b.x, b.z, 6, n < 4 ? 26 : 45)) || 'plaza', [x, z] = PLACES[p1], p2 = any(near(x, z, 9, n < 4 ? 32 : 60).filter((p) => p !== p1)) || 'tills', what = any(['MILK', 'RICE', 'SOAP', 'BREAD', 'SPICES', 'FLOWERS', 'TEA', 'MANGOES', 'POSTERS', 'ICE']); const g1 = pick(p1, what), g2 = drop(p2); this.goals.push(g1, g2); this.nav.aim(x, z); add = this.cost(this.nav.path(b.x, b.z)?.len ?? 30, g1); this.nav.aim(PLACES[p2][0], PLACES[p2][1]); add += this.cost(this.nav.path(x, z)?.len ?? 30, g2) + 1.5; }
    if (q === 'knock') { const m = Math.min(60, 12 + n * 2); this.goals.push({ k: 'knock', n: m }); add = 9 + m * 0.3; } if (q === 'drift') { const m = Math.min(4000, 500 + n * 130); this.goals.push({ k: 'drift', n: m }); add = 9 + m / 210; } if (q === 'spin') { const m = n < 8 ? 1 : 2; this.goals.push({ k: 'spin', n: m }); add = 7 + m * 4; } if (q === 'pay') { const m = Math.min(8, 3 + (n >> 2)); this.goals.push({ k: 'pay', n: m }); add = 20 + m * 2; } if (q === 'fast') { const m = Math.min(190, 100 + n * 4); this.goals.push({ k: 'fast', n: m }); add = 12; }
    this.time = Math.min(this.t + 75, this.time + add * k + (n ? 0 : 4)); this.on_.dealt?.(Math.round(add * k));
  }
  // ek kaam poora
  tick(b) { const g = this.goal; if (g.drop) this.on_.load(null, 'drop'); else if (g.load) this.on_.load(g.load); if (this.def.shift && !g.load) { this.done++; this.on_.tell(`Job ${this.done} done`, true); } else if (this.goals.length > 1 && this.i < this.goals.length - 1) this.on_.tell(g.load ? 'Picked up' : g.drop ? 'Delivered' : `${this.i + 1} of ${this.goals.length}`); this.next(b); }
  // s: { hit, pts, fell, spins, paid, bumps }. Sab lagataar badhte hue ank hain, kaam shuru hote waqt ka maan yaad rehta hai
  step(dt, b, s) {
    if (!this.on || this.phase === 'over') return; if (this.phase === 'ready') { if (b.speed < 0.25) return; this.phase = 'go'; this.base = null; } this.t += dt; const g = this.goal, B = (this.base ||= { ...s }); this.safe -= dt; const kmh = b.speed * 11; this.top = Math.max(this.top, kmh);
    if (this.care && s.hit > (this.def.care === 1 ? 1.3 : KNOCK) && this.safe <= 0 && this.carrying) { this.safe = 0.7; this.broke++; if (--this.care <= 0) { this.on_.hurt(0); return this.finish(false, 'It broke'); } this.on_.hurt(this.care); }
    if (g.k === 'go') { const [x, z] = this.where(g), d = Math.hypot(b.x - x, b.z - z); this.d = d; if (d < g.r && (!g.halt || b.speed < 1.4)) { if (g.load) this.carrying = true; if (g.drop) this.carrying = false; this.tick(b); if (!this.on || this.phase === 'over') return; } }
    else if (g.k === 'hold') { const ok = kmh >= g.v; if (this.t > 6 || this.warm) { this.heat = Math.min(1, Math.max(0, this.heat + (ok ? 0.05 : -0.3) * dt)); this.low = Math.min(this.low ?? 1, this.heat); } if (ok) this.warm = true; this.n = this.t; if (this.heat <= 0) return this.finish(false, 'Too slow, it overheated'); }
    else if (g.k === 'speed') { if (s.shot && s.shot !== B.shot) { this.n = Math.max(this.n, s.shot.v); B.shot = s.shot; if (this.stars()) return this.finish(true); this.on_.tell(`${s.shot.v} km/h. Needs ${g.steps[0]}`); } }
    else { const v = { knock: s.fell - B.fell, drift: s.pts - B.pts, spin: s.spins - B.spins, pay: s.paid - B.paid, chase: s.bumps - B.bumps, fast: kmh }[g.k]; if (v < 0) this.base = { ...s }; this.n = Math.max(0, v); if (g.steps) { const c = this.stars(); if (c > this.had) { this.had = c; this.on_.star?.(c); } if (this.n >= g.steps[2] && g.k !== 'drift') return this.finish(true); } else if (this.n >= g.n) { this.n = 0; if (this.def.shift) { this.tick(b); if (this.phase === 'over') return; } else return this.finish(true); } }
    if (this.t >= this.time) this.finish(this.def.shift || this.def.k === 'hold' || (!!this.def.steps && this.stars() > 0), 'Out of time');
  }
  stars() {
    const { def: d, t } = this; if (d.steps) return d.steps.filter((v) => this.n >= v).length; if (d.k === 'hold') return this.low > 0.75 ? 3 : this.low > 0.4 ? 2 : 1; if (d.k === 'chase') return t < d.time * 0.45 ? 3 : t < d.time * 0.7 ? 2 : 1; const s = t <= this.par ? 3 : t <= this.par * 1.35 ? 2 : 1; return this.broke ? Math.min(2, s) : s;
  }
  finish(won, why = '') { this.phase = 'over'; this.on_.target(null); this.carrying = false; this.on_.over({ def: this.def, won, why: won ? '' : why, stars: won && !this.def.shift ? Math.max(1, this.stars()) : 0, t: this.t, par: this.par, broke: this.broke, n: Math.round(this.n), done: this.done }); }
  // screen ke liye: [kya karna hai, kitna hua 0..1]
  line() {
    const g = this.goal; if (!g) return ['', 0]; const n = Math.floor(this.n).toLocaleString('en'), of = (v) => v.toLocaleString('en'), what = { knock: 'knocked over', drift: 'drift points', spin: 'spins', pay: 'paid for', chase: 'bumps' }[g.k];
    if (g.k === 'go') { const p = g.p && PLACES[g.p][2], k = this.goals.length > 1 && !this.def.shift ? this.i / this.goals.length : 1 - Math.min(1, (this.d ?? 30) / 40); return [g.load ? `Pick up the ${g.load.toLowerCase()} at ${p}` : g.halt ? `Stop in the ring at ${p}` : g.gate ? `Gate ${this.i + 1} of ${this.goals.length}` : `Drive to ${p}`, k]; }
    if (g.k === 'hold') return [this.t < 6 && !this.warm ? `Get above ${g.v} km/h` : `Stay above ${g.v} km/h`, this.heat]; if (g.k === 'speed') return [`Pass the speed camera at ${g.steps[0]} km/h or more`, 0]; if (g.k === 'fast') return [`Reach ${g.n} km/h`, Math.min(1, this.n / g.n)];
    if (g.steps) { const i = Math.min(2, this.stars()); return [`${n} of ${of(g.steps[i])} ${what}`, Math.min(1, this.n / g.steps[i])]; } return [`${n} of ${of(g.n)} ${what}`, Math.min(1, this.n / g.n)];
  }
}
// kis jagah se shuru: naam, [x, z, disha], ya sadak ki start line
export const startOf = (def, home) => { if (def.k === 'chase' || def.from === 'ring') { const p = R.at(LINE - 2); return [p.x, p.z, Math.atan2(p.dx, p.dz)]; } if (Array.isArray(def.from)) return def.from; if (def.from) return [PLACES[def.from][0], PLACES[def.from][1], null]; return [home[0], home[1], null]; };
export { ahead };
