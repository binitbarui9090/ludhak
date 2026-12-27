// Pahiyon ke neeche kya hai. Isi se tay hota hai ki drift kaisa sunai dega.
import { onLawn } from './grass.js'; import { inFord, inPit, outdoors } from './plan.js'; import { depth } from './puddle.js'; import { RAIN } from './night.js';
export const ground = (x, z) => !outdoors(x, z) ? 'floor' : inPit(x) ? (inFord(x, z) > 0.05 ? 'wet' : 'sand') : onLawn(x, z) ? 'grass' : RAIN || depth(x, z) > 0.12 ? 'wet' : 'road';
