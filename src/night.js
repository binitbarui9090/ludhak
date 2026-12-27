// Raat ka mode. Roshni shuru mein bake hoti hai, isliye din-raat badalne par page dobara khulta hai aur chalte waqt koi kharcha nahi badhta.
// Yahan: street lamps ki jagah, raat ki roshni ka GLSL aur saare "din vs raat" number.
import { RING, SHOP, OPEN } from './plan.js';
const kept = (k) => { try { return localStorage.getItem('ludhak.' + k); } catch { return null; } };
// room ka link mausam bhi batata hai (#room=ABC234&sky=night-rain), taaki sab dost ek hi sadak par hon
const told = /sky=(morning|day|sunset|night)-(clear|rain)/.exec(location.hash), clock = told ? told[1] : kept('time');
export const NIGHT = clock === 'night', DUSK = clock === 'sunset', HOUR = NIGHT ? 'night' : DUSK ? 'sunset' : clock === 'morning' ? 'morning' : 'day', RAIN = (told ? told[2] : kept('weather')) === 'rain';
// subah: suraj abhi nikla hai, aur ek ghanta pehle baarish hui thi (sadak geeli, pakad sookhi wali hi)
export const MORN = HOUR === 'morning' && !RAIN;
export const skyName = (hour = HOUR, rain = RAIN) => `${hour}-${rain ? 'rain' : 'clear'}`;
// suraj kahan hai: shaam ko wahi disha, par kshitij ke paas (lambi chhaya)
export const SUNWAY = MORN ? [-35.3, 7.9, 14.3] : DUSK ? [-34.97, 8.71, 14.2] : [-32, 17.5, 13];
const west = RING.x - RING.hx + RING.w, east = RING.x + RING.hx - RING.w, south = RING.z + RING.hz - RING.w, IN = RING.w + 0.9;
// [x, z, bahu ki disha]
export const LAMPS = [...[-28, -4, 20].flatMap((z) => [[west + 0.9, z, Math.PI], [east - 0.9, z, 0]]), ...[-2, 28].map((x) => [x, RING.z - RING.hz + IN, Math.PI / 2]), ...[-10, 30].map((x) => [x, south - 0.9, -Math.PI / 2]), ...[-15, 14.8, 43].map((x) => [x, 48.2 + (x === 14.8 ? 9 : 5), 0])];
export const heads = LAMPS.map(([x, z, a]) => [x + Math.cos(a) * 1.5, 5.95, z - Math.sin(a) * 1.5]), f = (v) => { const s = (+v).toFixed(3); return s.includes('.') ? s : s + '.'; }, v3 = (a) => `vec3( ${a.map(f).join(', ')} )`;
const AMBER = [1.3, 0.86, 0.46];
// khuli hawa mein kisi jagah kitni roshni: aasmaan + lamps + dukaan ki khidkiyon aur darwazon se girti roshni
export const AIR = NIGHT ? /* glsl */`
vec3 giSky( vec3 n ) { float y = n.y * .5 + .5; return mix( vec3( .012, .014, .016 ), vec3( .05, .085, .17 ), y ) * .95; }
float giLamp( vec3 l, vec3 p, vec3 n ) { vec3 d = l - p; float r2 = dot( d, d ) + .4, ir = inversesqrt( r2 ), c = max( d.y * ir, 0. ); return c * c * ( .22 + .78 * max( dot( d, n ) * ir, 0. ) ) / r2; }
vec3 giAir( vec3 p, vec3 n ) { vec3 c = giSky( n ); float s = ${heads.map((h) => `giLamp( ${v3(h)}, p, n )`).join(' + ')}; c += ${v3(AMBER.map((v) => v * 78))} * s;
float w = max( ${f(SHOP.x0)} - p.x, 0. ), e = max( p.x - ${f(SHOP.x1)}, 0. ), g = 0.;
if ( w > 0. ) g += exp( - w * .2 ) * smoothstep( ${f(SHOP.z0 - 3)}, ${f(SHOP.z0 + 4)}, p.z ) * smoothstep( ${f(SHOP.z1 + 3)}, ${f(SHOP.z1 - 4)}, p.z ) * ( .35 + .65 * max( n.x, 0. ) + .25 * n.y );
if ( e > 0. ) g += exp( - e * .2 ) * smoothstep( -12., -5., p.z ) * smoothstep( 30., 23., p.z ) * ( .35 + .65 * max( - n.x, 0. ) + .25 * n.y );
float dz = p.z - ${f(SHOP.z1)}; if ( dz > 0. ) { ${OPEN.map((o) => `{ float q = abs( p.x - ${f((o.a + o.b) / 2)} ) / ( ${f((o.b - o.a) / 2 + 1.5)} + dz * .45 ); g += exp( - q * q - dz * .17 ) * 1.5 * ( .4 + .4 * max( - n.z, 0. ) + .4 * max( n.y, 0. ) ); }`).join(' ')} }
c += vec3( .62, .7, .74 ) * max( g, 0. );
float tw = max( smoothstep( 64., 78., p.x ), smoothstep( 88., 100., p.z ) ); return c + vec3( .5, .34, .17 ) * tw * exp( - max( p.y - 1., 0. ) * .42 ); }` : /* glsl */`
vec3 giSky( vec3 n ) { float y = n.y * .5 + .5; return ${MORN ? 'mix( vec3( .17, .12, .1 ), mix( vec3( .66, .46, .44 ), vec3( .32, .47, .76 ), y ), smoothstep( .12, .8, y ) ) + vec3( .8, .4, .17 ) * pow( max( dot( n, vec3( -.91, .2, .37 ) ) * .62 + .38, 0. ), 2. )' : DUSK && !RAIN ? 'mix( vec3( .15, .12, .12 ), mix( vec3( .52, .44, .56 ), vec3( .44, .5, .82 ), y ), smoothstep( .12, .8, y ) ) * 1.02 + vec3( .66, .33, .15 ) * pow( max( dot( n, vec3( -.9, .18, .37 ) ) * .62 + .38, 0. ), 2. )' : RAIN ? 'mix( vec3( .17, .18, .17 ), vec3( .74, .82, .92 ), smoothstep( .12, .95, y ) ) * .8' : 'mix( vec3( .21, .22, .15 ), mix( vec3( .8, .92, 1.08 ), vec3( .82, 1.12, 1.62 ), y ), smoothstep( .12, .8, y ) ) * .82'}; }
vec3 giAir( vec3 p, vec3 n ) { return giSky( n ); }`;
// geeli aur sookhi sadak par lamps ki lambi chamak
export const STREAK = NIGHT ? /* glsl */`{ vec3 sv = normalize( vE - cameraPosition ), sn = normalize( vec3( e2n.x * .35, 1., e2n.y * .35 ) ), sr = reflect( sv, sn ); vec2 sh = normalize( sr.xz ); float sa = mix( .16, .014, ew ), sb = mix( .34, .05, ew ), sk = 0.;
${heads.map((h) => `{ vec3 q = ${v3(h)} - vE; float l2 = dot( q, q ); q *= inversesqrt( l2 ); vec2 qh = normalize( q.xz ); float a = ( sh.x * qh.y - sh.y * qh.x ) / sa, b = ( sr.y - q.y ) / sb; sk += step( 0., dot( sh, qh ) ) * exp( - a * a - b * b ) / ( 1. + l2 * .004 ); }`).join('\n')}
outgoingLight += ${v3(AMBER)} * sk * mix( .05, 3.2, ${RAIN ? 'ew' : 'smoothstep( .8, 1., ew )'} ); }` : '';
const DAY = NIGHT ? {
  sky: { k: 1.15 }, haze: [0.03, 0.045, 0.085, 0.0042], sun: [0x9db9ff, 0.55], bake: { top: 0x1c2c4c, side: 0x27324a, ground: 0x0b0d0f, k: 0.5 }, glow: 1.6,
  fog: { den: 0.0045, amb: [0.1, 0.125, 0.15], sun: [0.3, 0.4, 0.62] }, out: { room: [[-100, -2, -70], [100, 24, 110]], den: 0.0042, amb: [0.035, 0.055, 0.105], sun: [0.35, 0.5, 0.85] },
  exposure: 1.12, sunny: 1.62, bloom: [0.11, 0.8, 1.6], bulb: 16, sign: 3.4, smoke: 0.3, beam: 0.3, tint: [0.98, 1, 1.04],
} : { sky: { k: 2.1 }, haze: [1.02, 1.2, 1.38, 0.0021], sun: [0xfff1df, 7.5], bake: { top: 0x9cc4f2, side: 0xe3ecee, ground: 0x7f8a62, k: 2.3 }, glow: 1,
  fog: { den: 0.0032, amb: [0.27, 0.33, 0.36], sun: [11, 10, 9] }, out: { room: [[-100, -2, -70], [100, 24, 110]], den: 0.0016, amb: [0.4, 0.56, 0.74], sun: [6, 5.5, 5] },
  exposure: 0.96, sunny: 0.78, bloom: [0.07, 0.75, 1.8], bulb: 0.7, sign: 0.9, smoke: 1, beam: 0.22, tint: [1.045, 1.005, 0.95] };
