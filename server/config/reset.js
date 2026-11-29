import { fileURLToPath } from 'node:url'
import { pool, withTransaction } from './database.js'
import { ensureSchema } from './migrate.js'
import { items, activities, moodPlaylists, samplePets } from './data.js'

const schema = `
  DROP TABLE IF EXISTS auth_tokens, rooms, journal_entries, pet_items, activities, mood_playlists, pets, items, users CASCADE;

  CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    github_id BIGINT UNIQUE,
    email TEXT UNIQUE,
    password_hash TEXT,
    session_epoch INTEGER NOT NULL DEFAULT 0,
    is_guest BOOLEAN NOT NULL DEFAULT false,
    avatar_seed TEXT NOT NULL,
    avatar_url TEXT,
    city TEXT,
    latitude NUMERIC,
    longitude NUMERIC,
    spotify_access_token TEXT,
    spotify_refresh_token TEXT,
    spotify_token_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE pets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 20),
    species TEXT NOT NULL,
    personality TEXT NOT NULL,
    -- REAL, not INTEGER: stats drop a little every minute (the API rounds them)
    hunger REAL NOT NULL DEFAULT 80 CHECK (hunger BETWEEN 0 AND 100),
    energy REAL NOT NULL DEFAULT 80 CHECK (energy BETWEEN 0 AND 100),
    happiness REAL NOT NULL DEFAULT 80 CHECK (happiness BETWEEN 0 AND 100),
    hygiene REAL NOT NULL DEFAULT 80 CHECK (hygiene BETWEEN 0 AND 100),
    coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
    level INTEGER NOT NULL DEFAULT 1,
    xp INTEGER NOT NULL DEFAULT 0,
    last_cared_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Game-only save data: garden plots, diary, aquarium, current room (client/src/game/state/GameState.ts)
    game_state JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE items (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    -- head / top / bottom = clothes (the game's outfit slots)
    category TEXT NOT NULL CHECK (category IN ('food', 'drink', 'head', 'top', 'bottom', 'crop', 'fish')),
    sold_at TEXT NOT NULL CHECK (sold_at IN ('cafe', 'shop', 'none')),
    price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
    sell_price INTEGER NOT NULL DEFAULT 0 CHECK (sell_price >= 0),
    hunger_effect INTEGER NOT NULL DEFAULT 0,
    energy_effect INTEGER NOT NULL DEFAULT 0,
    happiness_effect INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    -- Clothes only: the outfit id in the game (client/src/game/data/outfits.ts)
    sprite_key TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE pet_items (
    pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    is_equipped BOOLEAN NOT NULL DEFAULT false,
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (pet_id, item_id)
  );

  CREATE TABLE activities (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    energy_cost INTEGER NOT NULL CHECK (energy_cost > 0),
    min_coins INTEGER NOT NULL DEFAULT 0,
    max_coins INTEGER NOT NULL DEFAULT 0,
    xp_reward INTEGER NOT NULL DEFAULT 0,
    happiness_reward INTEGER NOT NULL DEFAULT 0,
    reward_item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
    blocked_weather TEXT[] NOT NULL DEFAULT '{}',
    weather_modifiers JSONB NOT NULL DEFAULT '{}'
  );

  CREATE TABLE journal_entries (
    id SERIAL PRIMARY KEY,
    pet_id INTEGER NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
    activity_id INTEGER REFERENCES activities(id) ON DELETE SET NULL,
    item_id INTEGER REFERENCES items(id) ON DELETE SET NULL,
    action_type TEXT NOT NULL CHECK (action_type IN ('adopt', 'activity', 'buy', 'use', 'sell', 'equip', 'level_up', 'music', 'game')),
    description TEXT NOT NULL,
    coins_change INTEGER NOT NULL DEFAULT 0,
    energy_change INTEGER NOT NULL DEFAULT 0,
    hunger_change INTEGER NOT NULL DEFAULT 0,
    happiness_change INTEGER NOT NULL DEFAULT 0,
    hygiene_change INTEGER NOT NULL DEFAULT 0,
    xp_change INTEGER NOT NULL DEFAULT 0,
    weather TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE mood_playlists (
    mood TEXT PRIMARY KEY,
    spotify_playlist_id TEXT NOT NULL,
    playlist_name TEXT NOT NULL
  );
`

export async function resetDatabase() {
  await withTransaction(async (client) => {
    await client.query(schema)

    const itemIds = {}
    for (const item of items) {
      const { rows } = await client.query(
        `INSERT INTO items (name, category, sold_at, price, sell_price, hunger_effect, energy_effect, happiness_effect, sprite_key)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
        [
          item.name, item.category, item.sold_at, item.price,
          item.sell_price ?? Math.floor(item.price / 2),
          item.hunger_effect ?? 0, item.energy_effect ?? 0, item.happiness_effect ?? 0,
          item.sprite_key ?? null
        ]
      )
      itemIds[item.name] = rows[0].id
    }

    for (const a of activities) {
      await client.query(
        `INSERT INTO activities (name, slug, description, energy_cost, min_coins, max_coins, xp_reward,
           happiness_reward, reward_item_id, blocked_weather, weather_modifiers)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          a.name, a.slug, a.description, a.energy_cost, a.min_coins, a.max_coins, a.xp_reward,
          a.happiness_reward ?? 0, a.reward_item ? itemIds[a.reward_item] : null,
          a.blocked_weather, JSON.stringify(a.weather_modifiers)
        ]
      )
    }

    for (const p of moodPlaylists) {
      await client.query(
        'INSERT INTO mood_playlists (mood, spotify_playlist_id, playlist_name) VALUES ($1, $2, $3)',
        [p.mood, p.spotify_playlist_id, p.playlist_name]
      )
    }

    for (const { user, pet, items: owned } of samplePets) {
      const { rows: [{ id: userId }] } = await client.query(
        `INSERT INTO users (username, avatar_seed, city, latitude, longitude)
         VALUES ($1, $1, $2, $3, $4) RETURNING id`,
        [user.username, user.city, user.latitude, user.longitude]
      )
      const { rows: [{ id: petId }] } = await client.query(
        `INSERT INTO pets (user_id, name, species, personality, hunger, energy, happiness, coins, level, xp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id`,
        [userId, pet.name, pet.species, pet.personality, pet.hunger, pet.energy,
          pet.happiness, pet.coins, pet.level, pet.xp]
      )
      for (const [name, quantity, isEquipped = false] of owned) {
        await client.query(
          'INSERT INTO pet_items (pet_id, item_id, quantity, is_equipped) VALUES ($1, $2, $3, $4)',
          [petId, itemIds[name], quantity, isEquipped]
        )
      }
      await client.query(
        `INSERT INTO journal_entries (pet_id, action_type, description, coins_change)
         VALUES ($1, 'adopt', $2, 100)`,
        [petId, `${pet.name} the ${pet.species} was adopted!`]
      )
    }
  })
  await ensureSchema() // recreates the login token table
}

// Allow `npm run reset` to run this file directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  resetDatabase()
    .then(() => console.log('🐣 PocketPal database reset with sample data'))
    .catch((error) => {
      console.error('Reset failed:', error.message)
      process.exitCode = 1
    })
    .finally(() => pool.end())
}
