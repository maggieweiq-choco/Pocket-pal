import crypto from 'node:crypto'
import { pool } from '../config/database.js'
import { HttpError } from '../utils/httpError.js'
import { getMood } from '../utils/pets.js'
import {
  isSpotifyConfigured, authorizeUrl, exchangeCode, saveTokens, getAccessToken, spotifyRequest
} from '../utils/spotify.js'

// Search terms used to find a playlist for each mood (the game's moods, see getMood in utils/pets.js)
const MOOD_QUERIES = {
  happy: 'happy feel good',
  ok: 'chill hits',
  tired: 'sleep calm piano',
  hungry: 'cooking jazz',
  sad: 'sad songs',
  dirty: 'songs to sing in the shower'
}

// OAuth state → pet id, so the callback knows whose tokens these are (and to block forged callbacks)
const pendingLogins = new Map()
const LOGIN_TIMEOUT_MS = 10 * 60 * 1000

const clientUrl = (path) => `${process.env.CLIENT_URL || ''}${path}`

async function findPet(petId) {
  const { rows: [pet] } = await pool.query('SELECT * FROM pets WHERE id = $1', [Number(petId) || 0])
  if (!pet) throw new HttpError(404, 'Pet not found')
  return pet
}

async function requireToken(petId) {
  const pet = await findPet(petId)
  const token = await getAccessToken(pool, pet.user_id)
  if (!token) throw new HttpError(401, 'Connect Spotify first')
  return { pet, token }
}

// GET /auth/spotify?pet_id=1
export async function login(req, res) {
  if (!isSpotifyConfigured()) throw new HttpError(500, 'Spotify keys are missing from server/.env')
  const pet = await findPet(req.query.pet_id)

  const state = crypto.randomBytes(16).toString('hex')
  pendingLogins.set(state, { petId: pet.id, createdAt: Date.now() })
  res.redirect(authorizeUrl(state))
}

// GET /auth/spotify/callback?code=...&state=...
export async function callback(req, res) {
  const pending = pendingLogins.get(req.query.state)
  pendingLogins.delete(req.query.state)
  if (!pending || Date.now() - pending.createdAt > LOGIN_TIMEOUT_MS) {
    return res.redirect(clientUrl('/?spotify=expired'))
  }
  if (req.query.error) return res.redirect(clientUrl(`/pets/${pending.petId}?spotify=denied`))

  const pet = await findPet(pending.petId)
  const tokens = await exchangeCode(req.query.code)
  await saveTokens(pool, pet.user_id, tokens)
  res.redirect(clientUrl(`/pets/${pet.id}?spotify=connected`))
}

// GET /api/pets/:id/spotify
export async function status(req, res) {
  if (!isSpotifyConfigured()) return res.json({ configured: false, connected: false })
  const pet = await findPet(req.params.id)
  const token = await getAccessToken(pool, pet.user_id)
  if (!token) return res.json({ configured: true, connected: false })

  const profile = await spotifyRequest(token, '/me')
  res.json({
    configured: true,
    connected: true,
    profile: { display_name: profile.display_name, product: profile.product }
  })
}

// GET /api/pets/:id/spotify/token — short-lived token for the Web Playback SDK
export async function token(req, res) {
  const { token: accessToken } = await requireToken(req.params.id)
  res.json({ access_token: accessToken })
}

// GET /api/pets/:id/spotify/playlist — a playlist that fits the pet's current mood
export async function moodPlaylist(req, res) {
  const { pet, token: accessToken } = await requireToken(req.params.id)
  const mood = getMood(pet)
  const params = new URLSearchParams({ q: MOOD_QUERIES[mood], type: 'playlist', limit: '10' })
  const data = await spotifyRequest(accessToken, `/search?${params}`)

  // Search results can contain null entries
  const playlist = data.playlists.items.find(Boolean)
  if (!playlist) throw new HttpError(404, `No ${mood} playlist found`)
  res.json({
    mood,
    id: playlist.id,
    name: playlist.name,
    uri: playlist.uri,
    image_url: playlist.images?.[0]?.url ?? null,
    owner: playlist.owner?.display_name,
    track_count: playlist.tracks?.total ?? null
  })
}

// POST /api/pets/:id/spotify/play { device_id, context_uri }
export async function play(req, res) {
  const { token: accessToken } = await requireToken(req.params.id)
  const { device_id, context_uri } = req.body
  if (!device_id || !context_uri?.startsWith('spotify:playlist:')) {
    throw new HttpError(400, 'device_id and a playlist context_uri are required')
  }
  await spotifyRequest(accessToken, `/me/player/play?device_id=${encodeURIComponent(device_id)}`, {
    method: 'PUT',
    body: { context_uri }
  })
  res.status(204).end()
}

// DELETE /api/pets/:id/spotify
export async function disconnect(req, res) {
  const pet = await findPet(req.params.id)
  await pool.query(
    `UPDATE users SET spotify_access_token = NULL, spotify_refresh_token = NULL, spotify_token_expires_at = NULL
     WHERE id = $1`,
    [pet.user_id]
  )
  res.status(204).end()
}
