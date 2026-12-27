// Chingariyan: jagah aur chaal ek baar likho, udaan, zameen se uchhal aur thanda hota rang GPU khud ginta hai.
import * as THREE from 'three';
const N = 1400, rnd = Math.random; let one = null;
export class Sparks {
  constructor() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const q of [this.a, this.b]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('from', this.a); g.setAttribute('go', this.b); this.u = { t: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 from, go; uniform float t; varying vec2 q; varying float heat, k;
vec3 at( float a ) { float dr = 1.7, ex = ( 1. - exp( - dr * a ) ) / dr; vec3 p = from.xyz + go.xyz * ex; p.y += - 7. / dr * ( a - ex ); if ( p.y < .006 ) p.y = .006 + ( .006 - p.y ) * .32 * exp( - a * 1.5 ); return p; }
void main() { float a = t - from.w, L = go.w; q = position.xy; k = 0.; heat = 0.; gl_Position = vec4( 2., 2., 2., 1. ); if ( a < 0. || a > L ) return; float u = a / L; vec3 p = at( a ), o = at( max( 0., a - .022 ) ), d = p - o; float l = length( d ); d = l > 1e-5 ? d / l : vec3( 0., 1., 0. ); vec3 v = normalize( p - cameraPosition ), s = normalize( cross( d, v ) + 1e-5 ); float far = length( p - cameraPosition ), w = max( .0022, far * .0011 ); heat = 1. - u; k = smoothstep( .15, .5, far ) * ( 1. - u * u ) * ( .65 + .35 * sin( t * 60. + from.x * 91. ) ); gl_Position = projectionMatrix * viewMatrix * vec4( mix( o, p, position.y * .5 + .5 ) + s * position.x * w + d * position.y * w, 1. ); }`,
      fragmentShader: 'varying vec2 q; varying float heat, k; void main() { float e = ( 1. - q.x * q.x ) * smoothstep( -1., .6, q.y ) * smoothstep( 1., .8, q.y ); vec3 c = mix( vec3( 2.2, .22, .03 ), vec3( 9., 4.2, 1.2 ), heat * heat ); gl_FragColor = vec4( c * e * k, 1. ); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 8; this.mesh.layers.set(1); this.i = 0; this.lo = N; this.hi = -1; this.last = -99; one = this;
  }
  add(x, y, z, vx, vy, vz, life) { const i = this.i; this.i = (i + 1) % N; this.a.array.set([x, y, z, this.u.t.value], i * 4); this.b.array.set([vx, vy, vz, life], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.last = this.u.t.value; }
  update(t) { this.u.t.value = t; this.mesh.visible = t - this.last < 1.8; if (this.hi < 0) return; for (const q of [this.a, this.b]) { q.clearUpdateRanges(); q.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); q.needsUpdate = true; } this.lo = N; this.hi = -1; }
  still() { this.a.array.fill(-99); this.a.clearUpdateRanges(); this.a.needsUpdate = true; this.last = -99; this.lo = N; this.hi = -1; }
}
// n chingariyan. d: disha, v: raftaar, wide: kitni bikhri, bx/bz: gaadi ki apni chaal
export const sparks = (n, [x, y, z], d, v, wide, bx = 0, bz = 0) => { if (one) for (let i = 0; i < n; i++) { const s = v * (0.35 + rnd() * 0.9); one.add(x, y, z, (d[0] + (rnd() - 0.5) * wide) * s + bx, (d[1] + (rnd() - 0.5) * wide) * s, (d[2] + (rnd() - 0.5) * wide) * s + bz, 0.35 + rnd() ** 2 * 1.2); } };
