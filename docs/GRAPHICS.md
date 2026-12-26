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
