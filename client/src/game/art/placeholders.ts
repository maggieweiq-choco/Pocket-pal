// ─────────────────────────────────────────────────────────────
// FALLBACK art, drawn in code. The game uses the PNGs listed in
// src/art/manifest.ts; these are only drawn if a PNG is missing
// (at the old 1x size, so a missing PNG is easy to spot).
// ─────────────────────────────────────────────────────────────
import { Painter } from './Painter';

export interface Placeholder {
  w: number;
  h: number;
  draw: (p: Painter) => void;
}

/** Shared palette — keep new art inside these colors so everything matches. */
export const C = {
  ink: '#2b2340',
  coral: '#f07a4f',
  coralDark: '#d9623a',
  peach: '#ffd9c2',
  cream: '#fff8ee',
  white: '#ffffff',
  cheek: '#ff9e9e',
  green: '#6cc79a',
  greenDark: '#3e9b6e',
  yellow: '#f2b84b',
  sand: '#f2d38b',
  blue: '#7fb8e6',
  blueLight: '#bfe3f7',
  blueDark: '#4a7fb5',
  lav: '#ece4fa',
  purple: '#9b86c9',
  purpleDark: '#8a74bb',
  purpleLight: '#b3a1dd',
  wood: '#c48a5a',
  woodDark: '#8e5c3a',
  woodDeep: '#6b4229',
  grey: '#d7d2dc',
  greyMid: '#a69fb0',
  greyDark: '#7a7287',
  red: '#e05a5a',
  pink: '#e57fb0',
  plum: '#3a3052',
};

// ── Icons (12 x 12) ───────────────────────────────────────────

const ICON_HEART = [
  '............',
  '.kkk....kkk.',
  'khhhk..khhhk',
  'khhhhkkhhhhk',
  'khwhhhhhhhhk',
  'khhhhhhhhhhk',
  '.khhhhhhhhk.',
  '..khhhhhhk..',
  '...khhhhk...',
  '....khhk....',
  '.....kk.....',
  '............',
];

const ICON_BOLT = [
  '.....kkkk...',
  '....kyyyk...',
  '....kyyk....',
  '...kyyk.....',
  '...kyykkkk..',
  '..kyyyyyyk..',
  '..kkkkyyk...',
  '.....kyk....',
  '....kyk.....',
  '...kyk......',
  '...kk.......',
  '............',
];

const ICON_DROP = [
  '......k.....',
  '.....kbk....',
  '.....kbk....',
  '....kbbbk...',
  '...kbbbbbk..',
  '..kbwbbbbbk.',
  '..kbwbbbbbk.',
  '..kbbbbbbbk.',
  '..kbbbbbbbk.',
  '...kbbbbbk..',
  '....kkkkk...',
  '............',
];

const ICON_FISH = [
  '............',
  '............',
  '............',
  '....kkkk....',
  '...kyyyyk.kk',
  '..kykyyyykyk',
  '..kyyyyyyyyk',
  '...kyyyyk.kk',
  '....kkkk....',
  '............',
  '............',
  '............',
];

const ICON_ZZZ = [
  '............',
  '......kkkk..',
  '........k...',
  '.......k....',
  '......kkkk..',
  '............',
  '.kkkk.......',
  '...k........',
  '..k.........',
  '.kkkk.......',
  '............',
  '............',
];

const ICON_COLORS = { k: C.ink, h: C.pink, w: C.white, y: C.yellow, b: C.blue };

// ── Floors & walls ────────────────────────────────────────────

function wall(base: string, stripe: string, lower: string, isLower: boolean): Placeholder {
  return {
    w: 16,
    h: 16,
    draw: (p) => {
      p.rect(0, 0, 16, 16, base);
      p.rect(3, 0, 1, 16, stripe).rect(11, 0, 1, 16, stripe);
      if (isLower) {
        p.rect(0, 9, 16, 5, lower).rect(0, 9, 16, 1, C.woodDark);
        p.rect(0, 14, 16, 2, C.woodDark);
      }
    },
  };
}

