// Driver: ruki hui gaadi se utarti hai, WASD se chalti hai, F se wapas baithti hai. Gaadi khilaune jitni hai, isliye woh bhi 25 cm ki.
// Model (Microsoft Rocketbox, MIT) khel shuru hone ke baad peeche se aata hai, landing ko nahi rokta.
import * as THREE from 'three';
import { glb } from './assets.js';  import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Body, walls } from './physics.js'; import { fence } from './plan.js'; import { cv } from './kit.js';
const S = 0.142, STEP = 1.21 * S, WALK = 0.46, RUN = 0.92, LEASH = 6, IN = 0.62; // STEP: animation ki asli chaal is naap par
let kit = null, shadeM = null; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const fetchDriver = () => (kit ||= glb('driver').then((g) => { g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.userData.loose = true; o.frustumCulled = false; const m = o.material; m.metalness = 0; m.roughness = /body/.test(m.name) ? 0.55 : 0.66; m.envMapIntensity = 0.8; if (m.map) m.map.anisotropy = 4; }); return g; }).catch((e) => { kit = null; throw e; }));
const shade = () => { if (shadeM) return shadeM; const [c, g] = cv(64), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.75)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (shadeM = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); };
// ek insaan ka shareer: khud ka ho ya room ke dost ka
export class Person {
  constructor(g) {
    this.root = new THREE.Group(); const m = clone(g.scene); m.scale.setScalar(S); this.root.add(m); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.13).rotateX(-Math.PI / 2), shade()); s.position.y = 0.007; s.renderOrder = 3; s.layers.set(1); this.root.add(s);
    this.mix = new THREE.AnimationMixer(m); this.act = {}; for (const c of g.animations) { const a = (this.act[c.name] = this.mix.clipAction(c)); a.play().setEffectiveWeight(c.name === 'idle' ? 1 : 0); } this.act.idle.setLoop(THREE.LoopPingPong); this.act.wave.setLoop(THREE.LoopOnce); this.act.wave.clampWhenFinished = true; this.w = 0; this.hi = 0; this.grow = 0; this.root.visible = false;
  }
  wave() { if (this.hi > 0) return; this.hi = this.act.wave.getClip().duration - 0.3; this.act.wave.reset().setEffectiveWeight(0).play(); }
  // v: chaal (m/s, peeche ho to kam), on: bahar hai ya nahi
  update(dt, x, z, h, v, on) {
    this.grow += ((on ? 1 : 0) - this.grow) * (1 - Math.exp(-13 * dt)); this.root.visible = this.grow > 0.03; if (!this.root.visible) return; const k = 1 - Math.exp(-9 * dt), go = Math.min(1, Math.abs(v) / 0.2); if (go > 0.3) this.hi = 0; this.hi = Math.max(0, this.hi - dt); this.w += (go - this.w) * k; this.hw = (this.hw || 0) + ((this.hi > 0 ? 1 : 0) - (this.hw || 0)) * (1 - Math.exp(-6 * dt));
    const A = this.act; A.walk.setEffectiveWeight(this.w); A.wave.setEffectiveWeight(this.hw * (1 - this.w)); A.idle.setEffectiveWeight((1 - this.w) * (1 - this.hw)); A.walk.timeScale = v / STEP; this.mix.update(dt); this.root.position.set(x, 0, z); this.root.rotation.y = h; this.root.scale.setScalar(this.grow);
  }
}
export class Foot {
  // api: car() gaadi ka shareer, cars() aas paas ki sab gaadiyan, cols, scene, ready(root) shader pehle se banao, say(text), sound(k)
  constructor(api) { this.api = api; this.on = false; this.b = new Body(); this.b.len = 0; this.b.rad = 0.05; this.p = null; this.idle = 0; }
  load() { return (this.wait ||= fetchDriver().then(async (g) => { const p = new Person(g); await this.api.ready(p.root); this.p = p; }).catch(() => { this.wait = null; })); }
  // gaadi ke is taraf ka darwaza khula hai?
  side(c) { const s = Math.sin(c.h), q = Math.cos(c.h); for (const k of [1, -1]) { const x = c.x + q * 0.24 * k + s * 0.03, z = c.z - s * 0.24 * k + q * 0.03; this.b.set(x, z, c.h + k * 0.3); walls(this.b, this.api.cols()); fence(this.b, 0.06); if (Math.hypot(this.b.x - x, this.b.z - z) < 0.05) return true; } return false; }
  async out() { if (this.on) return; if (!this.p) { this.api.say('Your driver is getting ready'); await this.load(); if (!this.p) return this.api.say('The driver could not load. Check your internet'); return; } if (!this.side(this.api.car())) return this.api.say('No room to open the door here'); this.b.save(); this.on = true; this.idle = 0; this.v = 0; this.p.grow = 0; this.api.sound(); this.api.say(matchMedia('(pointer:coarse)').matches ? 'Arrows to walk, Drift to run, Horn to wave' : 'W to walk, Shift to run, E to wave, F to get back in', 4500); }
  home() { if (!this.on) return; this.on = false; this.api.sound(); }
  far() { const c = this.api.car(); return Math.hypot(this.b.x - c.x, this.b.z - c.z); }
  toggle() { if (!this.on) return this.out(); if (this.far() > IN) return this.api.say('Walk back to your car to get in'); this.home(); }
  update(dt, inp) {
    const { b, p } = this; if (!p) return; if (this.on) {
      const c = this.api.car(), f = Math.sin(b.h), g = Math.cos(b.h), want = inp.throttle ? (inp.slide ? RUN : WALK) : inp.brake ? -WALK * 0.7 : 0; b.save(); this.v += (want - this.v) * (1 - Math.exp(-10 * dt)); b.h += inp.steer * 2.7 * dt; const x0 = b.x, z0 = b.z; b.x += f * this.v * dt; b.z += g * this.v * dt;
      for (const c of this.api.cars()) { if (Math.abs(b.x - c.x) > 1 || Math.abs(b.z - c.z) > 1) continue; const s = Math.sin(c.h), q = Math.cos(c.h), dx = b.x - c.x, dz = b.z - c.z, u = dx * q - dz * s, w = dx * s + dz * q, ox = (c.car ? 0.128 : 0.29) + b.rad - Math.abs(u), oz = (c.car ? 0.31 : 0.58) + b.rad - Math.abs(w); if (ox > 0 && oz > 0) { if (ox < oz) { const k = Math.sign(u) * ox; b.x += q * k; b.z -= s * k; } else { const k = Math.sign(w) * oz; b.x += s * k; b.z += q * k; } } } // kisi gaadi ya trolley ke aar-paar nahi
      walls(b, this.api.cols()); fence(b, 0.06); { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz); if (d > LEASH + 1.5) this.home(); else if (d > LEASH) { b.x = c.x + (dx / d) * LEASH; b.z = c.z + (dz / d) * LEASH; if (!this.told) { this.told = true; this.api.say('She stays close to the car'); } } } b.r = 0; b.vx = (b.x - x0) / Math.max(dt, 1e-3); b.vz = (b.z - z0) / Math.max(dt, 1e-3);
      this.idle = Math.abs(want) || inp.steer ? 0 : this.idle + dt; if (this.idle > 5) { this.idle = -9; p.wave(); }
    } p.update(dt, b.x, b.z, b.h, this.on ? this.v : 0, this.on);
  }
}
