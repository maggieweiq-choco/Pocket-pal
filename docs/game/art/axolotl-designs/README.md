# Pip the axolotl — 4 design options (pink)

Each folder is one design. Every file is a **32 x 48 PNG**, the same size, so the layers line up.
Palette colors only, outline `#2b2340`, light from the top-left.

| Folder | Style |
|---|---|
| `A_classic` | Big round head, small body (Animal Crossing-ish) |
| `B_bean` | Head and body are one blob (Tamagotchi-ish) |
| `C_tall` | Smaller head, longer legs (most room for outfits) |
| `D_plush` | Chubby, sparkly eyes, extra-fluffy gills |

## Layers in each folder
- `pal_base.png` — the axolotl
- `outfit_shirt_stripes.png`, `outfit_shirt_yellow.png` — tops
- `outfit_pants_denim.png`, `outfit_skirt_mint.png` — bottoms
- `outfit_bow_red.png`, `outfit_hat_sun.png` — head accessories

## Stacking order (bottom to top)
1. `pal_base`
2. pants
3. shirt
4. skirt
5. bow / hat

## Placing it in a room
The feet sit on the bottom rows of the canvas (row 43–44). Line up the bottom of the canvas with the floor spot.
The pal is about 35–41 px tall — a bit taller than the sofa, about 2/3 of a door.

## Making new clothes
Open the chosen `pal_base.png`, add a new layer on top, draw the clothes there, hide the base and export at 1x.
Name it `outfit_<type>_<name>.png`. Clothes only fit the design they were drawn on.
