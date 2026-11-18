# Pocket Pal — room sprites (2x, 2.5D)

Same palette, `#2b2340` outline, light from the top-left. No half-transparent pixels.
Not redrawn: `shadow.png`, `icon_*`, `bubble.png` (UI). The pal lives in its own pack (Plush walk sheets).

## The big rule: furniture stands against the wall
Things that stand against the back wall have their **back on the wall line** (where the wall meets the floor)
and **rise up over the wall** to their real height, like the door. Their tops show a little (2.5D).

| Kind | Size | Bottom of sprite | How to place it |
|---|---|---|---|
| Short wall items | 64 tall | bottom 32 px = floor row 0 | top of sprite = top of the **lower** wall row |
| Tall wall items | 96 tall | bottom 32 px = floor row 0 | top of sprite = top of the **upper** wall row |
| Bed | 32 x 96 | bottom 64 px = floor rows 0–1 | top of sprite = top of the **lower** wall row |

In code: `y = wallLineY - 32` for short items and the bed, `y = wallLineY - 64` for tall items.
The wall line is row 32 of short sprites and the bed, row 64 of tall sprites.

**Short (64 tall):** `sofa` (96 wide), `aquarium` (64 wide), `tv`, `counter`, `stove`, `sink_kitchen`,
`nightstand`, `desk`, `toybox`, `toilet`, `sink_bath`
**Tall (96 tall):** `fridge`, `bookshelf`, `closet`, `shower`, `lamp`
**Bed:** `bed`

Each item only sticks out 9–24 px into the room (the bed 50 px), so the rest of floor row 0 below it is
transparent and the floor shows through. For draw order, sort by the item's front edge: wall line + how far
it sticks out (see the table at the end).

## Everything else
- **On the wall plane:** `door` (32 x 64, covers both wall rows), `window`, `wall_shelf`, `wall_clock`,
  `wall_picture`, `mirror` (upper wall row, above `sink_bath`), `towel` (lower wall row).
- **Free on the floor:** `table`, `coffee_table`, `armchair`, `rug`, `door_mat`, `bathmat`.
- **Added Nov 9 (in the game):** `plant` re-padded to 32 x 64 so it stands against a wall (front edge 11);
  `counter_l` 32 x 96 (kitchen L-counter, front edge 64); `sink_bath` pedestal 6 px shorter;
  side doors + side mats (`docs/art/tools/make_side_door.py`).
- **Added Nov 10:** the shower is split into `shower` (back) + `shower_front` (curtain bunched to the right,
  see-through glass, tray) so Pip can stand inside it; the one-piece original is in `docs/art/originals/`.
  Rugs and mats are drawn first, under everything.
- **Fish:** draw them right after the aquarium, inside the water (about 22 px above the wall line).
- **House frame:** `frame_top`, `frame_side_left/right`, `frame_corner_left/right`, `frame_bottom`.

## Front edge of each wall item (px in front of the wall line)
sofa 17 · tv 9 · aquarium 10 · counter 13 · stove 14 · sink_kitchen 13 · nightstand 9 · desk 24 · toybox 10 ·
toilet 15 · sink_bath 13 · bookshelf 9 · lamp 9 · fridge 12 · closet 10 · shower 20 · bed 50

The pal should stand just in front of that edge to use the item.

## Mockups
`mockup_living_kitchen.png` (16 tiles: kitchen 6 + living 10), `mockup_bedroom.png` (10), `mockup_bathroom.png` (8).
2 wall rows; 4 floor rows (bathroom 3).
