// Relay (TURN) ka thodi der chalne wala pass. Do sakht networks ke beech seedha raasta nahi banta, tab game isi se judta hai.
// Netlify mein TURN_KEY_ID aur TURN_KEY_API_TOKEN (Cloudflare Realtime TURN) daalne par hi chalta hai; na hon to khaali list, game pehle jaisa.
// Asli key kabhi browser tak nahi jaati.
export default async (req) => {
  const reply = (list, age = 0) => Response.json(list, { headers: { 'cache-control': age ? `private, max-age=${age}` : 'no-store' } }), { TURN_KEY_ID: id, TURN_KEY_API_TOKEN: key } = process.env, from = req.headers.get('sec-fetch-site');
  if (!id || !key || (from && from !== 'same-origin')) return reply([]);
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: 14400 }), signal: AbortSignal.timeout(4000) });
    if (!r.ok) throw new Error('turn ' + r.status); const { iceServers } = await r.json(); return reply(iceServers.filter((s) => s.username), 3600);
  } catch (e) { console.error(e.message); return reply([]); }
};
export const config = { path: '/api/turn' };
