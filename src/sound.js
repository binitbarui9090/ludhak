// Pahiye ki gadgadahat, phisalne ki cheekh, takkar aur girte saamaan ki khanak. Sab yahin banta hai, koi audio file nahi.
export class Sound {
  constructor(on = true) { this.on = on; this.held = false; this.last = 0; }
  level() { this.m?.gain.setTargetAtTime(this.on && !this.held ? 0.8 : 0, this.A.currentTime, 0.03); }
  hush(v) { this.held = v; this.level(); }
  start() {
    if (this.A) return this.A.resume(); const A = (this.A = new AudioContext()), m = (this.m = A.createGain()), n = A.sampleRate * 3; m.gain.value = this.on && !this.held ? 0.8 : 0; const cp = (this.out = A.createDynamicsCompressor()); m.connect(cp).connect(A.destination);
    const white = (this.white = A.createBuffer(1, n, A.sampleRate)), rat = A.createBuffer(1, n, A.sampleRate), w = white.getChannelData(0), r = rat.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    for (let k = 0; k < 130; k++) { const s = (Math.random() * (n - 5000)) | 0, a = 0.1 + Math.random() ** 3; for (const f of [2130, 3470, 5210]) { const q = f * (0.95 + Math.random() * 0.1) * 6.283 / A.sampleRate; for (let i = 0; i < 4200; i++) r[s + i] += Math.sin(i * q) * Math.exp(-i / 520) * a * 0.3; } }
    const loop = (b, ty, f, Q) => { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; l.type = ty; l.frequency.value = f; l.Q.value = Q; g.gain.value = 0; s.connect(l).connect(g).connect(m); s.start(); return { s, l, g }; };
    this.low = loop(white, 'lowpass', 160, 0.7); this.hi = loop(white, 'bandpass', 900, 0.6); this.rat = loop(rat, 'highpass', 900, 0.4); this.sk = loop(white, 'bandpass', 1700, 7);
  }
  drive(b) { if (!this.A) return; const t = this.A.currentTime, v = Math.min(1.3, b.speed / 9), S = (p, x, k = 0.05) => p.setTargetAtTime(x, t, k); S(this.low.g.gain, v * 0.75); S(this.low.l.frequency, 90 + v * 210); S(this.hi.g.gain, v * v * 0.1); S(this.hi.l.frequency, 500 + v * 900); S(this.rat.g.gain, Math.min(1, v * 1.3) * 0.13 + Math.min(0.3, b.hit * 0.05)); S(this.rat.s.playbackRate, 0.7 + v * 0.4); S(this.sk.g.gain, b.scrub * 0.3, 0.03); S(this.sk.l.frequency, 1300 + v * 700); }
  hit(i) { if (!this.A) return; const A = this.A, t = A.currentTime, v = Math.min(1, i / 7), o = (f, d, a, ty = 'sine') => { const s = A.createOscillator(), g = A.createGain(); s.type = ty; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 0.8, t + d); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(g).connect(this.m); s.start(t); s.stop(t + d); }; o(82, 0.16, 0.7 * v); for (const f of [418, 1093, 1741, 2657, 3920]) o(f * (0.96 + Math.random() * 0.08), 0.16 + Math.random() * 0.5, 0.075 * v, 'triangle'); const s = A.createBufferSource(), g = A.createGain(); s.buffer = this.white; g.gain.setValueAtTime(0.3 * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); s.connect(g).connect(this.m); s.start(t, Math.random()); s.stop(t + 0.1); }
  // girti cheez: tin khanakta hai, dabba dhap karta hai, phal halka sa. Tokri mein gire to jaali bhi bajti hai.
  clack({ v, kind, r, cart }) {
    if (!this.A || !this.on || this.held) return; const A = this.A, t = A.currentTime; if (t - this.last < 0.035) return; this.last = t; const a = Math.min(1, v / 4.5) ** 1.3;
    const o = (f, d, g0, ty = 'sine') => { const s = A.createOscillator(), g = A.createGain(); s.type = ty; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 0.86, t + d); g.gain.setValueAtTime(Math.max(0.001, g0), t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(g).connect(this.m); s.start(t); s.stop(t + d); };
    const puff = (f, d, g0) => { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.white; l.type = 'lowpass'; l.frequency.value = f; g.gain.setValueAtTime(Math.max(0.001, g0), t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(l).connect(g).connect(this.m); s.start(t, Math.random() * 2); s.stop(t + d + 0.01); }, j = 0.92 + Math.random() * 0.16;
    if (kind === 'tin') { const f = (58 / Math.max(0.03, r)) * j; o(f, 0.09, 0.2 * a, 'triangle'); o(f * 2.31, 0.06, 0.1 * a, 'triangle'); puff(3200, 0.03, 0.22 * a); } else if (kind === 'ball') { o(150 * j, 0.07, 0.3 * a); puff(500, 0.05, 0.25 * a); } else { o(118 * j, 0.08, 0.26 * a); puff(1100, 0.07, 0.42 * a); }
    if (cart) for (const f of [1870, 2960, 4310]) o(f * j, 0.12 + Math.random() * 0.12, 0.05 * a, 'triangle');
  }
  toggle() { this.on = !this.on; this.level(); return this.on; }
}
