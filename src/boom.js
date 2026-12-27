// 300 km/h ka sonic boom: gaadi ke chaaron taraf bhaap ka safed ghera Screen ka jhatka post.js aur main.js mein hai.
// Yahin phate silencer ka tukda bhi udta hai.
import * as THREE from 'three';
import { steelTip, K } from './car.js';
const WAVE = 1.05, CONE = 1.15, REST = 14, HOLD = 0.14;
// Bhaap ka ghera, sach mein 3D: aankh ki kiran bhaap ke andar kadam kadam chalti hai. Har jagah kitni ghani hai aur suraj ki roshni wahan tak kitni pahunchti hai, dono ginte hain.
// Dhuen wali aadhi size ki tasveer mein banta hai (post.js), isliye sasta hai. rad: andar ka chhed, bahar ka kinaara, motai, peeche ka jhukav
const vapour = (u) => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  uniforms: { map: u.map, tDepth: u.tDepth, px: u.px, nf: u.nf, sunV: u.sunV, sunC: u.sunC, amb: u.amb, rad: { value: new THREE.Vector4(0.2, 0.6, 0.1, 0.5) }, k: { value: 1 }, clr: { value: 0 }, seed: { value: 0 } },
  vertexShader: `uniform vec4 rad; varying vec3 vP; varying mat3 A; varying vec3 O; void main() { A = mat3( normalize( modelViewMatrix[0].xyz ), normalize( modelViewMatrix[1].xyz ), normalize( modelViewMatrix[2].xyz ) ); O = - modelViewMatrix[3].xyz * A; float back = rad.w * ( rad.y - rad.x ) + rad.z * 1.6; vec3 q = vec3( position.xy * rad.y, position.z > 0. ? rad.z * 1.6 : - back ); vec4 m = modelViewMatrix * vec4( q, 1. ); vP = m.xyz; gl_Position = projectionMatrix * m; }`,
  fragmentShader: `uniform sampler2D map, tDepth; uniform vec2 px, nf; uniform vec3 sunV, sunC, amb; uniform vec4 rad; uniform float k, seed, clr; varying vec3 vP; varying mat3 A; varying vec3 O;
float w( vec2 p ) { return textureLod( map, p, 0. ).r; }
float thick( vec3 x, bool fine ) { float r = length( x.xy ); if ( r > rad.y || r < rad.x * .6 ) return 0.; vec2 d = x.xy / r; float W = rad.y - rad.x, s = ( r - rad.x ) / W, zz = x.z + rad.w * ( r - rad.x );
float puff = w( x.xy * .5 / rad.y + vec2( zz * .6 + seed, seed * 1.7 ) ), big = w( d * .33 + vec2( seed * 2.3, s * .16 - seed ) + zz * .2 ); vec2 q = d + ( puff - .5 ) * .09;
// baareek reshe: kinaare ki taraf khinchte hue, hawa se thode mude. Kahin petal jaisi pankhudi nahi
float str = w( q * 2.6 + vec2( s * .24 + seed, - s * .17 ) + zz * .3 ); if ( fine ) str = str * .45 + .32 * w( q * 6.3 + vec2( - s * .4, s * .31 + seed ) + zz * .6 ) + .23 * w( q * 13.7 + vec2( s * .55, s * .42 ) );
float e = s * ( 1.34 - .5 * big - .22 * str ), h = smoothstep( - .04, .16, s + ( puff - .5 ) * .2 ) * pow( clamp( 1. - e, 0., 1. ), 1.5 ), T = rad.z * ( .5 + 1.2 * sqrt( clamp( s, 0., 1. ) ) ); return h * smoothstep( 1.05, .1, abs( zz ) / T + ( puff - .5 ) * .9 ) * mix( .32, 1.75, smoothstep( .22, .82, str ) ) * ( .45 + .95 * puff ); }
void main() { vec3 D = normalize( vP ), rd = D * A, ro = O, sun = sunV * A; float dz = texture2D( tDepth, gl_FragCoord.xy * px ).r, far = nf.x * nf.y / ( nf.y - dz * ( nf.y - nf.x ) ) / max( - D.z, .01 );
vec3 hi = vec3( rad.y, rad.y, rad.z * 1.6 ), lo = vec3( - rad.yy, - rad.w * ( rad.y - rad.x ) - rad.z * 1.6 ), iv = 1. / ( rd + step( abs( rd ), vec3( 1e-5 ) ) * 1e-5 ), a = ( lo - ro ) * iv, b = ( hi - ro ) * iv, mn = min( a, b ), mx = max( a, b ); float t0 = max( .1, max( mn.x, max( mn.y, mn.z ) ) ), t1 = min( far, min( mx.x, min( mx.y, mx.z ) ) ); if ( t1 <= t0 ) discard;
// saamne ka raasta khula rahe: nazar ke beech mein bhaap chhant jaati hai
vec2 ey = D.xy / max( - D.z, .05 ); float see = mix( 1., smoothstep( .2, .62, length( ey * vec2( .8, 1.25 ) ) ), clr );
const int N = 20; float dt = ( t1 - t0 ) / float( N ), j = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ), T = 1., sg = 10.5 * k * see / rad.y; vec3 C = vec3( 0. ); float ph = .85 + 1.5 * pow( max( dot( D, sunV ), 0. ), 5. );
for ( int i = 0; i < N; i ++ ) { float t = t0 + ( float( i ) + j ) * dt; vec3 x = ro + rd * t; float d = thick( x, true ) * smoothstep( .15, .7, t ) * smoothstep( 0., .06, far - t ); if ( d < .004 ) continue; float sh = thick( x + sun * rad.y * .1, false ) + .6 * thick( x + sun * rad.y * .24, false ), L = exp( - sh * 2.5 ) * .92 + .08, al = 1. - exp( - d * sg * dt );
vec3 c = amb * vec3( .9, .97, 1.08 ) * ( .58 + .34 * x.y / rad.y ) * mix( 1.1, .6, min( 1., d * 1.3 ) ) + sunC * L * ph * 1.3; C += T * al * c; T *= 1. - al; if ( T < .03 ) break; }
float al = 1. - T; if ( al < .003 ) discard; gl_FragColor = vec4( C, al ); }` });
export class Boom {
  // fx: dhuen ki pass, wahi roshni aur wahi gehrai istemal hoti hai
  constructor(fx) {
    this.fx = fx; this.cone = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), vapour(fx.am.uniforms)); this.cone.frustumCulled = false; this.cone.renderOrder = -1; this.cone.visible = false; fx.air.add(this.cone); this.pre = 0;
    this.group = new THREE.Group(); this.t = 9; this.b = null;
    this.scrap = new THREE.Mesh(steelTip(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.4, emissive: 0xff3206, emissiveIntensity: 0 })); this.scrap.scale.setScalar(K * 1.35); this.scrap.castShadow = true; this.scrap.frustumCulled = false; this.group.add(this.scrap); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.age = 99;
  }
  // at: gaadi ka model (root), usi ke saath topi chalti hai
  go(root) { this.root = root; this.t = 0; this.cone.material.uniforms.seed.value = Math.random(); }
  // 300 se theek pehle bhaap jamne lagti hai: kitni, 0..1
  build(root, k) { if (this.t > CONE) this.root = root; this.pre = this.t > CONE ? k : 0; }
  shed([x, y, z], b, clink) { const s = Math.sin(b.h), c = Math.cos(b.h); this.scrap.position.set(x, y + 0.02, z); this.v.set(b.vx * 0.45 - s * 1.6 + c * 0.6, 2.7, b.vz * 0.45 - c * 1.6 - s * 0.6); this.w.set(17, 6, 11); this.age = 0; this.clink = clink; }
  still() { this.t = 9; this.pre = 0; this.age = 99; }
  // Lautata hai jhatke ki umar 0..1 (screen ki lehar ke liye), ya -1
  update(dt, lum = 1) {
    this.t += dt; const a = this.t / WAVE, c = this.t / CONE, { cone, root } = this, on = c < 1, seen = !!root?.visible; cone.visible = seen && (on || this.pre > 0.02); this.fx.more = cone.visible; if (!seen) return a < 1 ? a : -1;
    const h = root.rotation.y, s = Math.sin(h), q = Math.cos(h), p = root.position;
    // pehle pal mein phat kar khulta hai, thodi der gaadi ko ghere rehta hai, phir peeche chhoot-ta hai aur camera uske beech se nikalta hai
    if (cone.visible) { const u = cone.material.uniforms, open = 1 - Math.exp(-this.t * 7.5), go = Math.max(0, this.t - HOLD), back = on ? 0.2 + go * 1.1 + go * go * 3.4 : 0.1, wob = 1 + 0.06 * Math.sin(this.t * 47);
      if (on) { u.rad.value.set(0.24 + 0.27 * open + go * 0.5, 0.42 + 0.98 * open + go * 1.2, 0.07 + 0.12 * open + go * 0.12, 0.4 - 0.22 * open); u.k.value = Math.min(1, this.t * 30) * (1 - c) ** 1.4 * 1.35; u.clr.value = Math.min(1, this.t / 0.16); } else { u.rad.value.set(0.13, 0.27 + 0.13 * this.pre * wob, 0.05, 1.15); u.k.value = this.pre * 0.9; u.clr.value = 0; u.seed.value = (u.seed.value + dt * 2.7) % 9; }
      cone.position.set(p.x - s * back, 0.13 + go * 0.12, p.z - q * back); cone.rotation.y = h; cone.updateMatrixWorld(); }
    const o = this.scrap; this.age += dt; o.visible = this.age < REST; if (o.visible) { const { v, w } = this; o.material.emissiveIntensity = 3.2 * Math.exp(-this.age * 0.6); if (v.lengthSq() > 0) { v.y -= 9.8 * dt; o.position.addScaledVector(v, dt); o.rotation.x += w.x * dt; o.rotation.y += w.y * dt; o.rotation.z += w.z * dt; if (o.position.y < 0.016 && v.y < 0) { o.position.y = 0.016; const hit = -v.y; if (hit > 0.5) this.clink?.(Math.min(1, hit / 3), o.position); v.set(v.x * 0.6, hit > 0.5 ? hit * 0.42 : 0, v.z * 0.6); w.multiplyScalar(0.55); if (Math.hypot(v.x, v.z) < 0.12 && !v.y) { v.set(0, 0, 0); o.rotation.x = 0; o.rotation.z = 0; } } } if (this.age > REST - 1) o.scale.setScalar(K * 1.35 * (REST - this.age)); else o.scale.setScalar(K * 1.35); }
    return a < 1 ? a : -1;
  }
}
