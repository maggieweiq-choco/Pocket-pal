# Pocket Pal 🦎

> **Note:** this is the original README of the standalone game (repo `BSolo-io/Pal_game`).
> The game now lives in `client/src/game/` and runs inside the PocketPal website, saving to the server.
> See the main `README.md` and `client/src/game/CLAUDE.md`. The run/build steps below are out of date.

A cozy virtual pet you can visit any time, right in your browser.
Look after **Pip** the axolotl — keep Hunger, Happiness, Energy and Hygiene up by clicking around the house.

Built with **Phaser 4**, **TypeScript** and **Vite**. Saves in your browser. No server needed.

## Run it

```bash
npm install
npm run dev
```
Open the link it prints (usually http://localhost:5173).

## How to play
- **Click the floor** to walk, or use **WASD / arrow keys**. **Click things** to use them (or walk up and press **E** / Space). **Hover** to see what they do.
- Walk into a door with the keys to go through it.
- Leave Pip alone for about 25 seconds and it potters around doing little chores (dusting, fluffing pillows…).
- In the **shower**, Pip steps inside (behind the curtain and glass) and takes its clothes off; they go back on after.
- **Doors** connect the rooms like a real house:
  - Living room → **garden**: the door in the middle of the back wall (the garden is behind the house).
  - Living room → **bathroom**: the door on the left wall.
  - Living room → **bedroom**: the door on the right wall.
  - Back to the living room: the bathroom's right-wall door, the bedroom's left-wall door, or the mat with the arrow at the front of the garden.
- **Closet** (bedroom): pick a hat/bow, a top and a bottom for Pip.
- **Garden:**
  - **Swing** (on the apple tree): swing for a bit — +Happiness.
  - **Apple tree:** lie down and watch the sky (clouds by day, a sunset in the evening, stars at night — uses your real clock) — +Energy, +Happiness.
  - **Pond:** fishing, Stardew-style. Hold the mouse (or Space) to lift the green bar and keep the fish in it until the meter fills.
  - **6 garden plots** (3 left, 3 right): click an empty one to plant a tomato seed. When a plant shows a **!** it needs you:
    water it, trim its brown leaves, or play it a little song. Each care makes it grow (seed → sprout → young → tomatoes).
    Pick the tomatoes for +Hunger. Seeds are free for now — later they come from storage / the shop.
- When a stat gets low, a thought bubble shows what Pip needs.
- Close the tab and come back later — stats drop for the time you were away.

**Demo controls** (bottom right, press **H** to hide):
- **Fast time** — stats drop 240× faster, so you can see it during a presentation.
- **+8 hours** — pretend 8 hours went by.
- **Reset save** — start over (click twice).

## Team guide

### Edit the pixel art
Every sprite is a PNG in `public/assets/sprites/` (the file name is the sprite's name).
1. Open the PNG in Piskel, Pixelorama or Aseprite. Load the palette `docs/art/pocket-pal-palette.gpl`.
2. Draw. **Keep the same width x height** (listed in `src/art/manifest.ts`). Room art is on a **32 x 32** grid.
3. Save it back with the same name. Refresh the game — done. (A wrong size shows a warning in the browser console.)

The side walls are made automatically from each room's `wall_*_upper` / `wall_*_lower` sprites,
so redrawing those updates the side walls too. Side-wall doors are their own sprites:
`door_side_left.png` / `door_side_right.png` (13 × 99): the front door (`door.png`) turned sideways — same
four panels and knob. `docs/art/tools/make_side_door.py` redraws them (and the slanted side mats).

**2.5D wall furniture** (sofa, fridge, bed…) leans on the back wall and Pip can walk in front of it.
If you change how far a piece sticks out, update its number in `src/data/wallItems.ts`.

### The pal and outfits
- `pal_walk.png` is a sprite sheet: 4 columns × 4 rows of **32 × 48** frames. Rows: down, left, right, up. See `docs/art/WALK-ANIMATION.md`.
- An outfit is a sheet with the **same layout** (`outfit_<id>_walk.png`), drawn to sit on top of the pal frame by frame.
- To add one: save the sheet, add it to `src/art/manifest.ts` (with `frame: [32, 48]`), then add it to `src/data/outfits.ts`
  (name, slot `head` / `top` / `bottom`, and layer order). It shows up in the closet automatically.

### Make a mini game
1. Copy `src/minigames/WashDishesScene.ts` → `src/minigames/YourGameScene.ts`.
2. Change the class name and the key in `super('YourGame')`.
3. Build your game in `create()`. When it ends, call
   `this.finish({ effects: { happiness: 10 }, message: 'Nice!' })`.
4. Add your scene to `MINIGAME_SCENES` in `src/minigames/index.ts`.
5. Point an item at it in `src/data/items.ts`: `minigame: 'YourGame'`.

### Add an item or change a room
1. Add the item to `ITEMS` in `src/data/items.ts` (name, texture, action, effects, durationMs).
2. Place it in a room in `src/data/rooms.ts`: `{ item: 'yourItem', col: 4, row: 0 }`.
   `col`/`row` are **floor tiles**; row 0 is the row against the back wall.
3. Room size (`cols`, `rows`), floors, wall themes, wall decor and doors are all in the same file.
   A door is `{ side: 'back' | 'front' | 'left' | 'right', at: <column or row>, to: '<room>' }`.
   Side doors (`left` / `right`) need `at` ≥ 1 so the door fits on the wall. Door mats are added automatically.
   Decor extras: `rows: 2` for art that reaches two floor rows (the L-counter), `hug: 'left' | 'right'`
   to push something against a side wall (corner plants).
4. Idle chores (what Pip does on its own) are listed in `CHORES` at the bottom of `src/data/items.ts`.

### Change the balance
All numbers (how fast stats drop, walking speed, etc.) are in `src/config.ts`.

## Project structure
```
src/
  config.ts              tuning numbers + house measurements
  data/                  items, rooms, outfits (edit these to change the house)
  state/GameState.ts     stats, time, outfit, saving, events
  scenes/                Boot, Room, HUD (+ closet)
  objects/Pal.ts         the pal (walk animation + outfit layers)
  systems/sideWalls.ts   draws the angled side walls (and their doors)
  minigames/             mini game base class + examples
  art/                   PNG manifest + code fallbacks
public/assets/sprites/   all PNG art
docs/art/                art guides, axolotl designs, room mockups, palette
```

## Deploy
`npm run build` creates `dist/` — upload that folder to **itch.io** (as an HTML game)
or use the included GitHub Actions workflow to publish to **GitHub Pages** on every push to `main`
(turn on Pages → Source: "GitHub Actions" in the repo settings).
