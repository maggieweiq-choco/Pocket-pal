// What the Pocket Pal game may change, per action.
//
// The game (client/src/game) sends POST /api/pets/:id/game/actions { source, effects }.
// The server only accepts a source listed here and clamps every stat change into its
// [min, max] range, so a player can't send "+1000 hunger" from the browser console.
// Stats that a source doesn't list can't be changed by it.
//
// Keep these in step with the game:
//   furniture  → client/src/game/data/items.ts (effects)
//   mini games → client/src/game/minigames/*.ts and the numbers in client/src/game/config.ts
export const GAME_ACTIONS = {
  // Furniture
  bookshelf: { happiness: [0, 15], energy: [0, 5] },
  sofa: { happiness: [0, 20], energy: [0, 10] },
  armchair: { happiness: [0, 20], energy: [0, 10] },
  aquarium: { happiness: [0, 15] },
  bed: { energy: [0, 45] },
  toilet: { hygiene: [0, 10], happiness: [0, 5] },
  shower: { hygiene: [0, 45], happiness: [0, 5] },
  swing: { happiness: [0, 15], energy: [-3, 0] },
  closet: { happiness: [0, 5] }, // a new outfit
  harvest: { hunger: [0, 15], happiness: [0, 10] }, // garden plot

  // Mini games (the reward depends on how well you play, so these are ranges)
  Burger: { hunger: [-5, 40], happiness: [0, 5] },
  WashDishes: { happiness: [0, 25], hygiene: [0, 5] },
  WashHands: { hygiene: [0, 34], happiness: [0, 3] },
  Fishing: { happiness: [0, 25], energy: [-4, 0] },
  PlantCare: { happiness: [0, 6] },
  SkyWatch: { energy: [0, 15], happiness: [0, 10] },
  Diary: { happiness: [0, 5] }
}

// Stats drop over real time with the game's numbers (client/src/game/config.ts DECAY_PER_HOUR).
export const DECAY_PER_HOUR = { hunger: 6, happiness: 5, energy: 4, hygiene: 3 }
// Time away is counted up to this many hours, so the pal is never wiped out (game: AWAY_CAP_HOURS).
export const MAX_DECAY_HOURS = 12
// Mood thresholds (game: LOW_STAT, HAPPY_AVERAGE, STAT_INFO[*].lowMood)
export const LOW_STAT = 35
export const HAPPY_AVERAGE = 70
export const LOW_MOOD = { hunger: 'hungry', happiness: 'sad', energy: 'tired', hygiene: 'dirty' }
