import { Router } from 'express'
import * as items from '../controllers/items.js'

const router = Router()

router.get('/items', items.listItems)
router.post('/items', items.createItem)
router.patch('/items/:id', items.updateItem)
router.delete('/items/:id', items.deleteItem)

router.get('/activities', items.listActivities)
router.get('/playlists/:mood', items.getPlaylist)
router.post('/reset', items.reset)

export default router
