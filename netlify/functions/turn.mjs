// Relay (TURN) ka pata. Do sakht networks ke beech seedha raasta nahi banta, tab game isi se judta hai.
// Netlify ki settings se do tareeke, kuch na ho to khaali list aur game pehle jaisa:
// 1. TURN_USERNAME + TURN_PASSWORD: ExpressTURN ka free plan (ya koi aur TURN server, TURN_URLS ke saath). Yeh browser tak jaate hain,
//    isliye aisa account rakho jisme card na juda ho: koi inhe churaye bhi to bas free data kharch hoga.
// 2. TURN_KEY_ID + TURN_KEY_API_TOKEN: Cloudflare Realtime. Asli key browser tak nahi jaati, sirf 4 ghante ka pass.
const FREE = 'turn:free.expressturn.com:3478?transport=udp,turn:free.expressturn.com:3478?transport=tcp';
export default async (req) => {
  const reply = (list, age = 0) => Response.json(list, { headers: { 'cache-control': age ? `private, max-age=${age}` : 'no-store' } }), env = (k) => (process.env[k] || '').trim(), id = env('TURN_KEY_ID'), key = env('TURN_KEY_API_TOKEN'), username = env('TURN_USERNAME'), credential = env('TURN_PASSWORD'), from = req.headers.get('sec-fetch-site');
  if (from && from !== 'same-origin') return reply([]);
  if (username && credential) return reply([{ urls: (env('TURN_URLS') || FREE).split(',').map((u) => u.trim()).filter((u) => /^turns?:/.test(u)), username, credential }]);
  if (!id || !key) return reply([]);
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 14400 }), signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('turn ' + r.status); const { iceServers } = await r.json(); return reply(iceServers.filter((s) => s.username), 3600);
  } catch (e) { console.error(e.message); return reply([]); }
};
export const config = { path: '/api/turn' };
