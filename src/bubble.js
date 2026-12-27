// Chat ke bulbule: jo bolta hai uski gaadi, trolley ya (utri hui ho to) driver ke sar ke upar dikhte hain. Kuch second baad khud chale jaate hain.
const MAX = 2, base = 4200, per = 65, long = 10000, TOP = 64;
export class Bubbles {
  constructor(root) { this.root = root; this.all = new Map(); }
  say(who, text) {
    let q = this.all.get(who); if (!q) { const el = document.createElement('div'); el.className = 'bub'; this.root.append(el); this.all.set(who, (q = { el })); }
    const p = document.createElement('p'); p.textContent = text; q.el.append(p); while (q.el.children.length > MAX) q.el.firstChild.remove(); q.w = 0;
    setTimeout(() => { p.classList.add('bye'); setTimeout(() => { p.remove(); q.w = 0; if (!q.el.children.length) { q.el.remove(); if (this.all.get(who) === q) this.all.delete(who); } }, 220); }, Math.min(long, base + text.length * per));
  }
  // spot(who) -> { x, y, s } screen par sar ke upar ki jagah, ya null (nazar mein nahi)
  place(spot) { for (const [who, q] of this.all) { const { el } = q, p = spot(who); el.classList.toggle('on', !!p); if (!p) continue; if (!q.w) { q.w = el.offsetWidth; q.h = el.offsetHeight; } const m = (q.w * p.s) / 2 + 10, x = Math.max(m, Math.min(innerWidth - m, p.x)), y = Math.max(TOP + q.h * p.s, p.y); /* screen se bahar ya upar ke buttons par na chadhe */ el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${p.s.toFixed(3)})`; } }
  clear() { for (const { el } of this.all.values()) el.remove(); this.all.clear(); }
}
