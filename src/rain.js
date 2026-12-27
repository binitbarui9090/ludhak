// Baarish: badal, boondein, chheente, sadak par lehrein aur geeli pakad. Din-raat ki tarah yeh bhi page khulte waqt tay hoti hai.
import { onLawn } from './grass.js'; import * as THREE from 'three';
import { OPEN, SHOP, outdoors } from './plan.js';
import { clock } from './bar.js'; import { AIR, DUSK, NIGHT, RAIN } from './night.js'; import { cv } from './kit.js'; import { fbm } from './nature.js';
const f = (v) => (+v).toFixed(2), BOX = [22, 10, 22];
// chhat aur darwaze ke chhajje ke neeche boond nahi
const DRY = `float dry( vec3 p ) { float r = step( ${f(SHOP.x0 - 0.3)}, p.x ) * step( p.x, ${f(SHOP.x1 + 0.3)} ) * step( ${f(SHOP.z0 - 0.3)}, p.z ) * step( p.z, ${f(SHOP.z1 + 0.3)} ) * step( p.y, 7. );
${OPEN.map((o) => { const x = (o.a + o.b) / 2, w = (o.b - o.a) / 2 + 2.8; return `r = max( r, step( abs( p.x - ${f(x)} ), ${f(w)} ) * step( ${f(SHOP.z1)}, p.z ) * step( p.z, ${f(SHOP.z1 + 3.75)} ) * step( p.y, 4.1 ) );`; }).join(' ')} return r; }`;
const HEAD = `attribute vec4 seed; uniform float uT; uniform vec3 hp, hd; varying float vA; varying vec3 vC; varying vec2 vU;\n#include <common>\n${AIR}\n${DRY}
vec3 light( vec3 p ) { vec3 d = p - hp; float l = length( d ), k = smoothstep( .8, .97, dot( d / max( l, .01 ), hd ) ) / ( 1. + l * l * .03 ); return giAir( p, vec3( 0., 1., 0. ) ) * ${NIGHT ? '.9' : '.75'} + vec3( .9, .88, .84 ) * k * ${NIGHT ? '1.1' : '0.'}; }`;
const VAR = 'varying float vA; varying vec3 vC; varying vec2 vU; ', DROP = VAR + 'void main() { float a = 1. - abs( vU.x ) * 1.7; gl_FragColor = vec4( vC, vA * a * smoothstep( 1., .15, vU.y ) * smoothstep( 0., .08, vU.y ) ); }';
// chheenta: beech se uthti patli dhaarein, pyaala nahi
const CROWN = VAR + 'void main() { float x = vU.x * 2., y = vU.y, s = 0.; for ( int i = 0; i < 4; i ++ ) { float c = ( float( i ) - 1.5 ) * .36, l = x - c * ( .35 + y * 1.5 ); s += smoothstep( .16, 0., abs( l ) ) * smoothstep( .95 - abs( c ) * .7, .1, y ); } gl_FragColor = vec4( vC, vA * min( s, 1. ) ); }';
const many = (geo, n, seed) => { const g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); let s = seed; for (let i = 0; i < a.length; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } g.setAttribute('position', geo.attributes.position); g.setIndex(geo.index); g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; };
export class Rain {
  constructor() {
    this.group = new THREE.Group(); this.u = { uT: clock, hp: { value: new THREE.Vector3(0, -99, 0) }, hd: { value: new THREE.Vector3(0, 0, 1) } }; const mk = (g, body, frag) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: HEAD + `void main() { vU = position.xy; ${body} }`, fragmentShader: frag })); m.frustumCulled = false; m.layers.set(1); m.renderOrder = 8; m.userData.solo = true; this.group.add(m); return m; };
    const q = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
    this.drops = mk(many(q, 5200, 77), `vec3 box = vec3( ${BOX.map(f).join(',')} ), c = cameraPosition, fall = normalize( vec3( .1, -1., .06 ) ); float v = 8.5 + seed.w * 3.;
vec3 p = seed.xyz * box + fall * v * uT; p = mod( p - c + box * .5, box ) + c - box * .5; float d = length( p - c ), wide = .0016 + d * .00085; vec3 side = normalize( cross( fall, p - c ) );
vA = smoothstep( ${f(BOX[0] / 2)}, 5., d ) * smoothstep( .5, 2.6, d ) * ${NIGHT ? '.55' : '.62'} * step( 0., p.y ) * ( 1. - dry( p ) ); vC = light( p ); p += side * position.x * wide - fall * position.y * ( .16 + seed.w * .2 ); gl_Position = vA > 0. ? projectionMatrix * viewMatrix * vec4( p, 1. ) : vec4( 2., 2., 2., 1. );`, DROP);
    this.splash = mk(many(q, 620, 991), `float k = uT * ( 2.1 + seed.z * .8 ) + seed.w * 7., a = fract( k ), n = floor( k ); vec2 r = fract( sin( vec2( dot( seed.xy, vec2( 127.1, 311.7 ) ), dot( seed.xy, vec2( 269.5, 183.3 ) ) ) + n * vec2( 1.7, 2.3 ) ) * 43758.5453 ), b = vec2( 15. ); vec2 g = mod( r * b - cameraPosition.xz + b * .5, b ) + cameraPosition.xz - b * .5;
vec3 p = vec3( g.x, .004, g.y ), to = normalize( vec3( cameraPosition.x - g.x, 0., cameraPosition.z - g.y ) ), side = vec3( to.z, 0., - to.x ); float d = length( p - cameraPosition ), up = sin( a * 3.1416 );
vA = ( 1. - a ) * smoothstep( 7.5, 3., d ) * .5 * ( 1. - dry( p ) ); vC = light( p ) * 1.15; p += side * position.x * ( .012 + a * .04 ) + vec3( 0., 1., 0. ) * position.y * .034 * up; gl_Position = vA > 0. ? projectionMatrix * viewMatrix * vec4( p, 1. ) : vec4( 2., 2., 2., 1. );`, CROWN);
  }
  // rich: 0..1. head: raat ki headlight, jisme boondein chamakti hain
  update(rich, head) { this.drops.geometry.instanceCount = Math.round(5200 * rich); this.splash.geometry.instanceCount = Math.round(620 * rich); if (head?.intensity > 0) { this.u.hp.value.copy(head.position); this.u.hd.value.copy(head.target.position).sub(head.position).normalize(); } else this.u.hp.value.y = -99; }
}
// badlon ka gol aasmaan, code se: baarish mein aasmaan ki tasveer download hi nahi hoti. Pehli line neeche ki disha hai
export function storm() {
  const W = 1024, H = 512, [c, g] = cv(W, H), im = g.createImageData(W, H), d = im.data, low = NIGHT ? [44, 47, 54] : DUSK ? [178, 158, 160] : [176, 186, 194], top = NIGHT ? [17, 20, 27] : DUSK ? [98, 98, 118] : [116, 126, 137], land = NIGHT ? [10, 12, 13] : DUSK ? [76, 72, 76] : [92, 99, 94];
  for (let y = 0; y < H; y++) { const e = (y + 0.5) / H * Math.PI - Math.PI / 2, up = Math.sin(e), k = Math.cos(e); for (let x = 0; x < W; x++) { const a = (x / W) * Math.PI * 2, i = (y * W + x) * 4; let col; if (up < 0) { const t = Math.min(1, -up * 12); col = low.map((v, j) => v + (land[j] - v) * t); } else { const s = 1.5 / (up + 0.16), n = fbm(Math.cos(a) * k * s + 40, Math.sin(a) * k * s + 40, 5), t = Math.min(1, up * 1.5), dark = 1 + (n - 0.5) * 0.85 * Math.min(1, up * 5); col = low.map((v, j) => (v + (top[j] - v) * t) * dark); } d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; } }
  g.putImageData(im, 0, 0); return c;
}
// geeli sadak par pakad kam: drift lamba, brake der se. Andar farsh sookha hai
const kept = new Map();
// room ki race mein pakad race shuru karne wale ki sadak jaisi, chahe kisi ka aasmaan alag ho
export const road = { wet: RAIN };
// ghaas par pakad thodi kam aur raftaar dheere dheere girti hai: kona kaatna ab muft nahi
export const slick = (F, b) => {
  if (!outdoors(b.x, b.z)) return F; const soft = onLawn(b.x, b.z), wet = road.wet, k = soft * 2 + wet; if (!k) return F; let l = kept.get(F); if (!l) kept.set(F, (l = {})); const w = Object.assign((l[k] ||= {}), F);
  if (wet) { w.grip *= 0.76; w.accel *= 0.92; w.brake *= 0.6; w.resp *= 0.9; w.turn *= 0.8; w.angle *= 1.1; w.wet = 1; }
  if (soft) { w.grip *= 0.82; w.accel *= 0.8; w.brake *= 0.8; w.top *= 0.84; w.soft = 1; if (w.far) w.far *= 0.3; } return w;
};
// tyre se udta paani
export const spray = (fx, b, half = 0.2, back = 0.24) => { if (!RAIN || b.speed < 3 || !outdoors(b.x, b.z) || Math.random() > (0.25 + b.speed * 0.02) * fx.pace) return; const s = Math.sin(b.h), c = Math.cos(b.h), o = Math.random() < 0.5 ? half : -half; fx.puff(b.x + c * o - s * back, 0.05, b.z - s * o - c * back, b.vx * 0.45, b.vz * 0.45, Math.min(0.13, 0.02 + b.speed * 0.006), 0.35 + b.speed * 0.03);
  // bahut tez: dono pahiyon ke peeche ghani, naram dhundh jo sadak ke paas latakti hai
  const k = Math.min(1, (b.speed - 9) / 14); if (k > 0) for (const e of [-1, 1]) if (Math.random() < 0.85) { const q = e * half * (0.7 + Math.random() * 0.7); fx.puff(b.x + c * q - s * (back + 0.05), 0.05 + Math.random() * 0.05, b.z - s * q - c * (back + 0.05), b.vx * 0.95 + c * e * 0.7, b.vz * 0.95 - s * e * 0.7, 0.16 + 0.2 * k, 0.9 + k * 1.3 + Math.random() * 0.6, null, 1.5); } };
