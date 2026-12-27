# Graphics overhaul: roadmap and progress

Ludhak is an original game. Map, name, signs and packaging are its own.

## Baseline (commit a10cd43, Apple M5, 1920×1080, headless Brave, no fps cap)

| | Typical frame | 95th percentile |
|---|---|---|
| Sharpest | 5.9 ms (169 fps) | 9.4 ms |
| Auto | 5.5 ms (182 fps) | 9.2 ms |

Download before the game opens: 6.9 MB.

### What looked weak

1. No outside world. The windows showed one flat, soft photo of a forest.
2. The front doors were a white glowing rectangle.
3. No road, terrain, buildings or vegetation, so a drift game had no road to drift on.
4. The Supra lost its shape in shade: black paint with little to reflect.
5. Floors repeated visibly, and the plaza washed out to white in the sun.

### What already worked, and stays

Forward renderer, baked light grid, two-part sun shadow, half-size AO, light shafts, own post pass,
three detail levels, occlusion culling, quality that adapts to the monitor.

## Budget

- Typical frame at 1920×1080: 8 ms or less, inside and outside.
- Extra download before the game opens: 3.5 MB or less.
- No new runtime dependency.

## Phases

1. **Environment**: open doors, a drift circuit round the building, car park, terrain, trees, grass, town, sky.
2. **Lighting**: one sun for sky, shadow and light; sky light outdoors; haze with distance.
3. **Car**: paint, glass, wheels, headlights, reflections of wherever the car is.
4. **Materials**: asphalt, paint lines, paving, grass, less repetition indoors.
5. **Post**: exposure that settles between indoors and outdoors, bloom and grade tuned for both.
6. **Optimisation**: measure each phase, then cut.

## Decisions

- Physics is flat, so everything drivable is flat. Hills start behind the fence.
- Multiplayer accepts positions up to 90 m from the centre. The site stays inside that.
- The renderer stays. No WebGPU move: every custom shader would need rewriting.

## Progress

**Phase 1, environment.** `plan.js` holds the measurements, `site.js` the grounds, `nature.js` trees, grass and
ground materials, `town.js` the buildings. The south wall now has two real openings. All of it is built from code,
apart from the covered cars and the scanned surfaces.

**Phase 2, lighting.** The sky's sun and the shadow sun share one direction. The static shadow map covers the whole
site (6144×3584, drawn only when something changes). Outdoors, sky and ground colours replace the baked grid.
Exposure eases between indoors and outdoors.

**Phase 3, car.** Darker base under a sharper clearcoat, fine metal flakes up close, sky reflections outdoors,
headlight glow on the floor.

**Phase 4, materials.** Asphalt, grass and paving use two scales so they do not repeat, with fine grain near the
camera. Puddles on the road, worn paint lines. Indoor floors got wear and less visible repetition.

**Phase 5, post.** Outdoor contrast, saturation and haze have their own values. Reflections on the floor use more samples.

**Phase 6, optimisation.** Outdoor materials skip the indoor light lookup, trees are grouped by side so unseen
ones are not drawn, and the outside is hidden when no door or window shows it.

### Bugs found on the way

- Outer walls vanished from the road, because the culling treated them as unseen interior.
- Leaves turned white against the sun: normals facing away from the eye pushed Fresnel to full.

### Result (release build, same route and machine, old and new running in turn)

| | Typical frame | 95th percentile |
|---|---|---|
| Old, Auto | 5.3 ms (189 fps) | 8.3 ms |
| New, Sharpest | 6.3 ms (159 fps) | 9.2 ms |
| New, Auto | 7.0 ms (143 fps) | 9.9 ms |

Download before the game opens: 7.7 MB (was 6.9). At 10 Mbps the menu opens in 9.7 s (was 8.6).

Not tested: a real phone, a fanless laptop after long play.

## After the overhaul (night of 26 Dec 2026)

