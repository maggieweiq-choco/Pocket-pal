// Seed data loaded by reset.js

export const items = [
  // Café: bought and used right away
  { name: 'Iced Latte', category: 'drink', sold_at: 'cafe', price: 15, energy_effect: 25 },
  { name: 'Hot Cocoa', category: 'drink', sold_at: 'cafe', price: 12, energy_effect: 10, happiness_effect: 10 },
  { name: 'Berry Smoothie', category: 'drink', sold_at: 'cafe', price: 18, hunger_effect: 10, energy_effect: 15 },
  { name: 'Cookie', category: 'food', sold_at: 'cafe', price: 5, hunger_effect: 5, happiness_effect: 5 },
  { name: 'Onigiri', category: 'food', sold_at: 'cafe', price: 10, hunger_effect: 20 },
  { name: 'Pancakes', category: 'food', sold_at: 'cafe', price: 20, hunger_effect: 30, happiness_effect: 5 },
  { name: 'Strawberry Cake', category: 'food', sold_at: 'cafe', price: 30, hunger_effect: 15, happiness_effect: 20 },

  // Shop: outfits and accessories
  { name: 'Basic Tee', category: 'clothes', sold_at: 'shop', price: 10 },
  { name: 'Scarf', category: 'accessory', sold_at: 'shop', price: 25 },
  { name: 'Bunny Ears', category: 'hat', sold_at: 'shop', price: 35 },
  { name: 'Straw Hat', category: 'hat', sold_at: 'shop', price: 40 },
  { name: 'Rain Boots', category: 'shoes', sold_at: 'shop', price: 60 },
  { name: 'Overalls', category: 'clothes', sold_at: 'shop', price: 80 },
  { name: 'Cozy Sweater', category: 'clothes', sold_at: 'shop', price: 110 },
  { name: 'Star Sunglasses', category: 'accessory', sold_at: 'shop', price: 150 },
  { name: 'Golden Crown', category: 'hat', sold_at: 'shop', price: 500 },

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

// Spotify editorial playlists; swap these IDs for your own playlists if you like
export const moodPlaylists = [
  { mood: 'happy', spotify_playlist_id: '37i9dQZF1DXdPec7aLTmlC', playlist_name: 'Happy Hits!' },
  { mood: 'energetic', spotify_playlist_id: '37i9dQZF1DX76Wlfdnj7AP', playlist_name: 'Beast Mode' },
  { mood: 'sleepy', spotify_playlist_id: '37i9dQZF1DX4sWSpwq3LiO', playlist_name: 'Peaceful Piano' },
  { mood: 'hungry', spotify_playlist_id: '37i9dQZF1DWVqfgj8NZEp1', playlist_name: 'Coffee Table Jazz' },
  { mood: 'sad', spotify_playlist_id: '37i9dQZF1DX3YSRoSdA634', playlist_name: 'Life Sucks' }
]

export const samplePets = [
  {
    user: { username: 'maggie', city: 'New York', latitude: 40.7128, longitude: -74.006 },
    room: { wall_color: '#ffd6c9', wallpaper: 'stars', floor: 'wood' },
    pet: { name: 'Mochi', species: 'Pikachu', sprite_id: 25, personality: 'Cheerful', hunger: 70, energy: 45, happiness: 85, coins: 120, level: 3, xp: 30, cheers: 12 },
    items: [['Straw Hat', 1, true], ['Overalls', 1, true], ['Rain Boots', 1], ['Scarf', 2], ['Cookie', 2], ['Carrot', 5]]
  },
  {
    user: { username: 'borys', city: 'Seattle', latitude: 47.6062, longitude: -122.3321 },
    room: { wall_color: '#cfe3f7', wallpaper: 'stripes', floor: 'carpet' },
    pet: { name: 'Biscuit', species: 'Eevee', sprite_id: 133, personality: 'Sleepy', hunger: 55, energy: 20, happiness: 60, coins: 80, level: 2, xp: 60, cheers: 7 },
    items: [['Cozy Sweater', 1, true], ['Onigiri', 1], ['Fish', 3]]
  },
  {
    user: { username: 'rashidun', city: 'Los Angeles', latitude: 34.0522, longitude: -118.2437 },
    room: { wall_color: '#f9d8ee', wallpaper: 'dots', floor: 'tile' },
    pet: { name: 'Pudding', species: 'Jigglypuff', sprite_id: 39, personality: 'Curious', hunger: 90, energy: 80, happiness: 95, coins: 240, level: 5, xp: 10, cheers: 21 },
    items: [['Star Sunglasses', 1, true], ['Bunny Ears', 1, true], ['Pancakes', 1]]
  },
  {
    user: { username: 'sprout_fan', city: 'Chicago', latitude: 41.8781, longitude: -87.6298 },
    room: { wall_color: '#d8efd3', wallpaper: 'plaid', floor: 'wood' },
    pet: { name: 'Sprout', species: 'Bulbasaur', sprite_id: 1, personality: 'Shy', hunger: 40, energy: 65, happiness: 50, coins: 35, level: 1, xp: 80, cheers: 3 },
    items: [['Basic Tee', 1, true], ['Carrot', 2]]
  }
]

// Given to every newly adopted pet
export const starterKit = {
  coins: 100,
  items: [['Basic Tee', 1, true], ['Cookie', 2], ['Onigiri', 1]]
}

// Species a new pet can be, with their PokeAPI sprite IDs
export const species = [
  { name: 'Pikachu', sprite_id: 25 },
  { name: 'Eevee', sprite_id: 133 },
  { name: 'Bulbasaur', sprite_id: 1 },
  { name: 'Charmander', sprite_id: 4 },
  { name: 'Squirtle', sprite_id: 7 },
  { name: 'Jigglypuff', sprite_id: 39 },
  { name: 'Psyduck', sprite_id: 54 },
  { name: 'Togepi', sprite_id: 175 }
]

export const personalities = ['Cheerful', 'Sleepy', 'Curious', 'Shy', 'Brave', 'Silly']

// Choices for decorating a pet's bedroom; any #rrggbb wall color is allowed, these are presets
export const roomOptions = {
  wall_colors: ['#ffe3d3', '#ffd6c9', '#fff1c9', '#d8efd3', '#cfe3f7', '#e3dcf7', '#f9d8ee', '#f2ece4'],
  wallpapers: ['plain', 'stripes', 'dots', 'plaid', 'stars'],
  floors: ['wood', 'carpet', 'tile']
}

export const defaultRoom = { wall_color: '#ffe3d3', wallpaper: 'plain', floor: 'wood' }
