// Dhoop ki chhaya do hisson mein. "far": poori dukaan, sirf ek baar banti hai (ya jab koi dher bikhre). "near": trolley aur
// girti cheezein, har frame, par sirf khiladi ke aas paas, isliye sasti bhi hai aur zyada baareek bhi.
import * as THREE from 'three'; import { LITE, SLIM } from './device.js';
const CH = THREE.ShaderChunk, HEAD = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )';
export const SUN = /* glsl */`#if NUM_DIR_LIGHT_SHADOWS == 2 && defined( RE_Direct )
	getDirectionalLightInfo( directionalLights[ 0 ], directLight );
	float sunLit = step( 0., dot( geometryNormal, directLight.direction ) );
	#ifdef USE_SHADOWMAP
	if ( receiveShadow && sunLit > 0. ) {
		sunLit = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, 1., directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
		vec2 nearUv = abs( vDirectionalShadowCoord[ 1 ].xy - .5 ); float nearK = smoothstep( .5, .42, max( nearUv.x, nearUv.y ) );
		if ( sunLit * nearK > 0. ) sunLit *= mix( 1., getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, 1., directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), nearK );
	}
	#endif
	directLight.color *= sunLit; /*SUN*/
	RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`;
if (!CH.lights_fragment_begin.includes(HEAD)) console.warn('sun: three ka light chunk badal gaya'); CH.lights_fragment_begin = CH.lights_fragment_begin.replace(HEAD, SUN);

// Chhaya ka kinara: three 5 bikhre namoone leta hai, jisse sadak par mehin jaali dikhti thi. Yahan 5x5 ka narm (tent) filter hai,
// 9 namoone aur koi shor nahi (hardware bilinear har namoone mein 4 texel milata hai).
const SOFT = /* glsl */`vec2 uv = shadowCoord.xy * shadowMapSize, base = floor( uv + .5 ), f = uv + .5 - base, px = 1. / shadowMapSize; base = ( base - .5 ) * px;
				vec2 w0 = 4. - 3. * f, w2 = 1. + 3. * f, o0 = ( ( 3. - 2. * f ) / w0 - 2. ) * px, o1 = ( ( 3. + f ) / 7. ) * px, o2 = ( f / w2 + 2. ) * px; float z = shadowCoord.z;
				#define TAP( X, Y ) texture( shadowMap, vec3( base + vec2( X, Y ), z ) )
				shadow = ( w0.y * ( w0.x * TAP( o0.x, o0.y ) + 7. * TAP( o1.x, o0.y ) + w2.x * TAP( o2.x, o0.y ) )
					+ 7. * ( w0.x * TAP( o0.x, o1.y ) + 7. * TAP( o1.x, o1.y ) + w2.x * TAP( o2.x, o1.y ) )
					+ w2.y * ( w0.x * TAP( o0.x, o2.y ) + 7. * TAP( o1.x, o2.y ) + w2.x * TAP( o2.x, o2.y ) ) ) / 144.;`;
// halka mode: 9 ki jagah 4 namoone
const FEW = /* glsl */`vec2 px = .75 / shadowMapSize; float z = shadowCoord.z; shadow = .25 * ( texture( shadowMap, vec3( shadowCoord.xy + vec2( -px.x, -px.y ), z ) ) + texture( shadowMap, vec3( shadowCoord.xy + vec2( px.x, -px.y ), z ) ) + texture( shadowMap, vec3( shadowCoord.xy + vec2( -px.x, px.y ), z ) ) + texture( shadowMap, vec3( shadowCoord.xy + px, z ) ) );`;
{ const k = 'shadowmap_pars_fragment', a = CH[k].indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), end = ') * 0.2;', b = CH[k].indexOf(end, a); if (a < 0 || b < 0) console.warn('sun: three ka shadow chunk badal gaya'); else CH[k] = CH[k].slice(0, a) + (LITE ? FEW : SOFT) + CH[k].slice(b + end.length); }

