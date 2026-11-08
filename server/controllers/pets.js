import { pool, withTransaction } from '../config/database.js'
import { species, personalities, starterKit, roomOptions, defaultRoom } from '../config/data.js'
import { HttpError } from '../utils/httpError.js'
import { getWeather, geocodeCity } from '../utils/weather.js'
import {
  OUTFIT_CATEGORIES, EDIBLE_CATEGORIES, getMood, spriteUrl, avatarUrl,
  lockPet, changeStats, logJournal, addXp, addItem, removeItem, getPetView
} from '../utils/pets.js'

const GALLERY_SORTS = {
  cheers: 'p.cheers DESC, p.id',
  level: 'p.level DESC, p.xp DESC, p.id',
  name: 'p.name, p.id',
  newest: 'p.created_at DESC, p.id DESC'
}

function validatePetFields({ name, personality }) {
  const trimmed = typeof name === 'string' ? name.trim() : ''
  if (trimmed.length < 1 || trimmed.length > 20) {
    throw new HttpError(400, 'Pet name must be 1–20 characters')
  }
  if (!personalities.includes(personality)) {
    throw new HttpError(400, `Personality must be one of: ${personalities.join(', ')}`)
  }
  return trimmed
}

const parseId = (value) => {
  const id = Number.parseInt(value, 10)
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid id')
  return id
}

async function findPetOr404(petId) {
  const { rowCount } = await pool.query('SELECT 1 FROM pets WHERE id = $1', [petId])
  if (!rowCount) throw new HttpError(404, 'Pet not found')
}

async function ownerWeather(db, petId) {
  const { rows: [owner] } = await db.query(
    'SELECT u.latitude, u.longitude, u.city FROM pets p JOIN users u ON u.id = p.user_id WHERE p.id = $1',
    [petId]
  )
  if (!owner) throw new HttpError(404, 'Pet not found')
  return { city: owner.city, ...(await getWeather(owner.latitude, owner.longitude)) }
}

