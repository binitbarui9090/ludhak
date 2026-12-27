// Saari awaazein yahin ganit se banti hain: engine, silencer, tyre aur har cheez ke girne ki awaaz. Koi audio file nahi.
// Har function ek Float32Array deta hai; sound.js unhe bajata hai.
const TAU = Math.PI * 2, rnd = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// ek jaisa random, taaki engine har baar wahi lage
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
export function level(x, peak = 0.9) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; }
// biquad (rbj). loop: do chakkar, taaki jod par tik na sunai de
export function filt(x, sr, type, f, Q = 0.707, loop = false) {
  const w = (TAU * clamp(f, 10, sr * 0.45)) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * Q), A = 1 + a; let b0, b1, b2; if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; } else if (type === 'hp') { b1 = -1 - c; b0 = b2 = -b1 / 2; } else { b0 = a; b1 = 0; b2 = -a; }
  const a1 = -2 * c, a2 = 1 - a, y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let k = loop ? 2 : 1; k--;) for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / A; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
const add = (a, b, k = 1) => { for (let i = 0; i < a.length; i++) a[i] += b[i] * k; return a; };
const noise = (n, r = rnd) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 2 - 1; return o; };

// ---------- inline-6 ----------
// Chhe cylinder, har ek thoda alag. Har dhamaka ek chhoti dhadkan hai jo lambe silencer mein goonjti hai.
export function engine(sr, fire, seed) {
  const r = seeded(seed), per = sr / fire, cyc = Math.max(4, Math.round((fire * 1.3) / 6)), n = Math.round(cyc * 6 * per), x = new Float32Array(n), cyl = Array.from({ length: 6 }, () => [0.82 + r() * 0.36, (r() - 0.5) * 0.05]);
  for (let c = 0; c < cyc; c++) for (let k = 0; k < 6; k++) { const at = (c * 6 + k + cyl[k][1]) * per, amp = cyl[k][0] * (0.93 + r() * 0.14), len = Math.min(per * 2.4, sr * 0.022); for (let i = 0; i < len; i++) { const t = i / sr, e = Math.exp(-i / (len * 0.24)), p = i / per, v = amp * (Math.sin(TAU * Math.min(1, p * 1.35)) * 0.9 * (p < 0.75 ? 1 : 0) + (r() * 2 - 1) * 0.3 * e) * e; void t; x[(((at + i) | 0) + n) % n] += v; } }
  // silencer ki goonj: lambi nali (neeche), box (beech), sira (upar)
  const y = new Float32Array(n); add(y, filt(x, sr, 'lp', 210, 0.9, true), 1.5); add(y, filt(x, sr, 'bp', 118, 2.2, true), 0.9); add(y, filt(x, sr, 'bp', 340, 2.4, true), 1.1); add(y, filt(x, sr, 'bp', 760, 2, true), 0.75); add(y, filt(x, sr, 'bp', 1850, 1.4, true), 0.42); add(y, filt(x, sr, 'hp', 3200, 0.7, true), 0.12);
  level(y, 1); for (let i = 0; i < n; i++) y[i] = Math.tanh(y[i] * 2.3); return level(filt(y, sr, 'hp', 32, 0.7, true), 0.85);
}
// turbo ka bacha hua dabaav: stu-tu-tu-tu
export function flutter(sr) { const n = (sr * 0.52) | 0, w = noise(n), a = filt(w, sr, 'bp', 2300, 1.6), b = filt(w, sr, 'bp', 5200, 1.2), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, ph = 27 * t - 9 * t * t, q = ph - Math.floor(ph), g = Math.exp(-q * 5.2) * Math.min(1, q * 30) * Math.exp(-t * 4.6); o[i] = (a[i] * 1.6 + b[i] * 0.7) * g; } return level(o, 0.8); }
// kabootar ek saath udte hain: pankhon ki phad-phad, har patakh thodi alag
export function wings(sr) { const n = (sr * 1.1) | 0, w = noise(n), a = filt(w, sr, 'bp', 760, 0.9), b = filt(w, sr, 'bp', 2100, 1), o = new Float32Array(n); for (let k = 0; k < 5; k++) { let t = rnd() * 0.16; const f = 10.5 + rnd() * 3; while (t < 1) { const s = (t * sr) | 0, v = (0.5 + rnd() * 0.5) * Math.exp(-t * 2.6) * Math.min(1, t * 14 + 0.3); for (let i = 0; i < sr * 0.045 && s + i < n; i++) { const e = Math.exp(-i / (sr * 0.011)) * Math.min(1, i / (sr * 0.002)); o[s + i] += (a[s + i] * 1.5 + b[s + i] * 0.6) * e * v; } t += (1 / f) * (0.9 + rnd() * 0.2); } } return level(o, 0.8); }
// silencer ka dhamaka: tez phat, neeche ka dhakka, aur chatakti poonchh
export function bang(sr, big) {
  const n = (sr * (big ? 0.5 : 0.28)) | 0, w = noise(n), o = new Float32Array(n), body = filt(w, sr, 'bp', big ? 420 : 640, 0.8), top = filt(w, sr, 'hp', 1800, 0.7); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr, f = 46 + (big ? 130 : 170) * Math.exp(-t * 42); ph += (TAU * f) / sr; o[i] = Math.sin(ph) * Math.exp(-t * (big ? 13 : 24)) * 1.15 + body[i] * Math.exp(-t * (big ? 15 : 30)) * 2.6 + top[i] * Math.exp(-t * 85) * 1.5; }
  for (let k = big ? 7 : 3; k--;) { const at = ((0.03 + rnd() * (big ? 0.3 : 0.14)) * sr) | 0, a = 0.12 + rnd() * 0.24; for (let i = 0; i < sr * 0.012 && at + i < n; i++) o[at + i] += w[i] * Math.exp(-i / (sr * 0.002)) * a; }
  for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * 2.1); return level(o, 0.95);
}
// tyre: rabar chipakta aur chhoot-ta hai. Teen kareeb ke sur jo hilte rehte hain, saath mein ragad
export function squeal(sr, base, rough) {
  const n = sr * 2.4 | 0, o = new Float32Array(n), w = noise(n); let last = [0, 0, 0]; const ph = [0, 1, 2], K = [1, 1.19, 2.03], G = [0.6, 0.45, 0.2], wob = K.map(() => Array.from({ length: 4 }, () => [Math.round(1 + rnd() * 26) / 2.4, rnd() * TAU, 0.006 + rnd() * 0.014])); void last;
  for (let i = 0; i < n; i++) { const t = i / sr; for (let k = 0; k < 3; k++) { let f = 1; for (const [q, p, a] of wob[k]) f += Math.sin(TAU * q * t + p) * a; ph[k] += (base * K[k] * f) / sr; const s = ph[k] % 1; o[i] += (Math.sin(TAU * s) + 0.45 * Math.sin(TAU * 2 * s + 0.6) + 0.22 * Math.sin(TAU * 3 * s)) * G[k]; } }
  const a = filt(w, sr, 'bp', base * 1.6, 0.8, true), b = filt(w, sr, 'lp', 700, 0.7, true); for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * (1 - rough * 0.72) * 1.2 + a[i] * (1 + rough * 3) + b[i] * rough * 2.2);
  const m = (sr * 0.12) | 0; for (let i = 0; i < m; i++) { const u = i / m; o[i] = o[i] * u + o[n - m + i] * (1 - u); } return level(o.slice(0, n - m), 0.8);
}

