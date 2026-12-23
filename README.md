# Ludhak

A small browser game: an empty supermarket, a smooth floor, and nobody to stop you. Take a trolley and catch what falls off the shelves, or take the mini Supra and chain drifts.

**Play it: https://ludhak.netlify.app**

Ludhak is an original game with its own name, shop layout, signs, packaging and code.

## The shop

One building, 54 by 60 metres, with a small map in the corner while you drive.

- Groceries: shelves, fridges, checkouts and a juice stand with a pond
- Warehouse: pallet racks with boxes and drums that fall when you hit them
- Plaza: a glass roof and a wide open floor with rings to drift around
- Garden: plant benches under paper lanterns
- Knock it down: tin pyramids to drive through

## Controls

| Key | Action |
|---|---|
| W A S D or arrows | Drive |
| Shift | Hold in a turn to drift, steer to set the angle, hold the other way to swing across |
| R | Restart and restock |
| M | Sound on or off |
| Esc | Menu (handling, steering and drift angle) |

Phones get on-screen buttons.

## Drift points

- Points grow with speed and angle. The counter turns yellow at a good angle (24 to 50 degrees), where they grow twice as fast.
- Hold a good angle for most of a long drift to get a perfect drift.
- Swing straight into the other direction, or start again within 1.5 seconds, to raise the multiplier (up to 8).
- A full circle in one drift is a donut and adds 300 points.
- Passing close to a shelf and knocking things over add points. A crash ends the chain without the multiplier.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the site to `dist`.

## How it works

- `src/physics.js`: trolley driving and drift
- `src/score.js`: drift points and chains
- `src/car.js`, `src/trolley.js`: the two rides
- `src/tumble.js`: falling items and the open basket (Rapier)
- `src/shop.js`, `src/products.js`: the supermarket and its packaging
- `src/wing.js`: the warehouse, plaza, garden and tin pyramids, built in code
- `src/bar.js`: the juice stand, with its wood, water and paper lanterns generated in code
- `src/gi.js`: bounce light, traced on the GPU while loading
- `src/sun.js`: sunlight shadows, one fixed map for the shop and a small live one around the trolley
- `src/post.js`: ambient occlusion, fog, bloom and ACES tone mapping, combined in one final pass
- `src/cull.js`, `src/lod.js`: skip whatever shelves and walls hide, and use lighter models far away
- `src/ready.js`: prepares shaders and textures during loading, so nothing stalls while driving
- `src/sound.js`: all sounds, generated in the browser
- `src/config.js`: sound, steering and colour settings

## Credits

Some 3D models are CC BY 4.0 and need visible credit. See [CREDITS.md](CREDITS.md).
