// Checkout: bhari trolley ko till ke paas roko, cheezein ek ek karke scan hoti hain aur raseed banti hai.
export const TILLS = [[2.6, 23.6], [7.9, 23.6]]; const HX = 1.55, HZ = 1.95, NEAR = 1.15, GAP = 0.15;
const $ = (s) => document.querySelector(s), money = (v) => '$' + v.toFixed(2);
// daam vazan se, hamesha .x9 par khatam
export const price = (it) => Math.round((0.9 + it.sh.m * 2.1) * 10) / 10 - 0.01;
export class Till {
  // on.scan(n): har cheez par beep. on.paid(cheezein, kul, naya record): raseed poori
  constructor(store, on) { this.store = store; this.on = on; this.best = +store.get('shop', 0) || 0; this.most = this.show = this.wait = this.t = 0; this.bill = null; }
  near(b) { return TILLS.find(([x, z]) => Math.hypot(Math.max(Math.abs(b.x - x) - HX, 0), Math.max(Math.abs(b.z - z) - HZ, 0)) < NEAR); }
  step(dt, b, tum, open) {
    if (this.show > 0 && !this.bill && (this.show -= dt) <= 0) $('#bill').classList.remove('on');
    const at = open && b.speed < 0.7 ? this.near(b) : null; if (!at) { this.wait = 0; if (this.bill) this.pay(); return; }
    if ((this.wait += dt) < 0.35 || (this.t += dt) < GAP) return; this.t = 0; const it = tum.take(at[0], 1.02, at[1]); if (!it) { if (this.bill && !tum.held) this.pay(); return; }
    const l = (this.bill ||= { rows: new Map(), n: 0, sum: 0 }), p = price(it), r = l.rows.get(it.name) || [0, 0]; r[0]++; r[1] += p; l.rows.delete(it.name); l.rows.set(it.name, r); l.n++; l.sum += p; this.on.scan(l.n); this.print(l);
  }
  // naam hamare apne code ke hain, bahar se kuch nahi aata
  print(l, end = '') {
    const rows = [...l.rows].reverse(), top = rows.slice(0, 5), more = rows.slice(5).reduce((n, [, r]) => n + r[0], 0);
    $('#bill ul').replaceChildren(...top.map(([n, [k, p]]) => { const li = document.createElement('li'), a = document.createElement('span'), c = document.createElement('b'); a.textContent = k > 1 ? `${k} × ${n}` : n; c.textContent = money(p); li.append(a, c); return li; }));
    $('#bill p').textContent = more ? `and ${more} more` : ''; $('#bill .sum span').textContent = `${l.n} ${l.n === 1 ? 'item' : 'items'}`; $('#bill .sum b').textContent = money(l.sum); $('#bill small').textContent = end; $('#bill').classList.add('on');
  }
  pay() { const l = this.bill; this.bill = null; this.show = 7; this.most = Math.max(this.most, l.n); const rec = l.sum > this.best + 0.001, old = this.best; if (rec) this.store.set('shop', (this.best = l.sum).toFixed(2)); this.print(l, rec ? (old ? 'Your biggest shop yet' : 'Paid. Thank you') : `Your biggest shop: ${money(this.best)}`); this.on.paid(l.n, l.sum, rec && !!old); }
  clear() { this.bill = null; this.show = this.wait = 0; $('#bill').classList.remove('on'); }
}
