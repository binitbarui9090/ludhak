import '@fontsource/anek-latin/500.css'; import '@fontsource/anek-latin/700.css'; import './style.css';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'; import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'; import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'; import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'; import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { AOPass } from './ao.js'; import { Body, FEELS, setSens, walls, pair } from './physics.js'; import { Tumble, physicsReady } from './tumble.js'; import { shoot } from './products.js'; import { bakeLight, capture } from './gi.js'; import { Lod, lodReady } from './lod.js'; import { Fx } from './fx.js'; import { Trolley, steel } from './trolley.js'; import { shop } from './shop.js'; import { Sound } from './sound.js'; import { loadAll } from './assets.js'; import { rand } from './kit.js'; import { SOUND, SENS, COLOURS } from './config.js';
const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return localStorage.getItem('ludhak.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ludhak.' + k, v); } catch { /* private window */ } } };

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('canvas'), powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.AgXToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(44, 1, 0.08, 160), comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) })); cam.layers.enable(1);
const ao = new AOPass(cam), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.7, 1);
const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, con: { value: 1 }, sat: { value: 1 }, vig: { value: 0.3 }, tint: { value: new THREE.Vector3(1, 1, 1) }, t: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float con,sat,vig,t;uniform vec3 tint;varying vec2 v;void main(){vec3 c=texture2D(tDiffuse,v).rgb*tint;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),clamp((con-1.)*4.,0.,1.));c*=1.-vig*smoothstep(.35,.95,length(v-.5)*1.25);c+=(fract(sin(dot(v*(t+1.),vec2(12.99,78.23)))*43758.5)-.5)*.014;gl_FragColor=vec4(c,1.);}' });
comp.addPass(new RenderPass(scene, cam)); comp.addPass(ao); comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(grade);
let dpr = Math.min(devicePixelRatio || 1, 1.5); const resize = () => { if (!innerWidth || !innerHeight) return; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); comp.setPixelRatio(dpr); comp.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

// ---------- haalat ----------
const me = new Body(), snd = new Sound(store.get('mute', '0') !== '1'), keys = new Set(), touch = {}; let mode = 'load', L = null, feel = 'heavy', mine, parked = [], time = 0, acc = 0, prev = performance.now(), nHit = 0, slow = 0, blend = 0, name = '', colour = COLOURS[0][1];
const setMode = (m) => { mode = m; document.body.dataset.mode = m; };
function open() {
  L = shop(renderer); scene.add(L.group); L.mine = new Trolley(true); L.group.add(L.mine.root); L.bods = L.parked.map(() => ({ b: new Body(), v: new Trolley() })); L.bods.forEach((q) => L.group.add(q.v.root)); L.tum = new Tumble(L.cols, L.drops, L.solids); L.carts = [{ b: me, v: L.mine }, ...L.bods]; L.fx = new Fx(); L.group.add(L.fx.group); L.lod = new Lod(L.group); if (L.mirror) L.mirror.userData.lod = L.lod;
  scene.background = L.sky.tex; scene.backgroundRotation.y = L.sky.turn; scene.backgroundIntensity = L.sky.k;
  // roshni ka grid banao, phir asli jagah ki 360 tasveer se chamak
  { L.gi = bakeLight(renderer, L.light); L.group.add(L.gi); scene.environment = L.env; scene.environmentIntensity = 0.6; const hide = [L.mine.root, ...L.bods.map((q) => q.v.root)]; if (L.mirror) hide.push(L.mirror); L.env = capture(renderer, scene, L.eye, hide); }
  scene.environment = L.env; scene.environmentIntensity = L.envK; renderer.toneMappingExposure = L.exposure; const s = steel(); s.envMap = L.env; s.envMapIntensity = L.steelK; s.needsUpdate = true; mine = L.mine; parked = L.bods; mine.colour(colour); mine.setName(name);
  const g = grade.uniforms; g.con.value = L.grade.con; g.sat.value = L.grade.sat; g.vig.value = L.grade.vig; g.tint.value.set(...L.grade.tint); [bloom.strength, bloom.radius, bloom.threshold] = L.bloom; reset();
}
function reset() { me.set(...L.start); parked.forEach((q, i) => q.b.set(...L.parked[i])); cs.yaw = me.h; cs.d = 3; L.tum.reset(); L.fx.clear(); }
const inp = { throttle: 0, brake: 0, steer: 0, slide: false }, any = (...k) => k.some((q) => keys.has(q));
function read() { const on = mode === 'play'; inp.throttle = on && (any('KeyW', 'ArrowUp') || touch.go || touch.slide) ? 1 : 0; inp.brake = on && (any('KeyS', 'ArrowDown') || touch.back) ? 1 : 0; inp.steer = on ? (any('KeyA', 'ArrowLeft') || touch.left ? 1 : 0) - (any('KeyD', 'ArrowRight') || touch.right ? 1 : 0) : 0; inp.slide = on && (any('ShiftLeft', 'ShiftRight') || !!touch.slide); }
function step(dt) {
  me.step(dt, inp, FEELS[feel]); let h = walls(me, L.cols); if (h > 1.1) L.tum.hit(me.at.x, me.at.z, me.at.nx, me.at.nz, h, me); for (const q of parked) { q.b.step(dt, null); const w = walls(q.b, L.cols); if (w > 1.1) L.tum.hit(q.b.at.x, q.b.at.z, q.b.at.nx, q.b.at.nz, w, q.b); const p = pair(me, q.b); q.b.hit = Math.max(q.b.hit, p); h = Math.max(h, p); } for (let a = 0; a < parked.length; a++) for (let b = a + 1; b < parked.length; b++) pair(parked[a].b, parked[b].b);
  h = Math.max(h, L.tum.step(dt, L.carts)); if (SOUND && L.tum.clack) snd.clack(L.tum.clack);
  if (h > 0.7) { me.hit = h; mine.jolt = Math.max(mine.jolt, Math.min(1, h / 6)); if (time - nHit > 0.09) { nHit = time; if (SOUND) snd.hit(h); cs.shake = Math.min(0.05, h * 0.006); } }
}

