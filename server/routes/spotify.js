import { Router } from 'express'
import * as spotify from '../controllers/spotify.js'
import { requireOwner } from '../utils/requireUser.js'

export const authRouter = Router()
authRouter.get('/spotify', spotify.login)
authRouter.get('/spotify/callback', spotify.callback)

export const spotifyApiRouter = Router()
spotifyApiRouter.use('/:id/spotify', requireOwner)
spotifyApiRouter.get('/:id/spotify', spotify.status)
spotifyApiRouter.delete('/:id/spotify', spotify.disconnect)
spotifyApiRouter.get('/:id/spotify/token', spotify.token)
spotifyApiRouter.get('/:id/spotify/playlist', spotify.moodPlaylist)
spotifyApiRouter.post('/:id/spotify/play', spotify.play)
