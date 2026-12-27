// Subah ka aasmaan, code se: HDR (suraj sach mein baaki aasmaan se kai guna tez), isliye bloom, parchhai aur roshni sab isi ek tasveer se nikalte hain.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { NOISE } from './nature.js';
const SKY = /* glsl */`varying vec2 v; uniform vec3 sun; uniform float disc; ${NOISE}
float fb( vec2 p ) { float s = 0., k = .5; for ( int i = 0; i < 6; i ++ ) { s += en( p ) * k; p = mat2( 1.6, 1.2, -1.2, 1.6 ) * p + 7.3; k *= .5; } return s; }
void main() { float a = ( v.x - .5 ) * 6.2831853, e = ( v.y - .5 ) * 3.1415927; vec3 d = vec3( cos( e ) * cos( a ), sin( e ), cos( e ) * sin( a ) ); float y = max( d.y, 0. ), s = dot( d, sun ), sh = clamp( dot( normalize( d.xz + 1e-5 ), normalize( sun.xz ) ) * .5 + .5, 0., 1. ); // had zaroori: zara sa bhi shunya se neeche gaya to pow() NaN deta hai aur poori parchhai kaali ho jaati hai
vec3 low = mix( vec3( .52, .4, .52 ), vec3( 1.25, .6, .33 ), sh * sh ), mid = mix( vec3( .4, .42, .6 ), vec3( .78, .52, .5 ), sh * sh ), top = vec3( .1, .25, .5 );
vec3 c = mix( low, mid, smoothstep( .0, .2, y ) ); c = mix( c, top, smoothstep( .1, .85, y ) );
c += vec3( 1.1, .46, .16 ) * pow( max( s, 0. ), 9. ) * .7 + vec3( 2.2, 1., .36 ) * pow( max( s, 0. ), 90. ) * ( disc > 0. ? 1. : .7 );
{ vec2 p = d.xz / ( y + .1 ); float n = fb( p * vec2( .8, 1.5 ) + 11. ), m = fb( p * 2.6 + 3. ), w = smoothstep( .5, .8, n + ( m - .5 ) * .34 ) * smoothstep( .015, .13, y ); vec3 cc = mix( vec3( .4, .36, .5 ), vec3( 2., .86, .44 ), pow( sh, 2.4 ) * ( 1. - smoothstep( .1, .8, y ) * .55 ) ); cc *= .72 + .6 * ( n - m * .3 ); c = mix( c, cc, w * .82 );
float b = smoothstep( .56, .74, fb( vec2( a * 2.2, y * 46. ) + 5. ) ) * smoothstep( .02, .05, y ) * smoothstep( .3, .1, y ); c = mix( c, mix( vec3( .5, .34, .44 ), vec3( 1.5, .55, .28 ), sh * sh ), b * .5 );
if ( disc > 0. ) { float r = acos( clamp( s, -1., 1. ) ) / .03, o = smoothstep( 1.03, .97, r ); vec3 body = mix( vec3( 13., 4.4, .8 ), vec3( 9., 2., .2 ), r * r ); c = mix( c, body * mix( 1., .3, b ), o ); } }
if ( d.y < 0. ) c = mix( low * .8, vec3( .16, .12, .11 ), smoothstep( 0., -.16, d.y ) ); gl_FragColor = vec4( c, 1. ); }`;
export function sunrise(r, dir) {
  const m = new THREE.ShaderMaterial({ uniforms: { sun: { value: new THREE.Vector3(...dir).normalize() }, disc: { value: 1 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4( position.xy, 0., 1. ); }', fragmentShader: SKY, depthTest: false, depthWrite: false, toneMapped: false }), q = new FullScreenQuad(m), was = r.getRenderTarget();
  const make = (h, disc) => { const t = new THREE.WebGLRenderTarget(h * 2, h, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.mapping = THREE.EquirectangularReflectionMapping; m.uniforms.disc.value = disc; r.setRenderTarget(t); q.render(r); return t.texture; };
  const tex = make(1024, 1), env = make(256, 0); r.setRenderTarget(was); m.dispose(); q.dispose(); return { tex, env }; // env mein suraj ka gola nahi: dhoop alag light se aati hai, warna do baar chamakti
}
