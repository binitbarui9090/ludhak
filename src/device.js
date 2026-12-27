// Kamzor laptop aur phone: kitna bhaari khel banana hai, yeh load hone se PEHLE tay hota hai.
// LITE: halka mode (saste effects, halke model, chhoti chhaya). SLIM: kam memory (chhoti tasveerein); har phone par, aur LITE mein hamesha.
const read = (k) => { try { return localStorage.getItem('ludhak.' + k); } catch { return null; } };
const ask = (q) => { try { return matchMedia(q).matches; } catch { return false; } };
export const TOUCH = ask('(pointer:coarse)') && navigator.maxTouchPoints > 0;
const said = /[?&]lite=([01])/.exec(location.search)?.[1], WEEK = 7 * 864e5;
// pichhli baar yahan khel atka tha (main.js likhta hai). Do hafte baad phir se poora mauka
const slowBefore = () => Date.now() - (+read('weak') || 0) < 2 * WEEK;
// jin graphics chip par yeh khel poori quality mein nahi chalta
const WEAK = /swiftshader|llvmpipe|software|basic render|intel.*(hd|uhd) graphics|intel.*gma|mali-(4\d\d|t\d+|g3\d|g5[0-7]|g6[0-8])\b|adreno.*\b([1-5]\d\d|6[01]\d)\b|powervr|geforce (gt \d|mx1|\d{3}mx?\b)|radeon.*\b(r[2-5]|hd)\b|videocore|tegra/i;
// graphics card ki chhoti daud: ek bhaari shader chhoti tasveer par. ms lautata hai; poora card kitna tez hai uska andaaza
function race(gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform float s;out vec4 o;void main(){vec3 a=vec3(gl_FragCoord.xy*.01,s);for(int i=0;i<90;i++)a=abs(fract(a*1.37+a.yzx*.61)-.5)+.02/(dot(a,a)+.3);o=vec4(a,1.);}'));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return 0; gl.useProgram(p); const u = gl.getUniformLocation(p, 's'), px = new Uint8Array(4), go = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) { gl.uniform1f(u, i); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; };
  go(1); let best = 1e9, t0 = performance.now(); for (let i = 0; i < 8 && performance.now() - t0 < 160; i++) best = Math.min(best, go(4)); return best; // card neend se uthne mein waqt leta hai, isliye sabse achha naap
}
// cores aur memory akele saboot nahi: Brave jaise browser privacy ke liye galat ginti batate hain, isliye asli naap bhi dheema hona chahiye
function look() {
  const cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8; let name = '', ms = 0;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512; const gl = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false, depth: false }); if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); ms = race(gl); gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  } catch { /* naam ya naap na mile to aage ka naap (choose) sambhal lega */ }
  return { name, ms, cores, mem, weak: WEAK.test(name) || ms > SLOW || ((cores <= 2 || mem <= 4) && ms > SLOW / 2) };
}
const SLOW = 2.2, want = read('gfx');
export const SEEN = said || want === 'fast' || want === 'sharp' ? { weak: false, skipped: true } : look();
export const liteFor = (g) => (said ? said === '1' : g === 'fast' || (g !== 'sharp' && (slowBefore() || SEEN.weak)));
export const LITE = liteFor(want), SLIM = LITE || TOUCH;
// badi tasveer chhoti karo, GPU par jaane se pehle. Ek hi source kai texture mein lagta hai: chhota ek baar hota hai, par purani jagah har texture ko chhodni padti hai
const small = new WeakMap(), seen = new WeakSet(), CAP = LITE ? 512 : 1024;
// flip: canvas ulta karke GPU par jaata hai, bitmap nahi; isliye chhota karte waqt hi ulta karo
async function cut(s, cap, flip) {
  const d = s.data, bmp = typeof ImageBitmap !== 'undefined' && d instanceof ImageBitmap; if (!bmp && !(d instanceof HTMLCanvasElement)) return false; const big = Math.max(d.width, d.height); if (big <= cap) return false; const k = cap / big;
  // canvas nahi: patton ke paar dikhne wale hisse ka rang usme kho jaata hai aur kinaare kaale padte hain
  const o = await createImageBitmap(d, { resizeWidth: Math.max(4, Math.round(d.width * k)), resizeHeight: Math.max(4, Math.round(d.height * k)), resizeQuality: 'high', premultiplyAlpha: 'none', imageOrientation: flip && !bmp ? 'flipY' : 'none' }); if (s.data !== d) { o.close(); return false; } s.data = o; s.needsUpdate = true; if (bmp) d.close(); return true;
}
// canvas: sirf saamaan ke label (1024 x 1024); baaki canvas khel mein dobara likhe jaate hain
export async function shrink(t) {
  if (!SLIM || seen.has(t) || !t.source?.data || t.isDataTexture || (t.isCanvasTexture && !(LITE && t.image.width === 1024 && t.image.height === 1024))) return; seen.add(t); t.anisotropy = Math.min(t.anisotropy, LITE ? 2 : 4);
  if (!small.has(t.source)) small.set(t.source, cut(t.source, t.userData.cap || CAP, t.flipY).catch(() => false)); if (await small.get(t.source)) { t.dispose(); t.needsUpdate = true; }
}
