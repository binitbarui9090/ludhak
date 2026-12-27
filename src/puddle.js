// Sadak ke paani ke gaddhe: shader inhe shor (noise) se banata hai. Wahi hisaab ek baar GPU se karwa kar naksha padh lete hain,
// taaki chheente theek wahin udein jahan aankh ko paani dikhta hai.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { EDGE, RING, along, inFord, inPit, outdoors } from './plan.js'; import { press } from './ripple.js';
import { drops } from './splash.js'; import { onLawn } from './grass.js';
import { NOISE, WETNESS } from './nature.js';
const PX = 4, X = EDGE.x0 - 1, Z = EDGE.z0 - 1, W = Math.ceil(EDGE.x1 - EDGE.x0 + 2) * PX, H = Math.ceil(EDGE.z1 - EDGE.z0 + 2) * PX, FLAT = [[-16, 44, 35.6, 62], [-24, 52, 43, 52], [9.5, 20.5, 60, 72]];
let map = null;
export function readPuddles(renderer) {
  const t = new THREE.WebGLRenderTarget(W, H, { depthBuffer: false }), m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: `varying vec2 v; ${NOISE} void main() { vec3 vE = vec3( ${X.toFixed(1)} + v.x * ${(W / PX).toFixed(1)}, 0., ${Z.toFixed(1)} + v.y * ${(H / PX).toFixed(1)} ); gl_FragColor = vec4( ${WETNESS}, 0., 0., 1. ); }`, depthTest: false, depthWrite: false }), q = new FullScreenQuad(m), was = renderer.getRenderTarget(), px = new Uint8Array(W * H * 4);
  renderer.setRenderTarget(t); q.render(renderer); renderer.readRenderTargetPixels(t, 0, 0, W, H, px); renderer.setRenderTarget(was); map = Uint8Array.from({ length: W * H }, (_, i) => px[i * 4]); t.dispose(); m.dispose(); q.dispose();
}
// yahan paani khada hai? 0..1
export const depth = (x, z) => { if (inPit(x)) return Math.max(0, Math.min(1, inFord(x, z) * 6)); if (!map || !outdoors(x, z) || onLawn(x, z)) return 0; if (Math.abs(along(x, z).off) > RING.w + 0.1 && !FLAT.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)) return 0; const i = Math.floor((x - X) * PX), j = Math.floor((z - Z) * PX); return i < 0 || j < 0 || i >= W || j >= H ? 0 : map[j * W + i] / 255; };
// kamre ke saamne kahin paani hai? tabhi sadak ka aaina banta hai
export function wetAhead(p, d) { const s = Math.hypot(d.x, d.z) || 1, fx = d.x / s, fz = d.z / s; for (let i = 1; i < 9; i++) for (let j = -3; j < 4; j++) { const f = i * 2.4 - 1, q = j * (0.6 + f * 0.24); if (depth(p.x + fx * f - fz * q, p.z + fz * f + fx * q) > 0.2) return true; } return false; }
const state = new WeakMap(), rnd = Math.random;
// har frame, har chalti sawari ke liye. say(zor): paani mein ghuste hi awaaz
export function wade(fx, b, half, back, dt, say) {
  const v = b.speed; if (v < 1.2 || !outdoors(b.x, b.z)) return; const s = Math.sin(b.h), c = Math.cos(b.h); let q = state.get(b); if (!q) state.set(b, (q = { in: false, t: 0 })); q.t -= dt; let wet = 0;
  for (const side of [half, -half]) for (const end of [back, -back]) {
    const x = b.x + c * side + s * end, z = b.z - s * side + c * end, d = depth(x, z); if (d < 0.35) continue; wet++; if (side * end > 0 || v > 5) press(x, z, 0.09 + v * 0.004, -Math.min(0.12, 0.02 + v * 0.007) * d); const n = v * dt * 105 * d, k = Math.sign(side) * (0.35 + v * 0.085);
    for (let i = Math.floor(n + rnd()); i--;) { const a = 0.5 + rnd() * 0.9; const r = rnd(), f = 0.2 + rnd() * 0.35; drops(x + (rnd() - 0.5) * 0.06, 0.012, z + (rnd() - 0.5) * 0.06, b.vx * f + c * k * a * (0.5 + r), (0.35 + v * 0.085) * (0.35 + rnd() ** 2 * 1.25), b.vz * f - s * k * a * (0.5 + r), 0.0011 + rnd() ** 6 * 0.0042); }
    if (v > 5 && rnd() < dt * v * 0.8) fx.puff(x, 0.05, z, b.vx * 0.3 + c * k * 0.6, b.vz * 0.3 - s * k * 0.6, Math.min(0.2, v * 0.012), 0.35 + v * 0.018);
  }
  const now = wet > 0; if (now && q.t < 0 && v > 2) { say(Math.min(1, v / 15) * (q.in ? 0.45 : 1)); q.t = q.in ? 0.24 + rnd() * 0.16 : 0.2; } q.in = now;
}
