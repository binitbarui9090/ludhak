// Internet se liye gaye 3D models (license: CREDITS.md). Asli bytes ke hisaab se progress.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LITE, SLIM } from './device.js'; import { DUSK, MORN, NIGHT, RAIN } from './night.js'; import { storm } from './rain.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const SIZE = { anaar: 44, apple: 44, avocado: 44, bananas: 56, camera: 56, canister: 70, carton: 164, checkout: 454, covercar: 168, crate: 80, croissant: 84, drain: 91, endcap: 14, extinguisher: 126, food: 391, fridge: 454, gondola: 223, kiwi: 67, lamp: 98, lemon: 69, lime: 49, plant: 369, sprayA: 67, sprayB: 72, spud: 37, supra: 461, trolley: 285, wallshelf: 14, wetsign: 29, woodcrate: 192 };
const TEX = { brick_d: 34, brick_n: 37, deck_a: 13, deck_n: 15, floor_low: 211, floor_n: 15, floor_r: 41, lawn_d: 209, lawn_n: 95, canopy_low: 224, wild: 193, pave_d: 65, pave_n: 101, pics: 83, road_d: 105, road_n: 66, ...(RAIN || MORN ? {} : NIGHT ? { sky_night: 31 } : DUSK ? { sky_dusk_low: 18 } : { sky_sun_low: 25 }), wall_d: 136, wall_n: 71 }; // KB
const LATER = { sky_sun_low: 'sky_sun', sky_dusk_low: 'sky_sun', sky_night: 'sky_sun', floor_low: 'floor_d', canopy_low: 'canopy' }; // pehle chhoti tasveer se dukaan khulti hai, poori quality wali peeche se aati hai (finer)
export const A = {}, S = {}; // A = models, S = surface textures
// compress ki hui geometry ko sada float mein kholo, taaki matrix lagayi ja sake
function bake(scene) {
  scene.updateMatrixWorld(true); const by = new Map(), parts = {};
  scene.traverse((o) => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = o.geometry.attributes[k], f = new Float32Array(o.geometry.attributes.position.count * n); if (a) for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, n)); } g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); const m = o.material; if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false; } /* transmission poora scene dobara render karwata hai */ else if (m.transparent && !/glass/i.test(m.name)) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0.45; } for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t]) m[t].anisotropy = t === 'map' ? 8 : 4; if (!by.has(m)) by.set(m, []); by.get(m).push(g); parts[o.name] = { geo: g, mat: m }; });
  return { parts, list: [...by].map(([mat, gs]) => ({ mat, geo: gs.length > 1 ? mergeGeometries(gs) : gs[0] })) };
}
// ek texture ko kai jagah alag repeat ke saath lagao
const used = {}; export const surf = (n, rx = 1, ry = rx, srgb = false) => { const t = S[n].clone(); (used[n] ||= []).push(t); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = srgb ? 12 : 4; t.needsUpdate = true; return t; };
const picture = (blob, flip = true) => createImageBitmap(blob, { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none' }), sky = (img) => { const t = new THREE.Texture(img); t.flipY = false; t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// game khulne ke baad: poori quality ka aasmaan aur farsh. Net toot jaye to chhoti wali hi chalti rahegi.
export async function finer(renderer, scene) {
  const get = async (n) => { const r = await fetch(import.meta.env.BASE_URL + 'tex/' + n + '.webp'); if (!r.ok) throw new Error(n + ': ' + r.status); return picture(await r.blob()); };
  if (LITE) return; await Promise.allSettled([
    !SLIM && get('floor_d').then((img) => { const all = [S.floor_d, ...(used.floor_d || [])]; for (const t of all) t.dispose(); S.floor_d.source.data = img; S.floor_d.source.needsUpdate = true; for (const t of all) { t.needsUpdate = true; if (t !== S.floor_d) renderer.initTexture(t); } }),
    !SLIM && get('canopy').then((img) => { const t = S.canopy; t.dispose(); t.source.data = img; t.source.needsUpdate = t.needsUpdate = true; renderer.initTexture(t); }),
    !NIGHT && !RAIN && !MORN && get(DUSK ? 'sky_dusk' : 'sky_sun').then((img) => { const old = scene.background; S.sky_sun = scene.background = sky(img); old?.dispose(); }),
  ]);
}
// khelte waqt peeche se aane wala model
// release mein har model gzip hokar aata hai (vite.config.js): wahi bytes, chhota download. Server .glb ko khud chhota nahi karta
const PACK = import.meta.env.PROD, model = (n) => import.meta.env.BASE_URL + 'models/' + n + (PACK ? '.glz' : '.glb'), unpack = (b) => (PACK ? new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.arrayBuffer());
export async function glb(n) { const r = await fetch(model(n)); if (!r.ok) throw new Error(n + ': ' + r.status); return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(await unpack(await r.blob()), ''); }
export async function late(n, all) { const m = bake((await glb(n)).scene); return all ? m.parts : m.list[0]; }
// 911 sirf tab aati hai jab koi use chune ya dost usme aaye
let nineP = null; export const nine = () => (nineP ||= late('nine', true).then((parts) => (A.nine = { parts }), (e) => { nineP = null; throw e; }));
export async function loadAll(progress) {
  if (RAIN) S.sky_sun = sky(storm()); const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), all = [...Object.entries(SIZE).map(([n, k]) => [model(n), n, k]), ...Object.entries(TEX).map(([n, k]) => [import.meta.env.BASE_URL + 'tex/' + n + '.webp', n, k])], total = all.reduce((s, a) => s + a[2], 0), got = {}; const tell = () => progress(Math.min(1, all.reduce((s, [p, , k]) => s + Math.min(got[p] || 0, k), 0) / total));
  await Promise.all(all.map(async ([p, n, k]) => {
    let chunks, len; for (let go = 1; ; go++) { try { chunks = []; len = 0; const r = await fetch(p); if (!r.ok) throw new Error(`${p}: ${r.status}`); const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); len += value.length; got[p] = len / 1000; tell(); } break; } catch (e) { if (go === 4) throw e; await new Promise((f) => setTimeout(f, go * 700)); } } // net pal bhar toote to dobara
    if (p.endsWith('.webp')) { const img = await picture(new Blob(chunks, { type: 'image/webp' }), n !== 'pics'), to = LATER[n] || n; if (n.startsWith('sky')) S[to] = sky(img); else { S[to] = new THREE.Texture(img); S[to].flipY = false; } }
    else A[n] = bake((await loader.parseAsync(await unpack(new Blob(chunks)), '')).scene);
    got[p] = k; tell();
  }));
  // teeno shelf ek hi rang-roop ki hain: tasveerein sirf gondola mein aati hain
  const rack = new Map(A.gondola.list.map((q) => [q.mat.name, q.mat])); for (const n of ['endcap', 'wallshelf']) for (const q of [...A[n].list, ...Object.values(A[n].parts)]) q.mat = rack.get(q.mat.name) || q.mat;
}
