// ─────────────────────────────────────────────────────────────
// ART MANIFEST — which PNG the game loads for each sprite.
//
// Every sprite is a PNG in  public/assets/sprites/  named after its key.
// To change how something looks: edit the PNG, keep the SAME size, refresh.
// `size` is checked at startup (a warning shows in the browser console if it's off).
// `frame` = this PNG is a sprite sheet cut into frames of that size.
// New sprite? Add the PNG + a line here, then use the key in src/data/*.
// ─────────────────────────────────────────────────────────────

export interface ArtEntry {
  file: string;
  size: [number, number];
  frame?: [number, number];
}

export const ART: Record<string, ArtEntry> = {
  // ── The pal — walk sheets: 4 columns x 4 rows of 32 x 48 frames (rows: down, left, right, up) ──
  // One per character (see CHARACTERS in config.ts); pal_walk = the axolotl.
  pal_walk: { file: 'pal_walk.png', size: [128, 192], frame: [32, 48] },
  pal_bunny_walk: { file: 'pal_bunny_walk.png', size: [128, 192], frame: [32, 48] },
  pal_cat_walk: { file: 'pal_cat_walk.png', size: [128, 192], frame: [32, 48] },
  pal_dog_walk: { file: 'pal_dog_walk.png', size: [128, 192], frame: [32, 48] },

  // ── Outfits — same layout as pal_walk, drawn on top of it ──
  outfit_pants_denim_walk: { file: 'outfit_pants_denim_walk.png', size: [128, 192], frame: [32, 48] },
  outfit_skirt_mint_walk: { file: 'outfit_skirt_mint_walk.png', size: [128, 192], frame: [32, 48] },
  outfit_shirt_stripes_walk: { file: 'outfit_shirt_stripes_walk.png', size: [128, 192], frame: [32, 48] },
  outfit_shirt_yellow_walk: { file: 'outfit_shirt_yellow_walk.png', size: [128, 192], frame: [32, 48] },
  outfit_bow_red_walk: { file: 'outfit_bow_red_walk.png', size: [128, 192], frame: [32, 48] },
  outfit_hat_sun_walk: { file: 'outfit_hat_sun_walk.png', size: [128, 192], frame: [32, 48] },

  // ── UI — icons + thought bubble (still 1x) ──
  icon_hunger: { file: 'icon_hunger.png', size: [12, 12] },
  icon_happiness: { file: 'icon_happiness.png', size: [12, 12] },
  icon_energy: { file: 'icon_energy.png', size: [12, 12] },
  icon_hygiene: { file: 'icon_hygiene.png', size: [12, 12] },
  icon_fish: { file: 'icon_fish.png', size: [12, 12] },
  icon_zzz: { file: 'icon_zzz.png', size: [12, 12] },
  icon_dots: { file: 'icon_dots.png', size: [12, 12] },
  icon_sparkle: { file: 'icon_sparkle.png', size: [12, 12] },
  bubble: { file: 'bubble.png', size: [18, 18] },
  shadow: { file: 'shadow.png', size: [12, 4] },

  // ── House frame (cutaway beams) ──
  frame_top: { file: 'frame_top.png', size: [32, 16] },
  frame_corner_left: { file: 'frame_corner_left.png', size: [16, 16] },
  frame_corner_right: { file: 'frame_corner_right.png', size: [16, 16] },
  frame_side_left: { file: 'frame_side_left.png', size: [16, 32] },
  frame_side_right: { file: 'frame_side_right.png', size: [16, 32] },
  frame_bottom: { file: 'frame_bottom.png', size: [32, 16] },

  // ── Floors (tile) ──
  floor_kitchen: { file: 'floor_kitchen.png', size: [32, 32] },
  floor_wood: { file: 'floor_wood.png', size: [32, 32] },
  floor_bath: { file: 'floor_bath.png', size: [32, 32] },
  floor_bed: { file: 'floor_bed.png', size: [32, 32] },

  // ── Walls (tile) — _upper = top half of the wall, _lower = bottom half with the trim ──
  wall_kitchen_upper: { file: 'wall_kitchen_upper.png', size: [32, 32] },
  wall_kitchen_lower: { file: 'wall_kitchen_lower.png', size: [32, 32] },
  wall_living_upper: { file: 'wall_living_upper.png', size: [32, 32] },
  wall_living_lower: { file: 'wall_living_lower.png', size: [32, 32] },
  wall_bedroom_upper: { file: 'wall_bedroom_upper.png', size: [32, 32] },
  // Garden (placeholder art from docs/art/tools/make_garden_art.py — redraw freely, keep the sizes)
  floor_grass: { file: 'floor_grass.png', size: [32, 32] },
  wall_garden_upper: { file: 'wall_garden_upper.png', size: [32, 32] },
  wall_garden_lower: { file: 'wall_garden_lower.png', size: [32, 32] },
  tree: { file: 'tree.png', size: [160, 128] },
  swing: { file: 'swing.png', size: [32, 84] },
  pond: { file: 'pond.png', size: [96, 48] },
  plot: { file: 'plot.png', size: [32, 32] },
  plant_0: { file: 'plant_0.png', size: [32, 48] },
  plant_1: { file: 'plant_1.png', size: [32, 48] },
  plant_2: { file: 'plant_2.png', size: [32, 48] },
  plant_3: { file: 'plant_3.png', size: [32, 48] },
  watering_can: { file: 'watering_can.png', size: [24, 18] },
  icon_alert: { file: 'icon_alert.png', size: [12, 12] },
  icon_harvest: { file: 'icon_harvest.png', size: [12, 12] },
  icon_music: { file: 'icon_music.png', size: [12, 12] },
  icon_seed: { file: 'icon_seed.png', size: [12, 12] },
  wall_bedroom_lower: { file: 'wall_bedroom_lower.png', size: [32, 32] },
  wall_bathroom_upper: { file: 'wall_bathroom_upper.png', size: [32, 32] },
  wall_bathroom_lower: { file: 'wall_bathroom_lower.png', size: [32, 32] },

  // ── On the walls ──
  window: { file: 'window.png', size: [64, 32] },
  wall_shelf: { file: 'wall_shelf.png', size: [64, 32] },
  wall_clock: { file: 'wall_clock.png', size: [32, 32] },
  wall_picture: { file: 'wall_picture.png', size: [32, 32] },
  mirror: { file: 'mirror.png', size: [32, 32] },
  towel: { file: 'towel.png', size: [32, 32] },

  // ── Doors ──
  door: { file: 'door.png', size: [32, 64] },
  door_side_left: { file: 'door_side_left.png', size: [13, 99] }, // door.png turned onto the left wall
  door_side_right: { file: 'door_side_right.png', size: [13, 99] }, // mirror of the left one
  door_mat_side_left: { file: 'door_mat_side_left.png', size: [23, 28] },
  door_mat_side_right: { file: 'door_mat_side_right.png', size: [23, 28] },
  door_mat: { file: 'door_mat.png', size: [32, 32] },

  // ── Kitchen ──
  fridge: { file: 'fridge.png', size: [32, 96] },
  counter: { file: 'counter.png', size: [32, 64] },
  counter_l: { file: 'counter_l.png', size: [32, 96] }, // kitchen counter turning into the room (L-shape)
  stove: { file: 'stove.png', size: [32, 64] },
  sink_kitchen: { file: 'sink_kitchen.png', size: [32, 64] },
  table: { file: 'table.png', size: [64, 32] },

  // ── Living room ──
  bookshelf: { file: 'bookshelf.png', size: [32, 96] },
  tv: { file: 'tv.png', size: [32, 64] },
  sofa: { file: 'sofa.png', size: [96, 64] },
  armchair: { file: 'armchair.png', size: [32, 32] },
  armchair_back: { file: 'armchair_back.png', size: [32, 32] }, // seen from behind, faces the TV (docs/art/tools/make_armchair_back.py)
  coffee_table: { file: 'coffee_table.png', size: [64, 32] },
  rug: { file: 'rug.png', size: [96, 64] },
  aquarium: { file: 'aquarium.png', size: [64, 64] },
  fish_orange: { file: 'fish_orange.png', size: [10, 6] },
  fish_blue: { file: 'fish_blue.png', size: [10, 6] },
  plant: { file: 'plant.png', size: [32, 64] },
  lamp: { file: 'lamp.png', size: [32, 96] },

  // ── Bedroom ──
  bed: { file: 'bed.png', size: [32, 96] },
  nightstand: { file: 'nightstand.png', size: [32, 64] },
  closet: { file: 'closet.png', size: [32, 96] },
  desk: { file: 'desk.png', size: [32, 64] },
  toybox: { file: 'toybox.png', size: [32, 64] },

  // ── Bathroom ──
  toilet: { file: 'toilet.png', size: [32, 64] },
  sink_bath: { file: 'sink_bath.png', size: [32, 64] },
  shower: { file: 'shower.png', size: [32, 96] }, // back layer: tiles + shower head
  shower_front: { file: 'shower_front.png', size: [32, 96] }, // front layer: curtain, glass, tray (drawn over Pip)
  water_drop: { file: 'water_drop.png', size: [2, 4] },
  bathmat: { file: 'bathmat.png', size: [32, 32] },
};
