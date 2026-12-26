// Bahar ki sadak ka poora chakkar: chaukhat wali patti paar karo to ghadi shuru. Sabse tez chakkar ki "parchhai" saath chalti hai.
// Dono disha chalti hain, aur gaadi-trolley, sookhi-geeli sadak ke record alag hain. Sadak chhodi to chakkar radd.
import * as THREE from 'three';
import { RING, along, ring } from './plan.js';
import { A } from './assets.js';
import { lite } from './lod.js';
import { K } from './car.js';
import { far } from './trolley.js';
import { RAIN } from './night.js';
export const LINE = 5.75 - RING.x + RING.hx - RING.r; // chaukhat patti ring par kahan hai
const LEN = ring(0).len, STEP = 0.05, wrap = (d) => ((((d + LEN / 2) % LEN) + LEN) % LEN) - LEN / 2, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const clock = (t) => (t >= 60 ? Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0') : t.toFixed(2));

// sirf jagah aur normal, seedhe float mein, taaki alag-alag model ek mesh ban sakein
function join(list) {
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new THREE.Vector3(), M3 = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, m] of list) { const p = g.attributes.position, n = g.attributes.normal; M3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(M3).normalize().toArray(N, (o + i) * 3); } const c = g.index ? g.index.count : p.count; for (let i = 0; i < c; i++) I[q++] = o + (g.index ? g.index.getX(i) : i); o += p.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const shapes = () => {
  const P = A.supra.parts, at = (x, y, z) => new THREE.Matrix4().makeScale(K, K, K).setPosition(x * K, y * K, z * K), body = ['Paint', 'Black', 'Window'].map((k) => [lite(P[k].geo, 0.4, 0.01), at(0, 0, 0)]);
  return { car: join([...body, ...[[0.1508, 0.2499], [-0.1508, 0.2499], [0.1508, -0.254], [-0.1508, -0.254]].map(([x, z]) => [lite(P.w_Tyre.geo, 0.3, 0.05), at(x, 0.0655, z)])]), trolley: join(far().map((g) => [g, new THREE.Matrix4()])) };
};

export class Lap {
  // say(text, big): khabar dikhao. store: yaad rakhne ki jagah
  constructor(say, store) {
    this.say = say; this.store = store; this.on = false; this.t = 0; this.last = null; this.best = {}; this.show = 0; this.delta = null; this.group = new THREE.Group();
    const mat = new THREE.ShaderMaterial({ uniforms: { uA: { value: 1 } }, transparent: true, vertexShader: 'varying vec3 vN, vP; void main() { vec4 p = modelViewMatrix * vec4( position, 1. ); vP = p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform float uA; varying vec3 vN, vP; void main() { float f = pow( 1. - abs( dot( normalize( vN ), normalize( vP ) ) ), 1.6 ); gl_FragColor = vec4( mix( vec3( .05, .42, .62 ), vec3( .75, 1.5, 1.9 ), f ), ( .2 + .7 * f ) * uA ); }' });
    const g = shapes(); this.mesh = {}; this.mat = mat; for (const k in g) { const m = (this.mesh[k] = new THREE.Mesh(g[k], mat)); m.layers.set(1); m.renderOrder = 5; m.position.set(-500, 0, -500); this.group.add(m); }
  }
  key(ride, dir) { return `lap.${ride}.${dir > 0 ? 'a' : 'b'}${RAIN ? '.wet' : ''}`; }
  record(ride, dir) {
    const k = this.key(ride, dir); if (k in this.best) return this.best[k]; let r = null; try { const d = JSON.parse(this.store.get(k, 'null')); if (d && d.t > 5 && Array.isArray(d.q) && d.q.length % 3 === 0 && d.q.every(Number.isFinite)) r = this.ghost(d); } catch { /* purana ya toota record */ }
    return (this.best[k] = r);
  }
  // ghost ke har pal par kitni doori ho chuki thi: isi se "aage ya peeche" nikalta hai
  ghost(d) { const s = []; let at = 0, last = null; for (let i = 0; i < d.q.length; i += 3) { const n = along(d.q[i], d.q[i + 1]).s; if (last !== null) at += wrap(n - last); last = n; s.push(Math.abs(at)); } return { ...d, s }; }
  stop(why) { if (!this.on) return; this.on = false; this.delta = null; this.show = 0; if (why) this.say(why); }
  begin(ride, dir, b) { this.on = true; this.dir = dir; this.ride = ride; this.t = 0; this.acc = 0; this.q = []; this.next = 0; this.rec = this.record(ride, dir); this.gi = 0; this.delta = null; this.note(b); }
  note(b) { this.q.push(Math.round(b.x * 1000) / 1000, Math.round(b.z * 1000) / 1000, Math.round(b.h * 1000) / 1000); this.next += STEP; }
  step(b, dt, ride) {
    const { s, off } = along(b.x, b.z), was = this.last; this.last = s; if (was === null) return; const d = wrap(s - was), here = off > -6.5 && off < 8; if (Math.abs(d) > 3) return this.stop();
    if (!this.on) { const a = wrap(was - LINE), c = wrap(s - LINE); if (here && a * c <= 0 && a !== c && Math.abs(c) < 3 && b.speed > 0.5) { this.begin(ride, Math.sign(d), b); this.say(this.rec ? 'Beat ' + clock(this.rec.t) : 'Lap started'); } return; }
    if (!here) return this.stop('Off the road, lap cancelled'); if (ride !== this.ride) return this.stop();
    this.t += dt; this.acc += d; const p = this.acc * this.dir; if (this.t >= this.next && this.q.length < 9000) this.note(b);
    if (p < -1.5) { this.begin(ride, -this.dir, b); return; } if (p < LEN) return;
    const t = this.t, old = this.rec; this.done = t; this.show = 6; if (!old || t < old.t) { const r = { t: Math.round(t * 1000) / 1000, q: this.q }; this.best[this.key(ride, this.dir)] = this.ghost(r); this.store.set(this.key(ride, this.dir), JSON.stringify(r)); this.say(old ? `New best lap ${clock(t)}` : `Lap ${clock(t)}`, true); } else this.say(`Lap ${clock(t)}, best ${clock(old.t)}`);
    this.begin(ride, this.dir, b);
  }
  // har frame: ghost ki jagah aur farq
  draw(dt, me) {
    this.show = Math.max(0, this.show - dt); const r = this.on && !this.race ? this.rec : null, i = this.t / STEP, n = r ? r.q.length / 3 : 0; for (const k in this.mesh) this.mesh[k].visible = !!r && k === this.ride && i < n - 1; if (!r) { this.delta = null; return; }
    const p = this.acc * this.dir; while (this.gi < n - 2 && r.s[this.gi + 1] < p) this.gi++; const a = r.s[this.gi], b = r.s[this.gi + 1]; this.delta = this.t - (this.gi + (b > a ? Math.min(1, Math.max(0, (p - a) / (b - a))) : 0)) * STEP;
    if (i >= n - 1) return; const m = this.mesh[this.ride], j = Math.floor(i) * 3, u = i - Math.floor(i), q = r.q; m.position.set(q[j] + (q[j + 3] - q[j]) * u, 0, q[j + 1] + (q[j + 4] - q[j + 1]) * u); m.rotation.y = q[j + 2] + turn(q[j + 5] - q[j + 2]) * u;
    this.mat.uniforms.uA.value = Math.min(1, Math.max(0, (Math.hypot(m.position.x - me.x, m.position.z - me.z) - 0.5) / 1.4)); // paas aaye to halka, taaki raasta na chhupe
  }
}
