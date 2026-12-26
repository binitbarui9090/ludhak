// Saamaan ki asli physics (Rapier). Shelf par rakhi cheez sirf ek tasveer hai; takkar lagte hi woh asli rigid body
// ban jaati hai: board par sarakti hai, girti hai, aur jo trolley ke upar aaye woh tokri mein tik jaati hai.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-simd-compat';
export const physicsReady = () => RAPIER.init();
const Q = THREE.Quaternion, V3 = THREE.Vector3, m0 = new THREE.Matrix4(), v0 = new V3(), v1 = new V3(), q0 = new Q(), q1 = new Q(), e0 = new THREE.Euler(), UP = new V3(0, 1, 0), rnd = Math.random;
const KIND = { box: 'box', tin: 'tin', ball: 'fruit' }, HOME = 0, SLIDE = 1, FREE = 2, GONE = 3, MAX = 340, LABEL = { carton: 'Cardboard box', plastic: 'Wet floor sign', rubber: 'Traffic cone', drum: 'Drum', pot: 'Pot plant' };
export const boxShape = (w, h, d, m = 0.4) => ({ h, m, kind: 'box', r: Math.hypot(w, d) / 2, make: () => RAPIER.ColliderDesc.cuboid(w / 2 - 0.002, h / 2 - 0.001, d / 2 - 0.002) });
export const rollShape = (r, h, m = 0.4) => ({ h, m, kind: 'tin', r, make: () => RAPIER.ColliderDesc.cylinder(h / 2 - 0.001, r - 0.001) });
export const ballShape = (r, h = r * 2, m = 0.2) => ({ h, m, kind: 'ball', r, ball: true, make: () => RAPIER.ColliderDesc.ball(r) });

// neeche ka dhaancha tokri tak thos hai, warna dabba beech ki jagah mein phans kar saath chalta hai. tokri ka naap (trolley ke hisaab se): jaali se thoda andar, deewarein baahar ki taraf moti taaki kuch aar-paar na jaye
const T = 0.03, FLOOR = 0.525, CART = [
  { h: [0.25, 0.235, 0.43], p: [0, 0.265, 0] }, { h: [0.25, 0.02, 0.4], p: [0, FLOOR - 0.02, 0.14] },
  { h: [T, 0.15, 0.41], p: [0.226 + T, 0.665, 0.13], z: -0.09 }, { h: [T, 0.15, 0.41], p: [-0.226 - T, 0.665, 0.13], z: 0.09 },
  { h: [0.25, 0.14, T], p: [0, 0.655, 0.51 + T], x: 0.06 }, { h: [0.25, 0.21, T], p: [0, 0.72, -0.235 - T], x: -0.3 },
];
const CARBOX = [{ h: [0.122, 0.05, 0.296], p: [0, 0.058, 0] }, { h: [0.094, 0.035, 0.143], p: [0, 0.137, -0.034] }]; // gaadi mein tokri nahi, saamaan upar se phisal jaata hai
const inside = (p, r) => Math.abs(p.x) < 0.25 && p.z > -0.31 && p.z < 0.54 && p.y > 0.5 && p.y < 1.08 + r;
const HEAVY = 26; // trolley ka vazan (kg), takkar mein speed itni hi girti hai

const r2 = (v) => Math.round(v * 1000) / 1000, fine = (a, n, m) => a.length >= n && a.every((v) => Number.isFinite(v) && Math.abs(v) <= m);

