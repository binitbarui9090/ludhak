// Bahar ki prakriti: ped, ghaas aur zameen ke materials.
// Patte Blender mein banaye hue guchhe hain (public/tex/leaves.webp, 2x2: chaude patte, halke patte, cheed, jungli ghaas).
// Ek ped = kuch sau tikone, isliye poora jungle bhi sasta hai. Hawa vertex shader mein chalti hai.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { DUSK, MORN, NIGHT, RAIN, STREAK, SUNWAY } from './night.js';
const SHADE = NIGHT ? '.025' : DUSK || MORN ? '.13' : RAIN ? '.15' : '.24'; // patton ki chhaya mein kitni bikhri roshni
const v2s = () => `vec2( ${(SUNWAY[0] / SUNWAY[1]).toFixed(3)}, ${(SUNWAY[2] / SUNWAY[1]).toFixed(3)} )`; // suraj ki taraf, prati meter unchai
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rand } from './kit.js'; import { S } from './assets.js'; import { clock } from './bar.js'; import { RIP, RIPG } from './ripple.js';
export const ROAD = { on: { value: 0 }, deep: { value: 1 }, crk: { value: null } }; // on: sadak ka aaina chalu, deep: daamar ki gehraai (halki quality mein 0)

const CH = THREE.ShaderChunk, V3 = THREE.Vector3;
export const NOISE = `float eh(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
float en(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(eh(i),eh(i+vec2(1,0)),f.x),mix(eh(i+vec2(0,1)),eh(i+vec2(1,1)),f.x),f.y);}`;
// sadak par paani kahan khada hai (vE: duniya mein jagah). puddle.js bhi yahi padhta hai
export const WETNESS = `smoothstep( ${RAIN ? '.52, .7' : MORN ? '.63, .74' : '.73, .81'}, en( vE.xz * .16 + 31. ) * .72 + en( vE.xz * .8 ) * .18 + en( vE.xz * 5. ) * .1 )`;
// wahi shor JS mein bhi: pahad ki unchai ke liye
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = (p, q, t) => p + (q - p) * t; return m(m(hash(i, j), hash(i + 1, j), a), m(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y, n = 4) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += noise2(x, y) * k; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; k *= 0.5; } return s / (1 - 0.5 ** n); };

