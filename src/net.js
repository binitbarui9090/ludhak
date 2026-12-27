// Doston ke saath khelna. Koi server nahi: browser seedhe ek doosre se judte hain (WebRTC, Trystero ke zariye).
// Har khiladi apni gaadi khud chalata hai aur uski jagah 25 baar har second bhejta hai. Doosre use zara der se,
// par bina jhatke, do jagahon ke beech milakar dikhate hain.
import { Body } from './physics.js'; import { SHOP } from './flair.js';
const LOOKS = SHOP.map((s) => s.items.length - 1); // garage ki cheezein
const VERSION = 'ludhak-6'; // dukaan ka saamaan ya naksha badle to yeh number badhao, warna purane page se judkar cheezein gadbad dikhengi
export const MAXP = 6; const RATE = 1 / 25, DELAY = 0.11, N = 18;
// milane wale public relay: Trystero ki list mein se jo jaanch mein tez aur chalu mile. Do-chaar band bhi ho jaayein to kaam chalta hai
const RELAYS = ['nostr-01.yakihonne.com', 'relay.notoshi.win', 'nostr.sathoarder.com', 'nostrelay.circum.space', 'relay.snort.social', 'relay.primal.net', 'nostr.azzamo.net', 'relay.nostr.net'].map((h) => 'wss://' + h);
const BLOCKED = 'A friend found the room but one of your networks blocks direct connections. Use the same Wi-Fi, or switch one of you to another network.';
const SKY = /^(morning|day|sunset|night)-(clear|rain)$/, LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((v) => LETTERS[v % LETTERS.length]).join('');
export const cleanCode = (s) => { const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z0-9]{6}$/.test(c) ? c : ''; };
// sakht network ke liye relay ka pass (netlify/functions/turn.mjs). Na mile to seedha connection hi
const relay = async () => { try { const r = await fetch('/api/turn', { signal: AbortSignal.timeout(2500) }), l = r.ok && /json/.test(r.headers.get('content-type')) ? await r.json() : []; return Array.isArray(l) ? l : []; } catch { return []; } };
export const cleanText = (s) => String(s ?? '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 120);
const cleanName = (s) => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 12);

// bheji hui jagahon ki line: usme se "abhi" ki jagah nikaalo
export class Track {
  constructor() { this.q = []; this.off = null; this.clock = 0; this.heard = 0; this.lag = DELAY; this.was = null; this.ex = this.ez = this.eh = 0; }
  push(s, now) { const last = this.q.at(-1); if (last && s[0] <= last[0]) return; if (last && Math.hypot(s[1] - last[1], s[2] - last[2]) > 4 + Math.hypot(last[4], last[5]) * clamp(s[0] - last[0], 0.4, 1.5)) this.q.length = 0; this.q.push(s); if (this.q.length > 30) this.q.shift(); const o = s[0] - now; if (this.off === null || Math.abs(o - this.off) > 1) { this.off = o; this.clock = s[0] - this.lag; } else this.off += (o - this.off) * (o > this.off ? 0.3 : 0.02); this.heard = now; } // sabse tez pahunchi khabar hi asli ghadi batati hai
  step(dt, now) { if (this.off === null) return; const end = this.q.at(-1); if (end && now - this.heard < 0.4) this.lag = clamp(this.lag + (this.clock > end[0] ? dt * 0.8 : -dt * 0.004), DELAY, 0.3); const want = now + this.off - this.lag, d = want - this.clock; this.clock += Math.abs(d) > 0.5 ? d : dt * (1 + clamp(d * 2, -0.12, 0.12)); }
  at() {
    const { q, clock: t } = this; if (!q.length) return null; while (q.length > 2 && q[1][0] <= t) q.shift(); const a = q[0], b = q[1]; if (t <= a[0]) return a;
    if (!b || t > b[0]) { const z = b || a, e = 0.24 * (1 - Math.exp((z[0] - t) / 0.24)), o = z.slice(), gone = t - z[0] > 0.45; o[1] += z[4] * e; o[2] += z[5] * e; o[3] += z[6] * e; if (gone) o[4] = o[5] = o[6] = o[9] = o[10] = 0; return o; }
    // raaste ko speed ke hisaab se mod kar milao (hermite), taaki drift mein kone na dikhein
    const T = b[0] - a[0], u = (t - a[0]) / T, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = 3 * u2 - 2 * u3, h4 = u3 - u2, o = b.slice(); for (const [k, v] of [[1, 4], [2, 5]]) o[k] = h1 * a[k] + h2 * T * a[v] + h3 * b[k] + h4 * T * b[v]; o[3] = a[3] + wrap(b[3] - a[3]) * u; for (const k of [4, 5, 6, 7, 8, 9, 10]) o[k] = a[k] + (b[k] - a[k]) * u; return o;
  }
  // at(), par internet atakne ke baad kood ki jagah sarak kar sahi jagah aata hai. 4 m se bada farq sach ka teleport hai (R, race ka grid)
  pose(dt) {
    const s = this.at(); if (!s) return null; const w = this.was, v = Math.hypot(s[4], s[5]);
    if (w) { const dx = w[0] + s[4] * dt - s[1], dz = w[1] + s[5] * dt - s[2], d = Math.hypot(dx, dz), dh = wrap(w[2] + s[6] * dt - s[3]); if (d > 4) this.ex = this.ez = this.eh = 0; else if (d > 0.03 + v * dt * 0.18 || Math.abs(dh) > 0.3) { this.ex += dx; this.ez += dz; this.eh = wrap(this.eh + dh); } }
    this.was = [s[1], s[2], s[3]]; const k = Math.exp(-dt * 7); this.ex *= k; this.ez *= k; this.eh *= k; const o = s.slice(); o[1] += this.ex; o[2] += this.ez; o[3] += this.eh; return o;
  }
}

