import { pool } from '../config/database.js'
import { resetDatabase } from '../config/reset.js'
import { HttpError } from '../utils/httpError.js'
import { isOurImageUrl, uploadImage } from '../utils/cloudinary.js'

const ITEM_SORTS = {
  price_asc: 'i.price, i.name',
  price_desc: 'i.price DESC, i.name',
  name: 'i.name'
}

// Café items made by players: price 5–200, each effect 0–50, at least one effect
function validateCustomItem(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (name.length < 1 || name.length > 30) throw new HttpError(400, 'Item name must be 1–30 characters')
  if (!['food', 'drink'].includes(body.category)) throw new HttpError(400, 'Category must be food or drink')

  const price = Number(body.price)
  if (!Number.isInteger(price) || price < 5 || price > 200) {
    throw new HttpError(400, 'Price must be a whole number between 5 and 200 coins')
  }

  const effects = {}
  for (const stat of ['hunger', 'energy', 'happiness']) {
    const value = Number(body[`${stat}_effect`] ?? 0)
    if (!Number.isInteger(value) || value < 0 || value > 50) {
      throw new HttpError(400, `${stat[0].toUpperCase() + stat.slice(1)} effect must be between 0 and 50`)
    }
    effects[stat] = value
  }
  if (effects.hunger + effects.energy + effects.happiness === 0) {
    throw new HttpError(400, 'An item needs at least one effect above 0')
  }

  // Optional photo: must be one we uploaded to Cloudinary through POST /api/uploads
  let imageUrl = null
  if (body.image_url) {
    if (!isOurImageUrl(body.image_url)) throw new HttpError(400, 'Please upload the photo with the upload button')
    imageUrl = body.image_url
  }

  return { name, category: body.category, price, imageUrl, ...effects }
}

// Players can add up to this many café items each (keeps the shared menu tidy)
export const MAX_CUSTOM_ITEMS = 5

async function assertCreator(itemId, userId) {
  const { rows: [item] } = await pool.query('SELECT created_by FROM items WHERE id = $1', [Number(itemId) || 0])
  if (!item) throw new HttpError(404, 'Item not found')
  if (item.created_by !== userId) throw new HttpError(403, 'You can only change café items you created')
}

// GET /api/items?sold_at=shop&category=hat&sort=price_asc
export async function listItems(req, res) {
  const conditions = []
  const params = []
  for (const field of ['sold_at', 'category']) {
    if (req.query[field]) {
      params.push(req.query[field])
      conditions.push(`i.${field} = $${params.length}`)
    }
  }
  const { rows } = await pool.query(
    `SELECT i.*, u.username AS creator_name
     FROM items i LEFT JOIN users u ON u.id = i.created_by
     ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
     ORDER BY ${ITEM_SORTS[req.query.sort] ?? ITEM_SORTS.price_asc}`,
    params
  )
  res.json(rows)
}

// POST /api/items { name, category, price, *_effect } — the item belongs to the logged-in user
export async function createItem(req, res) {
  const userId = req.user.id
  const item = validateCustomItem(req.body)
  const { rows: [{ count }] } = await pool.query('SELECT COUNT(*)::int AS count FROM items WHERE created_by = $1', [userId])
  if (count >= MAX_CUSTOM_ITEMS) {
    throw new HttpError(400, `You can have up to ${MAX_CUSTOM_ITEMS} menu items. Delete one to add another.`)
  }
  const { rows: [created] } = await pool.query(
    `INSERT INTO items (name, category, sold_at, price, sell_price, hunger_effect, energy_effect, happiness_effect, created_by, image_url)
     VALUES ($1, $2, 'cafe', $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [item.name, item.category, item.price, Math.floor(item.price / 2), item.hunger, item.energy, item.happiness, userId, item.imageUrl]
  )
  res.status(201).json(created)
}

// PATCH /api/items/:id
export async function updateItem(req, res) {
  await assertCreator(req.params.id, req.user.id)
  const item = validateCustomItem(req.body)
  const { rows: [updated] } = await pool.query(
    `UPDATE items SET name = $2, category = $3, price = $4, sell_price = $5,
       hunger_effect = $6, energy_effect = $7, happiness_effect = $8, image_url = $9
     WHERE id = $1 RETURNING *`,
    [req.params.id, item.name, item.category, item.price, Math.floor(item.price / 2), item.hunger, item.energy, item.happiness, item.imageUrl]
  )
  res.json(updated)
}

// DELETE /api/items/:id
export async function deleteItem(req, res) {
  await assertCreator(req.params.id, req.user.id)
  await pool.query('DELETE FROM items WHERE id = $1', [req.params.id])
  res.status(204).end()
}

// POST /api/uploads  (raw image bytes in the body, Content-Type: image/png | image/jpeg | ...)
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
export async function uploadItemImage(req, res) {
  const type = req.headers['content-type']
  if (!IMAGE_TYPES.includes(type)) throw new HttpError(400, 'Photos must be PNG, JPG, GIF, or WebP')
  if (!Buffer.isBuffer(req.body) || req.body.length === 0) throw new HttpError(400, 'Choose a photo to upload')
  const url = await uploadImage(req.body, type)
  res.status(201).json({ url })
}

// GET /api/activities
export async function listActivities(req, res) {
  const { rows } = await pool.query(
    `SELECT a.*, i.name AS reward_item_name
     FROM activities a LEFT JOIN items i ON i.id = a.reward_item_id
     ORDER BY a.id`
  )
  res.json(rows)
}

// GET /api/playlists/:mood
export async function getPlaylist(req, res) {
  const { rows: [playlist] } = await pool.query('SELECT * FROM mood_playlists WHERE mood = $1', [req.params.mood])
  if (!playlist) throw new HttpError(404, 'No playlist for that mood')
  res.json(playlist)
}

// POST /api/reset — wipes every account and pet, so it is off on the live site.
// Local development only (or set ALLOW_DATA_RESET=true on purpose). `npm run reset` always works.
export async function reset(req, res) {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DATA_RESET !== 'true') {
    throw new HttpError(403, 'Resetting data is turned off on the live site')
  }
  await resetDatabase()
  res.json({ message: 'Database reset to sample data' })
}
