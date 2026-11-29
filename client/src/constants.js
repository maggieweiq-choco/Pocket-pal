// Food keeps its emoji. Clothes are drawn with the game's sprites (see PalLayers).
const ITEM_EMOJI = {
  'Iced Latte': '🧋',
  'Hot Cocoa': '☕',
  'Berry Smoothie': '🥤',
  Cookie: '🍪',
  Onigiri: '🍙',
  Pancakes: '🥞',
  'Strawberry Cake': '🍰',
  Carrot: '🥕',
  Fish: '🐟'
}

const CATEGORY_EMOJI = {
  food: '🍽️',
  drink: '🥤',
  crop: '🌾',
  fish: '🐟'
}

// Clothes categories = the game's outfit slots (one worn item per slot)
export const OUTFIT_CATEGORIES = ['head', 'top', 'bottom']
export const OUTFIT_LABELS = { head: 'Head', top: 'Top', bottom: 'Bottom' }
export const EDIBLE_CATEGORIES = ['food', 'drink', 'crop', 'fish']

// Draw order on the pal, lowest first: pants → shirt → skirt → bow/hat (same as src/game/data/outfits.ts)
const OUTFIT_LAYER = { pants_denim: 1, shirt_stripes: 2, shirt_yellow: 2, skirt_mint: 3, bow_red: 4, hat_sun: 4 }
const SLOT_LAYER = { bottom: 1, top: 2, head: 4 }
export const outfitLayer = (item) => OUTFIT_LAYER[item.sprite_key] ?? SLOT_LAYER[item.category] ?? 0

export const isOutfit = (item) => OUTFIT_CATEGORIES.includes(item.category) && Boolean(item.sprite_key)

// The worn clothes, in drawing order
export const wornItems = (pet) => (pet.equipped ?? []).filter(isOutfit).sort((a, b) => outfitLayer(a) - outfitLayer(b))

// An outfit's walk sheet (the same one the game uses; it fits every character)
export const outfitSheet = (spriteKey) => `/assets/sprites/outfit_${spriteKey}_walk.png`

export const itemEmoji = (item) => ITEM_EMOJI[item.name] ?? CATEGORY_EMOJI[item.category] ?? '📦'

export const WEATHER = {
  sunny: { emoji: '☀️', label: 'Sunny' },
  cloudy: { emoji: '☁️', label: 'Cloudy' },
  rain: { emoji: '🌧️', label: 'Rainy' },
  snow: { emoji: '❄️', label: 'Snowy' },
  storm: { emoji: '⛈️', label: 'Stormy' }
}

// Same moods as the game (server/utils/pets.js getMood)
export const MOODS = {
  happy: { emoji: '😊', label: 'Happy' },
  ok: { emoji: '🙂', label: 'Okay' },
  hungry: { emoji: '🍽️', label: 'Hungry' },
  tired: { emoji: '😴', label: 'Tired' },
  sad: { emoji: '🥺', label: 'Sad' },
  dirty: { emoji: '🫧', label: 'Needs a wash' }
}

export const ACTIVITY_SCENES = { farm: '🌱', fish: '🎣', work: '🥐', picnic: '🧺' }

// How today's weather affects one activity, e.g. { blocked: false, text: 'Rain bonus: x2' }
export function weatherEffect(activity, weatherType) {
  const label = WEATHER[weatherType]?.label ?? weatherType
  if (activity.blocked_weather.includes(weatherType)) {
    return { blocked: true, text: `Closed: it's ${label.toLowerCase()}` }
  }
  const multiplier = activity.weather_modifiers[weatherType]
  if (multiplier > 1) return { blocked: false, text: `${label} bonus: x${multiplier}` }
  if (multiplier < 1) return { blocked: false, text: `${label}: -${Math.round((1 - multiplier) * 100)}% reward` }
  if (!activity.blocked_weather.length && !Object.keys(activity.weather_modifiers).length) {
    return { blocked: false, text: 'Any weather' }
  }
  return { blocked: false, text: 'Normal today' }
}

export function effectChips(item) {
  return [
    ['hunger', item.hunger_effect],
    ['energy', item.energy_effect],
    ['happiness', item.happiness_effect]
  ]
    .filter(([, value]) => value)
    .map(([stat, value]) => `${value > 0 ? '+' : ''}${value} ${stat}`)
}

// What raises each stat, shown when you hover a stat bar on the pet's home.
// Numbers match server/config/gameActions.js (furniture, mini games) and server/config/data.js (café, activities).
export const STAT_HINTS = {
  hunger: [
    '🍔 Cook a burger at the stove (mini game)',
    '🧊 Eat something from the fridge',
    '🍅 Grow and pick tomatoes in the garden',
    '☕ Café: Pancakes +30, Onigiri +20'
  ],
  energy: [
    '🛏️ Nap in the bed (bedroom), up to +45',
    '🌳 Lie under the apple tree and watch the sky',
    '🛋️ Rest on the sofa or armchair',
    '☕ Café: Iced Latte +25, Berry Smoothie +15',
    'Going out and the swing use energy'
  ],
  happiness: [
    '🛋️ Sofa or armchair +20, bookshelf or aquarium +15',
    '🎣 Fish in the pond or wash dishes at the kitchen sink (mini games)',
    '📔 Write in the diary at the bedroom desk',
    '🌳 Swing on the apple tree in the garden',
    '🎵 Listen together +5 (once every 30 min)',
    '🍰 Café: Strawberry Cake +20'
  ],
  hygiene: [
    '🚿 Take a shower (bathroom), up to +45',
    '🧼 Wash your hands at the bathroom sink (mini game)',
    '🚽 Use the toilet +10'
  ],
  xp: [
    'Earn XP by going out (Go Out page):',
    '💼 Part-time Job +20 · 🌾 Farm +15',
    '🎣 Fish at the Lake +10 · 🧺 Picnic +5',
    'Every 100 XP = level up and +10 happiness'
  ]
}
