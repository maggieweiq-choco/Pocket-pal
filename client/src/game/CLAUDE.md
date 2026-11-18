# Pocket Pal — notes for Claude Code

A cozy 2D web game (CodePath capstone). You look after your pet (an axolotl, bunny, cat or dog, picked when adopting), by
clicking around a small house. Built with **Phaser 4 + TypeScript**, inside the PocketPal website:

- Source: `client/src/game/` (this folder). Page: `client/game.html` → served at `/game.html?pet=<id>`.
- The website shows it in an iframe on the pet page (`client/src/components/GameFrame.jsx`).
- **The server owns the pet** (Express + Postgres in `server/`): stats, coins, clothes, fridge food.
  The game talks to it only through `net/server.ts`, and only `state/GameState.ts` calls that.
- Sprites: `client/public/assets/sprites/`. The website draws pets from the same walk sheets (frame 0, `client/src/components/PalLayers.jsx`).
- Art docs, mockups and tools: `docs/game/` at the repo root.

## Goal right now
- **Proof of concept:** Wed Nov 11, 2026.
- **Working demo:** ~Nov 21, 2026.
- Demo first, extras later. Don't add features that aren't on the list below unless asked.

## Locked decisions
- The pal is the main character. **Click to move**: the pal walks to where you click (grid pathfinding).
- Clicking an item = walk to it, then use it.
- 4 stats, 0–100, drop slowly over real time: **Hunger, Happiness, Energy, Hygiene**.
- Stats drop for time away (capped at 12h). **No death** — at 0 the pal just looks sad.
- Aquarium / terrarium = "pets of your pet" (the fish have their own hunger).
- Art: 32x32 room tiles ("2x" set), pal = 32x48 frames with a 4-direction walk sheet, world drawn at 2x zoom.
- **Characters:** `CHARACTERS` in `config.ts` (key → walk sheet + body colors). The pet's character comes from the
  server (`character_key`); use `GameState.palSheet` / `palSheet()`, never a hard-coded `'pal_walk'`.
  New character = walk sheet in the same layout + `art/manifest.ts` + `CHARACTERS` + `species` in `server/config/data.js`.
- **The house is a dollhouse seen from above (2.5D):** each room has a back wall (64px), two side walls
  (generated in `systems/sideWalls.ts`; verticals stay upright, the bottom edge slopes at `SIDE_SLOPE` 3/8),
  and a wooden frame. Side doors are sprites `door_side_left/right.png` (13x99 = door.png turned onto the
  wall, made for SIDE_SLOPE 3/8; generator `docs/game/art/tools/make_side_door.py`, which also makes
  `door_mat_side_left/right.png`). Side doors need `at` >= 1. Door mats are placed by code next to each door.
- **2.5D wall items:** sprites whose bottom 32px is floor row 0 lean on the back wall. Their depth is
  wall line + `FRONT_EDGE` (`data/wallItems.ts`); the pal can walk in front of them on row 0 when the item is shallow.
- Rooms are 4 / 4 / 3 / 4 rows (living / bedroom / bathroom / garden).
  Doors: living → garden = middle of the back wall; living → bathroom = left wall; living → bedroom = right wall;
  bathroom → living = right wall; bedroom → living = left wall; garden → living = front exit (mat + arrow).
- The garden is an `outdoor` room: no ceiling beam, side walls drawn as low fences (`makeSideWall({ fence: true })`).
- Garden plots live in `GameState.plots` (6, saved) on a garden clock (`gardenMs`, real time).
  A plant needs care every `PLANT_NEED_MS`; each care (PlantCare mini game) = +1 stage; stage 3 = harvest.
- Outfits = walk sheets with the same layout as the pal, stacked: pants → shirt → skirt → bow/hat.
- Desktop web first. Real time only (no fast time / skip / reset buttons).
- **Saving:** stats change through `GameState.apply(effects, source)` → `POST /api/pets/:id/game/actions`.
  The server only accepts sources in `server/config/gameActions.js` and clamps the numbers — add new items
  and mini games there too. Game-only data (garden, diary, aquarium, room) → `PUT /api/pets/:id/game/save`
  (stored in `pets.game_state`). Decay numbers live in both `config.ts` and `server/config/gameActions.js`.
- **Clothes** are shop items on the server (`items.category` = slot, `items.sprite_key` = outfit id here).
  The closet lists only what the pet owns; `GameState.wear()` equips on the server.
- **Fridge:** food is bought at the website's café and stored on the server. Clicking the fridge asks the
  website to open its fridge screen (`GameState.openFridge()` → postMessage); the game ignores clicks until
  the website says it closed.

