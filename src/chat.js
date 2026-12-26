// Room ki chat: aakhri kuch sandesh screen par, likhne ka box T, Enter ya Chat button se. Kahin save nahi hoti.
// hook: { send(text) -> bheja ya nahi, open(), blocked() }
const KEEP = 6, SHOW = 9000;
export class Chat {
  constructor(root, hook) { this.list = root.querySelector('ol'); this.form = root.querySelector('form'); this.box = root.querySelector('input'); this.hook = hook; this.root = root;
    this.form.addEventListener('submit', (e) => { e.preventDefault(); const t = this.box.value.trim(); if (t && !hook.send(t)) return; this.box.value = ''; this.close(); });
    this.box.addEventListener('keydown', (e) => { if (e.isComposing) return; if (e.code === 'Escape') { e.preventDefault(); this.close(); } e.stopPropagation(); }); this.box.addEventListener('keyup', (e) => e.stopPropagation());
    this.box.addEventListener('blur', () => this.close()); }
  get on() { return this.root.classList.contains('typing'); }
  open() { if (this.on || this.hook.blocked()) return; this.hook.open(); this.root.classList.add('typing'); this.box.focus({ preventScroll: true }); }
  close() { if (!this.on) return; this.root.classList.remove('typing'); this.box.blur(); }
  add(name, colour, text) { const li = document.createElement('li'), i = document.createElement('i'), b = document.createElement('b'); i.style.background = colour; b.textContent = name; li.append(i, b, ' ' + text); this.list.append(li); while (this.list.children.length > KEEP) this.list.firstChild.remove(); setTimeout(() => li.classList.add('old'), SHOW); }
  clear() { this.close(); this.list.replaceChildren(); this.box.value = ''; }
}