// GET /api/pets?species=Eevee&sort=cheers
export async function listPets(req, res) {
  const sort = GALLERY_SORTS[req.query.sort] ?? GALLERY_SORTS.cheers
  const params = []
  let where = ''
  if (req.query.species) {
    params.push(req.query.species)
    where = 'WHERE p.species = $1'
  }
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.species, p.sprite_id, p.personality, p.level, p.cheers,
       p.hunger, p.energy, p.happiness, p.hygiene, u.username, u.avatar_seed, u.avatar_url AS github_avatar, u.city
     FROM pets p JOIN users u ON u.id = p.user_id
     ${where}
     ORDER BY ${sort}`,
    params
  )
  res.json(rows.map(({ avatar_seed, github_avatar, ...pet }) => ({
    ...pet,
    mood: getMood(pet),
    sprite_url: spriteUrl(pet.sprite_id),
    avatar_url: github_avatar ?? avatarUrl(avatar_seed)
  })))
}

// GET /api/pets/options
export function getOptions(req, res) {
  res.json({
    species: species.map((s) => ({ ...s, sprite_url: spriteUrl(s.sprite_id) })),
    personalities,
    room: roomOptions
  })
}

// POST /api/pets — creates the owner, the pet, and its starter kit
// POST /api/pets — the logged-in user adopts their (one) pet
export async function adoptPet(req, res) {
  const { city } = req.body
  const name = validatePetFields(req.body)
  const chosen = species.find((s) => s.name === req.body.species)
  if (!chosen) throw new HttpError(400, 'Please choose a species')
  if (req.user.pet_id) throw new HttpError(409, 'You already have a pet! Release it first to adopt a new one.')

  let place = null
  if (city?.trim()) {
    place = await geocodeCity(city.trim())
    if (!place) throw new HttpError(400, `We couldn't find a city called "${city.trim()}"`)
  }

  const petId = await withTransaction(async (client) => {
    const user = req.user
    if (place) {
      await client.query(
        'UPDATE users SET city = $2, latitude = $3, longitude = $4 WHERE id = $1',
        [user.id, place.city, place.latitude, place.longitude]
      )
    }
    const { rows: [pet] } = await client.query(
      `INSERT INTO pets (user_id, name, species, sprite_id, personality, coins)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [user.id, name, chosen.name, chosen.sprite_id, req.body.personality, starterKit.coins]
    )

    await client.query('INSERT INTO rooms (pet_id) VALUES ($1)', [pet.id])

    for (const [itemName, quantity, isEquipped = false] of starterKit.items) {
      await client.query(
        `INSERT INTO pet_items (pet_id, item_id, quantity, is_equipped)
         SELECT $1, id, $3, $4 FROM items WHERE name = $2 AND created_by IS NULL`,
        [pet.id, itemName, quantity, isEquipped]
      )
    }

    await logJournal(client, {
      pet_id: pet.id,
      action_type: 'adopt',
      description: `${name} the ${chosen.name} was adopted! Got a starter kit.`,
      coins_change: starterKit.coins
    })
    return pet.id
  })

  res.status(201).json(await getPetView(pool, petId))
}

// GET /api/pets/:id
export async function getPet(req, res) {
  const id = parseId(req.params.id)
  const pet = await withTransaction(async (client) => {
    await lockPet(client, id)
    return getPetView(client, id)
  })
  res.json(pet)
}

// PATCH /api/pets/:id
export async function updatePet(req, res) {
  const id = parseId(req.params.id)
  const name = validatePetFields(req.body)
  const { rowCount } = await pool.query(
    'UPDATE pets SET name = $2, personality = $3 WHERE id = $1',
    [id, name, req.body.personality]
  )
  if (!rowCount) throw new HttpError(404, 'Pet not found')
  res.json(await getPetView(pool, id))
}

// DELETE /api/pets/:id — releasing the pet also removes its owner (one-to-one)
export async function releasePet(req, res) {
  const id = parseId(req.params.id)
  const { rows: [pet] } = await pool.query(
    'DELETE FROM users WHERE id = (SELECT user_id FROM pets WHERE id = $1) RETURNING id',
    [id]
  )
  if (!pet) throw new HttpError(404, 'Pet not found')
  res.status(204).end()
}

// GET /api/pets/:id/weather
export async function petWeather(req, res) {
  res.json(await ownerWeather(pool, parseId(req.params.id)))
}

// GET /api/pets/:id/room — creates the default room if the pet doesn't have one yet
export async function getRoom(req, res) {
  const id = parseId(req.params.id)
  await findPetOr404(id)
  const { rows: [room] } = await pool.query(
    `INSERT INTO rooms (pet_id, wall_color, wallpaper, floor) VALUES ($1, $2, $3, $4)
     ON CONFLICT (pet_id) DO UPDATE SET pet_id = EXCLUDED.pet_id
     RETURNING *`,
    [id, defaultRoom.wall_color, defaultRoom.wallpaper, defaultRoom.floor]
  )
  res.json(room)
}

// PATCH /api/pets/:id/room { wall_color, wallpaper, floor }
export async function updateRoom(req, res) {
  const id = parseId(req.params.id)
  await findPetOr404(id)
  const wallColor = String(req.body.wall_color ?? '').toLowerCase()
  if (!/^#[0-9a-f]{6}$/.test(wallColor)) throw new HttpError(400, 'Wall color must look like #ffe3d3')
  if (!roomOptions.wallpapers.includes(req.body.wallpaper)) {
    throw new HttpError(400, `Wallpaper must be one of: ${roomOptions.wallpapers.join(', ')}`)
  }
  if (!roomOptions.floors.includes(req.body.floor)) {
    throw new HttpError(400, `Floor must be one of: ${roomOptions.floors.join(', ')}`)
  }

  const { rows: [room] } = await pool.query(
    `INSERT INTO rooms (pet_id, wall_color, wallpaper, floor) VALUES ($1, $2, $3, $4)
     ON CONFLICT (pet_id) DO UPDATE
       SET wall_color = EXCLUDED.wall_color, wallpaper = EXCLUDED.wallpaper,
           floor = EXCLUDED.floor, updated_at = NOW()
     RETURNING *`,
    [id, wallColor, req.body.wallpaper, req.body.floor]
  )
  res.json(room)
}

// POST /api/pets/:id/cheer
export async function cheerPet(req, res) {
  const { rows: [pet] } = await pool.query(
    'UPDATE pets SET cheers = cheers + 1 WHERE id = $1 RETURNING id, cheers',
    [parseId(req.params.id)]
  )
  if (!pet) throw new HttpError(404, 'Pet not found')
  res.json(pet)
}

// GET /api/pets/:id/inventory
export async function getInventory(req, res) {
  const { rows } = await pool.query(
    `SELECT i.*, pi.quantity, pi.is_equipped, pi.acquired_at
     FROM pet_items pi JOIN items i ON i.id = pi.item_id
     WHERE pi.pet_id = $1
     ORDER BY i.category, i.name`,
    [parseId(req.params.id)]
  )
  res.json(rows)
}

// GET /api/pets/:id/journal?limit=20&today=true
export async function getJournal(req, res) {
  const limit = Math.min(Number.parseInt(req.query.limit, 10) || 100, 500)
  const todayOnly = req.query.today === 'true'
  const { rows } = await pool.query(
    `SELECT j.*, a.name AS activity_name, i.name AS item_name
     FROM journal_entries j
     LEFT JOIN activities a ON a.id = j.activity_id
     LEFT JOIN items i ON i.id = j.item_id
     WHERE j.pet_id = $1 ${todayOnly ? "AND j.created_at >= date_trunc('day', NOW())" : ''}
     ORDER BY j.created_at DESC, j.id DESC
     LIMIT $2`,
    [parseId(req.params.id), limit]
  )
  res.json(rows)
}

// POST /api/pets/:id/actions/:slug — go out to farm, fish, work, or picnic
export async function doActivity(req, res) {
  const id = parseId(req.params.id)
  const weather = await ownerWeather(pool, id)

  const result = await withTransaction(async (client) => {
    let pet = await lockPet(client, id)
    const { rows: [activity] } = await client.query(
      `SELECT a.*, i.name AS reward_item_name
       FROM activities a LEFT JOIN items i ON i.id = a.reward_item_id
       WHERE a.slug = $1`,
      [req.params.slug]
    )
    if (!activity) throw new HttpError(404, 'Activity not found')

    if (activity.blocked_weather.includes(weather.type)) {
      throw new HttpError(400, `${activity.name} is closed today: it's ${weather.type}.`)
    }
    if (pet.energy < activity.energy_cost) {
      throw new HttpError(400, `${pet.name} is too tired! Needs ${activity.energy_cost} energy but only has ${pet.energy}.`)
    }

    const multiplier = activity.weather_modifiers[weather.type] ?? 1
    const baseCoins = activity.min_coins +
      Math.floor(Math.random() * (activity.max_coins - activity.min_coins + 1))
    const coins = Math.round(baseCoins * multiplier)
    const itemQuantity = activity.reward_item_id ? Math.max(1, Math.round(multiplier)) : 0

    pet = await changeStats(client, id, {
      energy: -activity.energy_cost,
      happiness: activity.happiness_reward,
      coins
    })
    if (itemQuantity) await addItem(client, id, activity.reward_item_id, itemQuantity)

    const bonus = multiplier === 1 ? '' : `, x${multiplier} ${weather.type} bonus`
    await logJournal(client, {
      pet_id: id,
      activity_id: activity.id,
      item_id: activity.reward_item_id,
      action_type: 'activity',
      description: `${activity.name} (${weather.type}${bonus})` +
        (itemQuantity ? ` · +${itemQuantity} ${activity.reward_item_name}` : ''),
      coins_change: coins,
      energy_change: -activity.energy_cost,
      happiness_change: activity.happiness_reward,
      xp_change: activity.xp_reward,
      weather: weather.type
    })
    const { leveledUp } = await addXp(client, pet, activity.xp_reward)

    return {
      pet: await getPetView(client, id),
      result: {
        activity: activity.name,
        coins,
        energy: -activity.energy_cost,
        happiness: activity.happiness_reward,
        xp: activity.xp_reward,
        item: itemQuantity ? { name: activity.reward_item_name, quantity: itemQuantity } : null,
        multiplier,
        weather: weather.type,
        leveledUp
      }
    }
  })
  res.json(result)
}