// ---------- camera: landing par dheere ghoomta hai, khelte waqt peeche chalta hai ----------
const spin = { a: 0, v: 0, on: false }, panel = $('#land'), cs = { yaw: 0, fov: 44, shake: 0, d: 3 }, C = { p: new THREE.Vector3(), l: new THREE.Vector3(), mp: new THREE.Vector3(), ml: new THREE.Vector3() };
function camera(dt, a) {
  const p = me.prev, x = p.x + (me.x - p.x) * a, z = p.z + (me.z - p.z) * a, h = p.h + (me.h - p.h) * a, k = (r) => 1 - Math.exp(-r * dt), sp = me.speed, fwd = me.vx * Math.sin(h) + me.vz * Math.cos(h), port = cam.aspect < 0.8;
  const want = h + (fwd > 1 ? Math.max(-0.5, Math.min(0.5, me.slip)) * 0.6 : 0); cs.yaw += Math.atan2(Math.sin(want - cs.yaw), Math.cos(want - cs.yaw)) * k(5.4);
  let D = (port ? 3.7 : 3.05) + Math.max(-0.1, Math.min(0.35, me.ax * 0.03)) + sp * 0.022; const sx = -Math.sin(cs.yaw), sz = -Math.cos(cs.yaw); for (let d = 0.8; d < D; d += 0.15) if (L.cols.some((c) => !c.low && (c.r ? Math.hypot(x + sx * d - c.x, z + sz * d - c.z) < c.r + 0.22 : Math.abs(x + sx * d - c.x) < c.hx + 0.22 && Math.abs(z + sz * d - c.z) < c.hz + 0.22))) { D = Math.max(1.15, d - 0.15); break; }
  cs.d += (D - cs.d) * k(D < cs.d ? 14 : 3); cs.shake *= Math.exp(-9 * dt); C.p.set(x + sx * cs.d + Math.sin(time * 77) * cs.shake, 1.52 + Math.max(0, 2.6 - cs.d) * 0.34 + Math.sin(time * 91) * cs.shake, z + sz * cs.d); C.l.set(x - sx * 1.5, 0.72, z - sz * 1.5);
  blend += Math.sign((mode === 'play' ? 1 : 0) - blend) * Math.min(Math.abs((mode === 'play' ? 1 : 0) - blend), dt / (calm ? 0.01 : 1.15)); const e = blend * blend * (3 - 2 * blend);
  if (e < 1) { spin.v *= Math.exp(-3 * dt); if (!spin.on) spin.a += spin.v * dt; const w = L.menu + spin.a + (calm ? 0 : Math.sin(time * 0.16) * 0.3), r = port ? 3.7 : 2.85; C.mp.set(x + Math.sin(w) * r, 1.2, z + Math.cos(w) * r); C.ml.set(x, 0.54, z); C.p.lerpVectors(C.mp, C.p, e); C.l.lerpVectors(C.ml, C.l, e); }
  const phone = innerWidth <= 760; if (e < 1) cam.setViewOffset(innerWidth, innerHeight, phone ? 0 : (-panel.offsetWidth / 2) * (1 - e), phone ? (panel.offsetHeight / 2) * (1 - e) : 0, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();
  cam.position.copy(C.p); cam.lookAt(C.l); cs.fov += ((port ? 58 : 44) + Math.min(1, sp / 10) * 7 - cs.fov) * k(2.4); cam.fov = cs.fov; cam.updateProjectionMatrix();
}
let fN = 0, fT = 0;
function draw(dt) { L.lod.update(cam); if (L.mirror) L.mirror.userData.done = false; grade.uniforms.t.value = time % 7; comp.render(dt); }
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = Math.min(raw, 0.05); prev = now; if (paused) return; time += dt; acc += dt; if (!window.__hold) read(); while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } const a = acc * 120; mine.update(me, a, dt, time); parked.forEach((q) => q.v.update(q.b, a, dt, time)); camera(dt, a); L.fx.update(me, dt, 0.5); L.tum.write(); hud(); if (SOUND) snd.drive(me); draw(dt);
  if (raw < 0.1 && time > 2) { fN++; fT += raw; if (fN > 80) { const ms = fT / fN * 1000, max = Math.min(devicePixelRatio || 1, 2); if (ms > 21 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); slow++; resize(); } else if (ms > 21 && ao.enabled) ao.enabled = false; else if (ms < 17.4 && dpr < max && slow < 2) { dpr = Math.min(max, dpr + 0.25); resize(); } fN = fT = 0; } }
}