- Time and weather: day, sunset, night, each clear or in rain (`night.js`, `rain.js`, `puddle.js`).
- Real scanned plants for trees, bushes and flowers, and grass that follows the camera (`nature.js`, `grass.js`).
- Edge smoothing in the final pass (`edge` in `post.js`). 4x MSAA averages raw HDR brightness, so white next to
  black still looked stair-stepped. It works on displayed brightness, only where contrast is high. Measured cost:
  0.2 ms indoors, 0.3 ms outdoors.

Each step was measured before and after; the main results are above.

## Dust Basin (`basin.js`)

A desert valley west of the road, all made in code, no extra download.

- Rock: one 1024 px crack texture baked on the GPU at load, projected from three sides on cliffs and boulders, with layered colour.
- Shadow and contact darkening of still things: baked once into a 1536 px top-down map, so they cost one texture read.
- Rust: one noise mask drives colour, roughness and metalness together, so bare metal shines and rust does not.
- Pool: the shop's mirror pass is reused while the camera is in the basin, so there is never a second mirror.
- Dust: a box volume with height falloff in the existing fog pass. Fire is HDR, so the existing bloom does the glow.
- Cost at 1920x1080 without a frame cap: 192 to 197 fps in the basin, 174 to 178 on the road.

## Realism pass (26 Dec 2026)

Already in the game and kept: detailed Supra, scanned trees, clear-coat paint, light through leaves, two shadow levels, brick and rust surfaces, bloom.

New:

| Effect | Where | Runs |
|---|---|---|
| Live reflections on the car, one cube face at a time | `probe.js`, `car.js` | quality 3 and up |
| Fine scratches in the clear coat | `car.js` | close to the camera |
| Parallax occlusion on the asphalt, about 7 mm deep | `nature.js` (`DEEP`) | quality 3 and up, within 7.5 m |
| Mirror reflections in road puddles | `nature.js`, `wetAhead` in `puddle.js` | quality 3 and up, only when water is ahead or it rains |
| Wave simulation, 256×256 over 12 m around the player | `ripple.js` | only while something touches water |
| Ford at the basin entrance | `basin.js`, `FORD` in `plan.js` | always |
| Volumetric tire smoke, half resolution | `airMat` in `fx.js` | while there is smoke; thinner in front of the car during play |
| Heat haze over fires and the exhaust | `heat()` in `post.js` | quality 2 and up |
| Sunbeams | `rays()` in `post.js` | sun in view, not at night or in rain |
| Beams under street lamps and headlights | `VOL` in `post.js` | sunset and night |
| Motion blur per object | `blur()` in `post.js` | quality 2 and up |
| Photo-scanned boulders | `basin.js`, loaded after the game opens | always |
| Film colour grade per time of day | `TIME.film` in `night.js` | always |

## Morning (27 Dec 2026)

| What | Where |
|---|---|
| Morning: HDR sunrise sky drawn on the GPU, also used as image-based light | `sunrise.js`, `SUNRISE` in `night.js` |
| Palms with alpha-cut fronds | `palms.js`, `site.js` |
| Towers with gaps, so the sun and its beams come through | `towers.js` |
| Cracks in the asphalt, puddles left after the rain | `nature.js` |
| Droplets thrown up by the wheels, flight computed on the GPU | `splash.js`, `wade` in `puddle.js` |
| Uncovered clear-coat cars in the car park | `showroom` in `site.js` |
| Leather seats, stronger brake lights with a red glow on wet road | `car.js` |
| The driver, who can get out and walk; friends in the room see her | `driver.js`, `foot` in `net.js` |

Cost at top quality, 1920×1080, Apple M5, ms per frame, best of 4:

| | shop | car park | ring | east road | gate | basin |
|---|---|---|---|---|---|---|
| Previous version, day | 10.5 | 7.6 | 6.7 | 8.8 | 6.7 | 5.8 |
| This version, day | 10.1 | 7.0 | 6.7 | 8.3 | 6.9 | 5.4 |
| This version, morning | 10.6 | 7.3 | 6.9 | 9.0 | 7.5 | 5.7 |
