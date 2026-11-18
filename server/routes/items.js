import express, { Router } from 'express'
import * as items from '../controllers/items.js'
import { requireLogin } from '../utils/requireUser.js'

const router = Router()

router.get('/items', items.listItems)
router.post('/items', requireLogin, items.createItem)
router.patch('/items/:id', requireLogin, items.updateItem)
router.delete('/items/:id', requireLogin, items.deleteItem)

// Photo upload for custom café items: the file is stored on Cloudinary
router.post(
  '/uploads',
  requireLogin,
  express.raw({ type: 'image/*', limit: '5mb' }),
  items.uploadItemImage
)

router.get('/activities', items.listActivities)
router.get('/playlists/:mood', items.getPlaylist)
router.post('/reset', items.reset)

export default router