// POST /api/pets/:id/buy { item_id } — café items are used right away, shop items go to the wardrobe
export async function buyItem(req, res) {
  const id = parseId(req.params.id)
  const itemId = parseId(req.body.item_id)

  const result = await withTransaction(async (client) => {
    const pet = await lockPet(client, id)
    const { rows: [item] } = await client.query('SELECT * FROM items WHERE id = $1', [itemId])
    if (!item || item.sold_at === 'none') throw new HttpError(404, 'That item is not for sale')
    if (pet.coins < item.price) {
      throw new HttpError(400, `Not enough coins! ${item.name} costs ${item.price} but ${pet.name} has ${pet.coins}.`)
    }

    let message
    if (item.sold_at === 'cafe') {
      await changeStats(client, id, {
        coins: -item.price,
        hunger: item.hunger_effect,
        energy: item.energy_effect,
        happiness: item.happiness_effect
      })
      message = `${pet.name} enjoyed the ${item.name}! -${item.price} coins`
    } else {
      const { rowCount } = await client.query(
        'SELECT 1 FROM pet_items WHERE pet_id = $1 AND item_id = $2', [id, itemId]
      )
      if (rowCount) throw new HttpError(400, `${pet.name} already owns ${item.name}`)
      await changeStats(client, id, { coins: -item.price })
      await addItem(client, id, itemId)
      message = `Bought ${item.name}! -${item.price} coins`
    }

    await logJournal(client, {
      pet_id: id,
      item_id: itemId,
      action_type: 'buy',
      description: item.sold_at === 'cafe' ? `Had ${item.name} at the Café` : `Bought ${item.name} at the Shop`,
      coins_change: -item.price,
      ...(item.sold_at === 'cafe' && {
        hunger_change: item.hunger_effect,
        energy_change: item.energy_effect,
        happiness_change: item.happiness_effect
      })
    })
    return { pet: await getPetView(client, id), message }
  })
  res.json(result)
}

