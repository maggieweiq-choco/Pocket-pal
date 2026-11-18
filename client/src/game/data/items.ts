// ─────────────────────────────────────────────────────────────
// ITEMS — everything the pal can use.
// To add an item: add an entry here, then place it in a room
// in src/data/rooms.ts. Effects are added to the pal's stats.
// The server only accepts effects from items listed in
// server/config/gameActions.js — add new items there too.
// ─────────────────────────────────────────────────────────────
import type { StatKey } from '../config';

export type Effects = Partial<Record<StatKey, number>>;

export interface ItemDef {
  /** Shown in the hover hint. */
  name: string;
  /** Texture key (see src/art). */
  texture: string;
  /** What the pal does, e.g. "Grab a snack". */
  action: string;
  /** Stat changes when the action finishes. Negative numbers cost stats. */
  effects?: Effects;
  /** How long the action takes (ms). */
  durationMs?: number;
  /** 'on' = the pal climbs onto the item (bed, sofa, armchair).
   *  'in' = the pal steps inside it, between its back and front layers (shower). */
  pose?: 'stand' | 'on' | 'in';
  /** With pose 'on' / 'in': how many pixels above the sprite's bottom edge the pal's feet go (default 8). */
  poseY?: number;
  /** With pose 'on' / 'in': feet x from the sprite's left edge (default: the middle). */
  poseX?: number;
  /** With pose 'on' / 'in': which way the pal faces while using it (default 'down'). */
  poseFace?: 'up' | 'down' | 'left' | 'right';
  /** With pose 'on': the pal sits behind the sprite (a chair seen from the back: only the head shows). */
  poseBehind?: boolean;
  /** A front layer drawn over the pal (same size and spot as `texture`), for pose 'in'. */
  frontTexture?: string;
  /** Take the clothes off while using it (shower). */
  undress?: boolean;
  /** Extra effect while using it. */
  effect?: 'water';
  /** Icon in the pal's bubble while using it (default: icon of the biggest effect). */
  icon?: string;
  /** How many floor rows the bottom of the sprite covers (default 1; the bed is 2). */
  blockRows?: number;
  /** Opens a mini game scene instead of a simple action (key from src/minigames). */
  minigame?: string;
  /** Clicking this item uses another item in the same room instead (TV → sofa). */
  redirect?: string;
  /** Special behaviour handled in code. */
  special?: 'aquarium' | 'closet' | 'fridge' | 'plot' | 'swing' | 'sky';
  /** Not built yet — clicking shows this message. */
  comingSoon?: string;
}

