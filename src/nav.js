// Raasta: poori jagah ek jaali (0.5 m) hai. Manzil se har khaane ki doori ek baar nikal lo, phir kahin se bhi seedha rasta milta hai.
// Isi se teer, naksha ki peeli line, zameen ke nishaan aur mission ka samay bante hain.
import { BOUND as EDGE, reach } from './plan.js';
import { onLawn } from './grass.js';
const S = 0.5, W = Math.ceil((EDGE.x1 - EDGE.x0) / S) + 1, H = Math.ceil((EDGE.z1 - EDGE.z0) / S) + 1, FAR = 1e9, STEP = [[1, 0, 5], [-1, 0, 5], [0, 1, 5], [0, -1, 5], [1, 1, 7], [1, -1, 7], [-1, 1, 7], [-1, -1, 7]];
const px = (i) => EDGE.x0 + (i % W) * S, pz = (i) => EDGE.z0 + ((i / W) | 0) * S;
export class Nav {
  constructor(cols) {
    const c = (this.c = new Uint8Array(W * H).fill(1)); this.d = new Int32Array(W * H).fill(FAR); this.goal = null; // 0 band, 1 khula, 2 ghaas, 3 deewar ke bahut paas
    for (let i = 0; i < c.length; i++) { const x = px(i), z = pz(i); if (reach(x, z) > -0.8) c[i] = 0; else if (onLawn(x, z)) c[i] = 2; }
    for (const q of cols) { const R = (q.r || Math.max(q.hx, q.hz)) + 0.95; for (let z = q.z - R - S; z <= q.z + R + S; z += S) for (let x = q.x - R - S; x <= q.x + R + S; x += S) { const i = this.at(x, z); if (i < 0) continue; const X = px(i), Z = pz(i), d = q.r ? Math.hypot(X - q.x, Z - q.z) - q.r : Math.hypot(Math.max(0, Math.abs(X - q.x) - q.hx), Math.max(0, Math.abs(Z - q.z) - q.hz)); if (d < 0.46) c[i] = 0; else if (d < 0.95 && c[i]) c[i] = 3; } }
  }
  at(x, z) { const a = Math.round((x - EDGE.x0) / S), b = Math.round((z - EDGE.z0) / S); return a < 0 || b < 0 || a >= W || b >= H ? -1 : b * W + a; }
  // sabse paas ka khula khaana
  free(x, z, ok = (i) => this.c[i]) { for (let r = 0; r < 9; r++) { let best = -1, far = FAR; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const i = this.at(x + a * S, z + b * S); if (i < 0 || !ok(i)) continue; const d = a * a + b * b; if (d < far) { far = d; best = i; } } if (best >= 0) return best; } return -1; }
  aim(x, z) {
    const { c, d } = this; d.fill(FAR); this.goal = [x, z]; const s = this.free(x, z); if (s < 0) return false; const Q = Array.from({ length: 32 }, () => []); d[s] = 0; Q[0].push(s); let left = 1;
    for (let k = 0; left; k++) { const q = Q[k & 31]; for (let n = 0; n < q.length; n++) { const i = q[n]; left--; if (d[i] !== k) continue; const a = i % W, b = (i / W) | 0; for (const [u, v, l] of STEP) { const A = a + u, B = b + v; if (A < 0 || B < 0 || A >= W || B >= H) continue; const j = B * W + A, m = c[j]; if (!m || (u && v && (!c[b * W + A] || !c[B * W + a]))) continue; const e = k + (m === 1 ? l : m === 2 ? l * 2 : l * 3); if (e < d[j]) { d[j] = e; Q[e & 31].push(j); left++; } } } q.length = 0; } return true;
  }
  // (x,z) se manzil tak: { p: [[x,z]...], len }. seedhe hisson mein beech ke bindu hata diye jaate hain
  path(x, z) {
    const { d, goal } = this; if (!goal) return null; let i = this.free(x, z, (j) => d[j] < FAR); if (i < 0) return null; const raw = [[x, z]]; for (let n = 0; d[i] > 0 && n < 2000; n++) { const a = i % W, b = (i / W) | 0; let j = i; for (const [u, v] of STEP) { const A = a + u, B = b + v; if (A < 0 || B < 0 || A >= W || B >= H) continue; const q = B * W + A; if (d[q] < d[j] && !(u && v && (!this.c[b * W + A] || !this.c[B * W + a]))) j = q; } if (j === i) break; i = j; raw.push([px(i), pz(i)]); } raw.push([...goal]);
    const p = [raw[0]]; let k = 0; while (k < raw.length - 1) { let j = k + 1; for (let s = 24; s >= 1; s = s >> 1) while (j + s < raw.length && j + s - k < 90 && this.sees(raw[k], raw[j + s])) j += s; p.push(raw[(k = j)]); } let len = 0; for (let n = 1; n < p.length; n++) len += Math.hypot(p[n][0] - p[n - 1][0], p[n][1] - p[n - 1][1]); return { p, len };
  }
  sees([x, z], [X, Z]) { const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / 0.3); let soft = 0; for (let i = 1; i < n; i++) { const m = this.c[this.at(x + ((X - x) * i) / n, z + ((Z - z) * i) / n)]; if (!m) return false; if (m > 1 && ++soft > 3) return false; } return true; }
}
// raaste par s meter aage ki jagah aur disha
export function ahead(p, s) { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dz = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dz); if (l < 1e-6) continue; if (s <= l || i === p.length - 1) { const u = Math.min(1, s / l); return { x: p[i - 1][0] + dx * u, z: p[i - 1][1] + dz * u, dx: dx / l, dz: dz / l, end: s > l }; } s -= l; } return null; }
