# Ludhak

A small browser game: one trolley, an empty supermarket, and nobody to stop you. Drift it, crash it, and catch what falls off the shelves in your trolley.

**Play it: https://ludhak.netlify.app**

Ludhak is an original game with its own name, shop layout, signs, packaging and code.

## Controls

| Key | Action |
|---|---|
| W A S D or arrows | Drive |
| Shift | Hold in a turn to drift |
| R | Reset, restock and empty the trolley |
| M | Sound on or off |
| Esc | Menu (handling and steering) |

Phones get on-screen buttons.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the site to `dist`.

## How it works

- `src/physics.js`: trolley driving and drift
- `src/tumble.js`: falling items and the open basket (Rapier)
- `src/shop.js`, `src/products.js`: the supermarket and its packaging
- `src/gi.js`: bounce light, traced on the GPU while loading
- `src/sound.js`: all sounds, generated in the browser
- `src/config.js`: sound, steering and colour settings

## Credits

Some 3D models are CC BY 4.0 and need visible credit. See [CREDITS.md](CREDITS.md).
