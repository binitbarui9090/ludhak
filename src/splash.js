// Pahiyon se udte paani ke hazaaron katre: jagah aur chaal ek baar likhi jaati hai, uske baad poori udaan GPU khud ginta hai.
import * as THREE from 'three';
const N = 6000; let one = null;
export class Splash {
  constructor() {
    const g = (this.geo = new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N;
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4).fill(-99), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); for (const q of [this.a, this.b]) q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('from', this.a); g.setAttribute('go', this.b);
    this.u = { t: { value: 0 }, amb: { value: new THREE.Vector3(0.6, 0.7, 0.8) }, sunC: { value: new THREE.Vector3() }, sunD: { value: new THREE.Vector3(0, 1, 0) } }; const m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 from, go; uniform float t; varying vec2 q; varying float k; varying vec3 view; void main() { float a = t - from.w, sz = go.w, dr = 1.6 + 26. * ( .012 - min( sz, .011 ) ) * 20.; q = position.xy; k = 0.; gl_Position = vec4( 2., 2., 2., 1. ); if ( a < 0. || a > 1.6 ) return; float ex = ( 1. - exp( - dr * a ) ) / dr; vec3 p = from.xyz + go.xyz * ex; p.y += - 9.8 / dr * ( a - ex ); if ( p.y < .004 ) return; vec3 v = go.xyz * exp( - dr * a ); v.y -= 9.8 / dr * ( 1. - exp( - dr * a ) );
view = normalize( p - cameraPosition ); vec3 s = normalize( cross( v + 1e-4, view ) ), l = normalize( cross( view, s ) ); float far = length( p - cameraPosition ), w = max( sz, far * .0009 ); k = smoothstep( .25, .7, far ) * min( 1., sz / w ) * smoothstep( 1.6, 1., a ); gl_Position = projectionMatrix * viewMatrix * vec4( p + s * position.x * w + l * position.y * ( w + length( v ) * .0075 ), 1. ); }`,
      fragmentShader: 'uniform vec3 amb, sunC, sunD; varying vec2 q; varying float k; varying vec3 view; void main() { float r = dot( q, q ); if ( r > 1. || k <= 0. ) discard; float rim = smoothstep( .2, 1., r ), hi = smoothstep( .3, .0, length( q - vec2( -.25, .4 ) ) ), th = pow( max( dot( view, sunD ), 0. ), 5. ), al = ( .3 + .45 * rim ) * smoothstep( 1., .7, r ) * k; gl_FragColor = vec4( ( amb * ( .45 + .7 * rim ) + sunC * ( .1 + 1.6 * th ) ) * al + ( amb * 1.4 + sunC * .7 ) * hi * k * .8, al * .8 ); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.layers.set(1); this.i = 0; this.lo = N; this.hi = -1; this.last = -99; one = this;
  }
  add(x, y, z, vx, vy, vz, s) { const i = this.i; this.i = (i + 1) % N; this.a.array.set([x, y, z, this.u.t.value], i * 4); this.b.array.set([vx, vy, vz, s], i * 4); this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.last = this.u.t.value; }
  update(t) { this.u.t.value = t; this.mesh.visible = t - this.last < 1.7; if (this.hi < 0) return; for (const q of [this.a, this.b]) { q.clearUpdateRanges(); q.addUpdateRange(this.lo * 4, (this.hi - this.lo + 1) * 4); q.needsUpdate = true; } this.lo = N; this.hi = -1; }
}
export const drops = (...a) => one?.add(...a);
