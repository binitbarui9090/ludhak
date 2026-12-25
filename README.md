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
| R | Restart and restock (in a room: back to the start) |
| M | Sound on or off |
| Esc | Menu (handling, graphics, steering and drift angle) |

Phones get on-screen buttons.

## Play with friends

Press **Play with friends** (or **Invite** while driving) and send the link. Up to 6 players share one shop: you see each other drive, bump into each other, and see the same things fall.

- Browsers connect straight to each other over WebRTC, using [Trystero](https://github.com/dmotz/trystero). There is no game server and no account. Public Nostr relays only help the browsers find each other.
- Players in a room can see each other's internet address, so share the link only with people you know.
- A few strict networks block direct connections. Another Wi-Fi or mobile data usually works.
- In a room, R takes you back to the start. **Restart and restock** in the menu refills the shop for everyone.

## Graphics

The menu has Auto, Fastest and Sharpest. Auto measures the computer and the screen's refresh rate.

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
- `src/net.js`: rooms, players and smooth movement between updates
- `src/pool.js`: draws matching far-away packets in one go
- `src/cull.js`, `src/lod.js`: skip whatever shelves and walls hide, and use lighter models far away
- `src/assets.js`: loads models and textures; the shop opens with small sky and floor pictures, and the full ones replace them in the background
- `vite.config.js`: ships the physics engine as a separate compressed file
- `src/ready.js`: prepares shaders and textures during loading, so nothing stalls while driving
- `src/sound.js`: all sounds, generated in the browser
- `src/config.js`: sound, steering and colour settings

## Credits

Some 3D models are CC BY 4.0 and need visible credit. See [CREDITS.md](CREDITS.md).
