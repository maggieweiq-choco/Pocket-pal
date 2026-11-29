import { Strategy as GitHubStrategy } from 'passport-github2'
import { pool } from './database.js'

const options = {
  clientID: process.env.GITHUB_CLIENT_ID || 'missing-client-id',
  clientSecret: process.env.GITHUB_CLIENT_SECRET || 'missing-client-secret',
  // Locally this goes through the Vite dev server (it proxies /auth to Express), so the
  // session cookie and the redirect back to "/" both land on http://localhost:5173
  callbackURL: process.env.GITHUB_CALLBACK_URL || 'http://localhost:5173/auth/github/callback'
}

// Finds the PocketPal user for this GitHub account, or creates one on first login
async function verify(accessToken, refreshToken, profile, callback) {
  const { _json: { id, login, avatar_url } } = profile
  try {
    const found = await pool.query('SELECT * FROM users WHERE github_id = $1', [id])
    if (found.rows[0]) {
      const { rows: [user] } = await pool.query(
        'UPDATE users SET avatar_url = $2 WHERE id = $1 RETURNING *',
        [found.rows[0].id, avatar_url]
      )
      return callback(null, user)
    }

    // Usernames are unique (ignoring case); if someone already has this name, add the GitHub id
    const taken = await pool.query('SELECT 1 FROM users WHERE lower(username) = lower($1)', [login])
    const username = taken.rowCount ? `${login}-${id}` : login
    const { rows: [newUser] } = await pool.query(
      `INSERT INTO users (github_id, username, avatar_seed, avatar_url)
       VALUES ($1, $2, $2, $3)
       RETURNING *`,
      [id, username, avatar_url]
    )
    return callback(null, newUser)
  } catch (error) {
    return callback(error)
  }
}

export const GitHub = new GitHubStrategy(options, verify)
export const githubConfigured = Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET)