## Demo scope (must work)
- [x] House you can walk around: living room + kitchen, bedroom, bathroom
- [x] 4 stat bars in the HUD, thought bubble shows the lowest stat
- [x] Items change stats (stove, sofa/TV, bookshelf, bed, toilet, sink, shower, aquarium); fridge = website food storage
- [x] Save on the server + stat loss for time away, welcome-back card
- [x] Runs inside the website, connected to the server (stats, clothes, fridge)
- [x] Controls: click to walk / use, WASD + arrows to walk, E / Space to use the nearest thing, walk into doors
- [x] Idle chores: after ~25 s with no input (`CHORE_FIRST_MS` / `CHORE_GAP_MS` in config) the pal walks to an item from `CHORES` (items.ts) and does a chore (no stat change)
- [x] Shower: item `pose: 'in'` puts the pal between `shower.png` (back) and `shower_front.png` (front layer, `frontTexture`); `undress: true` removes the outfit while inside; `effect: 'water'` = falling drops
- [x] Kitchen L-counter (`counter_l`, decor `rows: 2`) splits the kitchen from the living room
- [x] Mini games: Wash the dishes (kitchen sink), Fishing (pond), PlantCare (garden plots: water / trim / music), SkyWatch (apple tree cutscene), Burger (stove: flip in the green zone), WashHands (bathroom sink: soap the spots, then rinse)
- [x] Garden: swing, sky watching, fishing, 6 farm plots with plant care + harvest
- [x] Team art in: 2x rooms, 4 character walk sheets (axolotl, bunny, cat, dog), 6 outfit sheets
- [x] House layout with doors on back / left / right walls and a front exit
- [x] Closet outfit picker (head / top / bottom): owned clothes from the server
- [ ] Fridge screen inside the game (now the website's pop-up)
- [ ] Mood faces for the axolotl (only one face now — HUD/bubble show the mood)
- [ ] 2–3 more mini games from the team
- [x] Desk diary: the pal sits at the bedroom desk, `scenes/DiaryScene.ts` opens (HTML via Phaser DOM, `dom.createContainer` in main.ts); entries saved in `GameState.diary`
- [ ] Toy box — currently "coming soon"
- Later, not in the demo: seeds / caught fish / harvest into storage, more crops, decorating, mobile.

## Where things live
| Path | What |
|---|---|
| `config.ts` | All tuning numbers (decay rates, speeds, colors, save timing) |
| `data/items.ts` | Every usable item: action, effects, duration, mini game link |
| `data/rooms.ts` | Room layouts: floors, walls, items, decor, doors |
| `state/GameState.ts` | Stats, time/decay, away-time, save/load (server), **event bus** (`EV`) |
| `net/server.ts` | The only code that calls the API or talks to the website around the game |
| `scenes/BootScene.ts` | Loads PNGs from the manifest, draws placeholders, loads save |
| `scenes/RoomScene.ts` | Draws a room from data, click-to-move, doors, item actions |
| `scenes/HUDScene.ts` | Top bar (stats), bottom bar (hints), cards, closet, floating text; ticks the clock, autosaves, re-syncs |
| `objects/Pal.ts` | The pal: 4-direction walk animation, outfit layers, thought bubble |
| `data/outfits.ts` | Outfits: name, slot, layer order |
| `systems/sideWalls.ts` | Builds the side-wall textures (wallpaper, sloped floor edge) per room |
| `data/wallItems.ts` | How far each 2.5D wall item sticks out from the back wall (`FRONT_EDGE`) |
| `systems/pathfinding.ts` | BFS on the tile grid |
| `art/manifest.ts` | Texture key → PNG in `client/public/assets/sprites/`, expected size, sprite-sheet frame size |
| `art/placeholders.ts` | Code-drawn fallbacks (only used if a PNG is missing) + `exit_arrow` |
| `docs/game/art/` (repo root) | Art guides, axolotl designs, room mockups, walk GIFs, palette |
| `minigames/` | `MiniGameScene` base class, WashDishes / Fishing / PlantCare / SkyWatch / Burger / WashHands scenes, `index.ts` registry |

## Rules
- **Only `GameState` changes stats** (`GameState.apply(effects, source)`). Scenes talk through `GameState.emit(EV.…)`.
- Use `GameState.palName` in player-facing text, not a hard-coded name.
- **Data first:** new items/rooms go in `data/*`, not hard-coded in scenes.
- **Tuning numbers go in `config.ts`.**
- This is **Phaser 4**, not Phaser 3. Before using an API you're unsure of, read the skill files in
  `node_modules/phaser/skills/` (e.g. `v3-to-v4-migration`, `scenes`, `input-keyboard-mouse-touch`).
  Known v4 changes: no `setTintFill` (use `setTint().setTintMode(...)`), no `Geom.Point` (use `Vector2`),
  `Math.TAU` = 2π, `DynamicTexture` needs `render()`.
- Room art on a 32px grid; positions in `rooms.ts` are floor tiles (row 0 = against the back wall).
- Geometry constants (`BEAM`, `WALL_H`, `FLOOR_Y`, `SIDE_SLOPE`, `SIDE_DOOR`) live in `config.ts` — don't hard-code them.
- Plain English in all player-facing text. Short sentences.

## Commands (from the repo root)
```bash
npm run dev        # server (3001) + website (5173); the game is at /pets/<id>
npm run typecheck  # TypeScript check of the game
npm run build      # production build (website + game) into client/dist/
```
Before you say a change is done: run `npm run typecheck` and `npm run build` and fix every error.

## Team
- Borys — game logic, systems, design (owns `src/state`, `src/scenes`, `src/data`)
- 3 teammates — mini games (`src/minigames/`) and pixel art (items, clothing) via `src/art/manifest.ts` + `data/outfits.ts`
