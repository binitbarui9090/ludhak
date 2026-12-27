// Palm ke ped: patta canvas par bana hai (alpha se kata hua), tana chhalledaar. Poora ped lagbhag 900 tikone.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cv, rand } from './kit.js'; import { S } from './assets.js'; import { tube } from './nature.js';
const V3 = THREE.Vector3;
// ek patta: beech mein danthal, dono taraf patli pattiyan. Pehli line = jad
export function frondTex() {
  const W = 256, H = 1024, [c, g] = cv(W, H), R = rand(17), N = 58; g.lineCap = 'round';
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const t = (i + 0.5 + (R() - 0.5) * 0.5) / N, y = 40 + t * (H - 90), len = 120 * Math.min(1, 0.32 + 2.6 * t) * (1 - 0.82 * t ** 2.6) * (0.88 + R() * 0.16), rise = len * (0.55 + 0.5 * t) + 10, w = 7.5 - 3 * t + R() * 1.5, x = W / 2, tone = 0.72 + R() * 0.42, dry = R() < 0.05; g.fillStyle = dry ? `rgb(${150 * tone | 0},${128 * tone | 0},${62 * tone | 0})` : `rgb(${74 * tone | 0},${118 * tone | 0},${44 * tone | 0})`; const ex = x + s * len, ey = Math.min(H - 6, y + rise), mx = x + s * len * 0.5, my = y + rise * 0.34; g.beginPath(); g.moveTo(x, y - w); g.quadraticCurveTo(mx, my - w * 1.1, ex, ey); g.quadraticCurveTo(mx, my + w * 1.1, x, y + w); g.fill(); }
  g.strokeStyle = 'rgb(150,150,78)'; for (let i = 0; i < 40; i++) { g.lineWidth = 10 - i * 0.2; g.beginPath(); g.moveTo(W / 2, (i / 40) * (H - 30)); g.lineTo(W / 2, ((i + 1.2) / 40) * (H - 30)); g.stroke(); }
  const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 200) { d[i] = 70; d[i + 1] = 108; d[i + 2] = 42; } // kinaare kaale na hon
  const t = new THREE.DataTexture(new Uint8Array(d.buffer), W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return (S.frond = t);
}
export function palmTree(seed, { h = 8, lean = 1, n = 25, len = 2.7, seg = 6 } = {}) {
  const R = rand(seed), p = [], nr = [], uv = [], col = [], ix = [], az = R() * 6.28, axis = (t) => new V3(Math.cos(az) * lean * t ** 1.7, h * t, Math.sin(az) * lean * t ** 1.7), crown = axis(1);
  for (let k = 0; k < n; k++) {
    const f = k / (n - 1), a = k * 2.4 + R() * 0.3, out = new V3(Math.cos(a), 0, Math.sin(a)), side = new V3(-out.z, 0, out.x), L = len * (0.82 + R() * 0.3) * (0.8 + 0.3 * Math.sin(f * 3.1)), old = f > 0.86; let e = 1.25 - f * 1.75 + (R() - 0.5) * 0.2; const at = crown.clone().add(new V3(0, 0.1 - f * 0.25, 0)), tw = (R() - 0.5) * 0.7, wide = 0.44 * L ** 0.5;
    for (let i = 0; i <= seg; i++) {
      const s = i / seg, dir = out.clone().multiplyScalar(Math.cos(e)).add(new V3(0, Math.sin(e), 0)), up = new V3().crossVectors(side, dir).normalize(); if (up.y < 0) up.negate(); const across = side.clone().applyAxisAngle(dir, tw * s), sag = 0.1 + 0.34 * s, b = p.length / 3;
      for (const q of [-1, 0, 1]) { const o = at.clone().addScaledVector(across, q * wide).addScaledVector(up, -Math.abs(q) * wide * sag); p.push(o.x, o.y, o.z); const m = up.clone().addScaledVector(across, q * 0.45).addScaledVector(out, 0.25).add(new V3(0, 0.25, 0)).normalize(); nr.push(m.x, m.y, m.z); uv.push(0.5 + q * 0.5, 0.01 + s * 0.98); const c = (0.55 + 0.5 * s) * (1.12 - 0.42 * f); col.push(...(old ? [c * 1.5, c * 0.95, c * 0.6] : [c, c, c])); }
      if (i < seg) { for (const q of [0, 1]) { const u = b + q; ix.push(u, u + 1, u + 3, u + 3, u + 1, u + 4); } at.addScaledVector(dir, L / seg); e -= (0.16 + 0.3 * s) * (1 + f * 0.35); }
    }
  }
  const leaves = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', nr, 3], ['uv', uv, 2], ['color', col, 3]]) leaves.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); leaves.setIndex(ix);
  // tana ek hi nali: pehle neeche wala tukda alag khisak gaya tha aur ped kata hua dikhta tha
  const ys = [-0.6 / h, -0.12 / h, 0, 0.09 / h, 0.2 / h, 0.36 / h, 0.6 / h, 0.95 / h]; for (let i = 1; i <= 11; i++) ys.push(ys[7] + ((1 - ys[7]) * i) / 11);
  const wood = [tube(ys.map((t) => { const a = axis(Math.max(0, t)), q = Math.max(-0.1 / h, t); return { x: a.x, y: h * t, z: a.z, r: (0.125 - 0.035 * q + 0.105 * Math.exp(-q * 15)) * (h / 8) ** 0.5, w: 0.1 * Math.exp(-q * 34) }; }), 13, seed)];
  wood.push(new THREE.SphereGeometry(0.2, 9, 7).scale(1, 1.5, 1).translate(crown.x, crown.y - 0.06, crown.z)); return { leaves, wood: mergeGeometries(wood) };
}
export function palmBark() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.5 }); m.name = 'bark';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPb;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPb = vec3( uv.x, position.y, 0. );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPb; float ph( vec2 a ) { return fract( sin( dot( a, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }\nfloat pn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( ph( vec2( mod( i.x, 12. ), i.y ) ), ph( vec2( mod( i.x + 1., 12. ), i.y ) ), f.x ), mix( ph( vec2( mod( i.x, 12. ), i.y + 1. ) ), ph( vec2( mod( i.x + 1., 12. ), i.y + 1. ) ), f.x ), f.y ); }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat pw = vPb.y * 8. + pn( vec2( vPb.x * 12., vPb.y * 3. ) ) * .3, pf = clamp( 1.4 - fwidth( pw ) * 2., 0., 1. ), pr = smoothstep( .0, .22, fract( pw ) ) * smoothstep( 1., .7, fract( pw ) ), pg = pn( vec2( vPb.x * 12., vPb.y * 26. ) ); diffuseColor.rgb = mix( vec3( .15, .12, .095 ), vec3( .34, .3, .25 ), mix( .7, pr, pf ) ) * ( .72 + .5 * mix( .5, pg, pf ) ); diffuseColor.rgb = mix( vec3( .06, .055, .03 ), diffuseColor.rgb, .22 + .78 * smoothstep( -.02, .42, vPb.y + pg * .14 ) );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + mat3( viewMatrix ) * vec3( 0., ( fract( pw ) - .5 ) * -.55 * pf, 0. ) );');
  }; m.customProgramCacheKey = () => 'palmbark'; return m;
}
