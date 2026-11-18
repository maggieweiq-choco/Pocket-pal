// ─────────────────────────────────────────────────────────────
// Game tuning lives here. Change numbers here, not in the scenes.
// ─────────────────────────────────────────────────────────────

/** Fallback name. The real one is the pet's name on the website (GameState.palName). */
export const PAL_NAME = 'Pip';

/**
 * Characters a pet can be (picked when adopting on the website, saved on the server as the pet's species).
 * key = the server's character key (server/config/data.js `species`), sheet = texture key in art/manifest.ts.
 * Every sheet has the same layout (4 x 4 frames of 32 x 48: down, left, right, up), so outfits fit all of them.
 * skin / skinLight = body colors, used where the pal is drawn by code (the Wash Hands mini game).
 */
export const CHARACTERS: Record<string, { sheet: string; skin: number; skinLight: number }> = {
  axolotl: { sheet: 'pal_walk', skin: 0xff9e9e, skinLight: 0xffd9c2 },
  bunny: { sheet: 'pal_bunny_walk', skin: 0xfff8ee, skinLight: 0xffffff },
  cat: { sheet: 'pal_cat_walk', skin: 0xd7d2dc, skinLight: 0xeeeaf2 },
  dog: { sheet: 'pal_dog_walk', skin: 0xd9a877, skinLight: 0xf3e1c4 },
};
export const DEFAULT_CHARACTER = 'axolotl';

/** Screen size. The world is drawn small (16px tiles) and zoomed up. */
// 1340x720: the website shows the game 10% wider and 5% taller than 16:9 (client/src/App.css .game-frame)
export const SCREEN_W = 1340;
export const SCREEN_H = 720;

/** World grid: floor tiles are 32 x 32 pixels (the 2x art). */
export const TILE = 32;
/** How much the room camera zooms in (32px art → 64px on screen). */
export const WORLD_ZOOM = 2;

/**
 * House shape (in world pixels). Every room is a box seen from the front and a bit above:
 *   - frame_top beam (BEAM tall) across the top, frame_side beams left and right
 *   - the back wall (WALL_H tall) behind the floor
 *   - side walls that run from the top corners down to the bottom corners:
 *     their bottom edge moves SIDE_SLOPE px outward for every 1 px toward the front
 *   - the floor: cols x rows tiles of 32 px; row 0 touches the back wall
 */
export const BEAM = 16; // wooden frame thickness (frame_* sprites)
export const WALL_H = 64; // back wall height (wall_*_upper + wall_*_lower)
export const SIDE_SLOPE = 3 / 8; // side walls: px outward per px toward the front
/** Top edge of the floor (the "wall line"). */
export const FLOOR_Y = BEAM + WALL_H; // 80
/** Doors on side walls: width along the wall and height (match door_side_*.png). */
/** Side-wall door sprite (door_side_left/right.png): the front door turned sideways.
 *  width = px on screen; it covers width / SIDE_SLOPE px of the wall. */
export const SIDE_DOOR = { width: 13, height: 64 };
/** Side-wall door mats (door_mat_side_left/right.png): px along the wall. */
export const SIDE_MAT_LEN = 26;

/** Where the room is drawn on screen: between the top bar and the bottom bar. */
export const TOP_BAR_H = 68;
export const BOTTOM_BAR_H = 56;
export const ROOM_VIEW = { x: 0, y: TOP_BAR_H, w: SCREEN_W, h: SCREEN_H - TOP_BAR_H - BOTTOM_BAR_H };

/** Colors outside the house. */
export const SKY_COLOR = '#d6ebf7';
export const GRASS_COLOR = 0x9fdcbc;

/** Pal walking speed, in world pixels per second, and walk animation speed. */
export const WALK_SPEED = 64;
export const WALK_FPS = 8;
/** Idle chores: first one after this long with no input, then every few seconds. */
export const CHORE_FIRST_MS = 25000;
export const CHORE_GAP_MS: [number, number] = [25000, 35000];
export const CHORE_ACT_MS = 1800;

// ── Garden ───────────────────────────────────────────────────
/** Number of garden plots (3 on the left, 3 on the right). */
export const PLOT_COUNT = 6;
/** How long after planting / caring until a plant needs care again (real ms; Fast time speeds it up). */
export const PLANT_NEED_MS = 30_000;
/** What a plant can need, and how often (weights). */
export const PLANT_NEEDS = { water: 3, trim: 2, music: 2 } as const;
/** Rewards. */
export const HARVEST_EFFECTS = { hunger: 15, happiness: 10 } as const;
export const CARE_EFFECTS = { happiness: 6 } as const;
/** Garden swing ride (Pip faces you, so it swings toward you and away). */
export const SWING = {
  /** Where the seat starts in swing.png (rows above it are rope). */
  seatY: 72,
  /** Biggest swing angle (radians). */
  maxAngle: 0.6,
  /** Full swings per ride. */
  swings: 3,
  /** 2.5D: how much moving toward you shows as moving down the screen (0–1). */
  toward: 0.7,
  /** How much bigger the seat and Pip get at the front of the swing. */
  grow: 0.12,
} as const;

