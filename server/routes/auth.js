import express from 'express'
import passport from 'passport'
import { githubConfigured } from '../config/auth.js'
import { pool, withTransaction } from '../config/database.js'
import { personalities, species } from '../config/data.js'
import { createPet } from '../controllers/pets.js'
import { HttpError } from '../utils/httpError.js'
import { hashPassword, verifyPassword } from '../utils/password.js'
import { avatarUrl } from '../utils/pets.js'
import { sendResetEmail, sentRecently, useToken } from '../utils/authTokens.js'
import { createLimit, loginLimit } from '../utils/rateLimits.js'

const router = express.Router()

const EMAIL_PATTERN = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/
const MIN_PASSWORD = 8

function readEmail(body) {
  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!EMAIL_PATTERN.test(email) || email.length > 254) throw new HttpError(400, 'Please enter a valid email')
  return email
}

// 3–20 letters, numbers, _ or -. Unique ignoring case, so "Maggie" and "maggie" can't both exist
const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,20}$/
function readUsername(body) {
  const username = String(body?.username ?? '').trim()
  if (!USERNAME_PATTERN.test(username)) {
    throw new HttpError(400, 'Username must be 3–20 characters: letters, numbers, _ or -')
  }
  return username
}
const usernameTaken = async (username) =>
  (await pool.query('SELECT 1 FROM users WHERE lower(username) = lower($1)', [username])).rowCount > 0

function readPassword(body) {
  const password = String(body?.password ?? '')
  if (password.length < MIN_PASSWORD) throw new HttpError(400, `Password must be at least ${MIN_PASSWORD} characters`)
  if (password.length > 200) throw new HttpError(400, 'That password is too long')
  return password
}

// Starts a login session (Passport regenerates the session id, then stores the user id + epoch)
const startSession = (req, user) =>
  new Promise((resolve, reject) => req.login(user, (error) => (error ? reject(error) : resolve())))

// Email problems are logged, never shown, so the answer can't reveal who has an account
const trySend = (send) => send.catch((error) => console.error('Could not send email:', error.message))

// Sign up with email + username + password. Emails are unique among email accounts (a GitHub
// account is separate, even with the same address). Usernames are unique across everyone.
router.post('/register', createLimit, async (req, res) => {
  const email = readEmail(req.body)
  const username = readUsername(req.body)
  const password = readPassword(req.body)

  const existing = await pool.query('SELECT 1 FROM users WHERE email = $1', [email])
  if (existing.rowCount) throw new HttpError(409, 'An account with that email already exists. Try logging in, or "Forgot password?".')

  if (await usernameTaken(username)) throw new HttpError(409, 'That username is taken. Try another one.')

  // A guest who signs up keeps their demo pet: the guest account becomes a normal account
  if (req.user?.is_guest) {
    const { rows: [user] } = await pool.query(
      `UPDATE users SET email = $2, password_hash = $3, username = $4, avatar_seed = $4, avatar_url = $5,
                        is_guest = false, session_epoch = session_epoch + 1
       WHERE id = $1 AND is_guest
       RETURNING id, session_epoch`,
      [req.user.id, email, await hashPassword(password), username, avatarUrl(username)]
    )
    if (user) {
      await startSession(req, user)
      return res.status(201).json({ success: true, keptPet: true })
    }
  }

  const { rows: [user] } = await pool.query(
    `INSERT INTO users (email, password_hash, username, avatar_seed, avatar_url)
     VALUES ($1, $2, $3, $3, $4)
     RETURNING id, session_epoch`,
    [email, await hashPassword(password), username, avatarUrl(username)]
  )
  await startSession(req, user)
  res.status(201).json({ success: true })
})

// "Try the demo": a throwaway guest account with a ready-made pet, no sign-up needed.
// Guests (and their pets) are deleted after a day by deleteOldGuests().
const DEMO_NAMES = ['Mochi', 'Bean', 'Pip', 'Tofu', 'Nori', 'Peach', 'Waffle', 'Dumpling', 'Biscuit', 'Clover']
const pick = (list) => list[Math.floor(Math.random() * list.length)]

