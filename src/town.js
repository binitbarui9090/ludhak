// Fence ke paar ka chhota shehar: eent aur plaster ki imaaratein, khidkiyan, dukaanein. Sab code se, sab naam apne.
// Har material ka ek hi mesh, isliye poora shehar kuch hi draw mein banta hai.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand, word } from './kit.js'; import { S, surf } from './assets.js'; import { DUSK, NIGHT, RAIN } from './night.js';

const std = (o) => new THREE.MeshStandardMaterial(o), C = new THREE.Color();
// dabba jiska uv meter mein ho: eent har deewar par ek hi naap ki dikhti hai
export function mbox(w, h, d, x = 0, y = 0, z = 0, tint = 0xffffff) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], c = new Float32Array(72); C.set(tint);
  for (let i = 0; i < 24; i++) { const q = D[i >> 2]; uv.setXY(i, uv.getX(i) * q[0], uv.getY(i) * q[1]); c.set([C.r, C.g, C.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.translate(x, y, z);
}
const BRICK = [0xffffff, 0xe6d2c6, 0xc9b3ab, 0xf1e2d3], PLASTER = [0xd9d3c4, 0xb9c4bd, 0xc7b7a3, 0xa9b4ba, 0xdcd6cc], AWN = [0x1f3d2e, 0x6e2a22, 0x2b4256, 0x94753a, 0x47323f], NAMES = ['BAKERY', 'BOOKS', 'FLOWERS', 'CYCLES', 'LAUNDRY', 'RECORDS', 'NOODLES', 'TAILOR', 'PAINTS', 'CAFE'];

// sheeshe ke peeche kamra: asli geometry nahi, har pixel par aankh ki seedh se hisaab. win = [chaudai, unchai, dukaan 1 / ghar 0, beej]
const room = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lit; attribute vec4 win; varying vec3 vLit, vRp, vRn; varying vec2 vLu; varying vec4 vWin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit; vLu = uv; vWin = win; vRp = position; vRn = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vLit, vRp, vRn; varying vec2 vLu; varying vec4 vWin; float rh( vec2 a ) { return fract( sin( dot( a, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
vec3 inside() { vec3 n = normalize( vRn ), v = normalize( vRp - cameraPosition ), d = vec3( dot( v, cross( vec3( 0., 1., 0. ), n ) ), v.y, max( - dot( v, n ), .02 ) ); vec2 sz = vWin.xy; float shop = vWin.z, sd = vWin.w, D = mix( 2.4, 4.2, shop );
vec3 o = vec3( vLu, 0. ), b = vec3( d.x > 0. ? sz.x + .3 : - .3, d.y > 0. ? sz.y + .25 : - .35, D ), t = ( b - o ) / ( d + sign( d ) * 1e-4 ); float k = min( t.z, min( t.x, t.y ) ); vec3 p = o + d * k;
vec3 c = mix( vec3( .55, .5, .43 ), vec3( .5, .53, .5 ), rh( vec2( sd, 1. ) ) ); if ( k == t.y ) c *= d.y > 0. ? 1.1 : .5; else if ( k == t.x ) c *= .72;
if ( k == t.z ) { if ( shop > .5 ) { vec2 g = vec2( p.x * 2.6, p.y * 1.9 ), q = floor( g ), e = fract( g ); float h = ( .22 + .5 * rh( q + sd ) ) * step( .28, rh( q + sd + 11. ) ), sh = step( .93, e.y ); vec3 own = .42 + .24 * cos( 6.28 * ( rh( vec2( sd, 2. ) ) + vec3( 0., .33, .6 ) ) ), any = .3 + .4 * vec3( rh( q + sd ), rh( q + sd + 3. ), rh( q + sd + 7. ) ); c = sh > .5 ? vec3( .5, .4, .3 ) : e.y < h && e.x > .16 ? mix( own, any, .38 ) : c * ( .3 + .12 * e.y ); } else c *= 1. - .55 * step( abs( p.x - sz.x * .5 ), .32 ) * step( abs( p.y - sz.y * .62 ), .24 ); }
float deep = 1. - .72 * smoothstep( 0., D, p.z ); vec3 r = c * ( vec3( DAYK ) * deep + vLit * ( .4 + .6 * smoothstep( D * 1.3, 0., length( p - vec3( sz.x * .5, sz.y, D * .5 ) ) ) ) );
if ( shop < .5 ) { float u = abs( vLu.x / sz.x - .5 ) * 2., w = rh( vec2( sd, 5. ) ), cu = step( 1. - .18 - w * .5, u ), bl = step( .6, rh( vec2( sd, 9. ) ) ) * step( sz.y * ( .35 + w * .4 ), vLu.y ); vec3 cc = mix( vec3( .8, .76, .68 ), vec3( .52, .6, .64 ), step( .5, w ) ) * ( vec3( DAYK * 1.25 ) + vLit * .55 );
if ( bl > .5 ) r = cc * ( .72 + .28 * step( .22, fract( vLu.y * 11. ) ) ); else if ( cu > .5 ) r = cc * ( .7 + .3 * sin( vLu.x * 62. ) ); } return r; }`.replaceAll('DAYK', NIGHT ? '.012' : DUSK ? '.09' : RAIN ? '.13' : '.3')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += inside();');
};
export function town(rows) {
  const R = rand(77), R2 = rand(5), glow = (q, c, k, w, h, shop = 0) => { const seed = R2() * 50, n = q.attributes.position.count, win = new Float32Array(n * 4); for (let i = 0; i < n; i++) win.set([w, h, shop, seed], i * 4); q.setAttribute('win', new THREE.BufferAttribute(win, 4)); if (!NIGHT) k *= DUSK ? 0.8 : 0.42; const a = q.attributes.color.array; for (let i = 0; i < a.length; i += 3) a.set([c[0] * k, c[1] * k, c[2] * k], i); return q; }, P = { brick: [], plaster: [], trim: [], glass: [], frame: [], roof: [], awn: [] }, signs = [], m = new THREE.Matrix4(); let nth = 0;
  const house = (px, pz, ry, w, d) => {
    const kind = R() < 0.6 ? 'brick' : 'plaster', floors = 2 + ((R() * 2.6) | 0), G = 3.6, F = 3.05, h = G + (floors - 1) * F, tint = kind === 'brick' ? BRICK[(R() * 4) | 0] : PLASTER[(R() * 5) | 0], O = { brick: [], plaster: [], trim: [], glass: [], frame: [], roof: [], awn: [] }, stone = kind === 'brick' ? 0xcfc8ba : 0xf0ece2, dark = R() < 0.5 ? 0x24282a : 0xe9e6de;
    O[kind].push(mbox(w, h, d, 0, h / 2, -d / 2, tint)); O.trim.push(mbox(w + 0.3, 0.34, 0.5, 0, h + 0.1, -0.12, stone), mbox(w + 0.12, 0.2, 0.24, 0, G - 0.1, 0.02, stone), mbox(w + 0.06, 0.45, 0.16, 0, 0.22, 0.02, 0x8d8a84));
    if (R() < 0.45) { const s = new THREE.Shape([[-d / 2 - 0.35, 0], [d / 2 + 0.35, 0], [0, 2.7]].map(([a, b]) => new THREE.Vector2(a, b))), q = new THREE.ExtrudeGeometry(s, { depth: w + 0.3, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 - 0.15, h + 0.25, -d / 2); C.set([0x6b4a3c, 0x4b4f54, 0x7a5140][(R() * 3) | 0]); const a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([C.r, C.g, C.b], i); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); O.roof.push(q); O[kind].push(mbox(0.9, 2.2, 0.7, w * 0.3, h + 2.4, -d * 0.62, tint)); }
    else { O.trim.push(mbox(w, 0.7, 0.3, 0, h + 0.55, -0.2, tint)); O.roof.push(mbox(2.1, 1.1, 1.7, (R() - 0.5) * w * 0.4, h + 0.8, -d * 0.55, 0x9aa0a2)); }
    // upar ki khidkiyan: chaukhat aage, sheesha thoda peeche, neeche patthar ki patti
    const n = Math.max(2, Math.round(w / 2.7)), sp = w / n, ww = Math.min(1.35, sp * 0.52), wh = 1.72; for (const side of [0, 1]) for (let f = 1; f < floors; f++) for (let i = 0; i < (side ? 2 : n); i++) {
      const y = G + (f - 1) * F + 1.55, l = [mbox(ww, wh, 0.05, 0, 0, 0.035, 0xffffff), [mbox(ww + 0.16, 0.09, 0.14, 0, wh / 2 + 0.03, 0.07, dark), mbox(ww + 0.16, 0.09, 0.14, 0, -wh / 2 - 0.03, 0.07, dark), mbox(0.09, wh, 0.14, -ww / 2 - 0.03, 0, 0.07, dark), mbox(0.09, wh, 0.14, ww / 2 + 0.03, 0, 0.07, dark), mbox(0.05, wh, 0.09, 0, 0, 0.06, dark), mbox(ww, 0.05, 0.09, 0, wh * 0.14, 0.06, dark)], [mbox(ww + 0.36, 0.13, 0.28, 0, -wh / 2 - 0.13, 0.1, stone), mbox(ww + 0.3, 0.26, 0.12, 0, wh / 2 + 0.2, 0.05, stone)]];
      const put = (q) => { if (side) q.rotateY(-Math.PI / 2).translate(-w / 2, y, -d * (0.3 + 0.4 * i)); else q.translate(-w / 2 + (i + 0.5) * sp, y, 0); return q; }; glow(l[0], R2() < 0.42 ? (R2() < 0.8 ? [1.5, 0.95, 0.42] : [0.35, 0.6, 1.1]) : [0, 0, 0], 0.5 + R2() * 0.8, ww, wh); O.glass.push(put(l[0])); for (const q of l[1]) O.frame.push(put(q)); for (const q of l[2]) O.trim.push(put(q));
    }
    // neeche dukaan: bada sheesha, darwaza, chhajja aur naam
    const c = AWN[nth % 5], dw = 1.1, dx = -w / 2 + 1.2; { const k = R2() < 0.7 ? 0.5 + R2() * 0.35 : 0.06; O.glass.push(glow(mbox(w - 3, 2.05, 0.05, 1, 1.62, 0.04), [1.5, 1.12, 0.66], k, w - 3, 2.05, 1), glow(mbox(dw, 2.3, 0.05, dx, 1.2, 0.04), [1.5, 1.12, 0.66], k * 0.6, dw, 2.3, 1)); } O.frame.push(mbox(w - 2.8, 0.12, 0.16, 1, 2.7, 0.07, c), mbox(w - 2.8, 0.5, 0.16, 1, 0.36, 0.07, c), mbox(dw + 0.2, 0.12, 0.16, dx, 2.4, 0.07, c)); for (let i = 0; i <= 3; i++) O.frame.push(mbox(0.1, 2.1, 0.14, 1 - (w - 3) / 2 + (i * (w - 3)) / 3, 1.62, 0.07, c)); for (const s of [-1, 1]) O.frame.push(mbox(0.1, 2.4, 0.16, dx + (s * dw) / 2, 1.2, 0.07, c));
    { const q = mbox(w - 0.8, 0.07, 1.5, 0, 0, 0.75, c); q.rotateX(0.38).translate(0, 3.02, 0.05); O.awn.push(q, mbox(w - 0.8, 0.2, 0.03, 0, 2.38, 1.45, c)); O.frame.push(mbox(w - 1.6, 0.52, 0.07, 0, 3.24, 0.1, c)); }
    m.makeRotationY(ry).setPosition(px, 0, pz); for (const k in O) for (const q of O[k]) P[k].push((q.index ? q.toNonIndexed() : q).applyMatrix4(m));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.55), ((t) => std({ map: t, transparent: true, roughness: 0.6, emissive: [0xffd9a0, 0xff9a7a, 0xa9dcff, 0xffe9c4][nth % 4], emissiveMap: t, emissiveIntensity: NIGHT ? 3.2 : DUSK ? 1.7 : RAIN ? 0.7 : 0 }))(word(NAMES[nth % 10], { w: 1024, h: 128, fg: '#f6f3ea', size: 96, ls: 10 }))); s.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 3.24, 0.145).premultiply(m)); signs.push(s); nth++;
  };
  for (const { x, z, dx, dz, ry, len, gaps = [] } of rows) { let s = 0; while (s < len - 8) { const w = 8.5 + R() * 5.5, a = s + w / 2; if (!gaps.some(([p, q]) => a + w / 2 > p && a - w / 2 < q)) house(x + dx * a, z + dz * a, ry, w, 9 + R() * 3); s += w + (R() < 0.3 ? 2.5 : 0.05); } }
  const bn = S.brick_n; for (const t of [S.brick_d, bn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.42, 0.42); t.anisotropy = 4; t.needsUpdate = true; } S.brick_d.colorSpace = THREE.SRGBColorSpace;
  const M = {
    brick: std({ map: S.brick_d, normalMap: bn, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness: 0.92 }), plaster: std({ vertexColors: true, normalMap: surf('wall_n', 0.3), normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.95 }), trim: std({ vertexColors: true, roughness: 0.85 }), frame: std({ vertexColors: true, roughness: 0.5 }), awn: std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), roof: std({ vertexColors: true, roughness: 0.85 }),
    glass: std({ color: 0x10161a, roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5 }),
  };
  const out = [...signs]; for (const k in P) if (P[k].length) { const g = mergeGeometries(P[k]); if (k === 'glass') { g.setAttribute('lit', g.attributes.color); M.glass.onBeforeCompile = room; } if (k === 'glass') g.deleteAttribute('color'); const q = new THREE.Mesh(g, M[k]); q.userData.town = true; out.push(q); } return out;
}
