import { HttpError } from './httpError.js'

const ACCOUNTS_URL = 'https://accounts.spotify.com'
const API_URL = 'https://api.spotify.com/v1'

// streaming + user-read-* are required by the Web Playback SDK
const SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state'
]

export const isSpotifyConfigured = () =>
  Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET)

// Spotify only allows loopback IPs (not "localhost") for http redirect URIs
const redirectUri = () =>
  process.env.SPOTIFY_REDIRECT_URI || `http://127.0.0.1:${process.env.PORT || 3001}/auth/spotify/callback`

export function authorizeUrl(state) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.SPOTIFY_CLIENT_ID,
    scope: SCOPES.join(' '),
    redirect_uri: redirectUri(),
    state
  })
  return `${ACCOUNTS_URL}/authorize?${params}`
}

async function tokenRequest(params) {
  const credentials = Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString('base64')
  const response = await fetch(`${ACCOUNTS_URL}/api/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams(params)
  })
  const data = await response.json()
  if (!response.ok) throw new HttpError(502, `Spotify login failed: ${data.error_description || data.error}`)
  return data
}

export const exchangeCode = (code) =>
  tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() })

const refresh = (refreshToken) =>
  tokenRequest({ grant_type: 'refresh_token', refresh_token: refreshToken })

export async function saveTokens(db, userId, tokens) {
  await db.query(
    `UPDATE users
     SET spotify_access_token = $2,
         spotify_refresh_token = COALESCE($3, spotify_refresh_token),
         spotify_token_expires_at = NOW() + make_interval(secs => $4)
     WHERE id = $1`,
    [userId, tokens.access_token, tokens.refresh_token ?? null, tokens.expires_in]
  )
}

// Returns a valid access token for the user, refreshing it when it is about to expire
export async function getAccessToken(db, userId) {
  const { rows: [user] } = await db.query(
    `SELECT spotify_access_token, spotify_refresh_token,
       spotify_token_expires_at < NOW() + INTERVAL '1 minute' AS expiring
     FROM users WHERE id = $1`,
    [userId]
  )
  if (!user?.spotify_refresh_token) return null
  if (!user.expiring) return user.spotify_access_token

  const tokens = await refresh(user.spotify_refresh_token)
  await saveTokens(db, userId, tokens)
  return tokens.access_token
}

export async function spotifyRequest(token, path, { method = 'GET', body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body && { 'Content-Type': 'application/json' })
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (response.status === 204) return null

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const reason = data.error?.reason === 'PREMIUM_REQUIRED'
      ? 'Playing music on this page needs Spotify Premium'
      : data.error?.message || `Spotify responded ${response.status}`
    throw new HttpError(response.status === 401 ? 401 : 502, reason)
  }
  return data
}
