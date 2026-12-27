// Physics engine (Rapier) apna 3 MB ka wasm code ke andar text banakar rakhta hai. Build mein use alag, compressed file bana do:
// chhota download, aur browser ko itna bada text padhna nahi padta. Dev mein purana tareeka hi chalta hai.
import { gzipSync } from 'node:zlib'; import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
const slimPhysics = {
  name: 'slim-physics', apply: 'build',
  transform(code, id) {
    if (!/rapier3d-simd-compat.*rapier\.mjs/.test(id)) return null;
    const m = /[\w$]+\.toByteArray\("(AGFzbQ[A-Za-z0-9+/=]+)"\)\.buffer/.exec(code); if (!m) this.error('Rapier changed: its embedded wasm was not found');
    const ref = this.emitFile({ type: 'asset', name: 'physics.bin', source: gzipSync(Buffer.from(m[1], 'base64'), { level: 9 }) });
    const load = `fetch(import.meta.ROLLUP_FILE_URL_${ref}).then((r) => { if (!r.ok) throw new Error('physics: ' + r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })`;
    return { code: code.slice(0, m.index) + load + code.slice(m.index + m[0].length), map: null };
  },
};
// 3D models: .glb ki jagah gzip kiya hua .glz (src/assets.js kholta hai). Quality wahi, download kam.
let out = 'dist'; const packModels = { name: 'pack-models', apply: 'build', configResolved(c) { out = join(c.root, c.build.outDir); if (c.build.outDir.startsWith('/')) out = c.build.outDir; }, closeBundle() { const d = join(out, 'models'); for (const f of readdirSync(d)) if (f.endsWith('.glb')) { writeFileSync(join(d, f.slice(0, -3) + 'glz'), gzipSync(readFileSync(join(d, f)), { level: 9 })); unlinkSync(join(d, f)); } } };
export default { plugins: [slimPhysics, packModels] };
