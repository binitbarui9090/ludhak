# Ludhak

A small browser game: an empty supermarket, a smooth floor, and nobody to stop you. Take a trolley and catch what falls off the shelves, or take the Mini Supra or the Mini 911 and chain drifts.

**Play it: https://ludhak.netlify.app**

Ludhak is an original game with its own name, shop layout, signs, packaging and code.

## The shop

One building, 54 by 60 metres, with a small map in the corner while you drive.

- Groceries: shelves, fridges, checkouts and a juice stand with a pond
- Warehouse: pallet racks with boxes and drums that fall when you hit them
- Plaza: a glass roof and a wide open floor with rings to drift around
- Garden: plant benches under paper lanterns
- Knock it down: tin pyramids to drive through
- Outside: two open doors lead to a car park with cones and a road circuit round the building, with trees and a small town
- Dust Basin: a gap in the west road's railing leads to a red rock valley with sand to slide on, a shallow ford to splash through, a pool, oil drums and a burning wreck

## Controls

| Key | Action |
|---|---|
| W A S D or arrows | Drive |
| S | Slow down, then reverse |
| Space | Brake |
| W + Space, standing still | Rev the engine. The longer you hold, the bigger the blasts from the silencer |
| Shift or J | Hold in a turn to drift, steer to set the angle, hold the other way to swing across |
| E | Horn (a bell on the trolley) |
| F | Get out of the car once it has stopped, walk with W A S D, Shift to run, E to wave, F next to the car to get back in |
| X | Sport mode for the cars: twice the speed, much quicker off the line. Off in races, contests and missions, and laps are not timed while it is on. Long full-throttle runs, or holding W and Space to rev, heat the silencer until it glows, then bursts. A new one costs 80 coins (earned in the game). Pass 300 km/h for a sonic boom, which throws the car forward at twice its speed for half a second |
| T or Enter | Chat in a room. The message also shows above your car or trolley |
| G | Missions and garage |
| Shift + W and turn, from a stop | Donut |
| Shift + Space and turn, at speed | Full 360 |
| R | Restart and restock (in a room: back to the start) |
| C | Camera: chase, far, bumper |
| N | Next song, in shuffled order. A different one starts each time the page opens |
| M | Sound on or off |
| V | Replay the last 9 seconds |
| P | Photo mode |
| Esc | Pause menu. Music, driving, screen and controls are under Settings |

Gamepad: left stick steers, RT gas, LT reverse, A drift, B brake, Y camera, Start menu. In menus the D-pad or stick moves and A picks. X or LB is the horn, and pressing the left stick turns Sport mode on or off.

Outside, cross the chequered line to start a timed lap. Your best lap drives with you as a ghost. Dry and wet roads keep separate records.

The four corners of that road are drift corners. The longer and wider you slide, the more you score, up to three stars each, and the small map shows what is still missing.

Phones get on-screen buttons.

## Time and weather

Pick morning, day, sunset or night, clear or rain, on the first page. A clear morning is sunrise after rain: no drops, but puddles on the road. In the rain the road outside is slippery: drifts run longer and braking takes more room. The shop floor stays dry.

## Missions and garage

Press G or the Missions button. There are 28 missions in five chapters (deliveries, chases, gate runs, drift and smash targets), each with up to three stars, plus an endless Rush shift and three new daily tasks. A yellow arrow and a line on the small map show the way.

Missions, races and tasks pay coins. The garage sells paint finishes, smoke colours, horns and roof toys. They change looks only, never speed, and friends in your room see them.

## Checkout

What you catch in the trolley can be paid for: stop beside a checkout (yellow dots on the map while you carry something) and it scans everything into a receipt. Your biggest shop is remembered.

## Challenges

Seventeen of them, listed in the menu. Finishing 4, 8 and 12 unlocks silver, gold and white wheels for the cars.

A speed camera on the long straight outside flashes as you pass and remembers your fastest run in each ride.

Ten gold tins are hidden inside and outside. Find them all and the cars fire blue flames.

