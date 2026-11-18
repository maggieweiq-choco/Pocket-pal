// Seed data loaded by reset.js

export const items = [
  // Café: bought into the fridge (storage), eaten later from the fridge in the game
  { name: 'Iced Latte', category: 'drink', sold_at: 'cafe', price: 15, energy_effect: 25 },
  { name: 'Hot Cocoa', category: 'drink', sold_at: 'cafe', price: 12, energy_effect: 10, happiness_effect: 10 },
  { name: 'Berry Smoothie', category: 'drink', sold_at: 'cafe', price: 18, hunger_effect: 10, energy_effect: 15 },
  { name: 'Cookie', category: 'food', sold_at: 'cafe', price: 5, hunger_effect: 5, happiness_effect: 5 },
  { name: 'Onigiri', category: 'food', sold_at: 'cafe', price: 10, hunger_effect: 20 },
  { name: 'Pancakes', category: 'food', sold_at: 'cafe', price: 20, hunger_effect: 30, happiness_effect: 5 },
  { name: 'Strawberry Cake', category: 'food', sold_at: 'cafe', price: 30, hunger_effect: 15, happiness_effect: 20 },

  // Shop: clothes. category = the game's outfit slot (head / top / bottom).
  // sprite_key = the outfit id in client/src/game/data/outfits.ts; the game and the website
  // both draw client/public/assets/sprites/outfit_<sprite_key>_walk.png (it fits every character)
  { name: 'Yellow Tee', category: 'top', sold_at: 'shop', price: 10, sprite_key: 'shirt_yellow' },
  { name: 'Striped Tee', category: 'top', sold_at: 'shop', price: 30, sprite_key: 'shirt_stripes' },
  { name: 'Red Bow', category: 'head', sold_at: 'shop', price: 35, sprite_key: 'bow_red' },
  { name: 'Denim Pants', category: 'bottom', sold_at: 'shop', price: 45, sprite_key: 'pants_denim' },
  { name: 'Mint Skirt', category: 'bottom', sold_at: 'shop', price: 50, sprite_key: 'skirt_mint' },
  { name: 'Sun Hat', category: 'head', sold_at: 'shop', price: 60, sprite_key: 'hat_sun' },

  // Earned from activities only
  { name: 'Carrot', category: 'crop', sold_at: 'none', price: 0, sell_price: 8, hunger_effect: 8 },
  { name: 'Fish', category: 'fish', sold_at: 'none', price: 0, sell_price: 12, hunger_effect: 15 }
]

export const activities = [
  {
    name: 'Farm',
    slug: 'farm',
    description: 'Tend the farm plot and harvest carrots.',
    energy_cost: 20,
    min_coins: 15,
    max_coins: 30,
    xp_reward: 15,
    reward_item: 'Carrot',
    blocked_weather: ['storm'],
    weather_modifiers: { rain: 2.0 }
  },
  {
    name: 'Fish at the Lake',
    slug: 'fish',
    description: 'Cast a line and see what bites.',
    energy_cost: 15,
    min_coins: 10,
    max_coins: 40,
    xp_reward: 10,
    reward_item: 'Fish',
    blocked_weather: ['storm'],
    weather_modifiers: { sunny: 1.5, rain: 0.8 }
  },
  {
    name: 'Part-time Job',
    slug: 'work',
    description: 'A shift at the town bakery. Steady pay in any weather.',
    energy_cost: 30,
    min_coins: 50,
    max_coins: 50,
    xp_reward: 20,
    reward_item: null,
    blocked_weather: [],
    weather_modifiers: {}
  },
  {
    name: 'Picnic in the Park',
    slug: 'picnic',
    description: 'Relax on the grass. No coins, lots of smiles.',
    energy_cost: 10,
    min_coins: 0,
    max_coins: 0,
    xp_reward: 5,
    happiness_reward: 20,
    reward_item: null,
    blocked_weather: ['rain', 'snow', 'storm'],
    weather_modifiers: {}
  }
]

