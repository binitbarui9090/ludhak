// Mixer: voices.js ki banayi awaazein game ke haal ke hisaab se bajti hain. Music alag file mein hai (music.js), par yahin se judta hai.
import { bang, birds, crickets, engine, flutter, horn, horn2, hum, KINDS, rain, sonic, splash, squeal, thing, thunder, wings } from './voices.js'; import { breathe } from './ready.js'; import { NIGHT, RAIN } from './night.js';
const SR = 44100, FIRE = [62, 150, 300], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), VOL = 0.8, CAR = 0.74; // CAR: engine kitna zor se
// drift ki asli recording, har zameen ki alag (public/snd, sab CC0). Number: loop ki lambai second mein
const SKID = { floor: 5.3, road: 5.2, wet: 3.8, grass: 4.2, sand: 3.4 }, PAD = 0.12, MIX = { floor: { floor: 0.6 }, road: { road: 0.67 }, wet: { wet: 0.76, road: 0.15 }, grass: { grass: 0.69 }, sand: { sand: 0.69 } };
export class Sound {
  constructor(on = true) { this.on = on; this.held = false; this.last = 0; this.busy = []; this.raw = {}; this.ear = { x: 0, z: 0, yaw: 0 }; }
  // menu dikhte hi thoda thoda karke bana lo, taaki pehla click na atke
  async prepare() {
    const R = this.raw; if (R.eng) return; const eng = []; for (const f of FIRE) { eng.push(engine(SR, f, 7 + f)); await breathe(); } R.flutter = [flutter(SR), flutter(SR)]; R.big = [bang(SR, 1), bang(SR, 1), bang(SR, 1)]; await breathe(); R.sonic = [sonic(SR)]; await breathe(); R.pop = [0, 1, 2, 3].map(() => bang(SR, 0)); for (const k of KINDS) { R[k] = [0, 1, 2, 3].map(() => thing(SR, k)); await breathe(); } if (RAIN) { R.rain = [rain(SR)]; await breathe(); R.boom = [thunder(SR, 3), thunder(SR, 8)]; await breathe(); } R.air = [NIGHT ? crickets(SR) : birds(SR)]; await breathe(); R.wings = [wings(SR), wings(SR)]; R.splash = [0, 1, 2].map(() => splash(SR)); R.hum = [hum(SR)]; R.horn = [horn(SR, 1)]; R.bell = [horn(SR, 0)]; await breathe(); R.eng = eng; if (this.A) this.plug(); await this.fetchSkids();
  }
  // net na mile to banayi hui cheekh se kaam chalao
  async fetchSkids() {
    const X = new OfflineAudioContext(1, 1, SR), got = {}; await Promise.all(Object.keys(SKID).map(async (k) => { try { const r = await fetch(import.meta.env.BASE_URL + 'snd/' + k + '.mp3'); if (r.ok) got[k] = await X.decodeAudioData(await r.arrayBuffer()); } catch {} }));
    for (const [k, f, n] of [['floor', 1180, 0.1], ['road', 820, 0.62]]) if (!got[k]) { const x = squeal(SR, f, n); got[k] = X.createBuffer(1, x.length, SR); got[k].copyToChannel(x, 0); got[k].plain = true; await breathe(); }
    this.skids = got; this.lay();
  }
  lay() { if (!this.A || !this.skids || this.sq) return; this.sq = {}; for (const k in this.skids) { const b = this.skids[k], q = (this.sq[k] = this.loop(b, 'lowpass', 9000, 0.3)); if (!b.plain) { q.s.loopStart = PAD; q.s.loopEnd = PAD + SKID[k]; } } }
  level() { this.m?.gain.setTargetAtTime(this.on && !this.held ? VOL : 0, this.A.currentTime, 0.03); }
  hush(v) { this.held = v; this.level(); this.music?.duck(v); }
  start() {
    if (this.A) { if (this.A.state !== 'running') this.A.resume(); return; } const A = (this.A = new AudioContext({ latencyHint: 'interactive' })), m = (this.m = A.createGain()), n = A.sampleRate * 3; m.gain.value = this.on && !this.held ? VOL : 0;
    const cp = (this.out = A.createDynamicsCompressor()); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = 0.004; cp.release.value = 0.16; // 0.7 tak jaisa ka taisa, uske upar naram mod: sabse zor ki takkar bhi phat-ti nahi
    const soft = (this.end = A.createWaveShaper()), K = 2049; soft.curve = Float32Array.from({ length: K }, (_, i) => { const x = (i / (K - 1)) * 2 - 1, v = Math.abs(x) * 2; return Math.sign(x) * (v < 0.7 ? v : 0.7 + 0.27 * Math.tanh((v - 0.7) / 0.27)); }); const half = A.createGain(); half.gain.value = 0.5; this.half = half; m.connect(cp).connect(half).connect(soft).connect(A.destination);
    // badi khaali dukaan ki goonj: pehle deewaron ki kuch saaf wapsi, phir ghulta hua shor. Bahar jaate hi band
    { const q = A.sampleRate, L = (q * 1.25) | 0, ir = A.createBuffer(2, L, q), hall = A.createConvolver(); for (const c of [0, 1]) { const x = ir.getChannelData(c); let lp = 0; for (let i = (q * 0.028) | 0; i < L; i++) { const t = i / q; lp += (Math.random() * 2 - 1 - lp) * (0.62 * Math.exp(-t * 2.2) + 0.08); x[i] = lp * Math.exp(-t * 4.6) * Math.min(1, (t - 0.028) * 40); } for (const [t, a] of [[0.019, 0.8], [0.031, -0.6], [0.047, 0.5], [0.068, -0.36]]) x[((t + c * 0.0035) * q) | 0] += a; } hall.buffer = ir; this.hall = A.createGain(); this.hall.gain.value = 0; m.connect(hall).connect(this.hall).connect(cp); }
    const white = (this.white = A.createBuffer(1, n, A.sampleRate)), rat = A.createBuffer(1, n, A.sampleRate), w = white.getChannelData(0), r = rat.getChannelData(0); for (let i = 0; i < n; i++) w[i] = Math.random() * 2 - 1;
    for (let k = 0; k < 130; k++) { const s = (Math.random() * (n - 5000)) | 0, a = 0.1 + Math.random() ** 3; for (const f of [2130, 3470, 5210]) { const q = f * (0.95 + Math.random() * 0.1) * 6.283 / A.sampleRate; for (let i = 0; i < 4200; i++) r[s + i] += Math.sin(i * q) * Math.exp(-i / 520) * a * 0.3; } }
    this.low = this.loop(white, 'lowpass', 160, 0.7); this.wind = this.loop(white, 'bandpass', 900, 0.6); this.rat = this.loop(rat, 'highpass', 900, 0.4); this.road = this.loop(white, 'bandpass', 420, 0.5); this.whine = this.osc('sawtooth', 300, 1400); this.spool = this.loop(white, 'bandpass', 6200, 14);
    this.plug(); this.music?.plug(A, this.half); // gaana compressor ke bahar: engine aur takkar use dabate nahi
  }
  // bani hui awaazein ab bajne layak
  plug() {
    const A = this.A, R = this.raw; if (!R.eng || this.buf) return; const B = (this.buf = {}), mk = (x) => { const b = A.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); return b; }; for (const k in R) B[k] = R[k].map(mk);
    const bus = A.createGain(), l = A.createBiquadFilter(), g = A.createGain(); l.type = 'lowpass'; l.frequency.value = 600; l.Q.value = 0.8; g.gain.value = 0; bus.connect(l).connect(g).connect(this.m); { const d = (this.rasp = A.createGain()), w = A.createWaveShaper(), h = A.createBiquadFilter(), o = (this.open = A.createGain()); d.gain.value = 5; w.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1; return Math.tanh(x * 3 + 0.35) - Math.tanh(0.35) * 0.9; }); h.type = 'bandpass'; h.frequency.value = 480; h.Q.value = 0.55; o.gain.value = 0; bus.connect(d).connect(w).connect(h).connect(o).connect(this.m); this.rh = h; } this.eng = { l, g, v: B.eng.map((b) => { const s = A.createBufferSource(), q = A.createGain(); s.buffer = b; s.loop = true; q.gain.value = 0; s.connect(q).connect(bus); s.start(0, Math.random()); return { s, q }; }) };
    this.lay(); this.near = this.loop(B.eng[1], 'lowpass', 1500, 0.6); this.air = this.loop(B.air[0], 'lowpass', 9000, 0.3); this.humm = this.loop(B.hum[0], 'lowpass', 900, 0.4); if (B.rain) { this.wet = this.loop(B.rain[0], 'lowpass', 9000, 0.3); this.storm = this.A.currentTime + 9; }
  }
  loop(b, ty, f, Q) { const A = this.A, s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; l.type = ty; l.frequency.value = f; l.Q.value = Q; g.gain.value = 0; s.connect(l).connect(g).connect(this.m); s.start(); return { s, l, g }; }
  osc(ty, f, lp) { const A = this.A, o = A.createOscillator(), l = A.createBiquadFilter(), g = A.createGain(); o.type = ty; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = lp; g.gain.value = 0; o.connect(l).connect(g).connect(this.m); o.start(); return { o, l, g }; }
  // ek baar bajao. at: duniya mein kahan (door ho to dheema, side mein ho to us kaan mein)
  one(set, v, rate = 1, at = null, lp = 0) {
    const A = this.A; if (!A || !this.on || this.held || !set || v < 0.004) return; let g0 = v, pan = 0; if (at) { const dx = at.x - this.ear.x, dz = at.z - this.ear.z, d = Math.hypot(dx, dz); g0 *= 1 / (1 + (d / 4.5) ** 1.7); if (g0 < 0.004) return; const c = Math.cos(this.ear.yaw), s = Math.sin(this.ear.yaw); pan = clamp((-(dx * c - dz * s) / Math.max(1.5, d)) * 0.75, -0.75, 0.75); lp ||= 16000 / (1 + d / 14); }
    const t = A.currentTime; this.busy = this.busy.filter((e) => e > t); if (this.busy.length > 26) return; const s = A.createBufferSource(), g = A.createGain(), p = A.createStereoPanner(); s.buffer = set[(Math.random() * set.length) | 0]; s.playbackRate.value = rate; g.gain.value = g0; p.pan.value = pan; if (lp && lp < 15000) { const l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; s.connect(l).connect(g); } else s.connect(g); g.connect(p).connect(this.m); s.start(t); this.busy.push(t + s.buffer.duration / rate);
  }
  // har frame. G: gearbox, out: 0 dukaan ke andar, 1 bahar sadak par, on: ground.js ka jawab
  drive(b, car, G, out = 0, on = 'floor') {
    if (!this.A) return; const lawn = on === 'grass', t = this.A.currentTime, S = (p, x, k = 0.05) => p.setTargetAtTime(x, t, k), T = car ? 0.1 : 1, sp = b.speed, v = Math.min(1.3, sp / 9), fast = clamp((sp - 8) / 22, 0, 1), roll = clamp(sp / 9, 0, 1);
    S(this.hall.gain, 0.55 * (1 - out), 0.22); S(this.low.g.gain, v * (car ? 0.26 : 0.75) + fast * 0.3); S(this.low.l.frequency, 90 + v * 210); S(this.wind.g.gain, v * v * 0.05 + fast * 0.2); S(this.wind.l.frequency, 500 + v * 700 + fast * 900); S(this.rat.g.gain, Math.min(1, v * 1.3) * 0.13 * T * (1 + out * 0.8) + Math.min(0.3, b.hit * 0.05)); S(this.rat.s.playbackRate, 0.7 + v * 0.4);
    S(this.road.g.gain, roll * (0.03 + out * (lawn ? 0.34 : 0.13)) * (car ? 1 : 0.8)); S(this.road.l.frequency, lawn ? 150 + sp * 9 : 260 + sp * 26); // ghaas par bhaari, dabi hui ghadghadahat
    // tyre: farsh par oonchi cheekh, daamar par bhaari cheekh, geele mein paani ki sarsarahat, ghaas aur ret mein ragad. Jagah badle to ek doosre mein ghul jaati hain
    if (this.sq) {
      const loose = lawn || on === 'sand', k = clamp(b.scrub * (loose ? 1.35 : 1), 0, 1) * clamp((sp + (b.nut ? 3 : 0)) / 3, 0, 1), a = k ** (loose ? 0.9 : 1.3) * (car ? 1 : 0.7), rate = (car ? 0.94 : 1.16) + Math.min(0.26, sp * 0.014) - Math.abs(b.slip) * 0.07 + (b.stop ? 0.08 : 0), mix = MIX[on] || MIX.floor;
      for (const q in this.sq) { S(this.sq[q].g.gain, a * (mix[q] || 0), 0.05); S(this.sq[q].s.playbackRate, q === 'floor' || q === 'road' ? rate : 0.88 + Math.min(0.3, sp * 0.016), 0.07); }
    }
    // mahaul: bahar chidiya ya jheengur (tez chalo to hawa mein dab jaate hain), andar gunjan, fridge ke paas zyada
    if (this.air) { const cold = Math.exp(-Math.max(0, b.z + 29) / 5) * clamp((15 - b.x) / 3, 0, 1); S(this.air.g.gain, RAIN ? 0 : out * (NIGHT ? 0.075 : 0.13) * (1 - fast * 0.75), 0.5); if (this.wet) { S(this.wet.g.gain, out ? 0.2 : 0.085, 0.35); S(this.wet.l.frequency, out ? 9000 : 750, 0.35); if (t > this.storm) { this.storm = t + 28 + Math.random() * 50; this.one(this.buf.boom, out ? 0.4 : 0.24, 0.85 + Math.random() * 0.25); } } S(this.humm.g.gain, (1 - out) * (0.018 + cold * 0.075), 0.4); }
    const e = this.eng; if (!e) return; if (!car) { S(e.g.gain, 0, 0.1); S(this.open.gain, 0, 0.1); S(this.whine.g.gain, 0); S(this.spool.g.gain, 0); return; }
    const f = (4 + G.rpm * 355) * (this.tone || 1) * (b.hot > 1.5 ? 0.9 : 1), gas = b.gas && !G.cut; e.v.forEach(({ s, q }, i) => { S(s.playbackRate, clamp(f / FIRE[i], 0.3, 3.2), 0.018); const d = Math.abs(Math.log2(f / FIRE[i])), far = i === 0 && f < FIRE[0] ? 0 : i === 2 && f > FIRE[2] ? 0 : d; S(q.gain, Math.max(0, 1 - far / 1.2) ** 0.7, 0.03); });
    const bust = b.hot > 1.5, raw = bust ? 1.12 : 1; S(this.open.gain, bust ? CAR * (gas ? 0.2 + G.rpm * 0.14 : 0.13 + G.rpm * 0.05) * (0.8 + Math.random() * 0.4) * (G.cut ? 0.4 : 1) : 0, bust ? 0.025 : 0.08); S(this.rh.frequency, 260 + G.rpm * 760, 0.04); /* phata silencer: khuli, bhari, phati hui awaaz. Theek hone tak aisi hi */ S(e.l.frequency, (gas ? 1100 + G.rpm * 5600 : 480 + G.rpm * 1500) * raw + (raw - 1) * 1600, 0.04); S(e.g.gain, raw * CAR * (gas ? 0.2 + G.rpm * 0.13 : 0.1 + G.rpm * 0.05) * (G.cut ? 0.45 : 1), G.cut ? 0.012 : 0.05);
    S(this.spool.g.gain, G.boost ** 2 * 0.1); S(this.spool.l.frequency, 3600 + G.boost * 4200); S(this.whine.g.gain, G.back ? Math.min(0.035, sp * 0.009) : 0); S(this.whine.o.frequency, 120 + sp * 105);
    if (G.blow > 0.2) this.one(this.buf.flutter, 0.28 * G.blow, 0.92 + Math.random() * 0.18);
  }
  // sabse paas wali doosri gaadi ka engine (rival ya dost). q: { d: doori, rpm, gas, v: kitni tezi se paas aa rahi hai }
  other(q) { if (!this.near) return; const t = this.A.currentTime, S = (p, x, k = 0.06) => p.setTargetAtTime(x, t, k); if (!q || q.d > 30) return S(this.near.g.gain, 0, 0.15); S(this.near.g.gain, CAR * (0.11 + q.rpm * 0.12) * (q.gas ? 1 : 0.6) / (1 + (q.d / 3.2) ** 1.6)); S(this.near.s.playbackRate, clamp(((4 + q.rpm * 355) / FIRE[1]) * (1 + clamp(q.v / 60, -0.12, 0.12)), 0.3, 3)); S(this.near.l.frequency, (700 + q.rpm * 3200) / (1 + q.d / 14)); }
  // silencer ka dhamaka. s: 0..1, at: kisi aur ki gaadi ho to uski jagah
  door() { if (this.buf) { this.one(this.buf.box, 0.5, 0.62); setTimeout(() => this.one(this.buf?.box, 0.22, 1.25), 70); } }
  pop(s, at) { if (!this.buf) return; const big = s > 0.72; this.one(big ? this.buf.big : this.buf.pop, (big ? 0.5 : 0.32) * (0.45 + s * 0.6), 0.88 + Math.random() * 0.3, at); }
  boom(at) { if (!this.buf || !this.on || this.held) return; this.one(this.buf.sonic, 1.25, 1, at); if (!at) this.music?.dip(); }
  // silencer phata, aur uska tukda zameen par khanka
  burst(at) { if (!this.buf) return; this.one(this.buf.big, 0.95, 0.72, at); this.one(this.buf.big, 0.6, 1.05, at); this.one(this.buf.tin, 0.6, 0.5, at); }
  clink(v, at) { if (this.buf) this.one(this.buf.tin, 0.5 * v, 0.8 + Math.random() * 0.5, at); }
  // race ki ginti: teen chhoti, ek lambi oonchi
  beep(go) { if (!this.A || !this.on || this.held) return; const A = this.A, t = A.currentTime, o = A.createOscillator(), g = A.createGain(), l = go ? 0.75 : 0.2; o.type = 'triangle'; o.frequency.value = go ? 1046 : 523; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.01); g.gain.setValueAtTime(0.2, t + l * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t + l); o.connect(g).connect(this.m); o.start(t); o.stop(t + l + 0.05); }
  // kabootaron ka jhund uda
  flock(at) { this.one(this.buf?.wings, 0.6, 0.92 + Math.random() * 0.2, at); }
  wade(v, at) { this.one(this.buf?.splash, 0.1 + v * 0.42, 1.12 - v * 0.25 + Math.random() * 0.14, at); }
  // kind: garage ka horn, pehli baar bajne par banta hai
  honk(car, at, kind = 0) { if (kind && this.A) { const X = (this.extra ||= []); if (!X[kind]) { const x = horn2(SR, kind), b = this.A.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); X[kind] = [b]; } return this.one(X[kind], 0.46, 1, at); } this.one(this.buf?.[car ? 'horn' : 'bell'], car ? 0.5 : 0.42, 1, at); }
  // camera ka shutter: khat-khat
  snap() { if (!this.A || !this.on || this.held) return; const A = this.A, t = A.currentTime; for (const [at, f, v] of [[0, 3200, 0.5], [0.075, 2100, 0.38]]) { const s = A.createBufferSource(), l = A.createBiquadFilter(), g = A.createGain(); s.buffer = this.white; l.type = 'bandpass'; l.frequency.value = f; l.Q.value = 1.1; g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0005, t + at + 0.045); s.connect(l).connect(g).connect(this.m); s.start(t + at, Math.random() * 2, 0.06); } }
  // till ka scanner
  scan() { if (!this.A || !this.on || this.held) return; const A = this.A, t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = 'triangle'; o.frequency.value = 1980; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.004); g.gain.setValueAtTime(0.1, t + 0.06); g.gain.linearRampToValueAtTime(0.0001, t + 0.08); o.connect(g).connect(this.m); o.start(t); o.stop(t + 0.09); }
  // saaf drift ka chhota sa inaam
  ding(big) { if (!this.A || !this.on || this.held) return; const A = this.A, t = A.currentTime; for (const [i, f] of (big ? [784, 1175] : [659]).entries()) { const o = A.createOscillator(), g = A.createGain(), s = t + i * 0.09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(big ? 0.13 : 0.07, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0005, s + 0.42); o.connect(g).connect(this.m); o.start(s); o.stop(s + 0.45); } }
  // trolley jaali ki tarah khanakti hai, gaadi plastic bumper ki tarah
  hit(i, car) {
    if (!this.A) return; const v = Math.min(1, i / 7); if (car && this.buf) { this.one(this.buf.carton, 0.75 * v, 1.1 + Math.random() * 0.2); this.one(this.buf.plastic, 0.6 * v, 0.62 + Math.random() * 0.12); if (v > 0.45) this.one(this.buf.tin, 0.22 * v, 0.7); return; }
    const A = this.A, t = A.currentTime, o = (f, d, a, ty = 'sine') => { const s = A.createOscillator(), g = A.createGain(); s.type = ty; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 0.8, t + d); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d); s.connect(g).connect(this.m); s.start(t); s.stop(t + d); }; o(82, 0.16, 0.7 * v); for (const f of [418, 1093, 1741, 2657, 3920]) o(f * (0.96 + Math.random() * 0.08), 0.16 + Math.random() * 0.5, 0.075 * v, 'triangle'); const s = A.createBufferSource(), g = A.createGain(); s.buffer = this.white; g.gain.setValueAtTime(0.3 * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09); s.connect(g).connect(this.m); s.start(t, Math.random()); s.stop(t + 0.1);
  }
  // girti cheezein: har material ki apni awaaz. Badi cheez neeche ke sur mein, tokri mein gire to jaali bhi bajti hai
  clacks(list) {
    if (!this.buf || !this.on || this.held) return; const t = this.A.currentTime; for (const { v, kind, r, cart, x, z } of list) { if (t - this.last < 0.014) return; this.last = t; const a = Math.min(1, v / 4.5) ** 1.3; this.one(this.buf[kind] || this.buf.box, 0.55 * a, (0.93 + Math.random() * 0.16) * clamp(1.18 - r * 0.9, 0.75, 1.15), { x, z }); if (cart) this.one(this.buf.tin, 0.16 * a, 1.7 + Math.random() * 0.4); }
  }
  toggle() { this.on = !this.on; this.level(); return this.on; }
}