// horn. gaadi: do reed wala chhota sa "meep", trolley: cycle ki ghanti
export function horn(sr, car) {
  const n = (sr * (car ? 0.42 : 1.5)) | 0, o = new Float32Array(n);
  if (car) {
    for (const [f, a] of [[494, 1], [622, 0.85]]) { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += (f * (1 - 0.05 * Math.exp(-t * 70))) / sr; const s = p % 1; o[i] += (Math.tanh(Math.sin(TAU * s) * 3.2 + 0.7) + 0.3 * Math.sin(TAU * 3 * s)) * a; } }
    const e = add(filt(o, sr, 'bp', 1500, 0.8), filt(o, sr, 'lp', 2600, 0.8), 0.5); for (let i = 0; i < n; i++) { const t = i / sr; o[i] = e[i] * Math.min(1, t / 0.008) * Math.min(1, (0.42 - t) / 0.05); }
  } else {
    for (const [at, k] of [[0, 0.75], [0.085, 0.6], [0.17, 1]]) for (const [f, d, a] of [[2090, 0.42, 1], [2104, 0.36, 0.8], [4310, 0.2, 0.5], [6870, 0.1, 0.3], [5230, 0.13, 0.25]]) { const s = (at * sr) | 0; for (let i = 0; s + i < n; i++) o[s + i] += Math.sin((TAU * f * i) / sr) * Math.exp(-i / (d * sr)) * a * k * Math.min(1, i / 20); }
    for (let i = 0, m = sr * 0.1; i < m; i++) o[n - 1 - i] *= i / m;
  }
  return level(o, 0.85);
}