// Spotify editorial playlists, one per mood (the moods come from the game, see getMood in utils/pets.js).
// Swap these IDs for your own playlists if you like.
export const moodPlaylists = [
  { mood: 'happy', spotify_playlist_id: '37i9dQZF1DXdPec7aLTmlC', playlist_name: 'Happy Hits!' },
  { mood: 'ok', spotify_playlist_id: '37i9dQZF1DX4WYpdgoIcn6', playlist_name: 'Chill Hits' },
  { mood: 'hungry', spotify_playlist_id: '37i9dQZF1DWVqfgj8NZEp1', playlist_name: 'Coffee Table Jazz' },
  { mood: 'tired', spotify_playlist_id: '37i9dQZF1DX4sWSpwq3LiO', playlist_name: 'Peaceful Piano' },
  { mood: 'sad', spotify_playlist_id: '37i9dQZF1DX3YSRoSdA634', playlist_name: 'Life Sucks' },
  { mood: 'dirty', spotify_playlist_id: '37i9dQZF1DWSqmBTGDYngZ', playlist_name: 'Songs to Sing in the Shower' }
]

export const samplePets = [
  {
    user: { username: 'maggie', city: 'New York', latitude: 40.7128, longitude: -74.006 },
    pet: { name: 'Mochi', species: 'Bunny', personality: 'Cheerful', hunger: 70, energy: 45, happiness: 85, coins: 120, level: 3, xp: 30 },
    items: [['Sun Hat', 1, true], ['Denim Pants', 1, true], ['Striped Tee', 1], ['Cookie', 2], ['Carrot', 5]]
  },
  {
    user: { username: 'borys', city: 'Seattle', latitude: 47.6062, longitude: -122.3321 },
    pet: { name: 'Biscuit', species: 'Dog', personality: 'Sleepy', hunger: 55, energy: 20, happiness: 60, coins: 80, level: 2, xp: 60 },
    items: [['Yellow Tee', 1, true], ['Onigiri', 1], ['Fish', 3]]
  },
  {
    user: { username: 'rashidun', city: 'Los Angeles', latitude: 34.0522, longitude: -118.2437 },
    pet: { name: 'Pudding', species: 'Cat', personality: 'Curious', hunger: 90, energy: 80, happiness: 95, coins: 240, level: 5, xp: 10 },
    items: [['Red Bow', 1, true], ['Mint Skirt', 1, true], ['Striped Tee', 1, true], ['Pancakes', 1]]
  },
  {
    user: { username: 'sprout_fan', city: 'Chicago', latitude: 41.8781, longitude: -87.6298 },
    pet: { name: 'Sprout', species: 'Axolotl', personality: 'Shy', hunger: 40, energy: 65, happiness: 50, coins: 35, level: 1, xp: 80 },
    items: [['Yellow Tee', 1, true], ['Carrot', 2]]
  }
]

// Given to every newly adopted pet (the food goes into the fridge)
export const starterKit = {
  coins: 100,
  items: [['Yellow Tee', 1, true], ['Cookie', 2], ['Onigiri', 1]]
}

// Characters a new pet can be (picked when adopting; saved as pets.species = name).
// key   = the character's id, used by the game (CHARACTERS in client/src/game/config.ts)
// sheet = its walk sheet in client/public/assets/sprites/ (4 x 4 frames of 32 x 48; the game and
//         the website both draw from it, and every outfit sheet fits it)
// The first one is the default for pets whose species isn't in this list.
export const species = [
  { name: 'Axolotl', key: 'axolotl', sheet: 'pal_walk.png', description: 'A chubby pink axolotl with sparkly eyes and fluffy gills' },
  { name: 'Bunny', key: 'bunny', sheet: 'pal_bunny_walk.png', description: 'A soft white bunny with tall ears' },
  { name: 'Cat', key: 'cat', sheet: 'pal_cat_walk.png', description: 'A gray kitty with a curly tail' },
  { name: 'Dog', key: 'dog', sheet: 'pal_dog_walk.png', description: 'A happy brown puppy with floppy ears' }
]

export const personalities = ['Cheerful', 'Sleepy', 'Curious', 'Shy', 'Brave', 'Silly']
