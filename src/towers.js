// Door ke oonche towers: samundar kinare wale shehar jaise. Ek mesh, sheeshe par aasmaan ki asli parchhai, balcony, aur kuch kamron mein batti.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand } from './kit.js'; import { mbox } from './town.js'; import { land } from './site.js'; import { DUSK, MORN, NIGHT, RAIN } from './night.js';
const TINT = [0xf4efe6, 0xeadfd2, 0xf2d8cc, 0xd7e4e2, 0xe9e6ea, 0xdfe6ee];
export function towers() {
  const R = rand(909), all = [], neon = [];
  const put = (x, z, w, d, h, face) => {
    const kind = (R() * 3) | 0, seed = R() * 90, tint = TINT[(R() * 6) | 0], y0 = land(x, z) - 3, parts = [], box = (...a) => parts.push(mbox(...a, tint)); let top = h; box(w, h, d, 0, h / 2, 0);
    if (R() < 0.6) { const k = 0.55 + R() * 0.2, a = 6 + R() * 12; box(w * k, a, d * k, (R() - 0.5) * w * (1 - k), h + a / 2, 0); top += a; } if (R() < 0.45) { const a = h * (0.55 + R() * 0.25); box(w * 0.55, a, d * 0.8, w * 0.7, a / 2, d * 0.06); } box(w * 1.5, 11, d * 1.35, 0, 5.5, 0); box(w * 0.26, 4, d * 0.3, 0, top + 2, 0);
    if (R() < 0.5) box(0.5, 13, 0.5, w * 0.08, top + 9, 0); const m = new THREE.Matrix4().makeRotationY(face + (R() - 0.5) * 0.5).setPosition(x, y0, z); for (const g of parts) { const n = g.attributes.position.count, t = new Float32Array(n * 2); for (let i = 0; i < n; i++) { t[i * 2] = seed; t[i * 2 + 1] = kind; } g.setAttribute('tw', new THREE.BufferAttribute(t, 2)); all.push((g.index ? g.toNonIndexed() : g).applyMatrix4(m)); }
    if (R() < 0.55) { const c = [0xff3f8a, 0x2fe0d0, 0xffa24a, 0x6f8cff][(R() * 4) | 0]; for (const [a, b, e, f] of [[w + 0.4, 0.4, 0, d / 2 + 0.1], [w + 0.4, 0.4, 0, -d / 2 - 0.1], [0.4, d + 0.4, w / 2 + 0.1, 0], [0.4, d + 0.4, -w / 2 - 0.1, 0]]) { const g = mbox(a, 0.9, b, e, h - 0.2, f, c).applyMatrix4(m); neon.push(g.index ? g.toNonIndexed() : g); } }
  };
  // suraj ki taraf do katarein, beech mein jagah: wahin se kiranein aati hain
  for (let z = -170; z < 300; z += 30 + R() * 17) if ((z > 58 && z < 92) || (z > 112 && z < 158)) R(); else put(-168 - R() * 46, z, 17 + R() * 9, 16 + R() * 8, 40 + R() ** 1.4 * 72, Math.PI / 2);
  for (let z = -230; z < 360; z += 38 + R() * 22) { const x = -285 - R() * 60; if (z < 96 || z > 214) put(x, z, 20 + R() * 10, 18 + R() * 8, 70 + R() * 70, Math.PI / 2); else R(); }
  for (let z = -120; z < 190; z += 38 + R() * 22) put(178 + R() * 70, z, 18 + R() * 10, 17 + R() * 8, 34 + R() ** 1.5 * 74, -Math.PI / 2);
  for (let x = -90; x < 170; x += 44 + R() * 26) put(x, 218 + R() * 60, 18 + R() * 10, 17 + R() * 8, 34 + R() ** 1.5 * 66, 0);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 tw; varying vec2 vTu, vTw; varying float vTy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTu = uv; vTw = tw; vTy = abs( normal.y );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTu, vTw; varying float vTy; float th( vec2 a ) { return fract( sin( dot( a, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }')
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
vec2 tc = vec2( vTw.y < .5 ? 3.6 : vTw.y < 1.5 ? 1.5 : 2.9, 3.2 ), tq = vTu / tc, tf = fract( tq ), tid = floor( tq ) + vTw.x, tp = fwidth( tq ) + 1e-4; vec2 lo = vTw.y < .5 ? vec2( .05, .24 ) : vTw.y < 1.5 ? vec2( .05, .07 ) : vec2( .22, .26 ), hi = vTw.y < .5 ? vec2( .97, .97 ) : vTw.y < 1.5 ? vec2( .97, .95 ) : vec2( .8, .86 );
vec2 tg = clamp( ( tf - lo ) / tp + .5, 0., 1. ) * clamp( ( hi - tf ) / tp + .5, 0., 1. ), tm = mix( tg, hi - lo, smoothstep( .35, 1., tp ) ); float pane = tm.x * tm.y * step( vTy, .5 ), look = th( tid ); diffuseColor.rgb = mix( diffuseColor.rgb * ( vTy > .5 ? .55 : .8 ), mix( vec3( .02, .035, .045 ), vec3( .05, .085, .095 ), look ), pane );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .09, pane );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix( 0., .62, pane );').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = mix( material.specularColor, vec3( .5, .56, .6 ), pane );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( normal + ( vec3( look, th( tid + 3.7 ), 0. ) - .5 ) * .035 * pane );')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ float on = step( ${NIGHT ? '.58' : DUSK ? '.8' : MORN ? '.9' : RAIN ? '.86' : '2.'}, th( tid * 1.3 + 9.1 ) ); on = mix( on, ${NIGHT ? '.4' : '.1'}, smoothstep( .4, 1.2, max( tp.x, tp.y ) ) ); totalEmissiveRadiance += mix( vec3( 1., .62, .3 ), vec3( .6, .8, 1. ), step( .8, look ) ) * on * pane * ${NIGHT ? '.9' : '1.1'}; }`);
  }; m.customProgramCacheKey = () => 'towers';
  const out = [new THREE.Mesh(mergeGeometries(all), m)]; if ((NIGHT || DUSK || MORN || RAIN) && neon.length) out.push(new THREE.Mesh(mergeGeometries(neon), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(NIGHT ? 5 : 1.6) }))); for (const q of out) { q.userData.town = q.userData.deep = true; q.frustumCulled = false; } return out;
}
