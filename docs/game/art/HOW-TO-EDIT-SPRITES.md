# Pocket Pal — editing the sprites

All game art is in `public/assets/sprites/`. The game loads each PNG by name (see `src/art/manifest.ts`).

## Quick rules
1. **Keep the size.** Room art is on a **32 x 32** grid (2.5D furniture is taller, e.g. 32 x 96). The pal is **32 x 48** per frame.
2. **Keep the file name.** `fridge.png` stays `fridge.png`.
3. **Transparent background**, no half-transparent pixels.
4. **Use the palette** (`pocket-pal-palette.gpl` / `.hex`). Outline `#2b2340`, light from the top-left.
5. Export at **1x** (the game zooms it up).

## See your art in the game
Save the PNG into `public/assets/sprites/`, keep `npm run dev` running, refresh the browser.
If the size is wrong, the browser console (F12) shows a warning.

## How the house is drawn
| Part | Sprites |
|---|---|
| Wooden frame | `frame_top`, `frame_corner_left/right`, `frame_side_left/right`, `frame_bottom` |
| Back wall | `wall_<room>_upper` (top half) + `wall_<room>_lower` (bottom half with trim) |
| Side walls | **Made automatically** from the same wall sprites, shaded, with a sloped bottom edge. |
| Side-wall doors | `door_side_left` / `door_side_right` (**13 x 99**): `door.png` turned onto the slanted wall — same 4 panels + knob. Redraw by hand, or change `door.png` colors in `tools/make_side_door.py` and run it. |
| Side-wall mats | `door_mat_side_left` / `door_mat_side_right` (**23 x 28**), lie along the wall next to the side doors (same script). |
| Floor | `floor_<room>` tiles |
| Chore bubble | `icon_sparkle` (12 x 12) — shown while Pip does an idle chore |
| Wall decor | `window`, `wall_shelf`, `wall_clock`, `wall_picture` (upper half); `mirror`, `towel` (lower half) |
| Furniture | Stands on the floor; the bottom 32 px is the part on the floor |
| Shower (2 layers) | `shower` = back (tiles, shower head, stall floor) and `shower_front` = front (frame, curtain, see-through glass, tray), both **32 x 96**. Pip stands between them while showering. Keep the glass a bit see-through. `tools/split_shower.py` rebuilds both from `originals/shower_original.png`. |
| Garden (placeholder) | `floor_grass`, `wall_garden_upper/lower` (sky + fence), `tree` 128 x 112, `swing` 32 x 84, `pond` 96 x 48, `plot` 32 x 32, `plant_0..3` 32 x 48 (bottom 32 px = the plot tile), `watering_can`, icons `icon_alert/harvest/music/seed`. All drawn by `tools/make_garden_art.py` — redraw any of them by hand, same size. |
| Kitchen L-counter | `counter_l` (**32 x 96**): the counter turning into the room — top surface + cabinet front at the end. |
| Wall furniture (2.5D) | Sofa, fridge, bed, plant, etc. lean on the back wall. The bottom 32 px is floor row 0. If you change how far it sticks out, update its number in `src/data/wallItems.ts` (`FRONT_EDGE` = pixels from the wall line to its front edge). |

Room layouts (what goes where) are in `src/data/rooms.ts`. Layout ideas: `room-mockups/`.

## The pal (Pip, Plush design)
- `pal_walk.png`: 4 columns x 4 rows of 32 x 48 frames. Rows = down, left, right, up. Full notes: `WALK-ANIMATION.md`.
- Other designs (Classic, Bean, Tall) are in `axolotl-designs/` for reference — only Plush has a walk sheet.
- Not drawn yet: **mood faces** (hungry, sad, tired, dirty, sleeping). Ask Borys how to add them.

## Clothes
- Each outfit is a walk sheet with the **same 4 x 4 layout** as `pal_walk.png`: `outfit_<id>_walk.png`.
- Draw it on a layer above `pal_walk.png` so every frame lines up, then hide the pal layer and export.
- Stack order in the game: pants → shirt → skirt → bow / hat.
- Register it in `src/art/manifest.ts` and `src/data/outfits.ts` — it then appears in the closet.
