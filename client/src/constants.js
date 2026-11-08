const ITEM_EMOJI = {
  'Iced Latte': '🧋',
  'Hot Cocoa': '☕',
  'Berry Smoothie': '🥤',
  Cookie: '🍪',
  Onigiri: '🍙',
  Pancakes: '🥞',
  'Strawberry Cake': '🍰',
  'Basic Tee': '👕',
  Scarf: '🧣',
  'Bunny Ears': '🐰',
  'Straw Hat': '👒',
  'Rain Boots': '🥾',
  Overalls: '👖',
  'Cozy Sweater': '🧶',
  'Star Sunglasses': '🕶️',
  'Golden Crown': '👑',
  Carrot: '🥕',
  Fish: '🐟'
}

const CATEGORY_EMOJI = {
  food: '🍽️',
  drink: '🥤',
  hat: '🎩',
  clothes: '👕',
  shoes: '👟',
  accessory: '💍',
  crop: '🌾',
  fish: '🐟'
}

export const OUTFIT_CATEGORIES = ['hat', 'clothes', 'shoes', 'accessory']
export const EDIBLE_CATEGORIES = ['food', 'drink', 'crop', 'fish']

// One worn item per slot (hat, clothes, shoes, accessory)
export const wornItems = (pet) =>
  Object.values(Object.fromEntries((pet.equipped ?? []).map((item) => [item.category, item])))

// CSS classes that place a worn item on the pet's body, e.g. "outfit outfit-accessory outfit-star-sunglasses"
export const outfitClass = (item) =>
  `outfit outfit-${item.category} outfit-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

export const itemEmoji = (item) => ITEM_EMOJI[item.name] ?? CATEGORY_EMOJI[item.category] ?? '📦'

export const WEATHER = {
  sunny: { emoji: '☀️', label: 'Sunny' },
  cloudy: { emoji: '☁️', label: 'Cloudy' },
  rain: { emoji: '🌧️', label: 'Rainy' },
  snow: { emoji: '❄️', label: 'Snowy' },
  storm: { emoji: '⛈️', label: 'Stormy' }
}

export const MOODS = {
  happy: { emoji: '😊', label: 'Happy' },
  energetic: { emoji: '⚡', label: 'Energetic' },
  sleepy: { emoji: '😴', label: 'Sleepy' },
  hungry: { emoji: '🍽️', label: 'Hungry' },
  sad: { emoji: '🥺', label: 'Sad' }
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

export function formatChanges(entry) {
  return [
    ['coins', entry.coins_change],
    ['energy', entry.energy_change],
    ['hunger', entry.hunger_change],
    ['happiness', entry.happiness_change],
    ['hygiene', entry.hygiene_change],
    ['XP', entry.xp_change]
  ]
    .filter(([, value]) => value)
    .map(([label, value]) => ({ label, value, text: `${value > 0 ? '+' : ''}${value} ${label}` }))
}