// garage ke horn. 1 truck: do gehre bhonpu, 2 joker: rabar ka gola "honk-honk", 3 fanfare: chaar sur
export function horn2(sr, kind) {
  const N = [0, [[0, 0.95, 155, 1], [0, 0.95, 196, 0.9], [0, 0.95, 233, 0.55]], [[0, 0.17, 392, 1], [0.24, 0.27, 330, 1]], [[0, 0.12, 523, 1], [0.13, 0.12, 659, 1], [0.26, 0.12, 784, 1], [0.39, 0.42, 1047, 1], [0.39, 0.42, 659, 0.5]]][kind], n = (sr * Math.max(...N.map(([a, d]) => a + d + 0.06))) | 0, o = new Float32Array(n);
  for (const [at, d, f, a] of N) { let p = 0; for (let i = 0, m = (d + 0.05) * sr; i < m; i++) { const t = i / sr, u = t / d, k = (at * sr + i) | 0; if (k >= n) break; p += (f * (kind === 2 ? 1 + 0.16 * Math.sin(Math.min(1, u) * Math.PI) - 0.1 * u : kind === 1 ? 1 - 0.04 * Math.exp(-t * 22) : 1 + 0.004 * Math.sin(t * 38))) / sr; const s = p % 1, w = kind === 1 ? 2 * s - 1 + Math.sin(TAU * s) : kind === 2 ? Math.tanh(Math.sin(TAU * s) * 5 + 1.4) : Math.sin(TAU * s) + 0.5 * Math.sin(TAU * 2 * s) + 0.32 * Math.sin(TAU * 3 * s) + 0.2 * Math.sin(TAU * 4 * s); o[k] += w * a * Math.min(1, t / (kind === 1 ? 0.03 : 0.012)) * Math.min(1, Math.max(0, (d + 0.05 - t) / 0.05)); } }
  return level(filt(o, sr, 'lp', kind === 1 ? 1500 : kind === 2 ? 2400 : 4200, 0.8), 0.85);
}