// ---------- chalte waqt ki jaankari ----------
const cnt = $('#count'); let shownN = -1, shownH = -1;
function hud() { const n = L.tum.count, h = L.tum.held; if (n !== shownN) { shownN = n; $('#count b').textContent = n; cnt.classList.toggle('zero', !n); } if (h !== shownH) { shownH = h; $('#held b').textContent = h; } }

// ---------- landing ----------
const pick = (n, v) => { const r = $(`input[name=${n}][value="${CSS.escape(String(v))}"]`); if (r) r.checked = true; }, light = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return r * 0.299 + g * 0.587 + b * 0.114 > 150; };
$('#cols').innerHTML = COLOURS.map(([n, c]) => `<label style="--c:${c};--on:${light(c) ? '#14201a' : '#fff'}" title="${n}"><input type="radio" name="colour" value="${c}" aria-label="${n}"><span>${n}</span></label>`).join('');
const setColour = (c) => { colour = c; mine?.colour(c); document.body.style.setProperty('--hand', c); store.set('colour', c); }, setName = (n) => { name = n.trim().slice(0, 12); mine?.setName(name); store.set('name', name); }, setFeel = (f) => { feel = f; pick('feel', f); store.set('feel', f); }, sens = (v) => { setSens(v); $('#sens').value = v; $('#sensOut').textContent = Math.round((v / SENS) * 100) + '%'; store.set('sens', v); };
$('#land').addEventListener('change', (e) => { const { name: n, value: v } = e.target; if (n === 'colour') setColour(v); }); $('#nm').addEventListener('input', (e) => setName(e.target.value));
$('#pause').addEventListener('change', (e) => { if (e.target.name === 'feel') setFeel(e.target.value); }); $('#sens').addEventListener('input', (e) => sens(+e.target.value));
// trolley ko kheench kar ghumao
const cv0 = $('canvas'); let dragX = 0; cv0.addEventListener('pointerdown', (e) => { if (mode !== 'menu') return; spin.on = true; spin.v = 0; dragX = e.clientX; cv0.setPointerCapture(e.pointerId); $('#turn').classList.add('gone'); }); cv0.addEventListener('pointermove', (e) => { if (!spin.on) return; const d = (e.clientX - dragX) * -0.0075; dragX = e.clientX; spin.a += d; spin.v = spin.v * 0.6 + d * 60 * 0.4; }); for (const k of ['pointerup', 'pointercancel']) cv0.addEventListener(k, () => (spin.on = false));

