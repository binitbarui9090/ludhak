import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
export function rand(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// canvas ko dhundhla karo. ctx.filter Safari mein nahi chalta, isliye khud: teen baar box blur, lagbhag gaussian (s = pixel)
export function melt(c, s) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, r = Math.max(1, Math.round(s * 0.94)), n = w * h; let A = new Float32Array(n * 4), B = new Float32Array(n * 4);
  for (let i = 0; i < n * 4; i += 4) { const a = d[i + 3]; A[i] = d[i] * a; A[i + 1] = d[i + 1] * a; A[i + 2] = d[i + 2] * a; A[i + 3] = a; }
  const pass = (N, M, st, ln) => { const k = 1 / (2 * r + 1); for (let q = 0; q < M; q++) for (let e = 0; e < 4; e++) { const o = q * ln * 4 + e, j = st * 4; let t = 0; for (let i = 0; i <= r && i < N; i++) t += A[o + i * j]; for (let i = 0; i < N; i++) { B[o + i * j] = t * k; if (i + r + 1 < N) t += A[o + (i + r + 1) * j]; if (i - r >= 0) t -= A[o + (i - r) * j]; } } [A, B] = [B, A]; };
  for (let p = 0; p < 3; p++) { pass(w, h, 1, w); pass(h, w, w, 1); }
  for (let i = 0; i < n * 4; i += 4) { const a = A[i + 3]; d[i + 3] = a; if (a > 0.01) { d[i] = A[i] / a; d[i + 1] = A[i + 1] / a; d[i + 2] = A[i + 2] / a; } } g.putImageData(im, 0, 0); return c;
}
export const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export function tex(c, rx = 0, ry = rx, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; }
// judne wala (tileable) noise
export function noise(size, oct, seed, base = 4) {
  const out = new Float32Array(size * size), R = rand(seed); let amp = 1, tot = 0;
  for (let o = 0, f = base; o < oct; o++, f *= 2) { const g = Float32Array.from({ length: f * f }, R); for (let y = 0; y < size; y++) { const v = (y / size) * f, y0 = v | 0, fy = v - y0, sy = fy * fy * (3 - 2 * fy); for (let x = 0; x < size; x++) { const u = (x / size) * f, x0 = u | 0, fx = u - x0, sx = fx * fx * (3 - 2 * fx), a = g[y0 * f + x0], b = g[y0 * f + ((x0 + 1) % f)], c = g[((y0 + 1) % f) * f + x0], d = g[((y0 + 1) % f) * f + ((x0 + 1) % f)]; out[y * size + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy); } } tot += amp; amp *= 0.55; }
  for (let i = 0; i < out.length; i++) out[i] /= tot; return out;
}
// ek hi rang ki naram chamak: rang pakka, canvas se sirf transparency. Safari halke-transparent canvas gradient mein laal-hare daane daal deta hai, isliye uske rang par bharosa nahi
export function pure(c, rgb = [255, 255, 255], srgb = true) {
  const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4; o[i] = rgb[0]; o[i + 1] = rgb[1]; o[i + 2] = rgb[2]; o[i + 3] = d[(y * w + x) * 4 + 3]; }
  const t = new THREE.DataTexture(o, w, h); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export function noiseTex(size, n, fn, rep, srgb = true) { const [c, g] = cv(size), im = g.createImageData(size, size); for (let i = 0; i < size * size; i++) { const [r, gg, b] = fn(n[i], i % size, (i / size) | 0); im.data.set([r, gg, b, 255], i * 4); } g.putImageData(im, 0, 0); return tex(c, rep, rep, srgb); }
