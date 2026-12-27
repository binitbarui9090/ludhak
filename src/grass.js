// Lawn ki asli ghaas: camera ke aas paas sachche tinke. Ek hi chhota tukda camera ke saath sarakta hai aur apni jagah dohrata hai,
// isliye poora maidan bhara lagta hai par GPU par sirf paas ke tinke jaate hain. Kahan ugna hai yeh ek naksha (mask) batata hai.
import * as THREE from 'three';
import { clock } from './bar.js'; import { cv, rand } from './kit.js'; import { RING } from './plan.js'; import { NOISE } from './nature.js';
const AREA = [-46, -63, 120, 156], PX = 9; // naksha: x0, z0, chaudai, lambai (m), aur 1 m mein kitne pixel

const SUM = new Int32Array((AREA[2] + 1) * (AREA[3] + 1)), cell = (v, n) => Math.max(0, Math.min(n, v));
const lawnIn = (x, z, r) => { const [ax, az, w, h] = AREA, a = cell(Math.floor(x - r - ax), w), b = cell(Math.ceil(x + r - ax), w), c = cell(Math.floor(z - r - az), h), d = cell(Math.ceil(z + r - az), h), q = w + 1; return SUM[d * q + b] - SUM[c * q + b] - SUM[d * q + a] + SUM[c * q + a] > 0; };
// bare: [x0, x1, z0, z1] jahan ghaas nahi. spots: [x, z, r] ped ke tane, jhaadiyan
let PIX = null, PW = 0;
// yeh jagah ghaas hai? (gaadi ke pahiye ke neeche ki zameen)
export const onLawn = (x, z) => { if (!PIX) return false; const i = Math.floor((x - AREA[0]) * PX), j = Math.floor((z - AREA[1]) * PX); return i >= 0 && i < PW && j >= 0 && PIX[j * PW + i] > 80; };
function mask(bare, spots) {
  const [x0, z0, w, h] = AREA, [c, g] = cv(w * PX, h * PX); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(PX, PX); g.translate(-x0, -z0); g.fillStyle = g.strokeStyle = '#000'; const pad = 0.07;
  g.lineWidth = (RING.w + 0.2 + pad) * 2; g.beginPath(); g.roundRect(RING.x - RING.hx, RING.z - RING.hz, RING.hx * 2, RING.hz * 2, RING.r); g.stroke(); for (const [a, b, p, q] of bare) g.fillRect(a - pad, p - pad, b - a + pad * 2, q - p + pad * 2); for (const [x, z, r] of spots) { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); }
  const d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; PIX = o; PW = c.width;
  // 1 m ke khaanon ka jod: kisi chaukor mein lawn hai ya nahi, char ginti mein pata chal jaata hai
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let q = 0; for (let j = 0; j < PX && !q; j += 2) for (let i = 0; i < PX; i += 2) if (o[(y * PX + j) * c.width + x * PX + i] > 80) { q = 1; break; } SUM[(y + 1) * (w + 1) + x + 1] = q + SUM[y * (w + 1) + x + 1] + SUM[(y + 1) * (w + 1) + x] - SUM[y * (w + 1) + x]; }
  const t = new THREE.DataTexture(o, c.width, c.height, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
// ek guchha: kai tinke, har ek 3 hisso wali muDi hui patti. attribute b: jad x, jad z, ghumav, unchai; l: jhukav, chaudai, rang
function clump(n, seg, spread, seed) {
  const R = rand(seed), P = [], B = [], K = [], I = []; for (let i = 0; i < n; i++) {
    const a = R() * 6.283, r = Math.sqrt(R()) * spread, b = [Math.cos(a) * r, Math.sin(a) * r, R() * 6.283, 0.55 + R() * 0.6], l = [0.25 + R() * 0.85, 0.75 + R() * 0.5, R()], o = P.length / 3;
    for (let s = 0; s <= seg; s++) for (const e of s < seg ? [-1, 1] : [0]) { P.push(e, s / seg, 0); B.push(...b); K.push(...l); } for (let s = 0; s < seg; s++) { const k = o + s * 2; I.push(k, k + 1, k + 2); if (s < seg - 1) I.push(k + 2, k + 1, k + 3); }
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length), 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(B, 4)); g.setAttribute('l', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
}
const RAW = `attribute vec4 b; attribute vec3 l; attribute vec4 at; uniform float wind, span, wide; uniform vec2 mid; uniform vec3 push[ 3 ]; uniform sampler2D plan; varying vec3 vG; varying float vT;
float ringD( vec2 p ) { vec2 q = abs( p - vec2( ${RING.x.toFixed(1)}, ${RING.z.toFixed(1)} ) ) - vec2( ${(RING.hx - RING.r).toFixed(1)}, ${(RING.hz - RING.r).toFixed(1)} ); return length( max( q, 0. ) ) + min( max( q.x, q.y ), 0. ) - ${RING.r.toFixed(1)}; }`;
const GROW = `
vec2 g0 = mod( at.xy * span - mid + span * .5, span ) + mid - span * .5; float ga = at.z * 6.283, gc = cos( ga ), gs = sin( ga ); vec2 gr = g0 + mat2( gc, gs, - gs, gc ) * b.xy;
float gm = smoothstep( .35, .75, texture2D( plan, ( gr - vec2( ${AREA[0]}., ${AREA[1]}. ) ) / vec2( ${AREA[2]}., ${AREA[3]}. ) ).r ), gf = 1. - smoothstep( span * .36, span * .49, length( gr - mid ) );
float gd = ringD( gr ), gn = en( gr * .9 ), gk = gd - ${(RING.w + 0.2).toFixed(2)}; // sadak ke paas kati hui, railing ke paar lambi
float gh = ( mix( .028, .05, smoothstep( 0., 1.1, abs( abs( gd ) - ${(RING.w + 0.2).toFixed(2)} ) ) ) * ( .7 + gn * .6 ) + .1 * smoothstep( 2.2, 3.4, gk ) * ( .4 + gn ) ) * b.w * ( .8 + at.w * .4 ) * gm * gf;
vec2 gp = vec2( 0. ); for ( int i = 0; i < 3; i ++ ) { vec2 q = gr - push[ i ].xy; float d = length( q ), k = smoothstep( push[ i ].z, push[ i ].z * .35, d ); gp += q / max( d, .02 ) * k; gh *= 1. - .55 * k; } // gaadi ke neeche dabti hai
float gy = ga + b.z, t = position.y; vec2 gl = vec2( cos( gy ), sin( gy ) ), gw = vec2( - gl.y, gl.x ); float wv = sin( wind * 1.7 + gr.x * .55 + gr.y * .4 ) * .5 + sin( wind * 4.1 + gr.x * 1.9 - gr.y * 1.3 + at.z * 6. ) * .22;
vec2 gb = gl * l.x * .75 + vec2( .8, .45 ) * wv * .42 + gp * 1.5; float be = min( length( gb ), 1.4 ), vd = length( vec3( gr.x, 0., gr.y ) - cameraPosition );
vec3 transformed = vec3( gr.x, -.03, gr.y ); transformed.xz += gb * gh * t * t + gw * position.x * l.y * wide * ( 1. + vd * .16 ) * ( 1. - t * t * .75 ) * step( .002, gh ); transformed.y += gh * t * ( 1. - .3 * be * t ); if ( gh < .002 ) transformed.y = -9.;`;
const TINT = `float t1 = en( gr * .23 ), t2 = en( gr * .031 + 4. ); vec3 g1 = mix( vec3( .085, .145, .024 ), vec3( .15, .2, .042 ), l.z ); g1 = mix( g1, vec3( .27, .235, .1 ), step( .9, l.z ) * .7 ); g1 *= 1. + ( t2 * .6 + t1 * .4 - .5 ) * .7; g1 = mix( g1, g1 * vec3( 1.3, 1.06, .8 ), smoothstep( .5, .8, t2 ) ); vG = g1 * mix( .68, 1.2, t ); vT = t;`;
// tukde ko G x G khaanon mein baanto. Har frame sirf wahi khaane jaate hain jo camera mein hain aur jinke neeche lawn hai: tasveer wahi, tinke kai guna kam
const G = 12, FR = new THREE.Frustum(), PV = new THREE.Matrix4(), BALL = new THREE.Sphere();
function sortCells(at) {
  const n = at.length / 4, L = Array.from({ length: G * G }, () => []); for (let i = 0; i < n; i++) L[Math.min(G - 1, (at[i * 4 + 1] * G) | 0) * G + Math.min(G - 1, (at[i * 4] * G) | 0)].push(i); const all = new Float32Array(at.length), from = [0]; let k = 0; for (const c of L) { for (const i of c) all.set(at.subarray(i * 4, i * 4 + 4), k++ * 4); from.push(k); }
  return { all, from, on: new Uint8Array(G * G), was: -1 };
}
export class Grass {
  constructor(bare, spots) {
    const plan = { value: mask(bare, spots) }; this.group = new THREE.Group(); this.mid = [{ value: new THREE.Vector2() }, { value: new THREE.Vector2() }]; this.push = { value: [new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(0, 0, 0.01)] }; this.v = new THREE.Vector3();
    this.sets = [[8.5, 13000, 6, 3, 0.055, 0.0019], [28, 13000, 5, 2, 0.13, 0.0042]].map(([span, n, k, seg, spread, wide], i) => {
      const g = clump(k, seg, spread, 40 + i), R = rand(77 + i), at = new Float32Array(n * 4); for (let j = 0; j < at.length; j++) at[j] = R(); const cells = sortCells(at); g.setAttribute('at', new THREE.InstancedBufferAttribute(cells.all.slice(), 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = n;
      const m = new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.5, side: THREE.DoubleSide }); m.name = 'grass'; m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { wind: clock, span: { value: span }, wide: { value: wide }, mid: this.mid[i], push: this.push, plan });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + RAW + NOISE).replace('#include <beginnormal_vertex>', GROW + '\nvec3 objectNormal = normalize( vec3( gb.x * .35 + gw.x * position.x * .3, 1., gb.y * .35 + gw.y * position.x * .3 ) );').replace('#include <begin_vertex>', TINT);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG; varying float vT;').replace('#include <map_fragment>', 'diffuseColor.rgb = vG;').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = .12;')
          .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('directLight.color *= sunLit; /*SUN*/', 'directLight.color *= sunLit; { float th = pow( saturate( dot( - directLight.direction, geometryViewDir ) ), 3. ); reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( vG * vec3( 1.3, 1.25, .5 ) ) * vT * ( .12 + .75 * th ); }')); // dhoop tinke ke aar paar
      }; m.customProgramCacheKey = () => 'grass'; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.solo = true; this.group.add(o); return { o, n, span, cells };
    });
  }
  fill(o, q, span, m, rich) {
    const e = span / G, h = e / 2, edge = span * 0.49, seen = (x, z) => { if (Math.hypot(Math.max(0, Math.abs(x - m.x) - h), Math.max(0, Math.abs(z - m.y) - h)) > edge || !lawnIn(x, z, h + 0.2)) return false; BALL.center.set(x, 0.05, z); BALL.radius = h * 1.42 + 0.35; return FR.intersectsSphere(BALL); }; let same = q.was === rich;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const cx = (i + 0.5) * e, cz = (j + 0.5) * e, x = cx + span * Math.round((m.x - cx) / span), z = cz + span * Math.round((m.y - cz) / span), x2 = Math.abs(x - m.x) > span / 2 - h ? x - Math.sign(x - m.x) * span : x, z2 = Math.abs(z - m.y) > span / 2 - h ? z - Math.sign(z - m.y) * span : z, on = +(seen(x, z) || (x2 !== x && seen(x2, z)) || (z2 !== z && seen(x, z2)) || (x2 !== x && z2 !== z && seen(x2, z2))), k = j * G + i; if (q.on[k] !== on) { q.on[k] = on; same = false; } }
    if (same) return; q.was = rich; const a = o.geometry.attributes.at; let n = 0; for (let k = 0; k < G * G; k++) if (q.on[k]) { const f = q.from[k], c = Math.round((q.from[k + 1] - f) * rich); a.array.set(q.all.subarray(f * 4, (f + c) * 4), n * 4); n += c; } o.geometry.instanceCount = n; a.clearUpdateRanges(); if (n) { a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
  // rich: 0..1 kitne tinke. cars: [x, z] jo ghaas dabate hain
  update(cam, cars, rich = 1) {
    const d = cam.getWorldDirection(this.v), l = Math.hypot(d.x, d.z) || 1; FR.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, PV.copy(cam.matrixWorld).invert())); this.sets.forEach(({ o, span, cells }, i) => { this.mid[i].value.set(cam.position.x + (d.x / l) * span * 0.4, cam.position.z + (d.z / l) * span * 0.4); const m = this.mid[i].value; o.visible = lawnIn(m.x, m.y, span * 0.49); if (o.visible) this.fill(o, cells, span, m, rich); });
    this.push.value.forEach((p, i) => { const c = cars[i]; c ? p.set(c.x, c.z, c.r) : p.set(0, 0, 0.01); });
  }
}
