// ─────────────────────────────────────────────────────────────
// WALL ITEMS — furniture that stands against the back wall (2.5D sprites).
// Their back sits on the wall line and they rise up over the wall.
// The number = how many px they stick out in front of the wall line
// (from the art pack's README). It decides:
//   - draw order (things in front of this edge draw on top),
//   - whether the pal can walk past in front of it (row 0 stays walkable
//     unless the item reaches past the pal's feet, like the bed),
//   - where the pal stands to use it.
// Applies to items and standing decor (plants hugging a side wall too).
// ─────────────────────────────────────────────────────────────

export const FRONT_EDGE: Record<string, number> = {
  sofa: 17,
  tv: 9,
  aquarium: 10,
  counter: 13,
  stove: 14,
  sink_kitchen: 13,
  nightstand: 9,
  desk: 24,
  toybox: 10,
  toilet: 15,
  sink_bath: 13,
  bookshelf: 9,
  lamp: 9,
  fridge: 12,
  closet: 10,
  shower: 20,
  bed: 50,
  counter_l: 64, // the L-counter arm reaches 2 rows into the room
  plant: 11,
  tree: 15, // garden apple tree: trunk base
};
