// Controller se menu chalana: D-pad ya stick se paas wale button par jao, A se dabao. Slider par baayein-daayein se maan badalta hai.
const LIST = 'button, a[href], input', face = (e) => (e.type === 'radio' || e.type === 'checkbox' ? e.closest('label') || e : e), mid = (e) => { const r = face(e).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, l: r.left, r: r.right, t: r.top, b: r.bottom }; };
export class PadNav {
  constructor() { this.was = ''; this.wait = 0; }
  // dx, dy: -1, 0, 1. Dabaye rakho to dohraata hai
  move(box, dx, dy, now) {
    const k = dx + ',' + dy; if (!dx && !dy) { this.was = ''; return; } if (k === this.was && now < this.wait) return; this.wait = now + (k === this.was ? 130 : 380); this.was = k; const cur = document.activeElement;
    if (cur?.type === 'range' && dx && box.contains(cur)) { cur[dx > 0 ? 'stepUp' : 'stepDown'](Math.max(1, Math.round((cur.max - cur.min) / (cur.step || 1) / 20))); cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    const all = [...box.querySelectorAll(LIST)].filter((e) => !e.disabled && e.type !== 'text' && e.type !== 'hidden' && face(e).getClientRects().length && getComputedStyle(face(e)).visibility !== 'hidden'); if (!all.length) return; if (!box.contains(cur) || !all.includes(cur)) return this.to(all.find((e) => e.checked || e.classList.contains('main')) || all[0]);
    const a = mid(cur); let best = null, far = 1e9; for (const e of all) { if (e === cur) continue; const m = mid(e), go = dx ? (m.x - a.x) * dx : (m.y - a.y) * dy, side = dx ? Math.max(0, Math.max(m.t, a.t) - Math.min(m.b, a.b)) : Math.max(0, Math.max(m.l, a.l) - Math.min(m.r, a.r)), off = dx ? Math.abs(m.y - a.y) : Math.abs(m.x - a.x); if (go < 4 || (dx && side > 0)) continue; const d = go + side * 2 + off * 0.15; if (d < far) { far = d; best = e; } }
    if (best) this.to(best);
  }
  to(e) { this.clear(); face(e).classList.add('pick'); e.focus({ preventScroll: true }); face(e).scrollIntoView({ block: 'nearest' }); }
  clear() { document.querySelector('.pick')?.classList.remove('pick'); }
  // chuna hua button dabao. Kuch chuna na ho to false
  press(box) { const e = document.activeElement; if (!e || !box.contains(e) || !e.matches(LIST) || e.type === 'range' || e.type === 'text') return false; e.click(); return true; }
}