// baarish: suraj badal ke peeche, dhund ghani, aasmaan dhoosar
const SUNSET = { ...DAY, sky: { k: 1.02 }, haze: [0.56, 0.33, 0.31, 0.003], sun: [0xffc194, 6], bake: { top: 0x7f8fc8, side: 0xe0b7a4, ground: 0x6a5c50, k: 1.5 }, glow: 1.5,
  fog: { den: 0.0036, amb: [0.24, 0.24, 0.3], sun: [10, 6.2, 3.4] }, out: { room: [[-100, -2, -70], [100, 24, 110]], den: 0.0022, amb: [0.32, 0.25, 0.34], sun: [6, 2.7, 1.1] },
  exposure: 1, sunny: 1.06, bloom: [0.09, 0.78, 1.7], bulb: 9, sign: 1.8, smoke: 0.8, beam: 0.26, tint: [1.03, 0.985, 0.985] };
const SUNRISE = { ...DAY, sky: { k: 1 }, haze: [0.8, 0.53, 0.44, 0.0026], sun: [0xffbd8c, 6], bake: { top: 0x6f8fc8, side: 0xe8b090, ground: 0x6a5546, k: 1.6 }, glow: 1.3,
  fog: { den: 0.0036, amb: [0.25, 0.25, 0.29], sun: [11, 6.4, 3.2] }, out: { room: [[-100, -2, -70], [100, 24, 110]], den: 0.0022, amb: [0.32, 0.27, 0.32], sun: [7, 3.4, 1.5] },
  exposure: 1, sunny: 0.96, bloom: [0.1, 0.8, 1.7], bulb: 6, sign: 1.6, smoke: 0.85, beam: 0.24, tint: [1.025, 0.995, 0.975] };
