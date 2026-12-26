// Replay: pichhle kuch second dobara, TV jaise cameras se. Physics dobara nahi chalti: har frame ki jagah likhi jaati hai
// (gaadi, khadi trolleys, girti cheezein, tyre ke nishaan, dhamake), aur wahi wapas dikhai jaati hai. Takkar par slow motion.
import { Quaternion, Vector3, Matrix4 } from 'three';
import { outdoors } from './plan.js';
const KEEP = 11, SHOW = 9, KEYS = ['x', 'z', 'h', 'vx', 'vz', 'r', 'steer', 'slip', 'scrub', 'ax', 'hit', 'dr', 'dw', 'nut', 'gas', 'stop', 'braking'], SMOOTH = 10, NONE = new Float32Array(0), EMPTY = [];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;
const P = new Vector3(), Q = new Quaternion(), S = new Vector3(), M = new Matrix4(), P2 = new Vector3(), Q2 = new Quaternion();
export class Replay {
  constructor() { this.on = false; this.clear(); }
  clear() { this.f = []; this.t = 0; this.base = new Map(); this.buf = []; this.bangs = []; this.was = null; this.lost = 0; }
  // girti cheez ki dikhne wali jagah (tumble.write se aati hai)
  item(it, m) { m.decompose(P, Q, S); this.buf.push(it.id, P.x, P.y, P.z, Q.x, Q.y, Q.z, Q.w); }
  noise(list) { for (const c of list) this.bangs.push({ ...c }); }
  // har frame ke ant mein. me: meri gaadi, v: uska model, rest: khadi trolleys
  rec(dt, me, v, rest, gear, pops, marks, hit) {
    if (this.v !== v) { this.clear(); this.v = v; } const o = v.root.position; if (this.was && Math.hypot(o.x - this.was.x, o.z - this.was.z) > 1.2 + me.speed * dt * 2) this.clear();
    this.was = { x: o.x, z: o.z }; this.t += dt; const b = new Float32Array(KEYS.length); KEYS.forEach((k, i) => (b[i] = +me[k] || 0)); b[0] = o.x; b[1] = o.z; b[2] = v.root.rotation.y;
    let r = this.f.at(-1)?.r; if (!r || rest.some((q, i) => q.b.x !== r[i * 3] || q.b.z !== r[i * 3 + 1] || q.b.h !== r[i * 3 + 2])) r = Float64Array.from(rest.flatMap((q) => [q.b.x, q.b.z, q.b.h]));
    this.f.push({ t: this.t, b, r, i: this.buf.length ? Float32Array.from(this.buf) : NONE, n: marks, p: pops.length ? [...pops] : EMPTY, c: this.bangs.length ? this.bangs : EMPTY, hit, g: [gear.rpm, gear.cut, gear.boost, gear.blow, +gear.back] }); this.buf.length = 0; if (this.bangs.length) this.bangs = [];
    // purane frame bhool jao, par unki cheezon ki aakhri jagah yaad rakho
    let n = 0; while (this.t - this.f[n].t > KEEP) this.keep(this.f[n++].i, this.base); if (n) this.f.splice(0, n);
  }
  keep(a, map) { for (let k = 0; k < a.length; k += 8) map.set(a[k], a.subarray(k + 1, k + 8)); }
  get long() { return this.f.length > 1 ? this.t - this.f[0].t : 0; }
  // me, rest: asli bodies jinme replay ki chaal likhi jaati hai (ant mein sab wapas). cols: camera ke liye rukaawat
  start({ me, rest, tum, fx, cols, car }) {
    if (this.long < 2.5) return false; Object.assign(this, { on: true, me, rest, tum, fx, car, k: car ? 1 : 1.8 }); this.cols = cols; this.saved = { me: { ...me, prev: { ...me.prev } }, rest: rest.map((q) => ({ ...q.b, prev: { ...q.b.prev } })), ink: fx.sc.slice() };
    let a = 0; while (this.f[a].t < this.t - SHOW) a++; this.a = a; this.t0 = this.f[a].t; this.t1 = this.t; this.first = new Map(this.base); for (let i = 0; i <= a; i++) this.keep(this.f[i].i, this.first);
    this.ids = new Set(); for (let i = a + 1; i < this.f.length; i++) for (let k = 0; k < this.f[i].i.length; k += 8) this.ids.add(this.f[i].i[k]);
    // sabse zor ke pal: takkar, ya ek saath bahut kuch gira
    const hot = []; for (let i = a; i < this.f.length; i++) { const w = this.f[i].hit * 1.2 + this.f[i].c.length * 0.8; if (w > 3.6) hot.push([this.f[i].t, w]); } hot.sort((x, y) => y[1] - x[1]); this.hot = []; for (const [t] of hot) if (this.hot.length < 3 && this.hot.every((q) => Math.abs(q - t) > 1.4)) this.hot.push(t);
    this.rewind(); return true;
  }
  rewind() { this.i = this.a; this.T = this.t0; this.rate = 1; this.done = false; this.pose = new Map(this.first); this.quiet = true; this.ink(); for (const id of this.ids) this.put(id, this.pose.get(id) || this.home(id)); this.shots = this.plan(); this.s = -1; }
  home(id) { const it = this.tum.all[id], c = P.copy(it.c).applyQuaternion(it.hq); return [it.hp.x - c.x, it.hp.y - c.y, it.hp.z - c.z, it.hq.x, it.hq.y, it.hq.z, it.hq.w]; }
  put(id, a, b, u) { const it = this.tum.all[id]; P.set(a[0], a[1], a[2]); Q.set(a[3], a[4], a[5], a[6]); if (b) { P.lerp(P2.set(b[0], b[1], b[2]), u); Q.slerp(Q2.set(b[3], b[4], b[5], b[6]), u); } M.compose(P, Q, S.setScalar(it.s)); for (const m of it.ms) { m.setMatrixAt(it.i, M); m.instanceMatrix.needsUpdate = true; } }
  // jo nishaan abhi bane hi nahi, unhe chhupao
  ink() { const { sc } = this.fx, N = sc.length / 16, end = this.f.at(-1).n, now = this.f[this.i].n; sc.set(this.saved.ink); for (let n = Math.max(now, end - N); n < end; n++) for (let v = 0; v < 4; v++) sc[(n % N) * 16 + v * 4 + 3] = 0; this.inked = now; this.fx.ch = true; }
  draw(n) { const { sc } = this.fx, N = sc.length / 16; if (n - this.inked > N) return this.ink(); for (; this.inked < n; this.inked++) { const k = (this.inked % N) * 16; sc.set(this.saved.ink.subarray(k, k + 16), k); this.fx.ch = true; } }
  // dt: asli samay. Lautata hai: khel ka kitna samay beeta, aur is beech kya awaaz hui
  play(dt) {
    const slow = this.hot.some((t) => this.T > t - 0.16 && this.T < t + 0.62), out = { dt: 0, pops: [], clacks: [], hit: 0, g: null, end: false }; this.rate += ((slow ? 0.28 : 1) - this.rate) * (1 - Math.exp(-(slow ? 22 : 5) * dt)); out.dt = dt * this.rate; this.T = Math.min(this.t1, this.T + out.dt); if (this.T >= this.t1) out.end = true; const F = this.f; let blow = 0;
    while (this.i < F.length - 2 && F[this.i + 1].t <= this.T) { const q = F[++this.i]; for (let k = 0; k < q.i.length; k += 8) { const p = q.i.subarray(k + 1, k + 8); this.pose.set(q.i[k], p); this.put(q.i[k], p); } out.pops.push(...q.p); out.clacks.push(...q.c); out.hit = Math.max(out.hit, q.hit); blow = Math.max(blow, q.g[3]); }
    const A = F[this.i], B = F[this.i + 1], u = clamp((this.T - A.t) / Math.max(1e-4, B.t - A.t), 0, 1), me = this.me; this.draw(A.n);
    KEYS.forEach((k, i) => (me[k] = i === 2 ? turn(A.b[2], B.b[2], u) : i < SMOOTH ? mix(A.b[i], B.b[i], u) : A.b[i])); me.save(); this.rest.forEach((q, i) => { const a = A.r, b = B.r, j = i * 3; if (a.length <= j + 2) return; q.b.x = mix(a[j], b[j], u); q.b.z = mix(a[j + 1], b[j + 1], u); q.b.h = turn(a[j + 2], b[j + 2], u); q.b.vx = q.b.vz = 0; q.b.save(); });
    for (let k = 0; k < B.i.length; k += 8) { const id = B.i[k]; this.put(id, this.pose.get(id) || this.home(id), B.i.subarray(k + 1, k + 8), u); }
    out.g = { rpm: mix(A.g[0], B.g[0], u), cut: A.g[1], boost: A.g[2], blow, back: !!A.g[4] }; return out;
  }
  stop() {
    if (!this.on) return; this.on = false; Object.assign(this.me, this.saved.me); this.rest.forEach((q, i) => Object.assign(q.b, this.saved.rest[i])); this.fx.sc.set(this.saved.ink); this.fx.ch = true;
    for (const id of this.ids) this.tum.dirty.add(this.tum.all[id]); this.saved = null; this.clear();
  }
  // ---------- camera ----------
  at(t) { let i = this.a; const F = this.f; while (i < F.length - 2 && F[i + 1].t <= t) i++; const A = F[i].b, B = F[i + 1].b, u = clamp((t - F[i].t) / Math.max(1e-4, F[i + 1].t - F[i].t), 0, 1); return { x: mix(A[0], B[0], u), z: mix(A[1], B[1], u), vx: A[3], vz: A[4], h: A[2] }; }
  clear2(near, x, y, z, tx, ty, tz) { const d = Math.hypot(tx - x, tz - z), n = Math.ceil(d / 0.12); for (let i = 0; i < n - 1; i++) { const u = i / n, X = mix(x, tx, u), Y = mix(y, ty, u), Z = mix(z, tz, u), q = i ? 0.03 : 0.16; for (const c of near) if (Y < (c.top ?? 9) + 0.05 && (c.r ? Math.hypot(X - c.x, Z - c.z) < c.r + q : Math.abs(X - c.x) < c.hx + q && Math.abs(Z - c.z) < c.hz + q)) return false; } return true; }
  // poore replay ke shot pehle hi chun lo: kahan se gaadi sabse zyada dikhegi, bina deewar ke
  plan() {
    const len = this.t1 - this.t0, n = Math.max(1, Math.round(len / 2.3)), out = [], K = this.k, ty = this.car ? 0.13 : 0.55, off = (Math.random() * 3) | 0;
    for (let s = 0; s < n; s++) {
      const a = this.t0 + (len * s) / n, b = this.t0 + (len * (s + 1)) / n, pts = Array.from({ length: 9 }, (_, i) => this.at(mix(a, b, i / 8))), mid = pts[4], xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), near = this.cols.filter((c) => c.x + (c.r || c.hx) > Math.min(...xs) - 7 && c.x - (c.r || c.hx) < Math.max(...xs) + 7 && c.z + (c.r || c.hz) > Math.min(...zs) - 7 && c.z - (c.r || c.hz) < Math.max(...zs) + 7);
      let dx = pts[6].x - pts[2].x, dz = pts[6].z - pts[2].z, l = Math.hypot(dx, dz); if (l < 0.4) { dx = Math.sin(mid.h); dz = Math.cos(mid.h); l = 1; } dx /= l; dz /= l; const best = {}, prev = out.at(-1);
      const offer = (kind, c, sees, bonus) => { const w = sees + bonus + Math.random() * 0.12; if (!best[kind] || w > best[kind].w) best[kind] = { ...c, kind, w, sees }; };
      // kinare khada camera: gaadi saamne se aakar guzarti hai
      for (const g of [-1, 1]) for (const o of [1.15, 1.6, 2.3, 3.3]) for (const f of [-0.6, 0.6, 1.8, 3.2]) { const x = mid.x + dz * o * g * K + dx * f, z = mid.z - dx * o * g * K + dz * f, gap = Math.min(...pts.map((p) => Math.hypot(p.x - x, p.z - z))); if (gap < 0.85 * K) continue; const y = (o < 1.3 ? 0.2 : o < 2 ? 0.34 : 0.7) * (this.car ? 1 : 1.7), sees = pts.filter((p) => this.clear2(near, x, y, z, p.x, ty, p.z)).length / 9, far = Math.max(...pts.map((p) => Math.hypot(p.x - x, p.z - z))); offer('side', { x, y, z }, sees, 0.2 - far * 0.022); }
      // saath chalta camera: duniya ki ek hi disha se, isliye gaadi ka ghoomna poora dikhta hai
      for (let i = 0; i < 12; i++) for (const r of [1.25, 1.8]) { const q = (i / 12) * 6.283, x = Math.sin(q) * r * K, z = Math.cos(q) * r * K, y = 0.3 * K, sees = pts.filter((p) => this.clear2(near, p.x + x, y, p.z + z, p.x, ty, p.z)).length / 9; offer('along', { q, r: r * K, y, v: (i % 2 ? 1 : -1) * 0.16 }, sees, 0.14 * (x * dx + z * dz) / (r * K)); }
      // oopar se
      for (let i = 0; i < 8; i++) { const q = (i / 8) * 6.283, r = 2 * K, y = outdoors(mid.x, mid.z) ? 2 * K : Math.min(3.6, 1.8 * K), sees = pts.filter((p) => this.clear2(near, p.x + Math.sin(q) * r, y, p.z + Math.cos(q) * r, p.x, ty, p.z)).length / 9; offer('high', { q, r, y, v: 0.12 }, sees, 0); }
      const order = ['side', 'along', 'side', 'high', 'along']; let kind = order[(s + off) % 5]; if (prev?.kind === kind && kind !== 'side') kind = 'side'; let pick = best[kind]; if (!pick || pick.sees < 0.85) pick = Object.values(best).sort((x, y) => y.sees + (y.kind === prev?.kind ? -0.1 : 0) - x.sees - (x.kind === prev?.kind ? -0.1 : 0))[0]; out.push({ ...pick, a, b });
    } return out;
  }
  aim(cam, dt, calm) {
    let s = this.shots.findIndex((q) => this.T < q.b); if (s < 0) s = this.shots.length - 1; const q = this.shots[s], cut = s !== this.s; this.s = s; const me = this.me, ty = this.car ? 0.13 : 0.55, L = (this.look ||= new Vector3()), k = 1 - Math.exp(-45 * dt); if (cut) L.set(me.x, ty, me.z); else { L.x += (me.x - L.x) * k; L.z += (me.z - L.z) * k; }
    let fov; if (q.kind === 'side') { cam.position.set(q.x, q.y, q.z); const d = cam.position.distanceTo(L); fov = clamp((Math.atan((0.8 * this.k) / Math.max(0.6, d)) * 360) / Math.PI, 15, 58); } else { const w = q.q + (this.T - q.a) * q.v, r = q.r; cam.position.set(L.x + Math.sin(w) * r, q.y, L.z + Math.cos(w) * r); fov = q.kind === 'high' ? 40 : 42; }
    if (cam.aspect < 0.8) fov = Math.min(74, fov * 1.45); this.zoom = cut || !this.zoom ? fov : this.zoom + (fov - this.zoom) * (1 - Math.exp(-5 * dt)); this.clock = (this.clock || 0) + dt; const t = this.clock, w = calm ? 0 : 0.0035 * this.k; cam.up.set(0, 1, 0); P.copy(L); P.x += Math.sin(t * 1.7) * w; P.y += Math.sin(t * 2.3 + 1) * w; cam.lookAt(P); cam.fov = this.zoom; cam.updateProjectionMatrix(); return cut;
  }
  get part() { return clamp((this.T - this.t0) / (this.t1 - this.t0), 0, 1); }
}
// canvas aur awaaz ko ek video file mein bharta hai. Browser na kar paaye to null
export function film(canvas, snd) {
  if (!canvas.captureStream || !window.MediaRecorder) return null; const type = ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.640033,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)); if (!type) return null;
  const st = canvas.captureStream(60); let tap = null; if (snd.A && snd.end) { tap = snd.A.createMediaStreamDestination(); snd.end.connect(tap); for (const t of tap.stream.getAudioTracks()) st.addTrack(t); }
  let m; try { m = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 6e6, audioBitsPerSecond: 160e3 }); } catch { return null; } const bits = []; m.ondataavailable = (e) => e.data.size && bits.push(e.data); const end = () => { if (tap) snd.end.disconnect(tap); for (const t of st.getTracks()) t.stop(); };
  m.start(500); return { ext: type.includes('mp4') ? 'mp4' : 'webm', stop: () => new Promise((ok) => { m.onstop = () => { end(); ok(new Blob(bits, { type: type.split(';')[0] })); }; m.onerror = () => { end(); ok(null); }; if (m.state === 'inactive') { end(); ok(bits.length ? new Blob(bits, { type: type.split(';')[0] }) : null); } else m.stop(); }) };
}