// POST /api/pets/:id/items/:itemId/use — eat food, drinks, crops, or fish from the inventory
export async function useItem(req, res) {
  const id = parseId(req.params.id)
  const itemId = parseId(req.params.itemId)

  const result = await withTransaction(async (client) => {
    const pet = await lockPet(client, id)
    const { rows: [owned] } = await client.query(
      'SELECT i.category FROM pet_items pi JOIN items i ON i.id = pi.item_id WHERE pi.pet_id = $1 AND pi.item_id = $2',
      [id, itemId]
    )
    if (owned && !EDIBLE_CATEGORIES.includes(owned.category)) {
      throw new HttpError(400, 'Only food, drinks, crops, and fish can be used')
    }
    const item = await removeItem(client, id, itemId)
    await changeStats(client, id, {
      hunger: item.hunger_effect,
      energy: item.energy_effect,
      happiness: item.happiness_effect
    })
    await logJournal(client, {
      pet_id: id,
      item_id: itemId,
      action_type: 'use',
      description: `Ate ${item.name}`,
      hunger_change: item.hunger_effect,
      energy_change: item.energy_effect,
      happiness_change: item.happiness_effect
    })
    return { pet: await getPetView(client, id), message: `${pet.name} ate ${item.name}. Yum!` }
  })
  res.json(result)
}

