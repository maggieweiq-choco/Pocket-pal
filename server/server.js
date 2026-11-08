import './config/dotenv.js'
import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import petsRouter from './routes/pets.js'
import itemsRouter from './routes/items.js'
import { authRouter, spotifyApiRouter } from './routes/spotify.js'

const PORT = process.env.PORT || 3001
const app = express()

app.use(express.json())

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
  if (error.status) return res.status(error.status).json({ error: error.message })
  if (error.code === '23505') return res.status(409).json({ error: 'That name is already taken' })
  if (error.code === '23514') return res.status(400).json({ error: 'That change would break a game rule' })
  console.error(error)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

app.listen(PORT, () => {
  console.log(`🐾 PocketPal server listening on http://localhost:${PORT}`)
})