// roshni sadak par tirchhi padti hai isliye door jaldi marti thi: paas halki, door tak zyada
// headlight: ek gole ki jagah do lamp ke do dhabbe, beech mein tez aur kinare naram (raat mein khel ki akeli spot light yahi hai). Bake ke waqt disha shunya hoti hai, isliye normalize() nahi
{ const k = 'lights_pars_begin', a = 'light.color = spotLight.color * spotAttenuation;'; if (!CH[k].includes(a)) console.warn('sun: three ka spot light chunk badal gaya'); else CH[k] = CH[k].replace(a, `vec3 side = cross( spotLight.direction, ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ); side /= max( length( side ), 1e-3 ); float across = dot( light.direction, side ), lobeA = across - .15, lobeB = across + .15;
			light.color = spotLight.color * spotAttenuation * ( .55 + 2.8 * smoothstep( 1.2, 8., lightDistance ) ) * ( .28 + .86 * ( exp( - lobeA * lobeA * 70. ) + exp( - lobeB * lobeB * 70. ) ) );
			light.direction = normalize( light.direction + ( viewMatrix * vec4( 0., .2 * smoothstep( 1.4, 6., lightDistance ), 0., 0. ) ).xyz );`); }

export class Sun {
  constructor(group, dir, color, k, [lo, hi]) {
    this.dir = dir; const mk = (c, i, size, [w, h], bias, nb, r) => { const l = new THREE.DirectionalLight(c, i); l.position.copy(dir); l.castShadow = true; l.shadow.mapSize.set(...(size.length ? size : [size, size])); Object.assign(l.shadow.camera, { left: -w, right: w, top: h, bottom: -h, near: 5, far: 65 }); l.shadow.bias = bias; l.shadow.normalBias = nb; l.shadow.radius = r; group.add(l, l.target); return l; };
    this.far = mk(color, k, LITE ? [2048, 1195] : SLIM ? [3072, 1792] : [6144, 3584], [33, 15], -0.0003, 0.02, 2.2); { const z = dir.clone().normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), c = new THREE.Vector3().addVectors(lo, hi).multiplyScalar(0.5), h = hi.clone().sub(c), ext = (a) => Math.abs(a.x) * h.x + Math.abs(a.y) * h.y + Math.abs(a.z) * h.z + 0.4, w = ext(x), t = ext(y), d = ext(z), s = this.far.shadow.camera; this.far.target.position.copy(c); this.far.position.copy(c).addScaledVector(z, d + 4); Object.assign(s, { left: -w, right: w, top: t, bottom: -t, near: 2, far: d * 2 + 8 }); s.updateProjectionMatrix(); } this.near = mk(0x000000, 0, LITE ? 512 : 1024, [6.5, 6.5], -0.0004, 0.012, 1.9); this.far.shadow.autoUpdate = false; this.stat = []; this.dirty = true;
  }
  // kaun thehra hua hai, kaun hilta hai
  sort(group, movers) { const skip = new Set(); for (const r of movers) r.traverse((o) => skip.add(o)); this.movers = movers.map((root) => ({ root, meshes: [], loose: true, still: 0 })); for (const m of this.movers) m.root.traverse((o) => o.castShadow && m.meshes.push(o)); group.traverse((o) => { if (o.isMesh && o.castShadow && !skip.has(o)) { o.userData.cast = true; this.stat.push(o); } }); }
  // kahan sach mein dhoop pahunchti hai: baaki jagah cheez hile to chhaya dobara banane ki zaroorat hi nahi
  shade(boxes, drops) {
    this.box = boxes.filter((q) => !q[7]?.noSun); this.d = this.dir.clone().normalize(); const m4 = new THREE.Matrix4(), p = new THREE.Vector3();
    for (const m of drops) { if (!m.userData.cast) continue; let on = false; m.geometry.computeBoundingBox(); const h = m.geometry.boundingBox.max.y; for (let i = 0; i < m.count && !on; i++) { m.getMatrixAt(i, m4); on = [0.1, 1].some((k) => { p.set(0, h * k, 0).applyMatrix4(m4); return this.lit(p.x, p.y, p.z, 0.15); }); } m.userData.sun = on; }
  }
  lit(x, y, z, r = 0) { const { d } = this, o = [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]]; return (r ? o : [o[0]]).some(([a, b]) => { const e = [x + a, y, z + b], v = [d.x, d.y, d.z]; return !this.box.some((q) => { let t0 = 0.02, t1 = 1e6, inside = true; for (let i = 0; i < 3; i++) { const lo = q[i] - q[i + 3], hi = q[i] + q[i + 3]; if (e[i] < lo || e[i] > hi) inside = false; const k = 1 / (v[i] || 1e-9), u = (lo - e[i]) * k, w = (hi - e[i]) * k; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } return !inside && t1 > t0; }); }); }
  // khadi trolley ki chhaya bhi pakki; hilte hi woh "near" mein aa jaati hai
  settle(i, b, dt) { const m = this.movers[i]; m.still = b.speed < 0.02 ? m.still + dt : 0; const loose = i === 0 || m.still < 0.6; if (loose === m.loose) return; m.loose = loose; const sun = this.lit(b.x, 1, b.z, 0.45) || this.lit(b.x, 0.1, b.z, 0.45); if (loose || !sun) for (const o of m.meshes) o.castShadow = loose; if (sun) this.dirty = true; }
  // room mein aaya ya gaya khiladi (carts wali hi ginti)
  join(root) { const m = { root, meshes: [], loose: true, still: 0 }; root.traverse((o) => o.castShadow && m.meshes.push(o)); this.movers.push(m); }
  part(i) { this.movers.splice(i, 1); this.dirty = true; }
  // i wali cheez ka naya roop (doosri gaadi)
  recast(i, root) { this.join(root); this.movers[i] = this.movers.pop(); this.dirty = true; }
  swap(i, j) { const m = this.movers; [m[i], m[j]] = [m[j], m[i]]; this.dirty = true; }
  // pakki chhaya sirf maangne par (go), aur sirf usi waqt sab kuch dikhta hai; main tasveer par iska asar nahi
  attach(renderer, cull, lod) {
    const sm = renderer.shadowMap, run = sm.render; sm.render = (lights, scene, cam) => {
      if (!this.go || !sm.autoUpdate) return run.call(sm, lights, scene, cam); this.go = false; this.at = performance.now(); const keep = []; scene.traverse((o) => { if (o.isMesh && o.castShadow) { keep.push(o); o.castShadow = false; } });
      cull.all(); const was = this.out?.visible; if (this.out) this.out.visible = true; lod.mid(); const seen = []; for (const m of this.stat) m.castShadow = !m.userData.loose; for (const m of this.movers) if (!m.loose) { seen.push([m.root, m.root.visible]); m.root.visible = true; for (const o of m.meshes) { seen.push([o, o.visible]); o.visible = o.castShadow = true; } }
      this.far.shadow.needsUpdate = true; this.near.shadow.autoUpdate = false; run.call(sm, lights, scene, cam); this.near.shadow.autoUpdate = true;
      cull.back(); if (this.out) this.out.visible = was; lod.back(); for (const [o, v] of seen) o.visible = v; for (const m of this.stat) m.castShadow = !!m.userData.loose; for (const o of keep) if (o.userData.loose) o.castShadow = true; for (const m of this.movers) for (const o of m.meshes) o.castShadow = m.loose; run.call(sm, lights, scene, cam);
    };
  }
  // ek saath kai cheezein hilein to bhi 0.15 second mein ek hi baar
  ask(now) { if (this.dirty && now - (this.at ?? -1e9) > 150) { this.dirty = false; this.go = true; } }
  follow(x, z) { const g = 0.05; this.near.target.position.set(Math.round(x / g) * g, 0, Math.round(z / g) * g); this.near.position.copy(this.near.target.position).add(this.dir); }
}