// POST /api/pets/:id/items/:itemId/sell
export async function sellItem(req, res) {
  const id = parseId(req.params.id)
  const itemId = parseId(req.params.itemId)

  const result = await withTransaction(async (client) => {
    await lockPet(client, id)
    const item = await removeItem(client, id, itemId)
    await changeStats(client, id, { coins: item.sell_price })
    await logJournal(client, {
      pet_id: id,
      item_id: itemId,
      action_type: 'sell',
      description: `Sold ${item.name}`,
      coins_change: item.sell_price
    })
    return { pet: await getPetView(client, id), message: `Sold ${item.name} for ${item.sell_price} coins` }
  })
  res.json(result)
}

// PATCH /api/pets/:id/items/:itemId { is_equipped } — only one item per outfit slot is worn at a time
export async function equipItem(req, res) {
  const id = parseId(req.params.id)
  const itemId = parseId(req.params.itemId)
  const equip = Boolean(req.body.is_equipped)

  const result = await withTransaction(async (client) => {
    await lockPet(client, id)
    const { rows: [owned] } = await client.query(
      'SELECT i.name, i.category FROM pet_items pi JOIN items i ON i.id = pi.item_id WHERE pi.pet_id = $1 AND pi.item_id = $2',
      [id, itemId]
    )
    if (!owned) throw new HttpError(400, "Your pet doesn't own that item")
    if (!OUTFIT_CATEGORIES.includes(owned.category)) throw new HttpError(400, `${owned.name} can't be worn`)

    if (equip) {
      await client.query(
        `UPDATE pet_items SET is_equipped = false
         WHERE pet_id = $1 AND item_id IN (SELECT id FROM items WHERE category = $2)`,
        [id, owned.category]
      )
    }
    await client.query(
      'UPDATE pet_items SET is_equipped = $3 WHERE pet_id = $1 AND item_id = $2',
      [id, itemId, equip]
    )
    await logJournal(client, {
      pet_id: id,
      item_id: itemId,
      action_type: 'equip',
      description: equip ? `Put on ${owned.name}` : `Took off ${owned.name}`
    })
    return { pet: await getPetView(client, id) }
  })
  res.json(result)
}

// POST /api/pets/:id/unequip-all
export async function unequipAll(req, res) {
  const id = parseId(req.params.id)
  await pool.query('UPDATE pet_items SET is_equipped = false WHERE pet_id = $1', [id])
  res.json({ pet: await getPetView(pool, id) })
}

// POST /api/pets/:id/gift { item_id, to_pet_id }
export async function giftItem(req, res) {
  const id = parseId(req.params.id)
  const itemId = parseId(req.body.item_id)
  const toPetId = parseId(req.body.to_pet_id)
  if (id === toPetId) throw new HttpError(400, "You can't gift an item to yourself")

  const result = await withTransaction(async (client) => {
    // Lock both pets in id order so two gifts in opposite directions can't deadlock
    const [first, second] = id < toPetId ? [id, toPetId] : [toPetId, id]
    const locked = { [first]: await lockPet(client, first), [second]: await lockPet(client, second) }
    const sender = locked[id]
    const recipient = locked[toPetId]

    const item = await removeItem(client, id, itemId)
    await addItem(client, toPetId, itemId)
    await logJournal(client, {
      pet_id: id, item_id: itemId, action_type: 'gift_sent',
      description: `Gave ${item.name} to ${recipient.name}`
    })
    await logJournal(client, {
      pet_id: toPetId, item_id: itemId, action_type: 'gift_received',
      description: `Received ${item.name} from ${sender.name}`
    })
    return { pet: await getPetView(client, id), message: `Sent ${item.name} to ${recipient.name}! 🎁` }
  })
  res.json(result)
}

