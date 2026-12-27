// Gaane: public/music (CC0, sabke liye, live par bhi), ya public/songs (sirf is computer par, git mein nahi; ho to music ki jagah yahi bajte hain),
// aur woh files jo khiladi khud apne computer se jode.
// Jodi hui files browser mein hi rehti hain (IndexedDB), kahin bheji nahi jaati. Isliye kisi aur ka gaana site ke saath nahi bat-ta.
const DB = () => new Promise((ok, no) => { const r = indexedDB.open('ludhak', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const ask = async (mode, fn) => { const d = await DB(); try { return await new Promise((ok, no) => { const t = d.transaction('songs', mode), q = fn(t.objectStore('songs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const title = (f) => f.name.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 60) || 'Song', mine = ({ id, name, blob }) => ({ id: 'my' + id, name, by: 'Added by you', gain: 0.6, blob, own: true });
const LOUD = 2; // gaana engine aur tyre ke upar saaf sunai de
export class Music {
  // vol: 0..1. ended: gaana khatam hua
  constructor(vol = 0.6, ended = () => {}) { this.list = []; this.k = -1; this.vol = vol; this.held = false; this.on = true; this.lift = 0; this.ended = ended; const a = (this.a = new Audio()); a.preload = 'none'; a.addEventListener('ended', () => this.ended()); }
  async load() {
    const from = (d) => fetch(d + '/list.json').then((r) => (r.ok ? r.json() : [])).then((l) => (Array.isArray(l) ? l.map((s) => ({ ...s, id: s.file, url: `${d}/${s.file}` })) : [])).catch(() => []), [shelf, own] = await Promise.all([(import.meta.env.DEV ? from('songs') : Promise.resolve([])).then((l) => (l.length ? l : from('music'))), ask('readonly', (s) => s.getAll()).catch(() => [])]);
    this.list = [...shelf, ...own.map(mine)]; return this.list;
  }
  // chuni hui files jodo; kitni judi woh lautao
  async add(files) { let n = 0; for (const f of files) { if (!f.type.startsWith('audio/') && !/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(f.name)) continue; const s = { name: title(f), blob: f }; try { s.id = await ask('readwrite', (q) => q.add(s)); } catch { s.id = 'now' + performance.now(); /* jagah nahi mili: is baar ke liye hi sahi */ } this.list.push(mine(s)); n++; } return n; }
  async drop() { await ask('readwrite', (s) => s.clear()).catch(() => {}); const now = this.list[this.k]; for (const s of this.list) if (s.own && s.url) URL.revokeObjectURL(s.url); this.list = this.list.filter((s) => !s.own); this.k = this.list.indexOf(now); if (now?.own) this.now = this.a.pause(); }
  plug(A, out) { this.A = A; this.g = A.createGain(); this.g.gain.value = 0; this.lp = A.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.lp.Q.value = 0.5; A.createMediaElementSource(this.a).connect(this.lp); this.lp.connect(this.g).connect(out); this.go(); }
  go() {
    if (!this.A) return; const s = this.list[this.k]; if (s !== this.now) { this.now = s; this.a.pause(); if (s) { this.a.src = s.url ||= URL.createObjectURL(s.blob); this.g.gain.setValueAtTime(0, this.A.currentTime); } }
    if (s && this.on) this.a.play().catch((e) => { if (e.name !== 'AbortError') console.warn('music:', e.message); }); else this.a.pause(); this.level();
  }
  // ruka ho to dabi hui awaaz, khelte waqt poori
  level() { if (!this.A) return; if (this.on && !this.held && this.A.currentTime < (this.wait || 0)) return; const t = this.A.currentTime; this.g.gain.setTargetAtTime(this.on && this.now ? Math.min(0.85, this.vol * LOUD * 0.6) * ((this.now.gain ?? 0.6) / 0.6) * (this.held ? 0.4 : 1) : 0, t, 0.12); this.lp.frequency.setTargetAtTime(this.held ? 420 : 13000 + this.lift * 7000, t, 0.18); }
  // dhamake par gaana pal bhar dabta hai, phir laut aata hai
  dip() { if (!this.A || !this.now || !this.on) return; const g = this.g.gain, t = this.A.currentTime, v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.linearRampToValueAtTime(v * 0.18, t + 0.03); g.setTargetAtTime(v, t + 0.45, 0.35); this.wait = t + 1.3; }
  duck(v) { this.held = v; this.level(); }
  // drift chal raha ho to gaana khul jaata hai
  feel(v) { if (this.A && this.A.currentTime < (this.wait || 0)) return; if (Math.abs(v - this.lift) > 0.08 || (v === 0) !== (this.lift === 0)) { this.lift = v; this.level(); } }
  pick(k) { this.k = k; this.go(); }
  // shuffle: phente hue patte. Sab gaane ek ek baar, phir dobara phento; ek hi gaana lagataar do baar nahi. last: pichli baar page par kaunsa baj raha tha
  next(last = this.list[this.k]?.id) {
    const n = this.list.length; if (!n) return -1; if (n === 1) return 0; this.bag = (this.bag || []).filter((s) => this.list.includes(s)); if (!this.bag.length) { this.bag = [...this.list]; for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
    let at = this.bag.findLastIndex((s) => String(s.id) !== String(last)); if (at < 0) { this.bag = null; return this.next(last); } return this.list.indexOf(this.bag.splice(at, 1)[0]);
  }
  volume(v) { this.vol = v; this.level(); }
  mute(on) { this.on = on; this.go(); }
}