export class Friend {
  constructor(id) { this.id = id; this.b = new Body(-500, -500); this.track = new Track(); this.track.heard = performance.now() / 1000; this.name = ''; this.colour = '#2f7fd6'; this.car = null; this.pts = 0; this.v = null; this.seen = false; }
  get away() { return performance.now() / 1000 - this.track.heard > 2.5; }
  step(dt, now) {
    const { b, track } = this; b.save(); track.step(dt, now); const s = track.pose(dt); if (!s) return; const jump = Math.hypot(s[1] - b.x, s[2] - b.z) > 3 + b.speed * 0.1; [b.x, b.z, b.h, b.vx, b.vz, b.r, b.slip, b.steer, b.ax, b.scrub] = s.slice(1, 11); b.h = b.prev.h + wrap(b.h - b.prev.h); b.dr = s[11]; b.dw = s[12]; b.braking = !!s[13]; b.hot = clamp(s[15] || 0, 0, 3); b.stop = s[16] ? 1 : 0; b.gas = s[17] ? 1 : 0; b.hit = 0; if (jump) b.save();
  }
}

export class Net {
  // on: { join(friend), leave(friend), hello(friend), items(friend, list), carts(friend, list), restock(friend), chat(friend, text), sky(name, friend), world(), change() }
  constructor(on) { this.on = on; this.friends = new Map(); this.code = ''; this.room = null; this.state = 'off'; this.note = ''; this.t = 0; this.sky = ''; this.bold = false; this.key = Math.random(); this.me = { name: '', colour: '#e0401f', car: false }; }
  get live() { return !!this.room; }
  set(state, note = '') { this.state = state; this.note = note; this.on.change(); }
  async join(code, again = 0) {
    if (again) { const old = this.room; this.room = null; await old?.leave().catch(() => {}); if (this.code !== code) return; } else await this.leave(); this.code = code; this.tries = again; this.set(again ? this.state : 'joining', again ? this.note : ''); const run = (this.run = {}); let lib, turn = []; try { [lib, turn] = await Promise.all([import('trystero'), relay()]); } catch { if (this.run === run) { this.code = ''; this.set('off', 'Could not load multiplayer. Check your internet and try again.'); } return; } if (this.run !== run) return;
    const room = (this.room = lib.joinRoom({ appId: VERSION, password: 'ludhak:' + code, maxUsers: MAXP, identity: 'none', ...(turn.length ? { turnConfig: turn } : {}), relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, code)); this.synced = false; if (!again) { this.since = performance.now(); this.on.world(); }
    const meet = (id) => { let f = this.friends.get(id); if (f || this.room !== room || this.friends.size >= MAXP - 1 || !room.getPeers()[id]) return f; f = new Friend(id); this.friends.set(id, f); this.fast(room, f); this.hello(id); const held = this.on.held(); if (held.length) this.say('items', held, { target: id }); this.tries = 0; this.set('on'); this.on.join(f); return f; };
    const act = {}; for (const k of ['hello', 'items', 'carts', 'restock', 'ask', 'pose', 'race', 'done', 'horn', 'contest', 'chat', 'sky', 'foot']) act[k] = room.makeAction(k); this.act = act; const from = (fn) => (d, { peerId }) => { const f = meet(peerId); // khabar, judne ki soochna se pehle bhi aa sakti hai
      if (f && this.room === room) try { fn(f, d); } catch (e) { console.warn('net: ignored a bad message', e); } };
    act.hello.onMessage(from((f, d) => { const first = !f.seen; f.name = cleanName(d?.name); if (/^#[0-9a-f]{6}$/i.test(d?.colour)) f.colour = d.colour; const car = !!d?.car, kind = car ? clamp(d?.kind | 0, 0, 1) : 0, swap = f.car !== car || f.kind !== kind; f.car = car; f.kind = kind; f.rim = clamp(d?.rim | 0, 0, 3); f.blue = !!d?.blue; f.look = LOOKS.map((n, i) => clamp(d?.look?.[i] | 0, 0, n)); f.seen = true; f.since = this.age() - (Number(d?.age) || 0); this.on.hello(f, first || swap); this.agree(f, d); if (!this.synced && Number(d?.age) > this.age() + 0.25) { this.synced = true; this.say('ask', 1, { target: f.id }); } this.on.change(); }));
    act.items.onMessage(from((f, d) => Array.isArray(d) && d.length < 2000 && this.on.items(f, d))); act.carts.onMessage(from((f, d) => Array.isArray(d) && d.length < 40 && this.on.carts(f, d))); act.restock.onMessage(from((f) => this.on.restock(f))); act.contest.onMessage(from((f, d) => { if (d?.quit === true) this.on.quit(f); else if (Number.isInteger(d?.go) && d.go > 0 && d.go < MAXP) this.on.contest(f, d.go, clamp(d.n | 0, 2, MAXP)); else if (Number.isFinite(d?.pts) && d.pts >= 0 && d.pts < 1e8) this.on.scored(f, Math.round(d.pts)); }));
    act.pose.onMessage(from((f, d) => this.pose(f, d))); act.horn.onMessage(from((f) => { const t = performance.now(); if (t - (f.honk || 0) < 180) return; f.honk = t; this.on.horn(f); }));
    act.chat.onMessage(from((f, d) => { const t = performance.now(), text = cleanText(d); if (!text || t - (f.spoke || -1e4) < 250) return; f.spoke = t; this.on.chat(f, text); }));
    act.foot.onMessage(from((f, d) => Array.isArray(d) && d.length === 5 && d.every((v) => Number.isFinite(v)) && Math.abs(d[0]) < 90 && Math.abs(d[1]) < 90 && Math.abs(d[3]) < 3 && this.on.foot(f, d)));
    act.sky.onMessage(from((f, d) => SKY.test(d) && this.on.sky(d, f)));
    act.ask.onMessage(from((f, d) => { if (d === 2) return this.hello(f.id); const w = this.on.snapshot(); if (w.items.length) this.say('items', w.items, { target: f.id }); this.say('carts', w.carts, { target: f.id }); }));
    act.race.onMessage(from((f, d) => { const l = d?.line; if (Array.isArray(l) && l.length <= MAXP && l.every((v) => typeof v === 'string') && l.includes('')) this.on.race(f, l.map((v) => (v === '@' ? f.id : v)), !!d.wet); })); act.done.onMessage(from((f, d) => Number.isFinite(d) && this.on.done(f, d)));
    room.onPeerJoin(({ peerId }) => meet(peerId));
    room.onPeerLeave(({ peerId }) => { const f = this.friends.get(peerId); if (!f || this.room !== room) return; this.friends.delete(peerId); f.dc?.close(); this.on.leave(f); this.on.change(); });
    room.onError((e) => { if (this.room !== room) return; if (e.code === 'room-full') this.leave(`Room ${code} is full (${MAXP} players).`); else if (e.code === 'peer-connect-failed' && !this.friends.size && this.tries < 3) { this.set(this.state, this.tries ? BLOCKED : 'Trouble reaching your friend. Trying again…'); const n = this.tries + 1; setTimeout(() => { if (this.room === room && !this.friends.size) this.join(code, n); }, 300 + Math.random() * 900); } // pehli koshish fail: khud dobara, jagah aur dukaan waise hi
      else if (e.code === 'peer-connect-failed') this.set(this.state, BLOCKED); else if (e.code === 'relay-failed' && !this.friends.size) this.note = ''; });
    setTimeout(() => { if (this.room !== room || this.state !== 'joining') return; const open = Object.values(lib.getRelaySockets()).some((s) => s.readyState === 1); this.set(open ? 'on' : 'joining', open ? '' : 'Still trying to reach the meeting servers. Check your internet.'); }, 4000);
  }
  // jagah ke liye alag, "kho jaye to jaane do" channel: purani khabar ka intezaar karne se gaadi atakti hai
  fast(room, f) { try { const pc = room.getPeers()[f.id]?.connection; if (!pc) return; const dc = (f.dc = pc.createDataChannel('pose', { ordered: false, maxRetransmits: 0, negotiated: true, id: 777 })); dc.binaryType = 'arraybuffer'; dc.onmessage = (e) => this.pose(f, e.data); } catch { f.dc = null; } }
  pose(f, d) { const buf = d instanceof ArrayBuffer ? d : d?.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : null; if (!buf || buf.byteLength !== N * 8) return; const s = Array.from(new Float64Array(buf)); if (!s.every((v) => Number.isFinite(v) && Math.abs(v) < 1e8) || Math.abs(s[1]) > 90 || Math.abs(s[2]) > 90 || Math.hypot(s[4], s[5]) > 200) return; f.track.push(s, performance.now() / 1000); if (f.pts !== s[14]) { f.pts = Math.max(0, Math.round(s[14])); this.on.change(true); } }
  // dost theek usi pal nikal jaye to bhejna fail hota hai: usse khel par asar nahi padna chahiye
  say(k, d, o) { try { this.act?.[k].send(d, o)?.catch?.(() => {}); } catch { /* dost ja chuka */ } }
  age() { return (performance.now() - this.since) / 1000; }
  // sab ek hi duniya mein: din-raat ya mausam alag ho to jisne jaan-boojhkar badla uska, warna room mein pehle se baithe ka chalega.
  // Do log ulta-ulta na badal lein, isliye har jodi mein faisla sirf ek karta hai (chhoti key wala)
  agree(f, d) { if (!SKY.test(d?.sky) || !this.sky || d.sky === this.sky || !(this.key < Number(d.key))) return; const theirs = !!d.bold !== this.bold ? !!d.bold : (Number(d.age) || 0) > this.age(); if (theirs) this.on.sky(d.sky, f); else this.say('sky', this.sky, { target: f.id }); }
  chat(text) { const t = cleanText(text); if (t) this.say('chat', t); return t; }
  tellSky(sky) { if (this.friends.size) this.say('sky', sky); }
  hello(target) { this.say('hello', { ...this.me, sky: this.sky, bold: this.bold, key: this.key, age: Math.round(this.age() * 100) / 100 }, target ? { target } : undefined); }
  tell(me) { const n = { name: cleanName(me.name), colour: me.colour, car: !!me.car, kind: me.kind | 0, rim: me.rim | 0, blue: !!me.blue, look: me.look }; if (JSON.stringify(n) === JSON.stringify(this.me)) return; this.me = n; if (this.friends.size) this.hello(); this.on.change(); }
  // har frame: apni jagah bhejo, doston ki khabrein baanto
  tick(dt, b, pts, news, carts) {
    if (!this.friends.size) { if (news) news.length = 0; return; } if ((this.nag = (this.nag || 0) + dt) > 1) { this.nag = 0; for (const f of this.friends.values()) if (!f.seen) this.say('ask', 2, { target: f.id }); } // jiska naam-rang nahi aaya usse dobara poocho
    if (news?.length) this.say('items', news.splice(0)); this.t += dt; if (this.t < RATE) return; this.t = this.t % RATE; const c = carts(); if (c.length) this.say('carts', c);
    const m = new Float64Array(N); m.set([performance.now() / 1000, b.x, b.z, b.h, b.vx, b.vz, b.r, b.slip, b.steer, b.ax, b.scrub, b.dr, b.dw, b.braking ? 1 : 0, pts, b.hot || 0, b.stop ? 1 : 0, b.gas ? 1 : 0]); for (const f of this.friends.values()) { if (f.dc?.readyState === 'open') { if (f.dc.bufferedAmount < 4000) f.dc.send(m); } else this.say('pose', m, { target: f.id }); }
  }
  // race sabke liye ek saath. Har dost ko line uske hisaab se jaati hai: '' matlab tum, '@' matlab main (library apni pehchaan nahi batati)
  race(wet) { const l = [...[...this.friends.values()].filter((f) => f.seen && !f.away).map((f) => f.id), '']; if (l.length < 2) return null; for (let i = l.length - 1; i; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } for (const id of l) if (id) this.say('race', { line: l.map((v) => (v === id ? '' : v || '@')), wet: !!wet }, { target: id }); return l; }
  done(t) { if (this.friends.size) this.say('done', Math.round(t * 1000) / 1000); }
  // drift contest sabke liye ek saath. go: plaza mein kaunsi jagah
  contest() { const l = [...this.friends.values()].filter((f) => f.seen && !f.away); l.forEach((f, i) => this.say('contest', { go: i + 1, n: l.length + 1 }, { target: f.id })); return l; }
  // race ya contest beech mein chhoda: baaki log intezaar na karein
  quit() { if (this.friends.size) this.say('contest', { quit: true }); }
  scored(pts) { if (this.friends.size) this.say('contest', { pts }); }
  horn() { if (this.friends.size) this.say('horn', 1); }
  restock() { if (this.friends.size) this.say('restock', 1); }
  async leave(note = '') { const r = this.room; this.run = null; this.room = null; const fs = [...this.friends.values()]; this.friends.clear(); for (const f of fs) { f.dc?.close(); this.on.leave(f); } this.code = ''; if (r || this.state !== 'off' || note) this.set('off', note); if (r) { this.on.alone(); await r.leave().catch(() => {}); } }
}
