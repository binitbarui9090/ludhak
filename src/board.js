// Missions ka board, garage, chalte mission ki patti aur natija. Sirf panna (DOM); hisaab jobs.js aur profile.js mein hai.
import { CHAPTERS, find } from './jobs.js';
import { SHOP } from './flair.js';
const $ = (s) => document.querySelector(s), num = (n) => Math.round(n).toLocaleString('en'), el = (t, c = '', x = '') => { const e = document.createElement(t); if (c) e.className = c; if (x !== '') e.textContent = x; return e; };
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
export const stars = (n, of = 3) => { const e = el('span', 'stars'); e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} of ${of} stars`); e.innerHTML = Array.from({ length: of }, (_, i) => (i < n ? STAR.replace('<svg', '<svg class="on"') : STAR)).join(''); return e; };
const coin = (n) => { const e = el('span', 'coin', num(n)); e.setAttribute('aria-label', `${num(n)} coins`); return e; };
export class Board {
  // on: { start(def), shift(), wear(slot, i), shut(), ride() }
  constructor(me, on) {
    this.me = me; this.on = on; $('#jobEnd').addEventListener('keydown', (e) => { if (e.code === 'Enter' && !e.repeat && e.target === e.currentTarget) { e.preventDefault(); $('#jobEnd .main:not([hidden])').click(); } }); this.try = null; $('#shiftBtn').onclick = () => on.shift(); $('#boardGarage').onclick = () => { $('#board').close(); this.garage(); }; $('#purse').onclick = () => this.garage(); $('#garageMis').onclick = () => { $('#garage').close(); this.open(); }; $('#garage').addEventListener('close', () => { this.try = null; me.look.forEach((v, i) => on.wear(i, v)); this.purse(); });
    $('#chapters').addEventListener('click', (e) => { const b = e.target.closest('button[data-id]'); if (b) on.start(find(b.dataset.id)); }); $('#slots').addEventListener('change', (e) => { const [s, i] = e.target.value.split('.').map(Number); this.look(s, i); }); $('#buy').onclick = () => { const t = this.try; if (!t || !me.buy(...t)) return; me.wear(...t); on.bought?.(); this.try = null; this.slots(); $('#garage :checked')?.focus(); };
  }
  purse() { const { me } = this; for (const e of document.querySelectorAll('.purse')) { e.querySelector('b').textContent = `Level ${me.level}`; e.querySelector('i>u').style.transform = `scaleX(${me.part.toFixed(3)})`; const c = e.querySelector('.coin'); c.textContent = num(me.coins); c.setAttribute('aria-label', `${num(me.coins)} coins`); const r = e.querySelector('small'); if (r) r.textContent = me.rank; } }
  open() {
    const { me } = this; me.roll(); this.purse(); $('#daily').replaceChildren(...me.tasks.map((t) => { const li = el('li', t.done ? 'done' : ''), a = el('span', '', t.text), b = t.done ? el('small', '', 'Done') : coin(t.coins), i = el('i'), u = el('u'); u.style.transform = `scaleX(${(t.done ? 1 : t.v / t.n).toFixed(3)})`; i.append(u); li.append(a, b, i); return li; })); $('#streak').textContent = me.run.n > 1 ? `${me.run.n} days in a row. Do all three for 100 extra coins.` : 'Do all three for 100 extra coins. New ones tomorrow.'; $('#shiftBest').textContent = me.best ? `Your best: ${me.best} jobs` : 'Not tried yet';
    $('#chapters').replaceChildren(...CHAPTERS.map(([name, need, list], i) => { const s = el('section'), h = el('h3', '', name), ok = me.open(i), got = list.reduce((n, m) => n + (me.star[m.id] || 0), 0); h.append(el('small', '', ok ? `${got} of ${list.length * 3} stars` : `Opens at ${need} stars, you have ${me.stars}`)); s.append(h); if (!ok) { s.className = 'shut'; return s; }
      const g = el('div', 'rows'); g.append(...list.map((m) => { const b = el('button'); b.type = 'button'; b.dataset.id = m.id; const n = el('b', '', m.name), t = el('span', '', m.text), f = el('small', '', m.ride === 'car' ? 'Mini Supra' : m.ride === 'trolley' ? 'Trolley' : 'Any ride'); b.append(n, stars(me.star[m.id] || 0), t, f); return b; })); s.append(g); return s; }));
    if (!$('#board').open) $('#board').showModal(); $('#board').scrollTop = 0;
  }
  garage() { this.try = null; this.purse(); this.slots(); if (!$('#garage').open) $('#garage').showModal(); }
  slots() {
    const { me } = this; $('#slots').replaceChildren(...SHOP.map((s, n) => { const f = el('fieldset', 'f'), l = el('legend', '', s.name), g = el('div', 'seg wares'); const at = this.try?.[0] === n ? this.try[1] : me.look[n]; g.append(...s.items.map((q, i) => { const a = el('label'), r = el('input'), b = el('span', '', q.name); r.type = 'radio'; r.name = 'ware' + n; r.value = `${n}.${i}`; r.checked = i === at; if (q.dot) { const d = el('i'); d.style.background = q.dot; b.prepend(d); } if (!me.has(n, i)) b.append(coin(q.cost)); a.append(r, b); return a; })); f.append(l, g); return f; })); this.deal();
  }
  // chuna: pehle dekho, phir khareedo
  look(s, i) { const { me } = this; if (this.try && this.try[0] !== s) { const [a] = this.try; this.on.wear(a, me.look[a]); const r = $(`#slots input[value="${a}.${me.look[a]}"]`); if (r) r.checked = true; } if (me.has(s, i)) { this.try = null; me.wear(s, i); } else this.try = [s, i]; this.on.wear(s, i, true); this.deal(); }
  deal() { const { me } = this, t = this.try, b = $('#buy'), q = t && SHOP[t[0]].items[t[1]], short = q ? q.cost - me.coins : 0; b.disabled = !q || short > 0; b.textContent = !q ? 'Pick something to try it on' : short > 0 ? `${q.name} needs ${num(short)} more coins` : `Buy ${q.name} for ${num(q.cost)}`; this.purse(); }
  // chalte mission ki patti
  bar(j, turn, far) {
    const [text, part] = j.line(), s = Math.ceil(j.phase === 'ready' ? j.time : j.left), set = (k, v) => { if (this[k] === v) return false; this[k] = v; return true; }; if (set('bT', text)) $('#jobText').textContent = text; if (set('bN', j.def.name)) $('#jobName').textContent = j.def.name;
    const c = s > 99 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s; if (set('bS', c)) { $('#jobTime').textContent = c; $('#job').classList.toggle('late', j.phase === 'go' && s <= 8 && j.def.k !== 'hold'); } $('#jobPart').style.transform = `scaleX(${part.toFixed(3)})`; $('#job').classList.toggle('hot', j.def.k === 'hold' && part < 0.5);
    const g = turn !== null; $('#jobWay').classList.toggle('none', !g); if (g) { $('#jobWay svg').style.transform = `rotate(${turn.toFixed(3)}rad)`; if (set('bD', Math.round(far))) $('#jobWay span').textContent = `${this.bD} m`; } const lives = j.def.care && j.carrying ? j.care : 0; if (set('bL', lives)) $('#jobLives').textContent = lives ? (lives === 1 ? 'No more bumps' : `${lives} bumps left`) : '';
  }
  end(r, pay, next) {
    const { me } = this, s = !!r.def.shift, win = r.won && !s; $('#jobH').textContent = s ? (pay.rec ? 'New best shift' : 'Shift over') : win ? r.def.name : r.why; $('#jobStars').replaceChildren(...(win ? [stars(r.stars)] : [])); $('#jobStars').hidden = !win;
    $('#jobNote').textContent = s ? `${r.done} ${r.done === 1 ? 'job' : 'jobs'} done in ${Math.round(r.t)} seconds. Your best is ${me.best}.` : win ? (r.stars < 3 ? this.tip(r) : pay.was < 3 ? 'All three stars.' : 'Three stars again.') : `${r.def.name}. ${this.tip(r)}`; const c = $('#jobPay'); c.hidden = !pay.coins; c.textContent = num(pay.coins); this.purse();
    const go = $('#jobNext'), again = $('#jobAgain'); go.hidden = !win || !next; if (next) go.textContent = `Next: ${next.name}`; again.className = go.hidden ? 'main' : ''; again.textContent = s ? 'Start another shift' : win ? 'Play it again' : 'Try again'; $('#jobEnd').showModal(); $('#jobEnd').focus({ preventScroll: true }); // button par nahi: Space (brake) dabi ho to woh turant dab jaata
  }
  tip(r) {
    const d = r.def, n = Math.min(3, (r.stars || 0) + 1), word = ['', 'one star', 'two stars', 'three stars'][n]; if (d.steps) return `You got ${num(r.n)}. ${word[0].toUpperCase() + word.slice(1)} needs ${num(d.steps[n - 1])}.`.replace('stars needs', 'stars need'); if (d.k === 'hold') return r.won ? 'Dip below the speed less often for more stars.' : 'Keep the speed up through the corners.';
    if (d.k === 'chase') return r.won ? 'Catch it sooner for more stars.' : 'Cut the corners, then hit it from behind.'; if (!r.won) return d.care && !r.why.startsWith('Out') ? 'Slow down before the turns.' : 'Follow the yellow arrows, they know the short way.'; return r.broke ? 'Get there without a bump for three stars.' : `You took ${r.t.toFixed(1)} s. ${word[0].toUpperCase() + word.slice(1)} needs ${(n === 3 ? r.par : r.par * 1.35).toFixed(1)} s.`.replace('stars needs', 'stars need');
  }
}
