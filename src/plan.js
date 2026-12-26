// Poori jagah ka naksha (meter mein). Dukaan, bahar, takkar, chhota map aur camera sab yahin se padhte hain.
export const SHOP = { x0: -13, x1: 41, z0: -30, z1: 30, split: 13 };
// dakshin ki deewar ke khule darwaze: a..b (x), h unchai, room: andar kaun sa hissa
export const OPEN = [{ a: -9.3, b: -3.7, h: 3, room: 0 }, { a: 24.2, b: 28.6, h: 3.2, room: 1 }];
// drift circuit: gol kono wala chaukor. x,z beech; hx,hz aadhi lambai; r kone ka gherao; w aadhi chaudai
export const RING = { x: 14, z: 15, hx: 41, hz: 59, r: 14, w: 4.25 };
// yahan tak chala sakte ho. Multiplayer 90 meter se bahar ki jagah nahi maanta, isliye sab uske andar
export const EDGE = { x0: -34.5, x1: 62.5, z0: -51.5, z1: 81.5 };
export const FLAT = { x0: -62, x1: 118, z0: -82, z1: 134 };
export const outdoors = (x, z) => x < SHOP.x0 || x > SHOP.x1 || z < SHOP.z0 || z > SHOP.z1;
export const roomOf = (x, z) => (outdoors(x, z) ? 2 : +(x > SHOP.split));
// ring par s meter chalne ke baad ki jagah. off: beech se kitna baahar
export function ring(off = 0) {
  const { x, z, hx, hz, r } = RING, sx = hx - r, sz = hz - r, R = r + off, q = (Math.PI / 2) * R, L = [2 * sx, q, 2 * sz, q, 2 * sx, q, 2 * sz, q], len = L.reduce((a, b) => a + b, 0);
  const at = (s) => {
    s = ((s % len) + len) % len; let i = 0; while (s > L[i]) s -= L[i++];
    const k = i >> 1, dir = [[1, 0], [0, -1], [-1, 0], [0, 1]][k], out = [[0, 1], [1, 0], [0, -1], [-1, 0]][k], c = [[sx, sz], [sx, -sz], [-sx, -sz], [-sx, sz]][k]; // dakshin se shuru, purab, uttar, pashchim
    if (!(i & 1)) { const h = L[i]; return { x: x + c[0] - dir[0] * (h - s) + out[0] * R, z: z + c[1] - dir[1] * (h - s) + out[1] * R, dx: dir[0], dz: dir[1], nx: out[0], nz: out[1], bend: 0 }; }
    const a = s / R, co = Math.cos(a), si = Math.sin(a), nx = out[0] * co + dir[0] * si, nz = out[1] * co + dir[1] * si; return { x: x + c[0] + nx * R, z: z + c[1] + nz * R, dx: dir[0] * co - out[0] * si, dz: dir[1] * co - out[1] * si, nx, nz, bend: 1, u: a / (Math.PI / 2) };
  };
  return { len, at, L };
}
// (x,z) ring par kahan hai. s: shuru se kitne meter (ring() wala hi), off: beech se kitna baahar
export function along(px, pz) {
  const { x, z, hx, hz, r } = RING, sx = hx - r, sz = hz - r, q = (Math.PI / 2) * r, dx = px - x, dz = pz - z, ax = Math.abs(dx) - sx, az = Math.abs(dz) - sz;
  if (ax > 0 && az > 0) { const f = Math.atan2(ax, az) * r, b = q - f, off = Math.hypot(ax, az) - r; return dx > 0 ? (dz > 0 ? { s: 2 * sx + f, off } : { s: 2 * sx + q + 2 * sz + b, off }) : dz < 0 ? { s: 4 * sx + 2 * q + 2 * sz + f, off } : { s: 4 * sx + 3 * q + 4 * sz + b, off }; }
  if (az > 0 || (ax <= 0 && az > ax)) return dz > 0 ? { s: dx + sx, off: az - r } : { s: 2 * sx + 2 * q + 2 * sz + sx - dx, off: az - r };
  return dx > 0 ? { s: 2 * sx + q + sz - dz, off: ax - r } : { s: 4 * sx + 3 * q + 2 * sz + sz + dz, off: ax - r };
}
// Dust Basin (basin.js): west ki railing ke paar ghaati, aur use sadak se jodta raasta. Multiplayer ki 90 meter ki had ke andar
export const PIT = { x: -65, z: 15, hx: 22.5, hz: 36, r: 17 }, NECK = { x: -40, z: 15, hx: 7.5, hz: 4.6 };
// poori chalne layak jagah ka chaukor (EDGE + ghaati)
export const BOUND = { x0: -88.5, x1: EDGE.x1, z0: EDGE.z0, z1: EDGE.z1 };
// ghaati ke darwaze ke aage uthla paani: gaadi iske beech se nikalti hai
export const FORD = { x: -54.5, z: 14, rx: 3.3, rz: 2.4 };
export const inFord = (x, z) => 1 - Math.hypot((x - FORD.x) / FORD.rx, (z - FORD.z) / FORD.rz);
export const inPit = (x) => x < -35.6;
// gol kono wale chaukor se doori: andar shunya se kam
const rim1 = (px, pz, q, r, g) => { const dx = px - q.x, dz = pz - q.z, ax = Math.abs(dx) - q.hx + r, az = Math.abs(dz) - q.hz + r, u = Math.max(0, ax), v = Math.max(0, az), d = Math.hypot(u, v); if (g) { g.x = d ? (u / d) * Math.sign(dx) : 0; g.z = d ? (v / d) * Math.sign(dz) : 0; } return d + Math.min(0, Math.max(ax, az)) - r; };
const YARD = [[{ x: RING.x, z: RING.z, hx: RING.hx + 7.5, hz: RING.hz + 7.5 }, RING.r + 7.5], [{ ...PIT, hx: PIT.hx - 1.5, hz: PIT.hz - 1.5 }, PIT.r - 1.5], [NECK, 0.3]]; // chattan se 1.5 m pehle, taaki camera pathar mein na ghuse
export const rim = (x, z) => rim1(x, z, PIT, PIT.r);
// chalne ki jagah ke kinaare se doori (andar: shunya se kam)
export const reach = (x, z) => Math.min(...YARD.map(([q, r]) => rim1(x, z, q, r)));
// aakhri rok: kitni bhi tez gaadi ho, railing aur chattanon ke gheraav ke bahar nahi ja sakti. takkar ki raftaar lautata hai
const N0 = { x: 0, z: 0 };
export function fence(b, pad = 0.12) {
  let best = 1e9, k = 0; for (let i = 0; i < 3; i++) { const d = rim1(b.x, b.z, YARD[i][0], YARD[i][1]) + pad; if (d <= 0) return 0; if (d < best) { best = d; k = i; } } rim1(b.x, b.z, YARD[k][0], YARD[k][1], N0); const { x: nx, z: nz } = N0, v = b.vx * nx + b.vz * nz; b.x -= nx * best; b.z -= nz * best; if (v > 0) { b.vx -= nx * v * 1.25; b.vz -= nz * v * 1.25; } b.at = { x: b.x + nx * pad, z: b.z + nz * pad, nx: -nx, nz: -nz }; return Math.max(0, v);
}