// ---------- zameen ----------
// Tasveer duniya ke naap se lagti hai (uv = meter), do alag naap mila kar: isliye dohraav nahi dikhta.
// normal ka teesra channel khurdurapan hai, isliye ek texture bachta hai.
// parallax occlusion: aankh ki kiran daamar ki unchai (tasveer ki chamak se) mein utarti hai, isliye pathar ek doosre ko dhakte hain. Phir suraj ki taraf chadh kar chhaya
const DEEP = (z) => /* glsl */`uniform float rdOn, rdDeep; uniform sampler2D tR, crk; uniform mat4 tM; float tall( vec2 p, float l ) { vec2 u = p / ${z.toFixed(2)}, v = vec2( u.y, - u.x ) * .43 + .37; float b = smoothstep( .34, .66, en( vE.xz * .23 ) * .7 + en( vE.xz * 1.7 ) * .3 ); float a = dot( mix( textureLod( map, u, l + 1.1 ).rgb, textureLod( map, v, l - .1 ).rgb, b ), vec3( 13. ) ); return smoothstep( .15, 1.75, a ); }
vec2 sink( vec2 p, float w, out float lit ) { lit = 1.; float far = length( vE - cameraPosition ), k = rdDeep * ( 1. - smoothstep( 3.2, 7.5, far ) ) * ( 1. - w ); float lod = log2( max( 1., max( length( dFdx( p ) ), length( dFdy( p ) ) ) * ${(1024 / z).toFixed(1)} ) ); if ( k < .01 ) return p; vec3 v = normalize( cameraPosition - vE ); vec2 s = v.xz / max( v.y, .42 ) * .0075 * k; float d = 0., h = 1., pd = 0., ph = 1.; vec2 q = p; const float st = 1. / 9.; for ( int i = 0; i < 9; i ++ ) { h = tall( q, lod ); if ( 1. - h <= d ) break; pd = d; ph = 1. - h; d += st; q = p - s * d; }
float a = ( 1. - h ) - d, b = ph - pd, t = clamp( b / max( b - a, 1e-4 ), 0., 1. ); d = mix( pd, d, t ); q = p - s * d; float top = 1. - d; vec2 u = ${v2s()} * .0075 * k; for ( int i = 1; i < 5; i ++ ) { float e = float( i ) * .17; lit = min( lit, 1. - clamp( ( tall( q + u * e, lod ) - top - e ) * 3.2, 0., 1. ) ); } return q; }`;
const EARTH = {
  road: { size: 1.45, tint: [4.2, 4.7, 5], bump: 0.65, macro: 0.36, wet: 1 },
  lawn: { size: 2.3, tint: [0.3, 0.5, 0.25], bump: 0.8, macro: 0.5, wet: 0 },
  pave: { size: 2.4, tint: [1.28, 1.3, 1.32], bump: 0.9, macro: 0.2, wet: 0 },
};
// boond girne ke gol lehar
const RIPPLE = `uniform float rT; vec2 ripple( vec2 p, float t ) { vec2 g = floor( p ), o = vec2( eh( g + 3.1 ), eh( g + 9.7 ) ) - .5; float a = fract( t * 1.5 + eh( g ) * 7. ), d = 0.; vec2 v = fract( p ) - .5 - o * .5; float r = length( v ), w = r - a * .42; return v / max( r, .01 ) * sin( w * 55. ) * smoothstep( .075, 0., abs( w ) ) * ( 1. - a ); }`;
export function earth(kind, o = {}) {
  const q = EARTH[kind], map = S[kind + '_d'], nr = S[kind + '_n'];
  for (const t of [map, nr]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = nr.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: 1, ...o }); if (kind === 'road') m.color.setRGB(0.97, 1.03, 0.955); // tasveer halki baingani thi, daamar neutral hota hai
  m.onBeforeCompile = (s) => {
    s.uniforms.nr = { value: nr }; s.uniforms.rT = clock; if (q.wet) Object.assign(s.uniforms, RIP, { rdOn: ROAD.on, rdDeep: ROAD.deep, crk: ROAD.crk }, o.userData?.share);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vE;uniform sampler2D nr;${NOISE}${RAIN ? RIPPLE : ''}${q.wet ? RIPG : ''}`).replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + (q.wet ? DEEP(q.size) : ''))
      .replace('#include <map_fragment>', `
${q.wet ? `float ew = ${WETNESS}, ps = 1.; vec2 pz = sink( vE.xz, ew, ps );` : 'vec2 pz = vE.xz;'}
vec2 eu = pz / ${q.size.toFixed(2)}, ev = vec2( eu.y, - eu.x ) * .43 + .37;
float em = en( vE.xz * .23 ), eg = en( vE.xz * .031 + 4. ), eb = smoothstep( .34, .66, em * .7 + en( vE.xz * 1.7 ) * .3 );
vec4 ea = mix( texture2D( map, eu ), texture2D( map, ev ), eb ); vec3 er = mix( texture2D( nr, eu ).rgb, texture2D( nr, ev ).rgb, eb );
{ float en2 = 1. - smoothstep( 1.2, 7., length( vE - cameraPosition ) ); if ( en2 > 0. ) { vec3 e4 = texture2D( nr, eu * 4.7 + .13 ).rgb; er.rg = mix( er.rg, er.rg * .6 + e4.rg * .4, en2 ); ea.rgb *= mix( 1., .62 + .76 * dot( texture2D( map, eu * 4.7 + .13 ).rgb, vec3( .333 ) ) * ${kind === 'road' ? '38.' : kind === 'lawn' ? '4.2' : '5.'}, en2 * ${kind === 'road' ? '.3' : '.55'} ); } }
ea.rgb *= vec3( ${q.tint.join(',')} ) * ( 1. + ( eg * .6 + em * .4 - .5 ) * ${q.macro.toFixed(2)} * 2. );
${q.wet ? 'float cm = smoothstep( .5, .68, en( vE.xz * .085 + 17. ) * .75 + en( vE.xz * .6 ) * .25 ); if ( cm > 0. ) { vec4 ck = texture2D( crk, pz * .19 ); ea.rgb *= 1. - .72 * ck.r * cm * ( 1. - ew ); er.rg += ( ck.gb - .5 ) * 1.5 * cm; er.b = mix( er.b, 1., ck.r * cm ); }' : ''}
${kind === 'lawn' ? 'ea.rgb = mix( ea.rgb, ea.rgb * vec3( 1.28, 1.08, .8 ), smoothstep( .5, .8, eg ) );\nfloat ef = smoothstep( 40., 260., length( vE - cameraPosition ) ); ea.rgb = mix( ea.rgb, vec3( .045, .072, .024 ) * ( .6 + en( vE.xz * .05 ) * .9 ), ef * .8 );' : ''}
${q.wet ? `float ed2 = smoothstep( .55, .72, en( vE.xz * .16 + 31. ) );ea.rgb *= mix( .82, 1., ps ); ea.rgb *= mix( ${RAIN ? '.62' : MORN ? '.76' : '1.'}, ${RAIN ? '.42' : MORN ? '.44' : '.5'}, max( ew, ed2 * .55 ) );` : 'float ew = 0.;' + (RAIN && kind === 'pave' ? 'ea.rgb *= .66;' : RAIN ? 'ea.rgb *= .85;' : '')}
diffuseColor *= ea;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( clamp( roughness * ( .3 + er.b * .75 )' + (RAIN && kind !== 'lawn' ? ' * .5' : MORN && kind !== 'lawn' ? ' * .74' : '') + ', .05, 1. ), .035, ew );')
      .replace('#include <normal_fragment_maps>', `{ vec2 e2 = ( er.rg * 2. - 1. ) * ${q.bump.toFixed(2)} * ( 1. - ew ); ${RAIN && q.wet ? 'float rf = 1. - smoothstep( 5., 16., length( vE - cameraPosition ) ); if ( rf > 0. ) e2 += ( ripple( vE.xz * 3.1, rT ) + ripple( vE.xz * 4.7 + 7.3, rT * 1.13 ) ) * rf * ( .1 + .3 * ew );' : ''} ${q.wet ? 'vec2 rw = rip( vE.xz ); e2 -= rw * ew * 2.4;' : ''} normal = normalize( normal + mat3( viewMatrix ) * vec3( e2.x, 0., e2.y ) ); }`);
  };
  if (q.wet) { const f = m.onBeforeCompile; m.onBeforeCompile = (s) => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', CH.lights_fragment_begin.replace('/*SUN*/', 'directLight.color *= ps;')).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
radiance *= mix( 1., .42, ew );
#if defined( USE_ENVMAP ) && defined( STANDARD )
{ float rk = rdOn * max( smoothstep( .1, .8, ew ), ${RAIN ? '.42' : MORN ? '.16' : '0.'} ); if ( rk > 0. ) { vec4 rq = tM * vec4( vE.x, .004, vE.z, 1. ); vec3 rn = inverseTransformDirection( normal, viewMatrix ); vec2 rs = rq.xy / rq.w + rn.xz * vec2( .16, .3 ); radiance = mix( radiance, min( textureLod( tR, rs, mix( 3.4, .3, ew ) ).rgb, vec3( 14. ) ), rk ); } }
#endif`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${RAIN ? '' : 'reflectedLight.directSpecular *= max( mix( 1., .09, smoothstep( 0., .16, ew ) ), smoothstep( .93, 1., ew ) ); // gaddhe ka kinaara dhoop mein lakeer na bane'}\n`).replace('#include <opaque_fragment>', STREAK + '\n#include <opaque_fragment>').replace('float roughnessFactor =', 'vec2 e2n = ( er.rg * 2. - 1. ) * ( 1. - ew );\nfloat roughnessFactor ='); }; } // gaddon ke upar asal mein ped bhi jhalakte hain, sirf aasmaan nahi
  m.customProgramCacheKey = () => 'earth' + kind; return m;
}
// Andar ke bade farsh: ek hi tile baar baar na dikhe, aur ghise hue hisse thode chamakdar hon
export function worn(m, k = 0.16) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vE;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = ( modelMatrix * vec4( transformed, 1. ) ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vE;${NOISE}`).replace('#include <map_fragment>', `#include <map_fragment>\nfloat wA = en( vE.xz * .37 ), wB = en( vE.xz * 1.9 + 7. ), wC = en( vE.xz * .09 + 3. ); diffuseColor.rgb *= 1. + ( wA * .5 + wB * .2 + wC * .3 - .5 ) * ${(k * 2).toFixed(2)};`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor * ( .82 + .36 * wB * wA + .1 * wC ), .04, 1. );');
  };
  m.customProgramCacheKey = () => 'worn' + k; return m;
}

