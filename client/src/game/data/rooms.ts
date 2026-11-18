// ─────────────────────────────────────────────────────────────
// ROOMS — the house. Each room is a box seen from above:
// a back wall, two angled side walls, and a floor of `cols` x `rows`
// tiles (32 x 32 px). Positions are [col, row] on the FLOOR grid,
// where row 0 is the row touching the back wall.
//
//   Items / standing decor: (col,row) = the floor tile its bottom stands on
//     (top-left tile of its footprint). Things on row 0 that are listed in
//     src/data/wallItems.ts stand against the wall and rise up over it.
//   Side doors (left/right) go on row 1 or lower (row 0 is the corner).
//   Floor decor (rugs, mats): (col,row) = its top-left tile.
//   Door mats are added automatically, right next to each door.
//   Wall decor: col = which wall column; wall 'upper' or 'lower' half.
//   Doors: side 'back' | 'front' use a column; 'left' | 'right' use a row.
// ─────────────────────────────────────────────────────────────

export type RoomId = 'living' | 'bedroom' | 'bathroom' | 'garden';
export type DoorSide = 'back' | 'front' | 'left' | 'right';

export interface PlacedItem {
  item: string; // key in ITEMS
  col: number;
  row: number;
  /** Garden plots: which of the 6 saved plots this is (0-5). */
  plot?: number;
  /** Where the pal stands to use it (default: the tile in front of it). */
  use?: [number, number];
}

export interface Decor {
  texture: string;
  col: number;
  row?: number;
  /** Rugs and mats: drawn flat under everything. */
  floor?: boolean;
  /** Hung on the back wall instead of standing on the floor. */
  wall?: 'upper' | 'lower';
  /** Blocks walking on its footprint (standing decor). */
  solid?: boolean;
  /** How many floor rows the sprite's bottom reaches down (default 1; the L-counter is 2). */
  rows?: number;
  /** Push it against a side wall (plants in corners). */
  hug?: 'left' | 'right';
  /** Fine-tune the position in pixels. */
  dx?: number;
  dy?: number;
  /** Exact tiles it blocks (overrides the automatic footprint). */
  blocks?: Array<[number, number]>;
}

export interface DoorDef {
  side: DoorSide;
  /** Column (back/front doors) or row (left/right doors). */
  at: number;
  to: RoomId;
}

export interface RoomDef {
  name: string;
  cols: number;
  rows: number;
  /** Floor texture per column range [from, to] (inclusive). */
  floors: Array<{ texture: string; from: number; to: number }>;
  /** Wall theme per column range → wall_<theme>_upper / _lower. Side walls use the nearest theme. */
  walls: Array<{ theme: string; from: number; to: number }>;
  items: PlacedItem[];
  decor: Decor[];
  doors: DoorDef[];
  /** Where the pal starts in a new game. */
  spawn: [number, number];
  /** Outside: no ceiling beam, the sky shows above the back wall. */
  outdoor?: boolean;
}