const WALL_THEMES: Record<string, [string, string, string]> = {
  kitchen: ['#dcefe4', '#cfe6d9', '#b9dcc8'],
  living: ['#f3e1c4', '#ead3ae', '#dcc09a'],
  bedroom: ['#e2d8f3', '#d5c8ec', '#c3b3e2'],
  bathroom: ['#d3e9f4', '#c3dff0', '#a9d0e8'],
};

function wallPlaceholders(): Record<string, Placeholder> {
  const out: Record<string, Placeholder> = {};
  for (const [name, [base, stripe, lower]] of Object.entries(WALL_THEMES)) {
    out[`wall_${name}_upper`] = wall(base, stripe, lower, false);
    out[`wall_${name}_lower`] = wall(base, stripe, lower, true);
  }
  return out;
}

// ── Everything else ───────────────────────────────────────────

export const PLACEHOLDERS: Record<string, Placeholder> = {
  shadow: { w: 12, h: 4, draw: (p) => p.alpha(0.22, () => p.disc(6, 2, 6, C.ink, 2)) },

  // Stat + UI icons
  icon_hunger: {
    w: 12,
    h: 12,
    draw: (p) => {
      p.disc(6, 7, 4.6, C.ink).disc(6, 7, 3.6, C.red).px(4, 5, C.white).px(4, 6, C.white);
      p.rect(6, 1, 1, 3, C.woodDeep).pxs([[7, 2], [8, 1], [8, 2], [9, 1]], C.green);
    },
  },
  icon_happiness: { w: 12, h: 12, draw: (p) => p.map(ICON_HEART, ICON_COLORS) },
  icon_energy: { w: 12, h: 12, draw: (p) => p.map(ICON_BOLT, ICON_COLORS) },
  icon_hygiene: { w: 12, h: 12, draw: (p) => p.map(ICON_DROP, ICON_COLORS) },
  icon_fish: { w: 12, h: 12, draw: (p) => p.map(ICON_FISH, ICON_COLORS) },
  icon_zzz: { w: 12, h: 12, draw: (p) => p.map(ICON_ZZZ, ICON_COLORS) },
  // "Exit this way" arrow shown at front doors (always drawn in code).
  exit_arrow: {
    w: 12,
    h: 12,
    draw: (p) =>
      p.map(
        [
          '...kkkkkk...',
          '...kwwwwk...',
          '...kwwwwk...',
          '...kwwwwk...',
          'kkkkwwwwkkkk',
          'kwwwwwwwwwwk',
          '.kwwwwwwwwk.',
          '..kwwwwwwk..',
          '...kwwwwk...',
          '....kwwk....',
          '.....kk.....',
          '............',
        ],
        { k: C.ink, w: C.cream },
      ),
  },
  icon_dots: { w: 12, h: 12, draw: (p) => p.rect(2, 6, 2, 2, C.ink).rect(5, 6, 2, 2, C.ink).rect(8, 6, 2, 2, C.ink) },

  bubble: {
    w: 18,
    h: 18,
    draw: (p) => {
      p.roundBox(0, 0, 18, 15, C.white, C.ink);
      p.rect(7, 14, 4, 1, C.white).pxs([[6, 14], [11, 14], [7, 15], [10, 15]], C.ink);
      p.rect(8, 15, 2, 1, C.white).pxs([[8, 16], [9, 16]], C.ink);
    },
  },

  // Floors
  floor_kitchen: {
    w: 16,
    h: 16,
    draw: (p) => p.rect(0, 0, 16, 16, '#f3ece0').rect(0, 0, 8, 8, '#e6dccb').rect(8, 8, 8, 8, '#e6dccb'),
  },
  floor_wood: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.rect(0, 0, 16, 16, '#d9a877');
      for (const y of [3, 7, 11, 15]) p.rect(0, y, 16, 1, '#b98556');
      p.rect(5, 0, 1, 3, '#b98556').rect(12, 4, 1, 3, '#b98556').rect(2, 8, 1, 3, '#b98556').rect(9, 12, 1, 3, '#b98556');
      p.pxs([[8, 1], [3, 5], [14, 9], [6, 13]], '#cf9a68');
    },
  },
  floor_bath: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.rect(0, 0, 16, 16, '#d8ecf7').rect(7, 0, 1, 16, '#a9d0e8').rect(15, 0, 1, 16, '#a9d0e8');
      p.rect(0, 7, 16, 1, '#a9d0e8').rect(0, 15, 16, 1, '#a9d0e8').px(2, 2, C.white).px(10, 10, C.white);
    },
  },
  floor_bed: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.rect(0, 0, 16, 16, '#e8def6');
      for (let y = 1; y < 16; y += 4) for (let x = (y % 8 === 1 ? 1 : 3); x < 16; x += 4) p.px(x, y, '#d8cbef');
    },
  },
  ...wallPlaceholders(),

  door: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(1, 2, 14, 30, C.wood, C.woodDeep);
      p.rect(3, 5, 10, 10, '#b07a4f').rect(3, 18, 10, 11, '#b07a4f');
      p.rect(0, 0, 16, 3, C.woodDark).rect(0, 0, 1, 32, C.woodDark).rect(15, 0, 1, 32, C.woodDark);
      p.rect(11, 16, 2, 2, C.yellow);
    },
  },
  door_mat: { w: 16, h: 16, draw: (p) => p.box(2, 3, 12, 8, '#d9a877', C.woodDark).rect(4, 5, 8, 1, '#c48a5a').rect(4, 8, 8, 1, '#c48a5a') },

  window: {
    w: 32,
    h: 16,
    draw: (p) => {
      p.box(1, 2, 30, 13, C.blueLight, C.woodDark);
      p.disc(9, 7, 3, C.white, 2).disc(13, 6, 3, C.white, 2.5);
      p.rect(16, 2, 1, 13, C.woodDark).rect(1, 8, 30, 1, C.woodDark);
      p.rect(0, 14, 32, 2, C.wood);
    },
  },

  // Kitchen
  fridge: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.roundBox(1, 1, 14, 30, '#e8f4f0', C.ink);
      p.rect(12, 2, 2, 28, '#cfe3dc').rect(2, 2, 10, 1, C.white);
      p.rect(2, 11, 12, 1, C.ink);
      p.rect(10, 5, 1, 4, C.greyDark).rect(10, 14, 1, 6, C.greyDark);
      p.px(4, 4, C.red).px(5, 4, C.yellow);
    },
  },
  counter: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(0, 2, 16, 14, C.wood, C.ink).rect(1, 3, 14, 3, '#ece6dc').rect(1, 6, 14, 1, C.greyMid);
      p.rect(8, 7, 1, 8, C.woodDark).px(6, 10, C.yellow).px(10, 10, C.yellow);
    },
  },
  stove: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(0, 2, 16, 14, C.grey, C.ink).rect(1, 3, 14, 4, '#eeeaf2');
      p.disc(4.5, 5, 2, C.ink).disc(11.5, 5, 2, C.ink);
      p.box(3, 8, 10, 6, C.plum, C.ink).rect(5, 10, 6, 2, C.greyDark).rect(4, 8, 8, 1, C.greyMid);
      p.px(2, 7, C.red).px(13, 7, C.red);
    },
  },
  sink_kitchen: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(0, 2, 16, 14, C.wood, C.ink).rect(1, 3, 14, 3, '#ece6dc').rect(1, 6, 14, 1, C.greyMid);
      p.box(3, 3, 10, 3, '#a9d0e8', C.greyDark).rect(7, 0, 2, 1, C.greyDark).rect(7, 1, 1, 2, C.greyDark);
      p.rect(8, 7, 1, 8, C.woodDark).px(6, 10, C.yellow).px(10, 10, C.yellow);
    },
  },
  table: {
    w: 32,
    h: 16,
    draw: (p) => {
      p.rect(3, 12, 2, 4, C.woodDeep).rect(27, 12, 2, 4, C.woodDeep);
      p.box(1, 3, 30, 9, C.wood, C.ink).rect(2, 10, 28, 1, C.woodDark);
      p.disc(16, 6.5, 3, C.cream, 1.6).disc(15, 5.5, 1.2, C.red).disc(17.5, 5.5, 1.2, C.yellow);
    },
  },

  // Living room
  bookshelf: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(1, 1, 14, 31, C.woodDark, C.ink);
      const shelves = [3, 13, 23];
      const books = [C.blue, C.red, C.green, C.yellow, C.purple, C.pink];
      shelves.forEach((y, s) => {
        p.rect(3, y, 10, 8, C.woodDeep);
        for (let i = 0; i < 4; i++) p.rect(3 + i * 2 + (i > 1 ? 1 : 0), y + 2 - (i % 2), 2, 6 + (i % 2), books[(i + s * 2) % books.length]);
      });
    },
  },
  tv: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(2, 11, 12, 5, C.woodDark, C.ink);
      p.box(1, 1, 14, 10, C.plum, C.ink).pxs([[3, 3], [4, 3], [3, 4]], C.blue);
      p.rect(7, 11, 2, 1, C.ink);
    },
  },
  sofa: {
    w: 48,
    h: 16,
    draw: (p) => {
      p.box(3, 1, 42, 8, C.purpleDark, C.ink);
      p.box(3, 7, 42, 7, C.purpleLight, C.ink);
      p.rect(17, 8, 1, 5, C.purple).rect(31, 8, 1, 5, C.purple);
      p.box(0, 4, 6, 11, C.purpleDark, C.ink).box(42, 4, 6, 11, C.purpleDark, C.ink);
      p.rect(5, 14, 2, 2, C.ink).rect(41, 14, 2, 2, C.ink);
    },
  },
  rug: {
    w: 48,
    h: 32,
    draw: (p) => {
      p.roundBox(0, 0, 48, 32, '#f6c9b4', '#e08f74');
      p.rect(3, 3, 42, 1, '#e08f74').rect(3, 28, 42, 1, '#e08f74');
      for (let x = 8; x < 44; x += 8) p.disc(x, 16, 2.5, '#fbe1d4');
    },
  },
  aquarium: {
    w: 32,
    h: 16,
    draw: (p) => {
      p.box(0, 10, 32, 6, C.woodDark, C.ink).rect(15, 11, 2, 4, C.woodDeep);
      p.box(1, 0, 30, 11, '#a6d8f2', C.ink);
      p.rect(2, 1, 28, 2, '#c7e8f8').rect(2, 7, 28, 2, C.sand);
      p.rect(5, 3, 1, 4, C.green).rect(6, 4, 1, 3, C.greenDark).rect(25, 4, 1, 3, C.green).rect(26, 3, 1, 4, C.greenDark);
      p.pxs([[20, 4], [21, 2]], C.white);
    },
  },
  fish_orange: { w: 5, h: 3, draw: (p) => p.map(['y.yy.', 'yyyyk', 'y.yy.'], { y: C.coral, k: C.ink }) },
  fish_blue: { w: 5, h: 3, draw: (p) => p.map(['y.yy.', 'yyyyk', 'y.yy.'], { y: C.blueDark, k: C.ink }) },
  plant: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.disc(8, 6, 4.5, C.green).disc(4.5, 8, 2.8, C.greenDark).disc(11.5, 8, 2.8, C.greenDark).pxs([[7, 3], [9, 5]], '#9ee0bf');
      p.box(5, 10, 6, 6, C.wood, C.ink).rect(5, 10, 6, 1, C.woodDark);
    },
  },
  lamp: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(3, 3, 10, 7, C.yellow, C.ink).rect(4, 4, 8, 1, '#f8d68c');
      p.rect(7, 10, 2, 18, C.greyDark).box(4, 27, 8, 4, C.plum, C.ink);
    },
  },

  // Bedroom
  bed: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(0, 0, 16, 8, C.woodDark, C.ink);
      p.box(1, 6, 14, 25, C.cream, C.ink);
      p.roundBox(3, 8, 10, 5, C.white, C.greyMid);
      p.box(1, 15, 14, 16, C.blue, C.ink).rect(2, 16, 12, 2, '#a9d0f0');
      p.pxs([[4, 21], [9, 23], [6, 27], [11, 19]], '#a9d0f0');
    },
  },
  nightstand: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(1, 6, 14, 10, C.wood, C.ink).rect(2, 10, 12, 1, C.woodDark).px(8, 12, C.yellow);
      p.box(5, 0, 6, 4, C.yellow, C.ink).rect(7, 4, 2, 2, C.greyDark);
    },
  },
  closet: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(0, 1, 16, 31, C.wood, C.ink).rect(1, 2, 14, 2, C.woodDark);
      p.rect(8, 4, 1, 27, C.woodDark).px(6, 17, C.yellow).px(10, 17, C.yellow);
    },
  },
  desk: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.rect(1, 9, 2, 7, C.woodDark).rect(13, 9, 2, 7, C.woodDark);
      p.box(0, 4, 16, 6, C.wood, C.ink);
      p.rect(3, 5, 5, 3, C.white).rect(10, 6, 4, 1, C.yellow);
    },
  },
  toybox: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.disc(6, 3, 2.6, C.blue).disc(11, 3.5, 2, C.green);
      p.box(1, 5, 14, 11, C.red, C.ink).rect(2, 10, 12, 2, C.yellow);
      p.box(0, 4, 16, 3, C.coral, C.ink);
    },
  },

  // Bathroom
  toilet: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(3, 0, 10, 6, C.white, C.ink).rect(4, 1, 8, 1, '#eef3f7');
      p.roundBox(2, 5, 12, 10, C.white, C.ink);
      p.rect(4, 7, 8, 5, '#eef3f7').rect(6, 8, 4, 3, '#a9d0e8');
    },
  },
  sink_bath: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.box(6, 8, 4, 8, C.white, C.ink);
      p.roundBox(1, 2, 14, 7, C.white, C.ink).rect(3, 4, 10, 3, '#a9d0e8');
      p.rect(7, 0, 2, 3, C.greyDark);
    },
  },
  mirror: {
    w: 16,
    h: 16,
    draw: (p) => {
      p.roundBox(3, 2, 10, 12, '#cfe8f5', C.ink);
      p.pxs([[5, 5], [6, 4], [5, 6], [9, 9], [10, 8]], C.white);
    },
  },
  shower: {
    w: 16,
    h: 32,
    draw: (p) => {
      p.box(0, 22, 16, 10, C.grey, C.ink).rect(1, 23, 14, 2, C.white);
      p.alpha(0.5, () => p.rect(1, 3, 14, 20, C.blueLight));
      p.rect(0, 2, 1, 21, C.ink).rect(15, 2, 1, 21, C.ink).rect(0, 2, 16, 1, C.ink);
      p.rect(7, 3, 2, 3, C.greyDark).rect(5, 6, 6, 2, C.greyDark);
      p.pxs([[6, 10], [9, 12], [7, 15], [10, 17], [5, 19]], C.blue);
    },
  },
  towel: {
    w: 16,
    h: 16,
    draw: (p) => p.rect(2, 3, 12, 1, C.greyDark).box(4, 4, 8, 10, C.pink, C.ink).rect(5, 10, 6, 1, C.white),
  },
  bathmat: {
    w: 16,
    h: 16,
    draw: (p) => p.roundBox(1, 4, 14, 9, '#9fd3f0', '#6fb7e9').rect(3, 6, 10, 1, C.white).rect(3, 10, 10, 1, C.white),
  },
};