// daamar ki daraarein: ek baar GPU se bani dohrane wali tasveer. r: gehraai, gb: dhalaan
export function cracks(r) {
  const t = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }), m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: /* glsl */`varying vec2 v; vec2 h2( vec2 p, float n ) { p = mod( p, n ); return fract( sin( vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ) ) * 43758.5453 ); }
float vn( vec2 u, float n ) { vec2 p = u * n, i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); return mix( mix( h2( i, n ).x, h2( i + vec2( 1, 0 ), n ).x, f.x ), mix( h2( i + vec2( 0, 1 ), n ).x, h2( i + vec2( 1, 1 ), n ).x, f.x ), f.y ); }
float edge( vec2 u, float n ) { vec2 p = u * n, i = floor( p ), f = fract( p ), mg, mr; float md = 8.; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), r = g + h2( i + g, n ) - f; float d = dot( r, r ); if ( d < md ) { md = d; mr = r; mg = g; } } md = 8.; for ( int y = -2; y <= 2; y ++ ) for ( int x = -2; x <= 2; x ++ ) { vec2 g = mg + vec2( x, y ), r = g + h2( i + g, n ) - f; if ( dot( mr - r, mr - r ) > 1e-5 ) md = min( md, dot( .5 * ( mr + r ), normalize( r - mr ) ) ); } return md / n; }
float hgt( vec2 u ) { vec2 w = u + ( vec2( vn( u, 9. ), vn( u + .37, 9. ) ) - .5 ) * .07 + ( vec2( vn( u, 41. ), vn( u + .61, 41. ) ) - .5 ) * .016; float a = edge( w, 4. ), b = edge( w + .13, 12. ), k = smoothstep( .42, .6, vn( u + .2, 5. ) ); return max( smoothstep( .0019 + .0017 * vn( u, 23. ), .0004, a ) * smoothstep( .25, .42, vn( u + .7, 6. ) ), smoothstep( .0016, .0004, b ) * k * .8 ); }
void main() { const float e = 1. / 1024.; float c = hgt( v ); vec2 g = vec2( hgt( v + vec2( e, 0. ) ) - hgt( v - vec2( e, 0. ) ), hgt( v + vec2( 0., e ) ) - hgt( v - vec2( 0., e ) ) ); gl_FragColor = vec4( c, .5 + g * .32, 1. ); }` }), q = new FullScreenQuad(m), was = r.getRenderTarget(); r.setRenderTarget(t); q.render(r); r.setRenderTarget(was); m.dispose(); q.dispose(); return (ROAD.crk.value = t.texture);
}
// ---------- patte ----------
// canopy: 2x2 (ped 1, ped 2, cheed, jhaadi). wild: 4x2 (ghaas, lambi ghaas, dandelion, naarangi phool, celandine, fern, gulabi phool, chaude patte)
const tile = (i) => (i < 4 ? [(i % 2) * 0.5, i < 2 ? 0.5 : 0, 0.5, 0.5] : [((i - 4) % 4) * 0.25, i < 8 ? 0.5 : 0, 0.25, 0.5]);
export function leafMat(name = 'canopy') {
  const map = S[name]; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: 0.62, envMapIntensity: 0.35 }); m.name = 'leaves';
  m.onBeforeCompile = (s) => {
    s.uniforms.wind = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 wo = instanceMatrix[ 3 ].xyz; float wy = min( position.y, 9. ), wa = wind * 1.15 + wo.x * .21 + wo.z * .17;
transformed.x += ( sin( wa ) + sin( wa * 2.3 + 1.7 ) * .45 ) * wy * .0085; transformed.z += cos( wa * .83 ) * wy * .006;
transformed += normal * sin( wind * 3.7 + position.x * 5. + position.z * 4. + wo.x ) * .022 * smoothstep( .1, 1.6, wy );
#endif`);
    s.fragmentShader = s.fragmentShader
      // door jaane par mipmap patton ko ghisa deta hai: utna alpha wapas badhao
      .replace('#include <map_fragment>', `#include <map_fragment>\n{ vec2 lq = fwidth( vMapUv ) * 1536.; diffuseColor.a *= 1. + clamp( log2( max( max( lq.x, lq.y ), 1. ) ), 0., 5. ) * ${name === 'wild' ? '.35' : name === 'frond' ? '.16' : '.06'}; ${name === 'canopy' ? 'diffuseColor.rgb *= mix( vec3( 1. ), vec3( .58, .84, .74 ), step( vMapUv.x, .5 ) * step( vMapUv.y, .5 ) ) * .9;' : name === 'frond' ? '' : 'diffuseColor.rgb *= vec3( .66, .68, .8 ) * mix( .72, 1., smoothstep( 0., .22, fract( vMapUv.y * 2. ) ) );'} }`)
      // jo card theek kinaare se dikhta hai woh lambi chamakti lakeer ban jaata hai: use ghula do
      .replace('#include <alphatest_fragment>', '{ vec3 fc = cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ); diffuseColor.a *= smoothstep( ' + (name === 'canopy' ? '.12, .42' : '.03, .16') + ', abs( dot( fc, normalize( vViewPosition ) ) ) / max( length( fc ), 1e-9 ) ); }\n#include <alphatest_fragment>')
      // kinaare saaf rakho, warna door ke pedon par jaali jaisa pattern banta hai
      .replace('#include <alphatest_fragment>', 'diffuseColor.a = saturate( ( diffuseColor.a - alphaTest ) / max( fwidth( diffuseColor.a ) * .6, .001 ) + .5 ); if ( diffuseColor.a < .02 ) discard;')
      // guchhe ka normal aankh se ulta bhi ho sakta hai, tab Fresnel patte ko safed kar deta hai
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = .04;')
      // normal guchhe ka hai, card ka nahi: isliye poora ped gol dikhta hai
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal ); nonPerturbedNormal = normal;')
      .replace('#include <lights_fragment_begin>', CH.lights_fragment_begin.replace('step( 0., dot( geometryNormal, directLight.direction ) )', '1.')
        // dhoop patton ke aar paar bhi aati hai
        .replace('directLight.color *= sunLit; /*SUN*/', `directLight.color *= sunLit; { float th = pow( saturate( dot( - directLight.direction, geometryViewDir ) ), 4. ); reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor * vec3( 1.25, 1.2, .5 ) ) * ${name === 'canopy' ? '( 1. - .72 * step( vMapUv.x, .5 ) * step( vMapUv.y, .5 ) ) * ' : ''}( .16 + .85 * th + .22 * saturate( - dot( geometryNormal, directLight.direction ) ) ); }`));
    // chhaya mein bhi patte kaale nahi hote: aas paas ke patton se halki hari roshni aati hai
    if (name !== 'wild') s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float dl = dot( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3( .3, .6, .1 ) ), al = dot( material.diffuseColor, vec3( .3, .6, .1 ) ); reflectedLight.indirectDiffuse += material.diffuseColor * vec3( .95, 1.05, .8 ) * SHADE * ( 1. - smoothstep( 0., SHADE * 3., dl / max( al, .001 ) ) ); }').replaceAll('SHADE', SHADE);
  };
  m.customProgramCacheKey = () => 'leaves' + name; return m;
}
class Cards {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  // p: jad, up: tehni ki disha, side: chaudai ki disha, nrm: roshni ke liye guchhe ki disha
  add(p, up, side, w, h, t, nrm, shade, bow = 0) {
    const b = this.p.length / 3, [tu, tv, uw, vh] = tile(t), e = 0.004, f = new V3().crossVectors(side, up).normalize();
    for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) { const o = p.clone().addScaledVector(side, (q - 0.5) * w).addScaledVector(up, r * h).addScaledVector(f, r * bow); this.p.push(o.x, o.y, o.z); const m = nrm.isVector3 ? nrm : nrm(o); this.n.push(m.x, m.y, m.z); this.u.push(tu + (q ? uw - e : e), tv + (r ? vh - e : e)); const k = shade.call ? shade(o) : shade * (r ? 1.08 : 0.72); this.c.push(k, k, k); }
    this.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
}
const limb = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), r0 > 0.09 ? 9 : 5, 1, true).translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); return g.translate(a.x, a.y, a.z); };
// tana ek hi lagataar nali se: jod nahi, isliye kahin se kata nahi dikhta. ring: { x, y, z, r, w } (w = jadon ka ubhaar, neeche zyada)
export function tube(rings, sides, seed = 0) {
  const p = [], uv = [], ix = [], n = sides + 1; rings.forEach(({ x, y, z, r, w = 0 }, k) => { for (let i = 0; i < n; i++) { const u = i / sides, a = (i % sides) / sides * 6.28318, q = r * (1 + w * (0.62 * Math.cos(a * 5 + seed) + 0.38 * Math.cos(a * 3 + seed * 1.7))); p.push(x + Math.cos(a) * q, y, z - Math.sin(a) * q); uv.push(u, k / (rings.length - 1)); } if (k) for (let i = 0; i < sides; i++) { const b = k * n + i, c = b - n; ix.push(c, c + 1, b, b, c + 1, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal, v = new V3(), o = new V3(); for (let k = 0; k < rings.length; k++) { v.fromBufferAttribute(N, k * n).add(o.fromBufferAttribute(N, k * n + sides)).normalize(); for (const i of [k * n, k * n + sides]) N.setXYZ(i, v.x, v.y, v.z); } return g; // pehli aur aakhri dhaari ka jod na dikhe
}
// chhaal: tane ke chaaron taraf bina jod ke khadi daraarein, neeche kaai, kahin-kahin halke dhabbe
export function barkMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, envMapIntensity: 0.5 }); m.name = 'bark';
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBk; varying float vBs;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBk = vec3( uv.x, position.y, 0. ); vBs = 0.;\n#ifdef USE_INSTANCING\nvBs = fract( instanceMatrix[ 3 ].x * .37 + instanceMatrix[ 3 ].z * .61 );\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBk; varying float vBs; float bh( vec2 a ) { return fract( sin( dot( a, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float bn( vec2 p, float k ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f ); float x0 = mod( i.x, k ), x1 = mod( i.x + 1., k ); return mix( mix( bh( vec2( x0, i.y ) ), bh( vec2( x1, i.y ) ), f.x ), mix( bh( vec2( x0, i.y + 1. ) ), bh( vec2( x1, i.y + 1. ) ), f.x ), f.y ); }
float bkH( vec2 u ) { float w = bn( vec2( u.x * 5., u.y * 1.4 ), 5. ) * .16, a = 1. - abs( bn( vec2( ( u.x + w ) * 21., u.y * 3.4 + vBs * 9. ), 21. ) * 2. - 1. ), b = bn( vec2( ( u.x + w ) * 57., u.y * 14. ), 57. ); return smoothstep( .95, .35, a ) * .72 + b * .28; }
float bkA( vec2 v, float k, float vs ) { float h = bkH( v ); if ( k > 0. ) { vec2 u = v + vec2( bn( vec2( v.x * 13., v.y * 5. ), 13. ) * .03, 0. ); float r = 1. - abs( bn( vec2( u.x * 90., u.y * 11. + vs * 7. ), 90. ) * 2. - 1. ), q = 1. - abs( bn( vec2( u.x * 44., u.y * 34. ), 44. ) * 2. - 1. ), n = bn( vec2( u.x * 260., u.y * 95. ), 260. ); h = mix( h, h * ( .5 + .5 * smoothstep( .97, .6, r ) ) * ( .9 + .1 * smoothstep( .96, .7, q ) ) + ( n - .5 ) * .15, k ); } return h; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float bky = max( fwidth( vBk.y ), .0001 ), bkf = 1. - smoothstep( .004, .03, bky ), bkn = 1. - smoothstep( .0015, .009, bky ), bkh = bkA( vBk.xy, bkn, vBs ); float bkl = mix( .6, bkh, max( bkf, .25 ) ); diffuseColor.rgb = mix( vec3( .02, .015, .011 ), mix( vec3( .135, .1, .073 ), vec3( .13, .115, .095 ), vBs ), bkl );
{ float ms = bn( vec2( vBk.x * 7., vBk.y * 3.1 + vBs * 5. ), 7. ), lo = smoothstep( 1.7, 0., vBk.y ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .075, .105, .03 ) * ( .5 + bkl ), smoothstep( .62, .86, ms + lo * .38 ) * .75 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .2, .215, .18 ), smoothstep( .76, .86, bn( vec2( vBk.x * 11. + 3., vBk.y * 5. ), 11. ) ) * .4 * bkl ); diffuseColor.rgb = mix( vec3( .03, .027, .012 ), diffuseColor.rgb, .3 + .7 * smoothstep( -.02, .3, vBk.y + bkl * .08 ) ); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 q0 = dFdx( - vViewPosition ), q1 = dFdy( - vViewPosition ); float d0 = bkf > 0. ? bkA( vBk.xy + dFdx( vBk.xy ), bkn, vBs ) - bkh : 0., d1 = bkf > 0. ? bkA( vBk.xy + dFdy( vBk.xy ), bkn, vBs ) - bkh : 0., hk = .034 * bkf; vec3 r1 = cross( q1, normal ), r2 = cross( normal, q0 ); float dt = dot( q0, r1 ); normal = normalize( abs( dt ) * normal - sign( dt ) * hk * ( d0 * r1 + d1 * r2 ) ); }`);
  }; m.customProgramCacheKey = () => 'bark'; return m;
}
const ball = (R) => { const y = 1 - 2 * R(), r = Math.sqrt(1 - y * y), a = R() * 6.283; return new V3(Math.cos(a) * r, y, Math.sin(a) * r); };

// chaude patton wala ped. big = card ka naap: bada card = kam card (door wale ped)
export function broadTree(seed, { h = 7.2, wide = 2.5, cards = 270, big = 1.3, t = 0 } = {}) {
  const R = rand(seed), C = new Cards(), wood = [], top = h - wide * 1.02, fork = h * 0.3, base = new V3((R() - 0.5) * 0.3, fork, (R() - 0.5) * 0.3), mid = new V3(0, top, 0), lumps = [];
  wood.push(tube([-0.6, -0.16, -0.04, 0.05, 0.14, 0.27, 0.46, 0.8, 1.3, fork * 0.85, fork, fork + 0.13, fork + 0.2].map((y, i, l) => { const f = Math.max(0, Math.min(1, y / fork)), q = Math.max(-0.12, y), n = l.length - i; return { x: base.x * f * f, y, z: base.z * f * f, r: h * (0.0212 + 0.007 * Math.exp(-q / 0.9) + 0.019 * Math.exp(-q / 0.2)) * (n === 1 ? 0.15 : n === 2 ? 0.72 : 1), w: 0.34 * Math.exp(-q / 0.24) }; }), 16, seed));
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + R(), e = i ? -0.25 + 1.15 * ((i % 4) / 3) : 1.1, r = i ? wide * (0.62 + R() * 0.2) * Math.cos(Math.max(0, e) * 0.9) : 0, c = new V3(Math.cos(a) * r, top + e * wide * 0.72 + (R() - 0.5) * 0.3, Math.sin(a) * r); lumps.push({ c, r: wide * (0.4 + R() * 0.14) }); const k = base.clone().lerp(c, 0.5).add(new V3((R() - 0.5) * 0.4, 0.25, (R() - 0.5) * 0.4)); wood.push(limb(base, k, h * 0.013, h * 0.008), limb(k, c, h * 0.008, h * 0.003)); }
  const bot = top - wide, tall = h - bot; for (let i = 0; i < cards; i++) {
    const L = lumps[i % lumps.length], d = ball(R); if (d.y < -0.35) d.y *= -0.6; d.normalize(); const p = L.c.clone().addScaledVector(d, L.r * (0.35 + 0.4 * R())), out = p.clone().sub(mid).normalize(), up = d.clone().multiplyScalar(0.75).add(out.multiplyScalar(0.45)).add(new V3((R() - 0.5) * 0.7, -0.12, (R() - 0.5) * 0.7)).normalize(), side = new V3().crossVectors(up, ball(R)).normalize(), s = big * (0.75 + R() * 0.5);
    const own = 0.93 + R() * 0.14, nrm = (o) => o.clone().sub(L.c).multiplyScalar(0.8 / L.r).add(o.clone().sub(mid).multiplyScalar(0.9 / wide)).add(new V3(0, 0.45, 0)).normalize(), lit = (o) => { const a = Math.min(1.15, o.distanceTo(L.c) / (L.r * 1.25)), e = Math.min(1.1, o.distanceTo(mid) / wide), l = Math.max(0, Math.min(1, (o.y - bot) / tall)); return (0.36 + 0.32 * a * a + 0.2 * e + 0.28 * l) * own; }; C.add(p.addScaledVector(up, -s * 0.2), up, side, s, s, t < 0 ? +(R() < 0.5) : t, nrm, lit, -0.14 * s);
  }
  return { leaves: C.geo(), wood: mergeGeometries(wood) };
}
// door ke ped ka sasta tana: iske bina patte hawa mein latke lagte hain
export function farTrunk(h, wide, pine) {
  const base = (r, top, end) => tube([[-1, 1.75], [0.35, 1.6], [0.75, 1.12], [top, end]].map(([y, k]) => ({ x: 0, y, z: 0, r: r * k })), 8);
  if (pine) return base(h * 0.023, h * 0.5, 0.5);
  const y = h * 0.34, top = h - wide * 1.02; return mergeGeometries([base(h * 0.027, y, 0.8), ...[0, 1, 2, 3].map((i) => { const a = i * 1.7 + 0.4; return limb(new V3(0, y * 0.97, 0), new V3(Math.cos(a) * wide * 0.5, top + (i % 2) * 0.5, Math.sin(a) * wide * 0.5), h * 0.0125, h * 0.005); })]);
}
export function pineTree(seed, { h = 9.5, wide = 1.95, tiers = 17, per = 8, big = 1 } = {}) {
  const R = rand(seed), C = new Cards(), wood = [tube([-0.6, -0.14, -0.03, 0.06, 0.16, 0.32, 0.6, 1.2, h * 0.5, h * 0.96].map((y) => { const q = Math.max(-0.12, y); return { x: 0, y, z: 0, r: Math.max(0.015, h * (0.0205 * (1 - Math.max(0, y) / (h * 0.99)) + 0.012 * Math.exp(-q / 0.18))), w: 0.3 * Math.exp(-q / 0.2) }; }), 13, seed)];
  for (let i = 0; i < tiers; i++) { const f = i / (tiers - 1), y = h * (0.13 + 0.8 * f), r = wide * (1 - f) ** 0.85 + 0.22; for (let k = 0; k < per; k++) { const a = (k / per) * 6.283 + i * 1.1 + R() * 0.5, out = new V3(Math.cos(a), 0, Math.sin(a)), up = out.clone().add(new V3(0, 0.34 * f - 0.3 + (R() - 0.5) * 0.25, 0)).normalize(), side = new V3().crossVectors(up, new V3(0, 1, 0)).normalize().applyAxisAngle(up, (k % 2 ? 1 : -1) * (0.35 + R() * 0.55)); C.add(new V3(0, y + (R() - 0.5) * 0.35, 0).addScaledVector(out, r * 0.05), up, side, r * 1.02 * big, r * 1.18, 2, out.clone().multiplyScalar(0.85).add(new V3(0, 0.55, 0)).normalize(), ((q) => (o) => (0.3 + 0.78 * Math.min(1, Math.hypot(o.x, o.z) / r)) * q)((0.78 + 0.4 * f) * (0.85 + R() * 0.3))); } }
  C.add(new V3(0, h * 0.86, 0), new V3(0, 1, 0), new V3(1, 0, 0), 0.75, 1.15, 2, new V3(0, 1, 0), 1.15); C.add(new V3(0, h * 0.86, 0), new V3(0, 1, 0), new V3(0, 0, 1), 0.75, 1.15, 2, new V3(0, 1, 0), 1.15);
  return { leaves: C.geo(), wood: mergeGeometries(wood) };
}
export function bush(seed, { r = 0.62, cards = 34, t = 0 } = {}) {
  const R = rand(seed), C = new Cards(); for (let i = 0; i < cards; i++) { const d = ball(R); d.y = Math.abs(d.y) * 0.9 + 0.06; d.normalize(); const up = d.clone().add(new V3(0, 0.35, 0)).normalize(), side = new V3().crossVectors(up, ball(R)).normalize(), s = r * (0.85 + R() * 0.45); C.add(d.clone().multiplyScalar(r * 0.28 * R()), up, side, s, s, t, d.clone().add(new V3(0, 0.4, 0)).normalize(), (0.62 + 0.5 * d.y) * (0.88 + R() * 0.24)); } return C.geo();
}
// jungli paudhe: t = wild atlas ka tukda (4..11), aamne saamne ke n parde
export function tuft(seed, { h = 0.36, w = 0.36, n = 3, t = 4 } = {}) { const R = rand(seed), C = new Cards(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI + R() * 0.4; C.add(new V3((R() - 0.5) * 0.06, -0.012, (R() - 0.5) * 0.06), new V3((R() - 0.5) * 0.16, 1, (R() - 0.5) * 0.16).normalize(), new V3(Math.cos(a), 0, Math.sin(a)), w, h, t, new V3(0, 1, 0), 1); } return C.geo(); }