export const ROOMS: Record<RoomId, RoomDef> = {
  // Kitchen on the left, living room on the right.
  // Garden door in the middle of the back wall, bathroom on the left wall, bedroom on the right wall.
  living: {
    name: 'Living room & kitchen',
    cols: 16,
    rows: 4,
    floors: [
      { texture: 'floor_kitchen', from: 0, to: 5 },
      { texture: 'floor_wood', from: 6, to: 15 },
    ],
    walls: [
      { theme: 'kitchen', from: 0, to: 5 },
      { theme: 'living', from: 6, to: 15 },
    ],
    items: [
      { item: 'fridge', col: 0, row: 0 },
      { item: 'stove', col: 1, row: 0 },
      { item: 'sinkKitchen', col: 3, row: 0 },
      { item: 'sofa', col: 9, row: 0 },
      { item: 'tv', col: 12, row: 0 },
      { item: 'aquarium', col: 14, row: 0 },
      { item: 'bookshelf', col: 7, row: 0 },
      { item: 'armchair', col: 12, row: 2, use: [12, 1] }, // in front of the TV; Pip gets in from the TV side (the seat faces it)
    ],
    decor: [
      { texture: 'wall_shelf', col: 1, wall: 'upper' },
      { texture: 'window', col: 3, wall: 'upper' },
      { texture: 'counter', col: 2, row: 0, solid: true },
      { texture: 'counter', col: 4, row: 0, solid: true },
      // The counter turns into the room here: an L that splits the kitchen from the living room.
      { texture: 'counter_l', col: 5, row: 0, rows: 2, solid: true },
      { texture: 'table', col: 1, row: 3, solid: true },
      { texture: 'lamp', col: 6, row: 0, solid: true },
      { texture: 'window', col: 9, wall: 'upper' },
      { texture: 'wall_clock', col: 12, wall: 'upper' },
      { texture: 'wall_picture', col: 14, wall: 'upper' },
      { texture: 'plant', col: 13, row: 0, solid: true },
      { texture: 'rug', col: 9, row: 2, floor: true },
      { texture: 'coffee_table', col: 9, row: 2, dx: 16, dy: 16, solid: true, blocks: [[10, 2], [10, 3]] },
      { texture: 'plant', col: 15, row: 3, hug: 'right' },
    ],
    doors: [
      { side: 'back', at: 8, to: 'garden' },
      { side: 'left', at: 2, to: 'bathroom' },
      { side: 'right', at: 1, to: 'bedroom' },
    ],
    spawn: [8, 2],
  },

  // Right of the living room: its door is on the left wall.
  bedroom: {
    name: 'Bedroom',
    cols: 10,
    rows: 4,
    floors: [{ texture: 'floor_bed', from: 0, to: 9 }],
    walls: [{ theme: 'bedroom', from: 0, to: 9 }],
    items: [
      { item: 'closet', col: 0, row: 0 },
      { item: 'bed', col: 1, row: 0 },
      { item: 'desk', col: 6, row: 0 },
      { item: 'toybox', col: 8, row: 0 },
    ],
    decor: [
      { texture: 'nightstand', col: 2, row: 0, solid: true },
      { texture: 'wall_picture', col: 1, wall: 'upper' },
      { texture: 'window', col: 4, wall: 'upper' },
      { texture: 'lamp', col: 7, row: 0, solid: true },
      { texture: 'wall_clock', col: 8, wall: 'upper' },
      { texture: 'plant', col: 9, row: 0, hug: 'right' },
      { texture: 'rug', col: 3, row: 1, floor: true },
    ],
    doors: [{ side: 'left', at: 1, to: 'living' }],
    spawn: [4, 2],
  },

  // Left of the living room: its door is on the right wall.
  bathroom: {
    name: 'Bathroom',
    cols: 8,
    rows: 3,
    floors: [{ texture: 'floor_bath', from: 0, to: 7 }],
    walls: [{ theme: 'bathroom', from: 0, to: 7 }],
    items: [
      { item: 'shower', col: 0, row: 0 },
      { item: 'toilet', col: 2, row: 0 },
      { item: 'sinkBath', col: 4, row: 0 },
    ],
    decor: [
      { texture: 'bathmat', col: 0, row: 0, floor: true, dy: 10 }, // right in front of the shower
      { texture: 'window', col: 1, wall: 'upper' },
      { texture: 'mirror', col: 4, wall: 'upper', dy: 6 }, // above the sink
      { texture: 'towel', col: 5, wall: 'lower' },
    ],
    doors: [{ side: 'right', at: 1, to: 'living' }],
    spawn: [7, 1],
  },

  // Behind the house: you come in (and leave) through the front.
  // Apple tree with a swing in the middle, pond on the right,
  // 3 garden plots on the left and 3 on the right (saved in GameState.plots).
  garden: {
    name: 'Garden',
    cols: 14,
    rows: 4,
    outdoor: true,
    floors: [{ texture: 'floor_grass', from: 0, to: 13 }],
    walls: [{ theme: 'garden', from: 0, to: 13 }],
    items: [
      { item: 'plot', col: 0, row: 0, plot: 0 },
      { item: 'plot', col: 1, row: 0, plot: 1 },
      { item: 'plot', col: 2, row: 0, plot: 2 },
      { item: 'plot', col: 11, row: 0, plot: 3 },
      { item: 'plot', col: 12, row: 0, plot: 4 },
      { item: 'plot', col: 13, row: 0, plot: 5 },
      { item: 'tree', col: 5, row: 0 },
      { item: 'swing', col: 8, row: 0 }, // same row as the tree: it hangs from the tree's limb
      { item: 'pond', col: 9, row: 2, use: [10, 1] },
    ],
    decor: [],
    doors: [{ side: 'front', at: 6, to: 'living' }],
    spawn: [6, 2],
  },
};
