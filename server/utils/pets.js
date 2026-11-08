import { HttpError } from './httpError.js'

// How stats drift for every full hour a pet is left alone
const HOURLY_CHANGE = { hunger: -4, energy: 6, happiness: -2, hygiene: -3 }

export const XP_PER_LEVEL = 100
export const OUTFIT_CATEGORIES = ['hat', 'clothes', 'shoes', 'accessory']
export const EDIBLE_CATEGORIES = ['food', 'drink', 'crop', 'fish']

export const clamp = (n) => Math.max(0, Math.min(100, n))

export function getMood({ hunger, energy, happiness }) {
  if (hunger < 30) return 'hungry'
  if (energy < 25) return 'sleepy'
  if (happiness < 30) return 'sad'
  if (energy >= 75 && happiness >= 70) return 'energetic'
  return 'happy'
}

export const spriteUrl = (spriteId) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${spriteId}.png`

// Animated Black & White sprites exist for the first 649 species
export const animatedSpriteUrl = (spriteId) =>
  spriteId <= 649
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${spriteId}.gif`
    : spriteUrl(spriteId)

export const avatarUrl = (seed) =>
  `https://api.dicebear.com/9.x/pixel-art/svg?seed=${encodeURIComponent(seed)}`

// Locks the pet row for the rest of the transaction and applies time-based stat changes
export async function lockPet(client, petId) {
  const { rows: [pet] } = await client.query('SELECT * FROM pets WHERE id = $1 FOR UPDATE', [petId])
  if (!pet) throw new HttpError(404, 'Pet not found')

  const hours = Math.floor((Date.now() - new Date(pet.last_cared_at)) / 3_600_000)
  if (hours <= 0) return pet

  const { rows: [updated] } = await client.query(
    `UPDATE pets
     SET hunger = $2, energy = $3, happiness = $4, hygiene = $5,
         last_cared_at = last_cared_at + make_interval(hours => $6)
     WHERE id = $1
     RETURNING *`,
    [
      petId,
      clamp(pet.hunger + HOURLY_CHANGE.hunger * hours),
      clamp(pet.energy + HOURLY_CHANGE.energy * hours),
      clamp(pet.happiness + HOURLY_CHANGE.happiness * hours),
      clamp(pet.hygiene + HOURLY_CHANGE.hygiene * hours),
      hours
    ]
  )
  return updated
}

// Applies relative stat and coin changes; stats are clamped to 0–100
export async function changeStats(client, petId, { hunger = 0, energy = 0, happiness = 0, hygiene = 0, coins = 0 }) {
  const { rows: [pet] } = await client.query(
    `UPDATE pets
     SET hunger = LEAST(100, GREATEST(0, hunger + $2)),
         energy = LEAST(100, GREATEST(0, energy + $3)),
         happiness = LEAST(100, GREATEST(0, happiness + $4)),
         hygiene = LEAST(100, GREATEST(0, hygiene + $6)),
         coins = coins + $5
     WHERE id = $1
     RETURNING *`,
    [petId, hunger, energy, happiness, coins, hygiene]
  )
  return pet
}

export async function logJournal(client, entry) {
  await client.query(
    `INSERT INTO journal_entries (pet_id, activity_id, item_id, action_type, description, coins_change,
       energy_change, hunger_change, happiness_change, xp_change, weather, hygiene_change)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [
      entry.pet_id, entry.activity_id ?? null, entry.item_id ?? null, entry.action_type, entry.description,
      entry.coins_change ?? 0, entry.energy_change ?? 0, entry.hunger_change ?? 0,
      entry.happiness_change ?? 0, entry.xp_change ?? 0, entry.weather ?? null, entry.hygiene_change ?? 0
    ]
  )
}

// Adds XP and handles level-ups (each level gives +10 happiness)
export async function addXp(client, pet, amount) {
  let { level, xp } = pet
  xp += amount
  let levelsGained = 0
  while (xp >= XP_PER_LEVEL) {
    xp -= XP_PER_LEVEL
    level += 1
    levelsGained += 1
  }

  const { rows: [updated] } = await client.query(
    `UPDATE pets SET xp = $2, level = $3, happiness = LEAST(100, happiness + $4)
     WHERE id = $1 RETURNING *`,
    [pet.id, xp, level, levelsGained * 10]
  )

  if (levelsGained > 0) {
    await logJournal(client, {
      pet_id: pet.id,
      action_type: 'level_up',
      description: `Leveled up to Level ${level}!`,
      happiness_change: levelsGained * 10
    })
  }
  return { pet: updated, leveledUp: levelsGained > 0 }
}

export async function addItem(client, petId, itemId, quantity = 1) {
  await client.query(
    `INSERT INTO pet_items (pet_id, item_id, quantity) VALUES ($1, $2, $3)
     ON CONFLICT (pet_id, item_id) DO UPDATE SET quantity = pet_items.quantity + EXCLUDED.quantity`,
    [petId, itemId, quantity]
  )
}

// Removes one of an owned item and returns the item's details
export async function removeItem(client, petId, itemId) {
  const { rows: [owned] } = await client.query(
    `SELECT pi.quantity, i.*
     FROM pet_items pi JOIN items i ON i.id = pi.item_id
     WHERE pi.pet_id = $1 AND pi.item_id = $2
     FOR UPDATE OF pi`,
    [petId, itemId]
  )
  if (!owned) throw new HttpError(400, "Your pet doesn't own that item")

  if (owned.quantity === 1) {
    await client.query('DELETE FROM pet_items WHERE pet_id = $1 AND item_id = $2', [petId, itemId])
  } else {
    await client.query(
      'UPDATE pet_items SET quantity = quantity - 1 WHERE pet_id = $1 AND item_id = $2',
      [petId, itemId]
    )
  }
  return owned
}

// The full pet object the client works with
export async function getPetView(db, petId) {
  const { rows: [row] } = await db.query(
    `SELECT p.*, u.username, u.avatar_seed, u.avatar_url AS github_avatar, u.city, u.latitude, u.longitude,
       COALESCE(
         json_agg(json_build_object('id', i.id, 'name', i.name, 'category', i.category) ORDER BY i.category)
           FILTER (WHERE pi.is_equipped),
         '[]'
       ) AS equipped
     FROM pets p
     JOIN users u ON u.id = p.user_id
     LEFT JOIN pet_items pi ON pi.pet_id = p.id
     LEFT JOIN items i ON i.id = pi.item_id
     WHERE p.id = $1
     GROUP BY p.id, u.id`,
    [petId]
  )
  if (!row) throw new HttpError(404, 'Pet not found')

  const { username, avatar_seed, github_avatar, city, latitude, longitude, ...pet } = row
  return {
    ...pet,
    mood: getMood(pet),
    sprite_url: spriteUrl(pet.sprite_id),
    animated_sprite_url: animatedSpriteUrl(pet.sprite_id),
    xp_per_level: XP_PER_LEVEL,
    owner: {
      id: pet.user_id,
      username,
      avatar_url: github_avatar ?? avatarUrl(avatar_seed),
      city,
      latitude: latitude == null ? null : Number(latitude),
      longitude: longitude == null ? null : Number(longitude)
    }
  }
}