router.post('/demo', createLimit, async (req, res) => {
  const user = await withTransaction(async (client) => {
    let username
    for (let tries = 0; tries < 5 && !username; tries++) {
      const candidate = `guest-${Math.floor(100000 + Math.random() * 900000)}`
      const taken = await client.query('SELECT 1 FROM users WHERE lower(username) = $1', [candidate])
      if (!taken.rowCount) username = candidate
    }
    if (!username) throw new HttpError(503, 'Please try again')
    const { rows: [guest] } = await client.query(
      `INSERT INTO users (username, avatar_seed, avatar_url, is_guest)
       VALUES ($1, $1, $2, true) RETURNING id, session_epoch`,
      [username, avatarUrl(username)]
    )
    await createPet(client, guest.id, { name: pick(DEMO_NAMES), species: pick(species).name, personality: pick(personalities) })
    return guest
  })
  await startSession(req, user)
  res.status(201).json({ success: true })
})

// Live check for the sign-up form: { available: true | false }
router.get('/username-available', async (req, res) => {
  const username = String(req.query.username ?? '').trim()
  if (!USERNAME_PATTERN.test(username)) return res.json({ available: false, invalid: true })
  res.json({ available: !(await usernameTaken(username)) })
})

// Log in with email + password. Same message for a wrong email or a wrong password
router.post('/login', loginLimit, async (req, res) => {
  const email = readEmail(req.body)
  const password = String(req.body?.password ?? '')
  const { rows: [user] } = await pool.query(
    'SELECT id, password_hash, session_epoch FROM users WHERE email = $1',
    [email]
  )
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, 'Wrong email or password')
  }
  await startSession(req, user)
  res.json({ success: true })
})

// "Forgot password?" Always answers the same way, so it can't reveal who has an account
router.post('/forgot', createLimit, async (req, res) => {
  const email = readEmail(req.body)
  const { rows: [user] } = await pool.query('SELECT id, email, username FROM users WHERE email = $1', [email])
  if (user && !(await sentRecently(user.id, 'reset'))) await trySend(sendResetEmail(req, user))
  res.json({ success: true })
})

// The form behind the reset link. Receiving the email proves the person owns the address, so this
// also lets the real owner take back an account someone else signed up with using their email.
// Raising session_epoch logs out every other session (e.g. someone who knew the old password).
router.post('/reset', loginLimit, async (req, res) => {
  const password = readPassword(req.body)
  const userId = await useToken(req.body?.token, 'reset')
  if (!userId) throw new HttpError(400, 'This reset link is invalid or has expired. Ask for a new one.')
  const { rows: [user] } = await pool.query(
    `UPDATE users SET password_hash = $2, session_epoch = session_epoch + 1
     WHERE id = $1
     RETURNING id, session_epoch`,
    [userId, await hashPassword(password)]
  )
  await startSession(req, user)
  res.json({ success: true })
})

// The logged-in user, or user: null when nobody is logged in
router.get('/login/success', (req, res) => {
  res.status(200).json({ success: Boolean(req.user), user: req.user ?? null })
})

router.get('/login/failed', (req, res) => {
  res.status(401).json({ success: false, message: 'failure' })
})

router.get('/logout', (req, res, next) => {
  req.logout((error) => {
    if (error) return next(error)
    req.session.destroy(() => {
      res.clearCookie('connect.sid')
      res.json({ status: 'logout', user: {} })
    })
  })
})

router.get('/github', (req, res, next) => {
  if (!githubConfigured) {
    return res.status(500).send('GitHub login is not set up yet: add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to server/.env')
  }
  passport.authenticate('github', { scope: ['read:user'] })(req, res, next)
})

router.get(
  '/github/callback',
  passport.authenticate('github', {
    successRedirect: '/',
    failureRedirect: '/auth/login/failed'
  })
)

// "Delete my account" (Privacy page): removes the user, their pet, its items and history, the café
// items they created, and their reset links. Their login sessions stop working right away.
router.delete('/account', async (req, res, next) => {
  if (!req.user) throw new HttpError(401, 'Please log in first')
  await withTransaction(async (client) => {
    // Custom café items would otherwise stay on the menu with no creator
    await client.query('DELETE FROM items WHERE created_by = $1', [req.user.id])
    await client.query('DELETE FROM users WHERE id = $1', [req.user.id])
  })
  req.logout((error) => {
    if (error) return next(error)
    req.session.destroy(() => {
      res.clearCookie('connect.sid')
      res.json({ success: true })
    })
  })
})

// Removes guest accounts older than a day (their pets and items go with them)
export async function deleteOldGuests() {
  const { rowCount } = await pool.query(`DELETE FROM users WHERE is_guest AND created_at < NOW() - INTERVAL '24 hours'`)
  if (rowCount) console.log(`Removed ${rowCount} old demo account(s)`)
}

export default router
