import { Router } from 'express'
import * as items from '../controllers/items.js'
import { requireLogin } from '../utils/requireUser.js'

const router = Router()

router.get('/items', items.listItems)
router.post('/items', requireLogin, items.createItem)
router.patch('/items/:id', requireLogin, items.updateItem)
router.delete('/items/:id', requireLogin, items.deleteItem)

router.get('/activities', items.listActivities)
router.get('/playlists/:mood', items.getPlaylist)
router.post('/reset', items.reset)

export default router
