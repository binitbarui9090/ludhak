// Silencer: Sport mode mein lagataar gas dene se garam hota hai, laal chamakta hai, aur hadd paar ho to phat jaata hai.
// Phata hua silencer game ke coins se theek hota hai (asli paise nahi). Har gaadi ka apna, aur page band karke kholne par bhi phata hi milta hai.
export const COST = 80; const HOT = 26, COOL = 9, WARN = 0.7; // HOT: poori gas par itne second mein phatega. COOL: thanda hone ki chaal, laal se asli rang tak lagbhag 20 second
export class Pipes {
  // on: { warn(), burst(k) }
  constructor(store, on) { this.store = store; this.on = on; this.h = [0, 0]; this.bust = [0, 1].map((k) => store.get('burst' + k) === '1'); this.told = false; this.at = -1e9; }
  // k: kaunsi gaadi, -1 trolley. load: 0 aaram, 1 poora zor (W + Space par usse bhi zyada). safe: race ya mission mein laal hoga par phatega nahi. Lautata hai body.hot: 0..1 garmi, 2..3 phata hua (2 + uski garmi)
  step(dt, k, load, safe = false) {
    for (let i = 0; i < 2; i++) this.h[i] = Math.max(0, i === k && load > 0 ? Math.min(this.bust[i] ? 1 : 2, this.h[i] + (dt * load) / HOT) : this.h[i] * Math.exp(-dt / COOL) - dt * 0.006);
    if (k < 0) return 0; const h = this.h[k]; if (h < 0.5) this.told = false; else if (h > WARN && !this.told && load && !this.bust[k]) { this.told = true; this.on.warn(); }
    if (h >= 1 && !this.bust[k]) { this.h[k] = safe ? 0.99 : 1; if (safe) return 0.99; this.bust[k] = true; this.store.set('burst' + k, '1'); this.at = performance.now(); this.on.burst(k); } return (this.bust[k] ? 2 : 0) + this.h[k];
  }
  // har dhamaka thodi garmi chhodta hai, par akele isse phat-ta nahi
  blast(k, s) { if (k >= 0 && this.h[k] < 0.8) this.h[k] += 0.014 * s; }
  // phat-te hi X dab jaye to galti se coins na katein
  get fresh() { return performance.now() - this.at < 1500; }
  fix(k) { this.bust[k] = false; this.h[k] = 0; this.store.set('burst' + k, ''); }
}
