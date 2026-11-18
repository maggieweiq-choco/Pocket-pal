# Pip (Plush) — walk animation

Every file is a sprite sheet: **4 columns x 4 rows**, each frame **32 x 48**. Total 128 x 192.

| Row | Direction |
|---|---|
| 0 | down (walking toward you, face visible) |
| 1 | left |
| 2 | right |
| 3 | up (walking away, back of head) |

| Column | Frame |
|---|---|
| 0 | standing (also the idle frame) |
| 1 | left foot steps, body up 1 px |
| 2 | standing |
| 3 | right foot steps, body up 1 px |

Arms and tail swing 1 px. Frame 0 of row 0 is the same as the Plush `pal_base.png`.

## Files
- `pal_walk.png` — the axolotl
- `outfit_shirt_stripes_walk.png`, `outfit_shirt_yellow_walk.png`
- `outfit_pants_denim_walk.png`, `outfit_skirt_mint_walk.png`
- `outfit_bow_red_walk.png`, `outfit_hat_sun_walk.png`

Every outfit sheet has the same layout, so frame N of an outfit fits frame N of the pal.
Stack order: pal → pants → shirt → skirt → bow / hat.

## Phaser 4
```ts
// preload
this.load.spritesheet('pip', 'assets/sprites/pal_walk.png', { frameWidth: 32, frameHeight: 48 });
this.load.spritesheet('pip_shirt', 'assets/sprites/outfit_shirt_stripes_walk.png', { frameWidth: 32, frameHeight: 48 });

// create
['down', 'left', 'right', 'up'].forEach((dir, row) => {
  this.anims.create({
    key: `walk-${dir}`,
    frames: this.anims.generateFrameNumbers('pip', { start: row * 4, end: row * 4 + 3 }),
    frameRate: 8,
    repeat: -1,
  });
});

// outfits: same position as the pal, copy its frame every update
shirt.setFrame(pal.frame.name);

// idle: stop the anim and show frame row * 4
```
- Suggested speed: 8 fps, about 40 px per second (at 1x).
- Origin: put it at the feet, `setOrigin(0.5, 0.92)` (the feet are on rows 43–44 of the 48 px frame).
- Pick the row from the move direction: more sideways → left/right, more up/down → up/down.