// ---------- girti cheezein ----------
// modes: [sur, kitni der (s), kitna], hiss: [filter, sur, der, kitna], bits: chhote tik [ginti, kitni der mein, sur, kitna]
const STUFF = {
  can: { len: 0.34, modes: [[820, 0.075, 1], [1390, 0.06, 0.7], [2210, 0.045, 0.55], [3480, 0.03, 0.4], [330, 0.05, 0.7]], hiss: ['bp', 3000, 0.012, 1.1], bits: [2, 0.09, 2600, 0.25] }, // bhara hua tin: chhota, thos "tunk"
  tin: { len: 0.5, modes: [[1180, 0.16, 0.8], [1870, 0.13, 0.7], [2960, 0.1, 0.55], [4420, 0.07, 0.4], [610, 0.08, 0.5]], hiss: ['hp', 3400, 0.012, 0.8], bits: [3, 0.12, 4200, 0.22] }, // halka, khokla
  plastic: { len: 0.3, modes: [[235, 0.045, 1], [410, 0.035, 0.75], [905, 0.018, 0.35]], hiss: ['bp', 1500, 0.02, 0.9], bits: [5, 0.12, 3400, 0.3] }, // khokli bottle: "tok" aur kadkad
  glass: { len: 0.55, modes: [[2140, 0.17, 0.8], [3390, 0.13, 0.7], [5230, 0.1, 0.5], [7600, 0.06, 0.35], [420, 0.03, 0.6]], hiss: ['hp', 5000, 0.006, 0.7], bits: [2, 0.1, 6200, 0.2] },
  box: { len: 0.24, modes: [[165, 0.045, 1], [290, 0.03, 0.4]], hiss: ['lp', 1150, 0.038, 1.5], bits: [9, 0.1, 2300, 0.2] }, // gatta, andar daane hilte hain
  carton: { len: 0.4, modes: [[84, 0.085, 1.2], [148, 0.06, 0.6]], hiss: ['lp', 620, 0.075, 1.6], bits: [4, 0.16, 1500, 0.14] },
  crisps: { len: 0.32, modes: [[190, 0.02, 0.25]], hiss: ['hp', 2600, 0.05, 0.5], bits: [34, 0.22, 4800, 0.75] }, // chips ka packet: sirf kadkad
  sack: { len: 0.3, modes: [[96, 0.06, 1.2]], hiss: ['lp', 900, 0.07, 1.5], bits: [12, 0.16, 1900, 0.14] }, // aata chawal: "dhup"
  fruit: { len: 0.2, modes: [[128, 0.045, 1.2], [212, 0.028, 0.45]], hiss: ['lp', 480, 0.03, 1.1], bits: [0, 0, 0, 0] },
  drum: { len: 1.1, modes: [[92, 0.3, 1.1], [147, 0.26, 0.8], [238, 0.2, 0.6], [391, 0.13, 0.4], [640, 0.08, 0.25]], hiss: ['bp', 700, 0.03, 0.9], bits: [0, 0, 0, 0] },
  rubber: { len: 0.24, modes: [[205, 0.055, 1], [330, 0.03, 0.35]], hiss: ['lp', 1000, 0.025, 0.7], bits: [0, 0, 0, 0] },
  pot: { len: 0.36, modes: [[690, 0.06, 0.9], [1230, 0.05, 0.7], [1910, 0.035, 0.5], [150, 0.05, 0.6]], hiss: ['bp', 2000, 0.02, 0.8], bits: [7, 0.2, 2700, 0.24] },
};
export const KINDS = Object.keys(STUFF);
export function thing(sr, kind) {
  const d = STUFF[kind], n = (sr * d.len) | 0, o = new Float32Array(n), w = noise(n), h = filt(w, sr, ...d.hiss.slice(0, 2), 0.7), [cnt, over, bf, bg] = d.bits; let hm = 0; for (const v of h) hm = Math.max(hm, Math.abs(v));
  for (const [f, t, g] of d.modes) { const q = (TAU * f * (0.955 + rnd() * 0.09)) / sr, k = 1 / (t * sr), a = g * (0.7 + rnd() * 0.6); for (let i = 0; i < n; i++) o[i] += Math.sin(i * q) * Math.exp(-i * k) * a * Math.min(1, i / 14); }
  for (let i = 0; i < n; i++) o[i] += (h[i] / hm) * Math.exp(-i / (d.hiss[2] * sr)) * d.hiss[3];
  for (let k = 0; k < cnt; k++) { const at = (Math.pow(rnd(), 1.4) * over * sr) | 0, a = bg * (0.3 + rnd() * 0.7), q = (TAU * bf * (0.6 + rnd() * 0.8)) / sr; for (let i = 0; i < sr * 0.006 && at + i < n; i++) o[at + i] += Math.sin(i * q + rnd() * 0.7) * Math.exp(-i / (sr * 0.0011)) * a; }
  for (let i = 0, m = sr * 0.01; i < m; i++) o[n - 1 - i] *= i / m; return level(o, 0.9);
}
// ---------- mahaul: chhote loop, seam par kuch nahi bajta ----------
// din ki chidiya: 4 alag bolne wali, har ek ki apni seeti
export function birds(sr, seed = 11) {
  const r = seeded(seed), n = sr * 14, o = new Float32Array(n), put = (t, f0, f1, d, a, wob) => { const s = (t * sr) | 0, m = (d * sr) | 0; let p = 0; for (let i = 0; i < m && s + i < n; i++) { const u = i / m; p += (TAU * (f0 + (f1 - f0) * u + Math.sin(u * TAU * wob) * f0 * 0.05)) / sr; o[s + i] += Math.sin(p) * a * Math.sin(Math.PI * u) ** 1.4; } };
  for (const [base, gap, loud] of [[3400, 3.1, 1], [4600, 2.2, 0.55], [2600, 4.6, 0.7], [5400, 3.7, 0.35]]) for (let t = r() * gap; t < 12.6; t += gap * (0.6 + r() * 0.9)) { const k = 2 + ((r() * 4) | 0), up = r() > 0.5, d = 0.07 + r() * 0.09; for (let j = 0; j < k; j++) put(t + j * (d + 0.05), base * (0.92 + r() * 0.16), base * (up ? 1.18 : 0.8), d, loud * (0.7 + r() * 0.3), 1 + r() * 3); }
  return level(o, 0.8);
}
// raat ke jheengur: teen, thoda alag sur aur taal
export function crickets(sr, seed = 5) {
  const r = seeded(seed), n = sr * 8, o = new Float32Array(n); for (const [f, rate, a] of [[4180, 2, 1], [4530, 1.5, 0.6], [3890, 2.5, 0.45]]) { const ph = r(); for (let i = 0; i < n; i++) { const t = i / sr, c = (t * rate + ph) % 1; if (c > 0.42) continue; const e = Math.sin((Math.PI * c) / 0.42) ** 0.7, b = Math.max(0, Math.sin(TAU * t * 34)) ** 1.5; o[i] += Math.sin(TAU * f * t) * e * b * a; } }
  return level(o, 0.8);
}
// baarish: barik phuhaar aur paas girti boondein
export function rain(sr, seed = 23) {
  const r = seeded(seed), n = sr * 6, w = noise(n, r), o = filt(w, sr, 'bp', 1900, 0.5, true); add(o, filt(w, sr, 'hp', 4800, 0.7, true), 0.55); add(o, filt(w, sr, 'lp', 380, 0.7, true), 0.7); level(o, 0.5);
  for (let k = 0; k < 900; k++) { const at = (r() * n) | 0, f = 900 + r() * 2600, a = 0.05 + r() ** 3 * 0.4, d = sr * (0.002 + r() * 0.006); for (let i = 0; i < d * 4; i++) o[(at + i) % n] += Math.sin((TAU * f * i) / sr) * Math.exp(-i / d) * a; } return level(o, 0.8);
}
// sonic boom: do zor ki chot (aage aur peeche ki lehar), phir pet mein lagne wali garaj
export function sonic(sr) {
  const n = (sr * 2.4) | 0, w = noise(n), low = filt(w, sr, 'lp', 150, 0.8), mid = filt(w, sr, 'bp', 520, 0.6), o = new Float32Array(n); let ph = 0;
  for (const [at, a] of [[0, 1], [0.105, 0.86]]) for (let i = (at * sr) | 0; i < n; i++) { const t = i / sr - at; if (t > 0.5) break; o[i] += a * ((t < 0.022 ? 1 - t / 0.011 : 0) * 1.3 + mid[i] * Math.exp(-t * 34) * 1.7 + w[i] * Math.exp(-t * 150) * 0.8); }
  for (let i = 0; i < n; i++) { const t = i / sr; ph += (TAU * (30 + 44 * Math.exp(-t * 7))) / sr; o[i] = Math.tanh((o[i] + Math.sin(ph) * Math.exp(-t * 3.4) * 1.15 + low[i] * Math.min(1, t / 0.05) * Math.exp(-t * 2.3) * 2.2) * 1.5) * Math.min(1, (2.4 - t) / 0.4); } return level(o, 0.97);
}
// door ki garaj: der tak ludhakti hui
export function thunder(sr, seed = 3) {
  const r = seeded(seed), n = sr * 7, w = noise(n, r), o = filt(filt(w, sr, 'lp', 130, 0.7), sr, 'lp', 210, 0.7), hits = Array.from({ length: 7 }, () => [r() * 3.2, 0.3 + r() * 0.7, 0.5 + r() * 1.1]); for (let i = 0; i < n; i++) { const t = i / sr; let e = 0; for (const [a, k, d] of hits) if (t > a) e += k * Math.exp(-(t - a) / d) * Math.min(1, (t - a) / 0.12); o[i] *= e * Math.min(1, (7 - t) / 1.5); } return level(o, 0.9);
}
// gaddhe mein tyre: paani ka thapeda, phir chheenton ki sarsarahat aur kuch boondein
export function splash(sr) {
  const n = (sr * 0.62) | 0, w = noise(n), low = filt(w, sr, 'bp', 520, 0.7), mid = filt(w, sr, 'bp', 1900, 0.6), top = filt(w, sr, 'hp', 4200, 0.6), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(1, t / 0.012); o[i] = a * (low[i] * Math.exp(-t * 17) * 1.7 + mid[i] * Math.exp(-t * 9) * 1.1 + top[i] * Math.min(1, t / 0.05) * Math.exp(-t * 7) * 0.7); }
  for (let k = 9; k--;) { const at = ((0.09 + rnd() * 0.38) * sr) | 0, f = 700 + rnd() * 1300, g = 0.05 + rnd() * 0.09; let ph = 0; for (let i = 0; i < sr * 0.04 && at + i < n; i++) { const t = i / sr; ph += (TAU * f * (1 + t * 14)) / sr; o[at + i] += Math.sin(ph) * Math.exp(-t * 95) * g; } }
  return level(o, 0.85);
}
// fridge aur LED ki dheemi gunjan
export function hum(sr) { const n = sr * 4, o = new Float32Array(n); for (const [f, a] of [[50, 0.5], [100, 1], [200, 0.45], [300, 0.22], [400, 0.12], [100.5, 0.6], [150, 0.12]]) for (let i = 0; i < n; i++) o[i] += Math.sin((TAU * f * i) / sr) * a; return level(o, 0.7); }
