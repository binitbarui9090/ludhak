// Internet se liye gaye 3D models (license: CREDITS.md). Asli bytes ke hisaab se progress.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const SIZE = {anaar: 91, apple: 72, avocado: 90, bananas: 102, camera: 123, canister: 152, carton: 295, checkout: 1566, crate: 126, croissant: 150, drain: 202, endcap: 447, extinguisher: 249, food: 1136, fridge: 1702, gondola: 461, kiwi: 136, lamp: 180, lemon: 118, lime: 88, plant: 682, sprayA: 130, sprayB: 154, spud: 67, supra: 665, trolley: 458, wallshelf: 446, wetsign: 55, woodcrate: 377};
const TEX = {deck_a: 13, deck_n: 42, floor_d: 1057, floor_n: 15, floor_r: 147, pics: 83, sky_day: 1638, wall_d: 136, wall_n: 276}; // KB
export const A = {}, S = {}; // A = models, S = surface textures
// compress ki hui geometry ko sada float mein kholo, taaki matrix lagayi ja sake
function bake(scene) {
  scene.updateMatrixWorld(true); const by = new Map(), parts = {};
  scene.traverse((o) => { if (!o.isMesh) return; const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = o.geometry.attributes[k], f = new Float32Array(o.geometry.attributes.position.count * n); if (a) for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n > 2) f[i * n + 2] = a.getZ(i); } g.setAttribute(k, new THREE.BufferAttribute(f, n)); } g.setIndex(o.geometry.index); g.applyMatrix4(o.matrixWorld); const m = o.material; if (m.transmission > 0) { m.transmission = 0; m.transparent = true; m.opacity = 0.35; m.depthWrite = false; } /* transmission poora scene dobara render karwata hai */ else if (m.transparent && !/glass/i.test(m.name)) { m.transparent = false; m.depthWrite = true; m.alphaTest = 0.45; } for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t]) m[t].anisotropy = t === 'map' ? 8 : 4; if (!by.has(m)) by.set(m, []); by.get(m).push(g); parts[o.name] = { geo: g, mat: m }; });
  return { parts, list: [...by].map(([mat, gs]) => ({ mat, geo: gs.length > 1 ? mergeGeometries(gs) : gs[0] })) };
}
// ek texture ko kai jagah alag repeat ke saath lagao
export const surf = (n, rx = 1, ry = rx, srgb = false) => { const t = S[n].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = srgb ? 12 : 4; t.needsUpdate = true; return t; };
export async function loadAll(progress) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), all = [...Object.entries(SIZE).map(([n, k]) => ['models/' + n + '.glb', n, k]), ...Object.entries(TEX).map(([n, k]) => ['tex/' + n + '.webp', n, k])], total = all.reduce((s, a) => s + a[2], 0), got = {}; const tell = () => progress(Math.min(1, all.reduce((s, [p, , k]) => s + Math.min(got[p] || 0, k), 0) / total));
  await Promise.all(all.map(async ([p, n, k]) => {
    const r = await fetch(import.meta.env.BASE_URL + p); if (!r.ok) throw new Error(`${p}: ${r.status}`); const chunks = []; let len = 0; const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); len += value.length; got[p] = len / 1000; tell(); }
    if (p.startsWith('tex')) { const t = new THREE.Texture(await createImageBitmap(new Blob(chunks, { type: 'image/webp' }), { imageOrientation: n === 'pics' ? 'none' : 'flipY' })); t.flipY = false; S[n] = t; if (n.startsWith('sky')) { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; } }
    else { const buf = new Uint8Array(len); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; } A[n] = bake((await loader.parseAsync(buf.buffer, '')).scene); }
    got[p] = k; tell();
  }));
}