let helpT, paused = false; const drop = () => { keys.clear(); for (const k in touch) touch[k] = false; }, showHelp = () => { $('#help').classList.remove('gone'); clearTimeout(helpT); helpT = setTimeout(() => $('#help').classList.add('gone'), 10000); };
const play = () => { document.activeElement?.blur(); drop(); panel.inert = true; setMode('play'); showHelp(); if (SOUND) snd.start(); }, menu = () => { drop(); if ($('#pause').open) $('#pause').close(); reset(); spin.a = Math.atan2(Math.sin(spin.a), Math.cos(spin.a)); panel.inert = false; setMode('menu'); }, pause = () => { if (mode !== 'play' || paused) return; drop(); paused = true; snd.hush(true); $('#pause').showModal(); };
const mute = () => { const on = snd.toggle(); store.set('mute', on ? 0 : 1); showMute(); }, showMute = () => { $('#mute').hidden = !SOUND; $('#mute').setAttribute('aria-pressed', !snd.on); }; $('#mute').onclick = () => { mute(); $('#mute').blur(); }; showMute(); document.addEventListener('visibilitychange', () => { if (snd.A) document.hidden ? snd.A.suspend() : snd.A.resume(); });
$('#pause').addEventListener('close', () => { paused = false; snd.hush(false); prev = performance.now(); drop(); }); $('#resume').onclick = () => $('#pause').close(); $('#again').onclick = () => { reset(); $('#pause').close(); showHelp(); }; $('#change').onclick = menu; $('#menu').onclick = pause;
$('#land').addEventListener('submit', (e) => { e.preventDefault(); if (mode === 'menu') play(); }); $('#credBtn').onclick = () => $('#cred').showModal(); for (const d of $$('dialog')) d.addEventListener('click', (e) => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || mode !== 'play' || paused) return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (SOUND) snd.start(); if (!e.repeat) { if (e.code === 'Escape') { e.preventDefault(); return pause(); } if (e.code === 'KeyR') reset(); if (e.code === 'KeyM' && SOUND) mute(); if (e.code === 'KeyH') document.body.classList.toggle('clean'); } keys.add(e.code); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', drop);
$$('#pad button').forEach((b) => { const s = (v) => (e) => { e.preventDefault(); touch[b.dataset.k] = v; }; b.onpointerdown = s(true); b.onpointerup = b.onpointercancel = b.onpointerleave = s(false); b.oncontextmenu = (e) => e.preventDefault(); });

// ---------- loading: barcode asli progress se bharta hai ----------
const bars = []; { const R = rand(5); let x = 0, h = ''; while (x < 1000) { const w = 2 + R() * 11; h += `<rect x="${x.toFixed(1)}" width="${w.toFixed(1)}" height="100"/>`; bars.push(x / 1000); x += w + 2 + R() * 9; } $('#bars').setAttribute('viewBox', '0 0 1000 100'); $('#bars').innerHTML = h; }
let goal = 0, shown = 0, last = performance.now(); const rects = $$('#bars rect'), show = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; shown = Math.min(goal, shown + dt * (calm ? 9 : 0.75)); const p = Math.round(shown * 100); $('#pct').textContent = p + '%'; $('#load').setAttribute('aria-valuenow', p); rects.forEach((r, i) => r.classList.toggle('on', bars[i] < shown || shown === 1)); };
const tick = setInterval(show, 33), until = (v) => new Promise((r) => { const t = setInterval(() => { if (shown >= v - 0.001) { clearInterval(t); r(); } }, 30); }), paint = () => new Promise((r) => setTimeout(r, 40));
async function boot() {
  try {
    setColour(COLOURS.some(([, c]) => c === store.get('colour')) ? store.get('colour') : colour); pick('colour', colour); name = store.get('name', '').slice(0, 12); $('#nm').value = name; setFeel(FEELS[store.get('feel')] ? store.get('feel') : 'heavy'); const sv = +store.get('sens', SENS); sens(sv >= 0.8 && sv <= 1.8 ? sv : SENS);
    await Promise.all([document.fonts.load('700 80px "Anek Latin"', 'LUDHAK').catch(() => {}), loadAll((p) => (goal = Math.max(goal, p * 0.8))), physicsReady(), lodReady()]); shoot(renderer); $('#what').textContent = 'Arranging the aisles'; await until(0.8);
    await paint(); open(); goal = 0.92; $('#what').textContent = 'Turning on the lights'; await until(0.92); await paint(); mine.update(me, 1, 0.01, 0); parked.forEach((q) => q.v.update(q.b, 1, 0.01, 0)); camera(0.01, 1); draw(0.01); goal = 1; await until(1); clearInterval(tick); prev = performance.now(); requestAnimationFrame(frame); panel.inert = false; setMode('menu');
  } catch (e) { console.error(e); clearInterval(tick); $('#what').textContent = 'Could not load the shop (' + e.message + '). Reload the page to try again.'; }
}
if (import.meta.env.DEV) window.__t = { snd, me, step, draw, reset, renderer, comp, ao, cs, inp, cam, camera, scene, play, menu, pause, spin, FEELS, get tum() { return L.tum; }, get paused() { return paused; }, get mode() { return mode; }, get mine() { return mine; }, get L() { return L; }, get parked() { return parked; }, get dpr() { return dpr; }, sim(s, i = {}) { window.__hold = true; Object.assign(inp, { throttle: 0, brake: 0, steer: 0, slide: false }, i); for (let q = 0; q < s * 120; q++) { step(1 / 120); L.fx.update(me, 1 / 120, 0.5); } }, view(b = 1) { blend = b; mine.update(me, 1, 0.016, time); parked.forEach((q) => q.v.update(q.b, 1, 0.016, time)); for (let i = 0; i < 40; i++) camera(0.05, 1); blend = b; camera(1e-6, 1); L.tum.write(); hud(); draw(0.016); }, free() { window.__hold = false; } };
boot();