// aasmaan mein suraj ka gola: roshni ki disha se 4 degree neeche, taaki chalaate hue bhi dikhe
export const SUNSEEN = MORN ? [-35.3, 5.1, 14.3] : SUNWAY;
export const TIME = MORN ? SUNRISE : DUSK && !RAIN ? SUNSET : !RAIN ? DAY : NIGHT ? { ...DAY, haze: [0.026, 0.033, 0.047, 0.0085], sun: [0xaab4c4, 0.05], out: { ...DAY.out, den: 0.008, amb: [0.05, 0.062, 0.085], sun: [0.1, 0.12, 0.16] }, sunny: 1.75, beam: 0.36, tint: [0.98, 1, 1.03] }
  : { ...DAY, sky: { k: 1.5 }, haze: [0.62, 0.72, 0.8, 0.0062], sun: [0xd6dee6, 0.8], bake: { top: 0x8d979f, side: 0xa9b0b4, ground: 0x5d6258, k: 1.7 }, fog: { den: 0.0036, amb: [0.24, 0.28, 0.31], sun: [0.9, 0.95, 1] }, out: { ...DAY.out, den: 0.0036, amb: [0.42, 0.49, 0.55], sun: [0.5, 0.55, 0.6] }, glow: 1.5, exposure: 1.16, sunny: 0.98, bulb: 3, sign: 1.4, tint: [0.98, 1, 1.025], ...(DUSK ? { sky: { k: 1.15 }, haze: [0.42, 0.39, 0.46, 0.0068], sun: [0xe8b9a0, 0.6], bake: { top: 0x74798f, side: 0x978c93, ground: 0x4d4b4a, k: 1.3 }, out: { ...DAY.out, den: 0.004, amb: [0.32, 0.3, 0.38], sun: [0.55, 0.4, 0.36] }, sunny: 1.12, bulb: 9, sign: 2, tint: [1, 0.99, 1.02] } : {}) };
// ghaati ki dhool: ghanapan, chhaya ka rang, suraj ki taraf ka rang
TIME.dust = RAIN ? [0.004, NIGHT ? [0.02, 0.022, 0.03] : [0.3, 0.29, 0.28], [0.05, 0.05, 0.05]] : NIGHT ? [0.011, [0.028, 0.025, 0.03], [0.05, 0.05, 0.07]] : MORN ? [0.012, [0.38, 0.2, 0.14], [1.5, 0.7, 0.28]] : DUSK ? [0.0135, [0.36, 0.17, 0.12], [1.5, 0.62, 0.22]] : [0.0085, [0.5, 0.27, 0.14], [1.15, 0.62, 0.3]];
// filmi rang (chhaya, roshni), suraj ki kiranon ka rang aur zor, hawa mein lamp ki roshni
TIME.film = MORN ? [[0.9, 1.01, 1.07], [1.07, 1, 0.9]] : NIGHT ? [[0.9, 1, 1.16], [1.06, 1, 0.92]] : DUSK ? [[0.96, 0.99, 1.08], [1.07, 1, 0.9]] : [[0.93, 1.01, 1.09], [1.05, 1.005, 0.94]];
TIME.rays = RAIN || NIGHT ? 0 : MORN ? 0.62 : DUSK ? 0.5 : 0.7; TIME.rayC = MORN ? [2.5, 1.2, 0.5] : DUSK ? [2.4, 1.15, 0.42] : [1.7, 1.45, 1.05]; TIME.lamp = NIGHT ? (RAIN ? 0.05 : 0.034) : DUSK ? 0.014 : 0;