export class Tumble {
  constructor(cols, drops, solids = []) {
    this.all = []; this.live = []; this.dirty = new Set(); this.groups = []; this.count = 0; this.held = 0; this.now = 0; this.last = null; this.carts = null; this.meshes = new Set(); this.clacks = []; this.news = null; // room mein: baaki khiladiyon ko batane wali baatein
    const w = (this.w = new RAPIER.World({ x: 0, y: -9.81, z: 0 })); w.timestep = 1 / 120; const fix = (x, y, z, hx, hy, hz) => w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.55).setRestitution(0.1));
    fix(14, -0.5, 15, 90, 0.5, 90); for (const s of solids) fix(...s);
    for (const c of cols) { if (c.open) continue; const t = c.top ?? 2.2; if (c.r) w.createCollider(RAPIER.ColliderDesc.cylinder(t / 2, c.r).setTranslation(c.x, t / 2, c.z)); else fix(c.x, t / 2, c.z, c.hx, t / 2, c.hz); }
    for (const d of drops) {
      for (const m of d.meshes) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.meshes.add(m); } let grp = null; if (d.group) { grp = { ...d.group, items: [], armed: false }; this.groups.push(grp); } let below = null; const set = [];
      d.list.forEach((o, j) => { const i = j + (d.from || 0); // kai alag cheezein ek hi mesh mein ho sakti hain
        const s = o.s ?? 1, sh = d.shape(s), q = new Q().setFromEuler(e0.set(o.rx || 0, o.ry || 0, o.rz || 0)), c = new V3(0, sh.h / 2, 0), p = c.clone().applyQuaternion(q).add(v0.set(o.x, o.y, o.z)), it = { id: this.all.length, name: d.name || LABEL[d.snd] || 'Item', fly: null, own: 0, echo: 0, claim: 0, hold: null, off: null, rested: false, sentHold: false, sp: new V3(1e6, 0, 0), ms: d.meshes, i, sh, snd: d.snd || sh.snd || KIND[sh.kind], s, c, hp: p, hq: q, p: p.clone(), q: q.clone(), st: HOME, b: null, cart: -1, t: 0, edge: d.edge || 0, ease: d.ease || 1, nx: o.nx, nz: o.nz, pop: !!d.pop, pile: d.pile ? set : null, grp, above: null, told: false, pv: new V3(), out: new V3() };
        if (o.u && below) below.above = it; below = it; set.push(it); this.all.push(it); grp?.items.push(it);
      });
    }
  }
  // har trolley ek chalti hui thos cheez hai: neeche ka dhaancha aur khuli tokri
  bind(carts) {
    this.carts = carts; for (const c of carts) this.rig(c); this.place();
  }
  rig(c) {
    { if (c.k) this.w.removeRigidBody(c.k); c.k = this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(c.b.x, 0, c.b.z)); for (const s of c.v.car ? CARBOX : CART) { const d = RAPIER.ColliderDesc.cuboid(...s.h).setTranslation(...s.p).setFriction(0.5).setRestitution(0.05); if (s.x || s.z) d.setRotation(q0.setFromEuler(e0.set(s.x || 0, 0, s.z || 0))); this.w.createCollider(d, c.k); } }
  }
  // dost gaya: uski tokri ka saamaan wahin gir jaata hai
  unrig(c, i) { if (c.k) this.w.removeRigidBody(c.k); c.k = null; for (const it of this.live) { if (it.hold?.c === c) { it.hold = null; this.embody(it); } if (it.cart >= i) it.cart = -1; } }
  place() { for (const c of this.carts) { c.k.setTranslation({ x: c.b.x, y: 0, z: c.b.z }, true); c.k.setRotation(q0.setFromAxisAngle(UP, c.b.h), true); } }
  body(it, sleep) { this.embody(it, sleep); this.live.push(it); this.loosen(it); }
  embody(it, sleep) {
    const d = RAPIER.RigidBodyDesc.dynamic().setTranslation(it.p.x, it.p.y, it.p.z).setRotation(it.q).setLinearDamping(0.12).setAngularDamping(it.sh.ball ? 1.4 : 1.1).setSleeping(!!sleep); it.b = this.w.createRigidBody(d); this.w.createCollider(it.sh.make().setMass(it.sh.m).setFriction(it.sh.ball ? 0.6 : 0.45).setRestitution(it.sh.ball ? 0.32 : 0.12), it.b);
    it.pv.set(0, 0, 0); it.t = 0; it.cart = -1; it.told = it.slow = false;
  }
  loosen(it) { for (const m of it.ms) { if (m.userData.loose) continue; m.frustumCulled = false; m.castShadow = m.userData.loose = true; if (m.userData.cast && m.userData.sun !== false) this.stir = true; }
  }
  // ek jagah chot lagi: aas paas ka saamaan jitni zor ki chot utna girta hai
  // cheezein apni asli jagah ke 1 meter ke khaanon mein: takkar par poori dukaan nahi, sirf paas ki cheezein dekho
  around(x, z, r) {
    if (!this.cells) { this.cells = new Map(); for (const it of this.all) { const k = Math.floor(it.hp.x) * 1000 + Math.floor(it.hp.z), l = this.cells.get(k); if (l) l.push(it); else this.cells.set(k, [it]); } }
    const out = []; for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) { const l = this.cells.get(i * 1000 + j); if (l) for (const it of l) out.push(it); } return out;
  }
  hit(x, z, nx, nz, s, by) {
    if (s < 1.1) return; const R = 0.5 + s * 0.1, old = this.last, fresh = !old || this.now - old.t > 0.35 || Math.hypot(old.x - x, old.z - z) > 1.6; if (fresh) this.last = { t: this.now, x, z }; const wear = fresh ? 1 : 0.22; // ragadte hue baar baar nahi girta
    for (const it of this.around(x, z, R + 0.5)) {
      if (it.st !== HOME || it.grp) continue; const dx = it.hp.x - x, dz = it.hp.z - z; if (Math.abs(dx) > R + 0.5 || Math.abs(dz) > R + 0.5) continue; const d = Math.hypot(dx, dz) - (it.pop ? 0.25 : 0.1); if (d > R) continue;
      const face = it.nx === undefined ? 1 : it.nx * nx + it.nz * nz; if (face < 0.3 && (s < 4.5 || rnd() > 0.15)) continue;
      const p = 0.62 * it.ease * wear * Math.min(0.92, 0.14 + (s - 1) / 7.5) * Math.min(1, 1.5 * (1 - d / R)) * (0.55 + 0.32 * it.hp.y), k = rnd();
      if (k < p) this.free(it, nx, nz, s, by); else if (k < p + 0.3 * wear && it.above?.st !== HOME) { it.p.copy(it.hp); it.q.copy(it.hq).multiply(q0.setFromEuler(e0.set((rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.08))); this.dirty.add(it); }
    }
  }
  free(it, nx, nz, s, by) {
    if (it.st !== HOME) return; this.count++; it.told = true; it.p.copy(it.hp); it.q.copy(it.hq); const f = 0.7 + rnd() * 0.9 + s * 0.1, top = it.above; this.body(it); it.told = true;
    // dhakka: takkar ki disha mein. Jo trolley ke bilkul paas aur tokri se oonchi hai, uska raasta tokri ki taraf jhukta hai.
    let vx, vy, vz; if (it.pop) { it.st = FREE; vx = nx * f * 0.75 + (rnd() - 0.5) * 1.5; vy = 0.9 + rnd() * (0.7 + s * 0.13); vz = nz * f * 0.75 + (rnd() - 0.5) * 1.5; } else { it.st = SLIDE; vx = it.nx * f + it.nz * (rnd() - 0.5) * 0.5; vy = 0; vz = it.nz * f - it.nx * (rnd() - 0.5) * 0.5; }
    if (by && !by.car && it.p.y > 0.82 && rnd() < 0.7) { const c = Math.sin(by.h), k = Math.cos(by.h), bx = by.x + c * 0.14, bz = by.z + k * 0.14, up = vy, t = (up + Math.sqrt(up * up + 19.6 * Math.max(0.03, it.p.y - 0.62))) / 9.81 + (it.pop ? 0 : 0.1), go = Math.min(1, 2.6 / (by.speed || 1)) * 0.8 * t, ax = (bx + by.vx * go - it.p.x) / t, az = (bz + by.vz * go - it.p.z) / t, l = Math.hypot(ax, az); /* jahan trolley hogi, wahan ka nishaana */ if (l < 3.6 && Math.hypot(bx - it.p.x, bz - it.p.z) < 1.15 && (it.nx === undefined || ax * it.nx + az * it.nz > 0.3)) { const w = 0.25 + rnd() * 0.6; vx += (ax - vx) * w; vz += (az - vz) * w; } }
    it.out.set(vx, 0, vz); it.b.setLinvel({ x: vx, y: vy, z: vz }, true); it.pv.set(vx, vy, vz); if (it.pop) it.b.setAngvel({ x: (rnd() - 0.5) * 9, y: (rnd() - 0.5) * 9, z: (rnd() - 0.5) * 9 }, true);
    if (it.pop && it.pile) for (const o of it.pile) if (o.st === HOME && o.hp.y > it.hp.y + 0.03 && Math.hypot(o.hp.x - it.hp.x, o.hp.z - it.hp.z) < 0.2) this.free(o, nx, nz, s * 0.7, by);
    if (this.news) { it.own = 1; it.rested = false; this.news.push(this.pack(it, 0)); }
    if (top) this.free(top, nx, nz, s, by);
  }
  arm(g, own) { g.armed = true; for (const it of g.items) { it.p.copy(it.hp); it.q.copy(it.hq); it.st = FREE; this.body(it, true); it.own = own; it.rested = true; it.sp.copy(it.p); } }

  // ---------- multiplayer: jisne cheez giraayi ya chhui, uski baat sab maante hain ----------
  // 0: hawa mein (jagah + raftaar), 1: ruk gayi, 2: bhejne wale ki tokri mein (trolley ke hisaab se), 3: wapas shelf par
  pack(it, kind) {
    if (kind === 3) return [it.id, 3]; let p = it.p, q = it.q; if (kind === 2) { const b = this.carts[0].b; q1.setFromAxisAngle(UP, -b.h); p = v0.set(p.x - b.x, p.y, p.z - b.z).applyQuaternion(q1); q = q0.copy(q1).multiply(it.q); }
    const o = [it.id, kind, it.st, p.x, p.y, p.z, q.x, q.y, q.z, q.w].map(r2); if (kind === 0) { const v = it.b.linvel(), w = it.b.angvel(); o.push(...[v.x, v.y, v.z, w.x, w.y, w.z].map(r2)); } if (kind === 1) it.sp.copy(it.p); return o;
  }
  // naye khiladi ke liye: abhi dukaan mein kya kahan pada hai
  snapshot() { const o = []; for (const it of this.all) if (it.st === GONE) o.push([it.id, 3]); for (const it of this.live) { if (it.hold || it.fly) continue; if (it.cart === 0) o.push(this.pack(it, 2)); else if (it.p.distanceToSquared(it.hp) > 1e-4) o.push(this.pack(it, it.b.isSleeping() ? 1 : 0)); } return o; }
  // ludhakti cheezein har browser mein thodi alag chalti hain: baari baari se sahi jagah batate raho
  sync(news) { const n = this.live.length; let left = this.carts.filter((c) => c.id).length > 2 ? 12 : 26; for (let i = 0; i < n && left; i++) { const it = this.live[(this.turn = ((this.turn || 0) + 1) % n)]; if (it.own === 1 && it.b && it.cart !== 0 && !it.b.isSleeping()) { news.push(this.pack(it, 0)); left--; } }
    left = 6; for (let i = 0; i < n && left; i++) { const it = this.live[(this.turn2 = ((this.turn2 || 0) + 1) % n)]; if (it.own === 1 && it.rested && it.cart !== 0 && it.b?.isSleeping()) { news.push(this.pack(it, 1)); left--; } } }
  mine() { return this.live.filter((it) => !it.hold && it.cart === 0).map((it) => this.pack(it, 2)); }
  apply(c, list) {
    for (const e of list) {
      if (!Array.isArray(e)) continue; const it = this.all[e[0]], kind = e[1]; if (!it) continue; if (kind === 3) { if (it.grp ? it.st !== GONE && it.cart !== 0 : it.st !== HOME && it.st !== GONE && it.cart !== 0) { if (it.grp && !it.grp.armed) this.arm(it.grp, c?.id || 0); const i = this.live.indexOf(it); if (i >= 0) this.live.splice(i, 1); this.shelve(it); } continue; }
      if (!(kind >= 0 && kind <= 2) || !fine(e, kind ? 10 : 16, 1e5) || Math.abs(e[3]) > 90 || e[4] < -5 || e[4] > 12 || Math.abs(e[5]) > 90 || (it.sentHold && kind !== 2) || (it.own === 1 && performance.now() - it.claim < 400) || (kind === 2 && !c)) continue; if (it.grp && !it.grp.armed) this.arm(it.grp, c?.id || 0);
      if (it.st === HOME || it.st === GONE) { it.p.copy(it.hp); it.q.copy(it.hq); this.body(it); } it.fly = null; it.told = true; it.own = c?.id || 0; it.sentHold = false; it.st = e[2] === SLIDE && kind === 0 ? SLIDE : FREE; const p = v0.set(e[3], e[4], e[5]), q = q0.set(e[6], e[7], e[8], e[9]).normalize();
      if (kind === 2) { if (it.b) { this.w.removeRigidBody(it.b); it.b = null; } it.off = null; it.hold = { c, p: p.clone(), q: q.clone() }; continue; }
      if (it.hold) { it.hold = null; it.cart = -1; } if (!it.b) this.embody(it); it.told = true; if (kind === 1 && it.b.isSleeping() && it.p.distanceToSquared(p) < 1e-4) continue; { const o = it.p.clone().sub(p); if (it.off) o.add(it.off); it.off = o.lengthSq() < 2 ? o : null; } it.p.copy(p); it.q.copy(q); it.b.setTranslation(p, true); it.b.setRotation(q, true);
      const m = kind ? null : e.slice(10); it.b.setLinvel(m ? { x: m[0], y: m[1], z: m[2] } : { x: 0, y: 0, z: 0 }, true); it.b.setAngvel(m ? { x: m[3], y: m[4], z: m[5] } : { x: 0, y: 0, z: 0 }, true); if (m) { it.out.set(m[0], 0, m[2]); it.pv.set(m[0], m[1], m[2]); } else { it.pv.set(0, 0, 0); it.b.sleep(); it.sp.copy(p); } this.dirty.add(it);
    }
  }
  step(dt, carts) {
    if (!this.carts) this.bind(carts); this.now += dt; this.clacks.length = 0; let bump = 0; const C = this.carts;
    // dher ke paas pahunchte hi har dibba asli body ban jaata hai, phir takkar khud dekh leti hai
    for (const g of this.groups) if (!g.armed) for (const { b, id } of C) { if (b.speed < 0.2) continue; if (b.ends().some(([x, z]) => Math.hypot(x - g.x, z - g.z) < g.r + 0.5 + b.speed * 0.03)) { this.arm(g, id || 1); break; } }
    for (const c of C) { c.k.setNextKinematicTranslation({ x: c.b.x, y: 0, z: c.b.z }); c.k.setNextKinematicRotation(q0.setFromAxisAngle(UP, c.b.h)); c.gain = 0; }
    this.w.step(); let held = 0, landed = null; const news = this.news; if (news && (this.syncT = (this.syncT || 0) + dt) > 0.1) { this.syncT = 0; this.sync(news); }
    for (const it of this.live) {
      if (it.off) { it.off.multiplyScalar(Math.exp(-9 * dt)); if (it.off.lengthSq() < 1e-6) it.off = null; this.dirty.add(it); }
      if (it.fly) { const f = it.fly, u = Math.min(1, (f.t += dt / 0.34)); it.p.lerpVectors(f.a, f.b, u); it.p.y += Math.sin(u * Math.PI) * 0.35; this.dirty.add(it); if (u === 1) (landed ||= new Set()).add(it); continue; }
      if (it.hold) { const { c, p, q } = it.hold; q1.setFromAxisAngle(UP, c.b.h); it.p.copy(p).applyQuaternion(q1); it.p.x += c.b.x; it.p.z += c.b.z; it.q.copy(q1).multiply(q); it.cart = C.indexOf(c); continue; }
      const b = it.b; let near = -1; const p = b.translation();
      for (let k = 0; k < C.length; k++) { const dx = p.x - C[k].b.x, dz = p.z - C[k].b.z; if (dx * dx + dz * dz < 1.1) { near = k; const s = Math.sin(C[k].b.h), c = Math.cos(C[k].b.h); v1.set(dx * c - dz * s, p.y, dx * s + dz * c); if (!C[k].v.car && inside(v1, it.sh.r)) break; } }
      const was = it.cart; it.cart = near >= 0 && !C[near].v.car && inside(v1, it.sh.r) ? near : -1; if (it.cart !== was) it.t = 0; else it.t += dt; if (!it.slow && it.t > 1.6) { it.slow = true; b.setLinearDamping(0.55); b.setAngularDamping(2.2); } /* farsh par ludhakna dheere dheere ruke */ if (it.cart === 0 && it.t > 0.25) held++;
      if (near >= 0 && C[near].b.speed > 0.05 && b.isSleeping()) b.wakeUp();
      // zor ki takkar mein cheez kabhi dhaanche ke andar ghus jaati hai: use bagal se bahar karo, dikhe jaise khisak kar nikli
      if (near >= 0 && it.cart < 0 && !C[near].v.car && Math.abs(v1.x) < 0.24 && Math.abs(v1.z) < 0.42 && v1.y < 0.5) { if ((it.in = (it.in || 0) + dt) > 0.12) { const q = C[near].b, go = Math.sign(v1.x || 1) * (0.27 + it.sh.r) - v1.x, X = p.x + Math.cos(q.h) * go, Z = p.z - Math.sin(q.h) * go; it.in = 0; it.off = new V3(p.x - X, 0, p.z - Z); b.setTranslation({ x: X, y: p.y, z: Z }, true); b.setLinvel({ x: q.vx * 0.5, y: 0, z: q.vz * 0.5 }, true); p.x = X; p.z = Z; } } else it.in = 0;
      if (news) {
        if (near === 0 && it.own !== 1 && C[0].b.speed > 0.3) { it.own = 1; it.claim = performance.now(); news.push(this.pack(it, 0)); } // maine chhua: ab yeh meri zimmedaari
        if (it.own === 1) { if (it.cart === 0) { if (!it.sentHold && it.t > 0.6) { it.sentHold = true; news.push(this.pack(it, 2)); } } else if (it.sentHold) { it.sentHold = false; it.rested = false; news.push(this.pack(it, 0)); } }
        if (!b.isSleeping()) it.rested = false; else if (!it.rested && it.cart !== 0) { it.rested = true; if (it.own === 1 && it.p.distanceToSquared(it.sp) > 1e-4) { news.push(this.pack(it, 1)); it.echo = 1.2; } }
        if (it.echo > 0 && (it.echo -= dt) <= 0 && it.own === 1 && it.rested && it.cart !== 0) news.push(this.pack(it, 1)); // ek baar aur: padosi ne hila diya ho to
      }
      if (b.isSleeping()) { if (it.st === SLIDE) it.st = FREE; continue; }
      const v = b.linvel();
      if (it.st === SLIDE) { const go = (p.x - it.hp.x) * it.nx + (p.z - it.hp.z) * it.nz; if (go > it.edge || it.t > 0.7 || p.y < it.hp.y - 0.05) it.st = FREE; else b.setLinvel({ x: it.out.x, y: Math.min(0, v.y), z: it.out.z }, true); }
      if (it.cart >= 0) { // tokri ke andar: trolley ke saath chalo, par khisakne do. Achanak rukne par bhi saamaan jaali ke aar-paar nahi jaata.
        const q = C[it.cart].b, cx = q.vx + q.r * (p.z - q.z), cz = q.vz - q.r * (p.x - q.x); let rx = v.x - cx, rz = v.z - cz; const l = Math.hypot(rx, rz), k = Math.exp(-3.5 * dt) * Math.min(1, 1.8 / (l || 1)); rx *= k; rz *= k; b.setLinvel({ x: cx + rx, y: Math.min(v.y, p.y > 0.8 ? 0.5 : 1.1), z: cz + rz }, true); const a = b.angvel(), al = Math.hypot(a.x, a.y, a.z); if (al > 7) { const s = 7 / al; b.setAngvel({ x: a.x * s, y: a.y * s, z: a.z * s }, true); }
      } else if (near >= 0) { const q = C[near].b, sp = q.speed; if (sp > 0.3) { const dv = ((v.x - it.pv.x) * q.vx + (v.z - it.pv.z) * q.vz) / sp; if (dv > 0.15) C[near].gain += Math.min(dv, sp) * it.sh.m; } }
      if (it.st === FREE) { const j = Math.hypot(v.x - it.pv.x, v.y - it.pv.y, v.z - it.pv.z); if (j > 0.8 && this.now - (it.rang || -9) > 0.07 && this.clacks.length < 5) { it.rang = this.now; this.clacks.push({ v: j, kind: it.snd, r: it.sh.r, cart: it.cart === 0, x: it.p.x, z: it.p.z }); } }
      it.pv.set(v.x, v.y, v.z); it.p.set(p.x, p.y, p.z); const r = b.rotation(); it.q.set(r.x, r.y, r.z, r.w); this.dirty.add(it);
      if (!it.told && it.p.distanceToSquared(it.hp) > 0.0064) { it.told = true; if (!news || it.own === 1) this.count++; } if (p.y < -2) { b.setTranslation({ x: p.x, y: 0.3, z: p.z }, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); }
    }
    for (const c of C) if (c.gain > 0) { const m = Math.min(0.12, c.gain / HEAVY / (c.b.speed || 1)); bump = Math.max(bump, m * 30); c.b.vx *= 1 - m; c.b.vz *= 1 - m; }
    if (landed) { this.live = this.live.filter((it) => !landed.has(it)); for (const it of landed) this.shelve(it); }
    this.held = held; if (this.live.length > MAX) this.restock(C[0].b); return bump;
  }
  // bahut zyada bikhar jaye to door wali purani cheezein chupke se wapas shelf par
  restock(b) { let n = this.live.length - MAX + 20; this.live = this.live.filter((it) => { if (n > 0 && it.st === FREE && !it.grp && it.cart < 0 && it.b?.isSleeping() && Math.hypot(it.p.x - b.x, it.p.z - b.z) > 8) { n--; this.home(it); this.news?.push([it.id, 3]); return false; } return true; }); }
  // meri tokri ki sabse upar wali cheez till ki taraf udti hai
  take(x, y, z) { let it = null; for (const o of this.live) if (o.cart === 0 && o.b && !o.hold && o.t > 0.25 && (!it || o.p.y > it.p.y)) it = o; if (!it) return null; this.w.removeRigidBody(it.b); it.b = null; it.cart = -1; it.own = 0; it.off = null; it.rested = it.sentHold = false; it.fly = { t: 0, a: it.p.clone(), b: new V3(x, y, z) }; this.news?.push([it.id, 3]); return it; }
  // biki hui cheez: shelf wali wapas shelf par, dher wali gayab (dher gir chuka hai, wapas rakhi to hawa mein latkegi)
  shelve(it) { this.home(it); if (it.grp) { it.st = GONE; it.p.y = -4; } }
  home(it) { if (it.b) this.w.removeRigidBody(it.b); it.b = null; it.hold = it.off = it.fly = null; it.own = 0; it.rested = it.sentHold = false; it.st = HOME; it.cart = -1; it.p.copy(it.hp); it.q.copy(it.hq); this.dirty.add(it); }
  reset() { for (const it of this.all) if (it.st !== HOME || !it.q.equals(it.hq)) this.home(it); for (const g of this.groups) g.armed = false; for (const m of this.meshes) { if (m.userData.loose && m.userData.cast && m.userData.sun !== false) this.stir = true; m.frustumCulled = true; m.castShadow = m.userData.loose = false; } this.live = []; this.last = null; this.count = this.held = 0; if (this.news) this.news.length = 0; if (this.carts) this.place(); this.write(); }
  // tokri ka saamaan trolley ke dikhne wale hisse ke saath hilta hai (jhukna, jhatka), warna kaanpta dikhega
  write() {
    if (this.carts) for (const it of this.live) if (it.cart >= 0) this.dirty.add(it); if (!this.dirty.size) return; const M = new Set(), seen = new Set();
    for (const it of this.dirty) {
      v0.copy(it.c).applyQuaternion(it.q); v1.copy(it.p).sub(v0); if (it.off) v1.add(it.off); m0.compose(v1, it.q, v0.setScalar(it.s));
      if (it.cart >= 0) { const c = this.carts[it.cart]; if (!seen.has(c)) { seen.add(c); c.v.root.updateWorldMatrix(false, true); c.inv = (c.inv || new THREE.Matrix4()).compose(v0.set(c.b.x, 0, c.b.z), q1.setFromAxisAngle(UP, c.b.h), v1.setScalar(1)).invert().premultiply(c.v.body.matrixWorld); v0.copy(it.c).applyQuaternion(it.q); m0.compose(v1.copy(it.p).sub(v0), it.q, v0.setScalar(it.s)); } m0.premultiply(c.inv); }
      this.tape?.(it, m0);
      for (const m of it.ms) { m.setMatrixAt(it.i, m0); M.add(m); }
    }
    for (const m of M) m.instanceMatrix.needsUpdate = true; this.dirty.clear();
  }
}