## Replay

Press V while driving alone to watch the last 9 seconds again from trackside cameras. It plays once at real speed, then you are back in the car. **Save clip** records it as a video.

## Race

**Race rivals** on the first page, or **Race three rivals** in the menu: three laps of the road outside against three computer drivers in the same ride as you. They use the same driving physics, ease off a little when far ahead and push a little when behind. R puts you back on the road.

The grid and the quickest rival change every race, and rivals get faster after each win.

In a room the same button races everyone there, with one countdown and one result table.

## Drift contest

**Drift contest** on the first page or in the menu: 60 seconds, most drift points. Alone you play for bronze, silver or gold; in a room everyone starts together and the highest score wins. Linked drifts multiply the points, and gold needs them.

## Play with friends

Press **Invite friends** (or **Invite** while driving) and send the link. Up to 6 players share one shop: you see each other drive, bump into each other, and see the same things fall.

- Browsers connect straight to each other over WebRTC, using [Trystero](https://github.com/dmotz/trystero). There is no game server and no account. Public Nostr relays only help the browsers find each other.
- Players in a room can see each other's internet address, so share the link only with people you know.
- A few strict networks block direct connections. Another Wi-Fi or mobile data usually works.
- To let those networks play too, the site owner can add a relay in the Netlify site settings. The free way needs no card: make an ExpressTURN account and set `TURN_USERNAME` and `TURN_PASSWORD` to the username and password from its dashboard (`TURN_URLS` picks another server). Players' browsers receive these two values, so use an account with no card attached. Cloudflare Realtime works too, with `TURN_KEY_ID` and `TURN_KEY_API_TOKEN`. Without a relay the game works as before.
- Everyone in a room shares one shop, one time of day and one kind of weather. When a player changes them, the page reloads for the others and puts them back behind the wheel.
- Press T, or Chat on a phone, to send a message to the room. Messages go straight between browsers and are not stored.
- In a room, R takes you back to the start. **Restart and restock** in the menu refills the shop for everyone.

## Graphics

The menu has Auto, Fastest and Sharpest. Auto measures the computer and the screen's refresh rate. Weak laptops and phones get a light mode, chosen before loading in `src/device.js`: smaller textures and shadows, simpler distant models, and no mirror floor, fog or motion blur. Fastest always uses it, and adding `?lite=1` or `?lite=0` to the address forces it on or off. Every touch device also gets smaller textures. How the look is built, and what each part costs, is in [docs/GRAPHICS.md](docs/GRAPHICS.md).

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

## Music

Five CC0 songs from OpenGameArt play for everyone (`public/music`, see [CREDITS.md](CREDITS.md)). Press Esc, open **Settings** and choose **Add your own songs** to play audio files from your computer; they stay in your browser and nobody else hears them.

For a private copy while developing, put audio files in `public/songs` (ignored by git) with a `list.json`. They replace the shared songs under `npm run dev` only:

```json
[{ "file": "song.mp3", "name": "Song", "by": "Artist", "gain": 0.6 }]
```

## How it works

- `src/physics.js`: trolley driving and drift
- `src/score.js`: drift points and chains
- `src/car.js`, `src/trolley.js`: the two rides
- `src/tumble.js`: falling items and the open basket (Rapier)
- `src/shop.js`, `src/products.js`: the supermarket and its packaging
- `src/wing.js`: the warehouse, plaza, garden and tin pyramids, built in code
- `src/bar.js`: the juice stand, with its wood, water and paper lanterns generated in code
- `src/contest.js`: drift contest clock, medals and results
- `src/corners.js`, `src/tv.js`: drift corners and the trackside camera after a race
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
- `src/music.js`: plays the shared songs and your own
- `src/stage.js`, `src/land.css`: the landing page and its 3D stage
- `src/menus.css`: pause menu, settings and missions
- `src/config.js`: sound, steering and colour settings

## Credits

Some 3D models are CC BY 4.0 and need visible credit. See [CREDITS.md](CREDITS.md).