export function bumpTex(size, n, k, rep) { return noiseTex(size, n, (v, x, y) => { const a = n[y * size + ((x + 1) % size)] - v, b = n[((y + 1) % size) * size + x] - v; return [128 - a * k, 128 - b * k, 255]; }, rep, false); }
export function inst(geo, mat, list, { cast = true, receive = true } = {}) { const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach((q, i) => { o.position.set(q.x, q.y, q.z); o.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0); o.scale.set(q.sx ?? q.s ?? 1, q.sy ?? q.s ?? 1, q.sz ?? q.s ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q.c !== undefined) m.setColorAt(i, c.set(q.c)); }); m.castShadow = cast; m.receiveShadow = receive; m.computeBoundingSphere(); return m; }
// Farsh ki parchhai: PBR farsh ke upar ek halki additive parat. Wahi tasveer paani aur geele takhte bhi padhte hain.
// Yeh main render se PEHLE banti hai (update), beech mein nahi: warna GPU ko adhoora frame utaar kar dobara chadhana padta hai.
export function mirror(geo, { f0 = 0.04, k = 1, blur = 1, hdr } = {}) {
  const m = new Reflector(geo, { textureWidth: 512, textureHeight: 512, clipBias: 0.002, multisample: 0, shader: { name: 'floor', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, p: { value: new THREE.Vector4(f0, k, blur, 2.2) } },
    vertexShader: 'uniform mat4 textureMatrix;varying vec4 u;varying vec3 w;void main(){u=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;uniform vec4 p;varying vec4 u;varying vec3 w;
float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 s=u.xy/u.w;vec3 v=normalize(cameraPosition-w);float F=p.x+(1.-p.x)*pow(1.-max(v.y,0.),5.);vec2 j=(vec2(n(w.xz*46.),n(w.xz*46.+9.))-.5)*.006*p.z;vec3 c=vec3(0.);float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<7;i++){float r=sqrt((float(i)+.5)/7.),t=a+float(i)*2.4;c+=min(textureLod(tDiffuse,s+j+vec2(cos(t)*.35,sin(t))*r*.023*p.z,p.w).rgb,vec3(3.5));}c/=7.;
gl_FragColor=vec4(c*F*p.y*(.75+.25*n(w.xz*1.7)),1.);}` } });
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; Object.assign(m.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); m.renderOrder = 3;
  const t = m.getRenderTarget(), draw = m.onBeforeRender, inv = new THREE.Matrix4(), world = new THREE.Matrix4(); if (hdr) Object.assign(t.texture, hdr); t.samples = 4; t.texture.generateMipmaps = true; t.texture.minFilter = THREE.LinearMipmapLinearFilter; m.onBeforeRender = () => {}; m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
  m.share = { tR: { value: t.texture }, tM: { value: world } }; m.size = (w, h) => { t.setSize(Math.max(64, Math.round(w)), Math.max(64, Math.round(h))); m.material.uniforms.p.value.w = Math.max(0.6, Math.log2(t.width / 176)); }; // dhundhlapan har size par ek jaisa
  m.update = (renderer, scene, cam, lod) => { cam.updateMatrixWorld(); const c = m.getReflectionCamera(cam); c.layers.set(0); lod?.low(); draw.call(m, renderer, scene, cam); lod?.back(true); world.copy(m.material.uniforms.textureMatrix.value).multiply(inv); }; return m;
}
let pm; export const pmrem = (renderer) => (pm ||= new THREE.PMREMGenerator(renderer)); // ek hi, warna iske shaders har baar dobara bante hain
export function env(renderer, base, panels) { const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: base, side: THREE.BackSide }))); for (const [x, y, z, w, h, d, c, k] of panels) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); } return pmrem(renderer).fromScene(s, 0.012, 0.1, 60).texture; }
export function word(txt, { w = 1024, h = 256, fg = '#fff', bg = null, size = 200, blur = 0, ls = 0 } = {}) { const [c, g] = cv(w, h); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.font = `700 ${size}px "Anek Latin"`; g.letterSpacing = ls + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; if (blur) { g.shadowColor = fg; g.shadowBlur = blur; } g.fillText(txt, w / 2, h / 2 + size * 0.05); return tex(c); }
