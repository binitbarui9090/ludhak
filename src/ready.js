// Loading ke bhaari kaam: shaders ek ek karke main thread par nahi, sab ek saath driver ke threads par bante hain,
// aur har kaam ke beech page ko saans milti hai taaki loading screen kabhi na atke.
import * as THREE from 'three'; import { shrink } from './device.js';
export const breathe = () => new Promise((r) => setTimeout(r, 0));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// abhi tak maange gaye saare shaders ka intezaar. tell: 0..1
export async function ready(renderer, tell) { for (;;) { const all = renderer.info.programs, left = all.reduce((n, p) => n + !p.isReady(), 0); tell?.(1 - left / Math.max(1, all.length)); if (!left) return; await wait(12); } }
// screen wale (post, roshni) shaders: inhe koi model nahi chahiye, isliye download ke saath saath
export function early(renderer, mats, target) { const s = new THREE.Scene(), g = new THREE.PlaneGeometry(2, 2).deleteAttribute('normal'), was = renderer.getRenderTarget(); for (const m of mats) s.add(new THREE.Mesh(g, m)); renderer.setRenderTarget(target); renderer.compile(s, new THREE.Camera()); renderer.setRenderTarget(was); }
// poori dukaan ke shaders, chhaya wale bhi. car: gaadi ke material, jinki apni badi 360 tasveer baad mein banti hai
export async function order(renderer, scene, cam, target, casters, car) {
  const was = renderer.getRenderTarget(), fake = new THREE.CubeTexture(); fake.isPMREMTexture = true; for (let s = car.levels < 7 ? 256 : 512, n = car.levels; n > 0; n--, s >>= 1) fake.mipmaps.push({ width: s, height: s }); const old = car.mats.map((m) => m.envMap); for (const m of car.mats) m.envMap = fake;
  // thode thode material, beech mein saans: warna shader bhejne mein hi page dedh second atak jaata hai
  const once = new Map(); scene.traverse((o) => { if (o.material) once.set([o.material.uuid, !!o.isInstancedMesh, !!o.instanceColor].join(), o); }); const all = [...once.values()]; for (let i = 0; i < all.length; i += 6) { const part = all.slice(i, i + 6); renderer.setRenderTarget(target); renderer.compile({ traverse: (f) => part.forEach(f), traverseVisible() {} }, cam, scene); renderer.setRenderTarget(was); await breathe(); }
  car.mats.forEach((m, i) => (m.envMap = old[i]));
  // three chhaya ke liye jo MeshDepthMaterial khud banata hai, wahi pehle se
  const d = new THREE.Scene(), seen = new Set(), side = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
  for (const o of casters) { const m = o.material, cut = m.alphaTest > 0 && !!m.map, k = [!!o.isInstancedMesh, !!o.instanceColor, m.side, cut, !!m.map].join(); if (seen.has(k)) continue; seen.add(k); const q = new THREE.MeshDepthMaterial({ side: side[m.side] }); q.map = m.map; q.alphaTest = m.alphaTest; const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, q, 1) : new THREE.Mesh(o.geometry, q); if (o.instanceColor) c.instanceColor = o.instanceColor; d.add(c); }
  renderer.setRenderTarget(target); renderer.compile(d, cam, scene); renderer.setRenderTarget(was);
}
// GPU ne ab tak ka kaam khatam kiya ya nahi, bina page roke
export async function settled(renderer) { const gl = renderer.getContext(), f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 400; i++) { await wait(4); if (gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) break; } gl.deleteSync(f); }
// har material ek baar akela bana lo: GPU apna pehla (sabse dheema) kaam yahin kar leta hai, khelte waqt nahi
export async function prime(renderer, scene, cam, target, tell) {
  const all = [], once = new Map(), was = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate; scene.traverse((o) => { if (!o.isMesh && !o.isPoints) return; all.push([o, o.visible, o.frustumCulled]); const k = [o.material.uuid, !!o.isInstancedMesh, !!o.instanceColor].join(); if (!once.has(k)) once.set(k, o); }); for (const [o] of all) o.visible = false;
  renderer.shadowMap.autoUpdate = false; const list = [...once.values()]; for (let i = 0; i < list.length; i++) { const o = list[i]; o.visible = true; o.frustumCulled = false; const up = []; for (let p = o.parent; p; p = p.parent) { up.push([p, p.visible]); p.visible = true; } renderer.setRenderTarget(target); renderer.render(scene, cam); renderer.setRenderTarget(was); for (const [p, v] of up) p.visible = v; o.visible = false; if (i % 3 === 2) { await settled(renderer); tell?.(i / list.length); } }
  for (const [o, v, f] of all) { o.visible = v; o.frustumCulled = f; } renderer.shadowMap.autoUpdate = auto; await settled(renderer);
}
// textures GPU par, thode thode karke
export async function upload(renderer, scene) { const all = new Set(); scene.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture && !m[k].isPMREMTexture) all.add(m[k]); }); let t = performance.now(); for (const x of all) { await shrink(x); if (x.image && !x.isCubeTexture) renderer.initTexture(x); if (performance.now() - t > 10) { await breathe(); t = performance.now(); } } }
