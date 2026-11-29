import './config/dotenv.js'
import express from 'express'
import session from 'express-session'
import helmet from 'helmet'
import connectPgSimple from 'connect-pg-simple'
import passport from 'passport'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import petsRouter from './routes/pets.js'
import itemsRouter from './routes/items.js'
import { authRouter, spotifyApiRouter } from './routes/spotify.js'
import authRoutes, { deleteOldGuests } from './routes/auth.js'
import { GitHub } from './config/auth.js'
import { pool } from './config/database.js'
import { ensureSchema } from './config/migrate.js'

const PORT = process.env.PORT || 3001
const app = express()

// Security headers. The Content-Security-Policy lists every outside site the pages use;
// anything else (e.g. a script someone manages to inject) is blocked by the browser.
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], // React and the game set inline styles
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://api.dicebear.com', 'https://avatars.githubusercontent.com', 'https://res.cloudinary.com'],
      mediaSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", 'https://api.bigdatacloud.net'], // place name for the weather chip
      frameSrc: ["'self'", 'https://open.spotify.com'], // the game page + the Spotify player
      frameAncestors: ["'self'"], // other sites can't put PocketPal in a frame (clickjacking)
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false // the Spotify player and outside images aren't set up for it
}))

app.use(express.json())

// Login sessions (GitHub OAuth through Passport)
const production = process.env.NODE_ENV === 'production'
if (production) app.set('trust proxy', 1) // Render sits behind a proxy; needed for secure cookies
// Sessions live in Postgres, so logins survive restarts, deploys, and Render's free-tier sleep
// (the default in-memory store forgets everyone each time the server restarts)
const PgSession = connectPgSimple(session)
app.use(session({
  store: new PgSession({ pool, tableName: 'user_sessions', createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || 'pocketpal-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: production, maxAge: 7 * 24 * 60 * 60 * 1000 }
}))
app.use(passport.initialize())
app.use(passport.session())
passport.use(GitHub)

// The session stores the user id and the user's session_epoch; the user is reloaded on each request.
// Raising session_epoch (e.g. after a password reset) logs that user out everywhere.
passport.serializeUser((user, done) => done(null, { id: user.id, epoch: user.session_epoch ?? 0 }))
passport.deserializeUser(async (data, done) => {
  const { id, epoch } = typeof data === 'number' ? { id: data, epoch: 0 } : data // older sessions stored just the id
  try {
    const { rows: [user] } = await pool.query(
      `SELECT u.id, u.username, u.avatar_url, u.city, u.is_guest, p.id AS pet_id
       FROM users u LEFT JOIN pets p ON p.user_id = u.id
       WHERE u.id = $1 AND u.session_epoch = $2`,
      [id, epoch]
    )
    done(null, user ?? false) // false logs out a user that no longer exists (e.g. after Reset Data)
  } catch (error) {
    done(error)
  }
})

app.use('/auth', authRoutes)
app.use('/auth', authRouter)
app.use('/api/pets', spotifyApiRouter)
app.use('/api/pets', petsRouter)
app.use('/api', itemsRouter)
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }))

// In production, Express also serves the built React app
const clientDist = fileURLToPath(new URL('../client/dist', import.meta.url))
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist))
  app.use((req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

app.use((error, req, res, next) => {
  if (error.type === 'entity.too.large') return res.status(413).json({ error: 'That photo is too big (max 5 MB)' })
  if (error.status) return res.status(error.status).json({ error: error.message })
  if (error.code === '23505') return res.status(409).json({ error: 'That name is already taken' })
  if (error.code === '23514') return res.status(400).json({ error: 'That change would break a game rule' })
  console.error(error)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

// Databases made before email login get the new columns and table (safe on every start)
try {
  await ensureSchema()
} catch (error) {
  console.error('Could not update the database schema:', error.message)
}

// Clean up old demo accounts now and every hour
const cleanUpGuests = () => deleteOldGuests().catch((error) => console.error('Guest cleanup failed:', error.message))
cleanUpGuests()
setInterval(cleanUpGuests, 60 * 60 * 1000).unref()

app.listen(PORT, () => {
  console.log(`🐾 PocketPal server listening on http://localhost:${PORT}`)
})