export const ITEMS: Record<string, ItemDef> = {
  // ── Kitchen ──
  fridge: {
    name: 'Fridge',
    texture: 'fridge',
    action: 'Open the fridge (eat food from the café)',
    special: 'fridge', // the food is stored on the server; the website shows the fridge screen
  },
  stove: {
    name: 'Stove',
    texture: 'stove',
    action: 'Cook a burger (mini game)',
    minigame: 'Burger',
  },
  sinkKitchen: {
    name: 'Kitchen sink',
    texture: 'sink_kitchen',
    action: 'Wash the dishes (mini game)',
    minigame: 'WashDishes',
  },

  // ── Living room ──
  bookshelf: {
    name: 'Bookshelf',
    texture: 'bookshelf',
    action: 'Read a book',
    effects: { happiness: 15, energy: 5 },
    durationMs: 2200,
    icon: 'icon_happiness',
  },
  sofa: {
    name: 'Sofa',
    texture: 'sofa',
    action: 'Relax on the sofa',
    effects: { happiness: 20, energy: 10 },
    durationMs: 2600,
    pose: 'on',
    poseY: 18,
  },
  tv: {
    name: 'TV',
    texture: 'tv',
    action: 'Watch TV in the armchair',
    redirect: 'armchair',
  },
  armchair: {
    name: 'Armchair',
    texture: 'armchair_back', // it stands in front of the TV, so we see its back
    action: 'Watch TV in the armchair',
    effects: { happiness: 20, energy: 10 },
    durationMs: 2600,
    pose: 'on',
    poseY: 14,
    poseFace: 'up', // face the screen
    poseBehind: true, // the backrest hides Pip's body, the head pokes out on top
  },
  aquarium: {
    name: 'Aquarium',
    texture: 'aquarium',
    action: 'Feed the fish',
    special: 'aquarium',
    durationMs: 1600,
    icon: 'icon_fish',
  },

  // ── Bedroom ──
  bed: {
    name: 'Bed',
    texture: 'bed',
    action: 'Take a nap',
    effects: { energy: 45 },
    durationMs: 3600,
    pose: 'on',
    poseY: 30,
    icon: 'icon_zzz',
    blockRows: 2,
  },
  closet: {
    name: 'Closet',
    texture: 'closet',
    action: 'Change outfit',
    special: 'closet',
  },
  desk: {
    name: 'Desk',
    texture: 'desk',
    action: 'Write in the diary',
    minigame: 'Diary', // src/scenes/DiaryScene.ts
    pose: 'on', // sit on the desk's little chair, facing the desk
    poseFace: 'up',
    poseX: 13,
    poseY: 16,
  },
  toybox: {
    name: 'Toy box',
    texture: 'toybox',
    action: 'Play with toys',
    comingSoon: 'Toys are coming soon!',
  },

  // ── Bathroom ──
  toilet: {
    name: 'Toilet',
    texture: 'toilet',
    action: 'Use the toilet',
    effects: { hygiene: 10, happiness: 5 },
    durationMs: 1500,
  },
  sinkBath: {
    name: 'Sink',
    texture: 'sink_bath',
    action: 'Wash your hands (mini game)',
    minigame: 'WashHands',
  },
  shower: {
    name: 'Shower',
    texture: 'shower',
    action: 'Take a shower',
    effects: { hygiene: 45, happiness: 5 },
    durationMs: 2600,
    pose: 'in',
    poseX: 16,
    poseY: 22,
    frontTexture: 'shower_front',
    undress: true,
    effect: 'water',
  },

  // ── Garden ──
  tree: {
    name: 'Apple tree',
    texture: 'tree',
    action: 'Lie down and watch the sky',
    effects: { energy: 15, happiness: 10 },
    special: 'sky',
    minigame: 'SkyWatch',
  },
  swing: {
    name: 'Swing',
    texture: 'swing',
    action: 'Swing for a bit',
    effects: { happiness: 15, energy: -3 },
    durationMs: 4200,
    special: 'swing',
  },
  pond: {
    name: 'Pond',
    texture: 'pond',
    action: 'Go fishing',
    minigame: 'Fishing',
    blockRows: 2,
  },
  plot: {
    name: 'Garden plot',
    texture: 'plot',
    action: 'Tend the plant',
    special: 'plot',
  },
};

/** Aquarium numbers: feeding hungry fish is more rewarding than watching full ones. */
export const AQUARIUM = {
  feedHungry: { happiness: 15 } as Effects,
  watchFull: { happiness: 5 } as Effects,
};

/**
 * Idle chores: when you leave Pip alone for a few seconds, it walks to one of
 * these items and does a little chore (no stat changes — it just looks alive).
 * Key = item id above. Remove a line to stop Pip doing that chore.
 */
export const CHORES: Record<string, string> = {
  fridge: 'Tidying the fridge',
  stove: 'Wiping the stove',
  sinkKitchen: 'Rinsing a cup',
  bookshelf: 'Dusting the books',
  sofa: 'Fluffing the pillows',
  aquarium: 'Wiping the glass',
  armchair: 'Fluffing the cushion',
  closet: 'Folding clothes',
  bed: 'Making the bed',
  desk: 'Tidying the desk',
  toybox: 'Sorting the toys',
  toilet: 'Scrubbing the toilet',
  sinkBath: 'Polishing the sink',
  shower: 'Scrubbing the tiles',
  tree: 'Picking up leaves',
  swing: 'Pushing the swing',
  pond: 'Watching the fish',
  plot: 'Pulling weeds',
};
