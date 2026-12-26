// Teen apne drift gaane: do phonk, ek eurobeat. Dhun, beat aur saaz sab yahin likhe hain: na koi sample, na kisi aur ka gaana, isliye copyright ki chinta nahi.
// Pehli baar bajne par OfflineAudioContext poora gaana ek buffer mein bana deta hai (alag thread par), phir woh loop hota hai.
const SR = 44100, TAU = Math.PI * 2;
// dhun: [kadam (16 mein), sur (jad se kitne semitone), zor]
const half = (a) => [...a.slice(4), ...a.slice(0, 4)]; // chorus 12 ve bar se shuru hota hai, isliye dhun 4 bar sarki hui
const SONGS = [
  { name: 'Night Shift', bpm: 132, root: 41, // F
    bars: [0, 0, -4, -2, 0, 0, 3, -5],
    bell: [[[0, 0], [3, 0], [6, 3], [8, 0], [11, -2], [14, 0]], [[0, 5], [3, 3], [6, 0], [8, -2], [11, -5], [14, -2]], [[0, 0], [3, 0], [6, 7], [8, 5], [11, 3], [14, 5]], [[0, 3], [3, 0], [6, -2], [8, 0], [12, 8], [14, 7]]],
    bell2: [[[0, 12], [2, 12], [4, 10], [6, 7], [10, 7], [12, 8], [14, 7]], [[0, 5], [3, 7], [6, 3], [10, 0], [12, 3], [14, 5]], [[0, 12], [2, 12], [4, 15], [6, 12], [10, 10], [12, 8], [14, 7]], [[0, 8], [3, 7], [6, 5], [8, 3], [11, 2], [14, -1]]],
    bass: [2, 6, 10, 14], kick: [0, 4, 8, 12] },
  { name: 'Aisle Nine', bpm: 144, root: 38, // D
    bars: [0, 0, 1, 0, -4, -4, -2, -5],
    bell: [[[0, 7], [4, 7], [7, 8], [10, 7], [13, 3]], [[0, 5], [4, 3], [7, 0], [10, 3], [13, 2]], [[0, 7], [4, 7], [7, 10], [10, 8], [13, 7]], [[0, 5], [3, 3], [6, 2], [9, 0], [12, -1], [14, 2]]],
    bell2: [[[0, 12], [3, 15], [6, 14], [8, 12], [11, 8], [14, 7]], [[0, 8], [3, 7], [6, 5], [8, 7], [11, 3], [14, 2]], [[0, 12], [3, 15], [6, 17], [8, 15], [11, 14], [14, 12]], [[0, 10], [3, 8], [6, 7], [8, 5], [10, 3], [12, 2], [14, -1]]],
    bass: [0, 3, 6, 10, 13], kick: [0, 6, 10] },
  // eurobeat: 156 bpm, saw bass jo beat ke beech mein uchhalta hai, upar bada saw lead. F G Am Am, F G C E
  { name: 'Mountain Exit', bpm: 156, root: 33, euro: true, major: [-4, -2, 3, -5], // A
    bars: half([-4, -2, 0, 0, -4, -2, 3, -5]), kick: [0, 4, 8, 12], bell: [[], [], [], []], bell2: [[], [], [], []], bass: [],
    lead: half([[[0, 0, 3], [3, 0, 3], [6, 3, 2], [8, 7, 4], [12, 5, 2], [14, 3, 2]], [[0, 2, 3], [3, 2, 3], [6, 3, 2], [8, 5, 4], [12, 3, 2], [14, 2, 2]], [[0, 0, 3], [3, 3, 3], [6, 7, 2], [8, 12, 6], [14, 10, 2]], [[0, 7, 4], [4, 8, 2], [6, 7, 2], [8, 3, 6], [14, 3, 2]],
      [[0, 8, 3], [3, 8, 3], [6, 7, 2], [8, 5, 4], [12, 7, 2], [14, 8, 2]], [[0, 10, 3], [3, 10, 3], [6, 8, 2], [8, 7, 4], [12, 5, 4]], [[0, 7, 3], [3, 10, 3], [6, 15, 2], [8, 12, 4], [12, 10, 2], [14, 7, 2]], [[0, 11, 4], [4, 14, 4], [8, 19, 7]]]),
    verse: half([[[0, 0, 2], [4, 0, 2], [7, 3, 1], [8, 0, 3]], [[0, -2, 2], [4, 2, 2], [7, 0, 1], [8, -2, 3]], [[0, 0, 2], [4, 3, 2], [7, 5, 1], [8, 7, 4]], [[4, 7, 2], [7, 5, 1], [8, 3, 2], [12, 0, 3]],
      [[0, 0, 2], [4, 0, 2], [7, 3, 1], [8, 5, 3]], [[0, 5, 2], [4, 2, 2], [7, 3, 1], [8, 2, 3]], [[0, 3, 2], [4, 7, 2], [7, 5, 1], [8, 3, 3]], [[0, 2, 3], [4, 2, 2], [8, -1, 6]]]) },
];
export const TRACKS = SONGS.map((s) => s.name);
const PLAN = 'iiiiAAAAAAAABBBBBBBBbbbb', AGAIN = [4, 20]; // ek hi baar banao, beech ke 16 bar dobara jod do
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function shot(A, len, fn) { const n = (SR * len) | 0, b = A.createBuffer(1, n, SR), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = fn(i / SR, i); for (let i = 0; i < 200; i++) x[n - 1 - i] *= i / 200; return b; }
async function render(S) {
  const step = 60 / S.bpm / 4, bar = step * 16, L = bar * PLAN.length, A = new OfflineAudioContext(2, Math.ceil((L + 2.5) * SR), SR), at = (b, s) => b * bar + s * step, nz = () => Math.random() * 2 - 1;
  const G = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to); return g; }, F = (t, f, q, to) => { const l = A.createBiquadFilter(); l.type = t; l.frequency.value = f; l.Q.value = q; l.connect(to); return l; };
  const curve = (k) => { const c = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; }, drive = (k, to) => { const w = A.createWaveShaper(); w.curve = curve(k); w.oversample = '2x'; w.connect(to); return w; };
  const comp = A.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.12; comp.connect(G(0.7, A.destination)); const master = G(S.euro ? 0.66 : 0.42, drive(1.5, comp)), pump = G(1, master);
  const ir = A.createBuffer(2, SR * 1.7, SR); for (const c of [0, 1]) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = nz() * Math.exp(-i / (SR * 0.36)) * Math.min(1, i / 300); } const room = A.createConvolver(); room.buffer = ir; room.connect(G(0.2, pump));
  // saaz
  let p = 0, q = 0; const kick = shot(A, 0.42, (t) => { p += (TAU * (44 + 210 * Math.exp(-t * 38))) / SR; return Math.tanh(Math.sin(p) * 2.6 * Math.exp(-t * 7.5) + nz() * 0.5 * Math.exp(-t * 400)); });
  const clap = shot(A, 0.3, (t) => nz() * (Math.exp(-t * 17) * 0.7 + [0, 0.011, 0.023].reduce((s, o) => s + (t > o ? Math.exp(-(t - o) * 210) : 0), 0) * 0.6)), hat = shot(A, 0.07, (t) => { q = nz() - q * 0.55; return q * Math.exp(-t * 72); }), open = shot(A, 0.26, (t) => { q = nz() - q * 0.55; return q * Math.exp(-t * 14); });
  const sq = (x) => (x % 1 < 0.5 ? 1 : -1), bell = shot(A, 0.62, (t) => (sq(t * 540) * 0.55 + sq(t * 540 * 1.483) * 0.5 + sq(t * 1080 * 1.005) * 0.12) * (Math.exp(-t * 30) * 0.75 + Math.exp(-t * 6.2) * 0.45)); // 808 jaisi cowbell: do chaukor lehrein
  const crackle = shot(A, 3, () => (Math.random() < 0.0006 ? nz() * 0.9 : nz() * 0.012));
  const play = (b, t, v, to, rate = 1, pan = 0) => { const s = A.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; let o = G(v, to); if (pan) { const n = A.createStereoPanner(); n.pan.value = pan; n.connect(to); o.disconnect(); o.connect(n); } s.connect(o); s.start(t); return s; };
  const drums = G(S.euro ? 0.62 : 1, master), bells = F('bandpass', 1500, 0.35, G(1, pump)), bellRoom = G(0.55, room); bells.connect(bellRoom); const bassOut = F('lowpass', 1500, 0.7, G(0.62, pump)), dirt = drive(7, bassOut), pads = F('lowpass', 900, 0.6, G(1, pump)); pads.connect(room);
  { const s = play(crackle, 0, 0.35, master); s.loop = true; s.stop(L + 2.5); }
  // eurobeat ke saaz: saw ki chhoti chot (bass, arp) aur teen saw wala lead
  const saw = (f, t, d, v, to, cut, sweep, dets = [0]) => { const l = F('lowpass', cut, 1.1, to), g = G(0, l); l.frequency.setValueAtTime(cut * sweep, t); l.frequency.exponentialRampToValueAtTime(cut, t + Math.min(d, 0.14)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.setValueAtTime(v, t + d * 0.72); g.gain.linearRampToValueAtTime(0, t + d); for (const c of dets) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; if (d > 0.35) { const w = A.createOscillator(), k = A.createGain(); w.frequency.value = 5.6; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(14, t + 0.4); w.connect(k).connect(o.detune); w.start(t); w.stop(t + d); } o.connect(g); o.start(t); o.stop(t + d + 0.02); } };
  const song = S.euro && G(1.9, pump), echo = song && A.createDelay(1); if (song) { echo.delayTime.value = step * 3; const fb = G(0.34, echo); echo.connect(fb); echo.connect(G(0.3, pump)); song.connect(G(0.6, echo)); song.connect(G(0.5, room)); }
  const euro = (k, b, root, full) => {
    const maj = S.major.includes(S.bars[b % 8]), chord = [0, maj ? 4 : 3, 7, 12]; if (full) for (let s = 0; s < 16; s++) if (s % 4 > 1) saw(hz(root + (s % 4 === 3 ? 12 : 0)), at(b, s), step * 0.92, 0.62, pump, 620, 3.4);
    if (k === 'b') for (let s = 0; s < 16; s += 2) saw(hz(root + (s % 8 === 6 ? 12 : 0)), at(b, s), step * 1.7, 0.3, pump, 380 + (b % 4) * 160, 2.2);
    for (let s = k === 'i' && b < 2 ? 8 : 0; s < 16; s += k === 'b' ? 2 : 1) saw(hz(root + 24 + chord[[0, 2, 1, 3, 2, 1, 3, 2][s % 8]]), at(b, s), step * 0.7, k === 'B' ? 0.045 : k === 'b' ? 0.09 : 0.05, song, k === 'i' ? 700 + (b * 16 + s) * 26 : 2600, 1.6, [-5, 5]);
    if (k === 'B' || k === 'b') for (const [s, n, d] of S.lead[b % 8]) saw(hz(S.root + 36 + n), at(b, s), step * d * 0.94, k === 'B' ? 0.115 : 0.13, song, k === 'B' ? 4200 : 2200, 1.9, [-9, 0, 9]); else if (k === 'A') for (const [s, n, d] of S.verse[b % 8]) saw(hz(S.root + 36 + n), at(b, s), step * d * 0.9, 0.1, song, 2300, 2, [-6, 6]);
    if (full) for (const s of [0, 6, 12]) for (const n of chord.slice(1)) saw(hz(root + 24 + n), at(b, s), step * 1.5, 0.035, song, 3000, 1.8, [-7, 7]);
  };
  let last = null; [...PLAN].forEach((k, b) => {
    const root = S.root + S.bars[b % 8], full = k === 'A' || k === 'B', end = PLAN[b + 1] !== k, tune = (k === 'B' ? S.bell2 : S.bell)[b % 4];
    if (full) for (const s of S.kick) { if (end && s > 11) continue; const t = at(b, s); play(kick, t, 0.95, drums); pump.gain.setValueAtTime(S.euro ? 0.6 : 0.34, t); pump.gain.linearRampToValueAtTime(1, t + step * 2.6); }
    if (full) for (const s of [4, 12]) play(clap, at(b, s), 0.42, drums); if (end) for (let s = 12; s < 16; s++) play(clap, at(b, s), 0.16 + (s - 12) * 0.09, drums, 1 + (s - 12) * 0.12);
    for (let s = 0; s < 16; s++) { if (k === 'i' && b < 2) break; const off = s % 4 === 2; if (off && full) play(open, at(b, s), 0.13, drums, 1, 0.15); else if (full || s % 2 === 0) play(hat, at(b, s) + (s % 2 ? step * 0.1 : 0), (s % 2 ? 0.07 : 0.12) * (full ? 1 : 0.7), drums, 1, -0.2); }
    if (k === 'B' && b % 2) for (let s = 14; s < 16; s += 0.5) play(hat, at(b, s), 0.1, drums, 1.15, 0.3);
    for (const [s, n] of tune) { const v = (s % 4 ? 0.3 : 0.38) * (full ? 1 : 0.62), r = hz(S.root + 36 + n) / 540; play(bell, at(b, s), v, bells, r, s % 8 ? 0.12 : -0.12); if (k === 'B') play(bell, at(b, s) + step * 3, v * 0.28, bells, r, 0.55); }
    if (S.euro) euro(k, b, root, full);
    // 808: ek hi lambi lehar jo sur se sur phisalti hai
    if (!S.euro && (full || k === 'b')) for (const s of k === 'b' ? [0] : S.bass) { const t = at(b, s), o = A.createOscillator(), g = G(0, dirt), f = hz(root - (root > 42 ? 12 : 0)), d = k === 'b' ? bar * 0.9 : step * (S.bass.length > 4 ? 2.6 : 2.1); o.type = 'sine'; o.frequency.setValueAtTime(last && s === S.bass[0] ? last : f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); if (end && s === S.bass.at(-1)) o.frequency.exponentialRampToValueAtTime(f * 2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k === 'b' ? 0.4 : 0.75, t + 0.006); g.gain.setValueAtTime(k === 'b' ? 0.4 : 0.75, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02); last = f; }
    // dhundhla chord peeche
    for (const n of [0, 3, 7, 12]) for (const w of [-7, 7]) { const o = A.createOscillator(), g = G(0, pads), t = at(b, 0); o.type = 'sawtooth'; o.frequency.value = hz(root + 12 + (n === 3 && (S.major || [-4, 3, -2]).includes(S.bars[b % 8]) ? 4 : n)); o.detune.value = w; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(full ? 0.022 : 0.04, t + 0.12); g.gain.setValueAtTime(full ? 0.022 : 0.04, t + bar * 0.85); g.gain.linearRampToValueAtTime(0, t + bar); o.connect(g); o.start(t); o.stop(t + bar + 0.02); }
  });
  const raw = await A.startRendering(), m = Math.round(L * SR), a0 = Math.round(AGAIN[0] * bar * SR), a1 = Math.round(AGAIN[1] * bar * SR), n = m + a1 - a0, out = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: SR }); let peak = 0; // poonchh ko shuru mein mila do, taaki loop ka jod na sunai de
  for (const c of [0, 1]) { const x = raw.getChannelData(c), y = new Float32Array(n), tail = Math.min(x.length - m, a1 - a0); y.set(x.subarray(0, m)); y.set(x.subarray(a0, a1), m); for (let i = 0; i < tail; i++) { y[m + i] += x[m + i] * 0.6; y[i] += x[m + i] * 0.6; } for (let i = 0; i < 300; i++) y[m - 1 - i] *= i / 300; for (let i = 0; i < n; i += 3) peak = Math.max(peak, Math.abs(y[i])); out.copyToChannel(y, c); } out.peak = peak; return out;
}
export class Music {
  // track: -1 band, 0.. gaana. vol: 0..1
  constructor(track = 0, vol = 0.6) { this.track = track; this.vol = vol; this.buf = []; this.held = false; this.on = true; this.lift = 0; }
  plug(A, out) { this.A = A; this.g = A.createGain(); this.g.gain.value = 0; this.lp = A.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.lp.Q.value = 0.5; this.lp.connect(this.g).connect(out); this.go(); }
  async go() {
    const k = this.track; if (!this.A) return; if (this.src && this.now === k) return this.level(); this.src?.stop(this.A.currentTime + 0.25); this.src = null; this.now = k; if (k < 0) return this.level();
    this.g.gain.setTargetAtTime(0, this.A.currentTime, 0.07); try { this.buf[k] ||= render(SONGS[k]); const b = await this.buf[k]; if (this.now !== k || this.src) return; const s = (this.src = this.A.createBufferSource()); s.buffer = b; s.loop = true; s.connect(this.lp); s.start(this.A.currentTime + 0.05); } catch (e) { this.buf[k] = null; console.warn('music:', e); } this.level();
  }
  // ruka ho to dabi hui awaaz, khelte waqt poori
  level() { if (!this.A) return; const t = this.A.currentTime; this.g.gain.setTargetAtTime(this.on && this.track >= 0 ? this.vol * 0.62 * (this.held ? 0.4 : 1) : 0, t, 0.12); this.lp.frequency.setTargetAtTime(this.held ? 420 : 5200 + this.lift * 13000, t, 0.18); }
  // menu par hi banana shuru, taaki gaadi chalte hi gaana baje
  ready() { if (this.track >= 0) (this.buf[this.track] ||= render(SONGS[this.track])).catch(() => {}); }
  duck(v) { this.held = v; this.level(); }
  // drift chal raha ho to gaana khul jaata hai
  feel(v) { if (Math.abs(v - this.lift) > 0.08 || (v === 0) !== (this.lift === 0)) { this.lift = v; this.level(); } }
  pick(k) { this.track = k; return this.go(); }
  volume(v) { this.vol = v; this.level(); }
  mute(on) { this.on = on; this.level(); }
}
export { render as _render, SONGS as _songs };