// POST /api/pets/:id/music — listening together gives +5 happiness, once every 30 minutes
export async function listenTogether(req, res) {
  const id = parseId(req.params.id)

  const result = await withTransaction(async (client) => {
    const pet = await lockPet(client, id)
    const { rowCount } = await client.query(
      `SELECT 1 FROM journal_entries
       WHERE pet_id = $1 AND action_type = 'music' AND created_at > NOW() - INTERVAL '30 minutes'`,
      [id]
    )
    if (rowCount) throw new HttpError(400, `${pet.name} already listened to music recently. Try again later!`)

    const { rows: [playlist] } = await client.query(
      'SELECT playlist_name FROM mood_playlists WHERE mood = $1', [getMood(pet)]
    )
    await changeStats(client, id, { happiness: 5 })
    await logJournal(client, {
      pet_id: id,
      action_type: 'music',
      description: `Listened to "${playlist?.playlist_name ?? 'music'}" together`,
      happiness_change: 5
    })
    return { pet: await getPetView(client, id), message: `${pet.name} loved the music! +5 happiness` }
  })
  res.json(result)
}

// Furniture in the pet's house that changes its stats when clicked (rooms from the Pocket Pal build plan).
// The fridge, closet and front door use existing features instead (eat an item, wardrobe, go out).
const HOME_SPOTS = {
  stove: { stats: { hunger: 20, energy: -5 }, description: 'Cooked a warm meal', message: (n) => `${n} cooked a warm meal 🍳 +20 hunger` },
  tv: { stats: { happiness: 15, energy: 5 }, description: 'Watched TV on the sofa', message: (n) => `${n} watched cartoons on the sofa 📺 +15 happiness, +5 energy` },
  book: { stats: { happiness: 10, energy: 10 }, description: 'Read a book on the sofa', message: (n) => `${n} read a story book 📖 +10 happiness, +10 energy` },
  bed: { stats: { energy: 30, hunger: -5 }, description: 'Took a nap in bed', message: (n) => `${n} had a cozy nap 💤 +30 energy` },
  sink: { stats: { hygiene: 10 }, description: 'Washed up at the sink', message: (n) => `${n} washed their face and paws 🫧 +10 hygiene` },
  toilet: { stats: { hygiene: 15 }, description: 'Used the toilet', message: (n) => `${n} used the toilet 🚽 +15 hygiene` },
  shower: { stats: { hygiene: 40, energy: -5 }, description: 'Took a shower', message: (n) => `${n} is squeaky clean 🚿 +40 hygiene` }
}
const HOME_COOLDOWN_MINUTES = 10

// POST /api/pets/:id/home/:spot — use a piece of furniture, once every 10 minutes each
export async function useHomeSpot(req, res) {
  const id = parseId(req.params.id)
  const spot = HOME_SPOTS[req.params.spot]
  if (!spot) throw new HttpError(404, 'There is nothing like that in the room')

  const result = await withTransaction(async (client) => {
    const pet = await lockPet(client, id)
    const { rowCount } = await client.query(
      `SELECT 1 FROM journal_entries
       WHERE pet_id = $1 AND action_type = 'home' AND description = $2
         AND created_at > NOW() - make_interval(mins => $3)`,
      [id, spot.description, HOME_COOLDOWN_MINUTES]
    )
    if (rowCount) throw new HttpError(400, `${pet.name} just did that. Try again in a few minutes!`)

    await changeStats(client, id, spot.stats)
    await logJournal(client, {
      pet_id: id,
      action_type: 'home',
      description: spot.description,
      hunger_change: spot.stats.hunger ?? 0,
      energy_change: spot.stats.energy ?? 0,
      happiness_change: spot.stats.happiness ?? 0,
      hygiene_change: spot.stats.hygiene ?? 0
    })
    return { pet: await getPetView(client, id), message: spot.message(pet.name) }
  })
  res.json(result)
}