// ── Mini game: Burger (stove) ────────────────────────────────
export const BURGER = {
  /** How long the cooking bar takes to go from raw to burnt (ms). */
  cookMs: 4000,
  /** The green "just right" part of the bar (0–1). Flip inside it for a perfect burger. */
  perfectFrom: 0.55,
  perfectTo: 0.8,
  /** Pip eats a perfect burger. */
  good: { hunger: 40, happiness: 5 },
  /** Pip eats a raw or burnt burger: hunger goes down a little. */
  bad: { hunger: -5 },
} as const;

// ── Mini game: Wash hands (bathroom sink) ────────────────────
export const WASH_HANDS = {
  /** Dirty spots at full hygiene / at 0 hygiene (in between = on a line). */
  minSpots: 2,
  maxSpots: 12,
  /** How far (px) you rub the soap over a spot to turn it into foam. */
  scrubPx: 240,
  /** How long (ms) the water must run over the foam to rinse it off. */
  rinseMs: 450,
  /** Reward: hygiene = base + perSpot × spots, plus a little happiness. */
  hygieneBase: 10,
  hygienePerSpot: 2,
  happiness: 3,
} as const;

// ── Diary (bedroom desk) ─────────────────────────────────────
export const DIARY = {
  /** Oldest entries are dropped past this many (keeps the save small). */
  maxEntries: 100,
  /** Longest entry, in characters. */
  maxChars: 300,
  /** "How do you feel?" — one per entry. */
  moods: ['😊', '😄', '🥰', '😐', '😢', '😠', '😴', '😋'],
  /** Click to add to the text. */
  stickers: ['❤️', '⭐', '🌸', '🍔', '🐟', '🌱', '🛁', '🎵', '☀️', '🌧️', '🎮', '📚', '🎉', '🍓'],
  /** Given once when you close the diary after writing at least one entry. */
  writeEffects: { happiness: 5 },
} as const;

// ── Stats ────────────────────────────────────────────────────

export type StatKey = 'hunger' | 'happiness' | 'energy' | 'hygiene';
export const STAT_KEYS: StatKey[] = ['hunger', 'happiness', 'energy', 'hygiene'];

export const STAT_INFO: Record<StatKey, { label: string; color: number; lowMood: MoodKey }> = {
  hunger: { label: 'Hunger', color: 0xf07a4f, lowMood: 'hungry' },
  happiness: { label: 'Happiness', color: 0xe57fb0, lowMood: 'sad' },
  energy: { label: 'Energy', color: 0xf2b84b, lowMood: 'tired' },
  hygiene: { label: 'Hygiene', color: 0x6fb7e9, lowMood: 'dirty' },
};

/** Starting value for every stat in a new game. */
export const START_STAT = 80;

/** How many points each stat loses per REAL hour. The server uses the same numbers (server/config/gameActions.js). */
export const DECAY_PER_HOUR: Record<StatKey, number> = {
  hunger: 6,
  happiness: 5,
  energy: 4,
  hygiene: 3,
};

/** A gap longer than this counts as "you were away" (shows the welcome-back card). */
export const AWAY_THRESHOLD_MS = 2 * 60 * 1000;
/** We never count more than this much away-time, so the pal is never wiped out. */
export const AWAY_CAP_HOURS = 12;
/** Below this value a stat counts as "low": the pal changes face and shows a thought bubble. */
export const LOW_STAT = 35;
/** Average above this = happy face. */
export const HAPPY_AVERAGE = 70;

// ── Pets of your pet (aquarium) ───────────────────────────────

/** Fish get hungry this many points per real hour (0 = full, 100 = starving). */
export const FISH_HUNGER_PER_HOUR = 12;
/** Fish show a "!" when their hunger is above this. */
export const FISH_HUNGRY_AT = 50;

// ── Moods ─────────────────────────────────────────────────────

export type MoodKey = 'happy' | 'ok' | 'hungry' | 'sad' | 'tired' | 'dirty' | 'sleep';

export const MOOD_TEXT: Record<MoodKey, string> = {
  happy: 'feels great!',
  ok: 'is doing okay.',
  hungry: 'is hungry.',
  sad: 'is feeling down.',
  tired: 'is sleepy.',
  dirty: 'needs a wash.',
  sleep: 'is napping…',
};

// ── Server (the game saves to the website's API, see src/game/net/server.ts) ──

/** Save the game-only data (garden, diary, aquarium, room) at most this often. */
export const AUTOSAVE_MS = 30_000;
/** A change waits this long before it is saved, so a burst of changes is one request. */
export const SAVE_DELAY_MS = 2000;
/** Ask the server for the pet's stats this often (catches changes made on the website). */
export const SYNC_MS = 60_000;

// ── UI colors ─────────────────────────────────────────────────

export const UI = {
  panel: 0x2b2340,
  panelAlpha: 0.88,
  panelLight: 0x3a3052,
  text: '#fff8ee',
  textSoft: '#d9cfe8',
  accent: 0xf07a4f,
  accentText: '#f07a4f',
  font: '"Trebuchet MS", "Segoe UI", Verdana, sans-serif',
};
