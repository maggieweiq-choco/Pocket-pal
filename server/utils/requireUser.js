import { pool } from '../config/database.js'
import { HttpError } from './httpError.js'

// Only logged-in users can change things
export function requireLogin(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Please log in with GitHub first')
  next()
}

// Only the pet's owner can take care of it, spend its coins, or release it
export async function requireOwner(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Please log in with GitHub first')
  const { rows: [pet] } = await pool.query('SELECT user_id FROM pets WHERE id = $1', [Number(req.params.id) || 0])
  if (!pet) throw new HttpError(404, 'Pet not found')
  if (pet.user_id !== req.user.id) throw new HttpError(403, "That's not your pet")
  next()
}
