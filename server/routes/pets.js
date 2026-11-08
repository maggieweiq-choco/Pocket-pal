import { Router } from 'express'
import * as pets from '../controllers/pets.js'
import { requireLogin, requireOwner } from '../utils/requireUser.js'

const router = Router()

router.get('/', pets.listPets)
router.post('/', requireLogin, pets.adoptPet)
router.get('/options', pets.getOptions)

router.get('/:id', pets.getPet)
router.patch('/:id', requireOwner, pets.updatePet)
router.delete('/:id', requireOwner, pets.releasePet)

router.get('/:id/weather', pets.petWeather)
router.get('/:id/room', pets.getRoom)
router.patch('/:id/room', requireOwner, pets.updateRoom)
router.get('/:id/inventory', pets.getInventory)
router.get('/:id/journal', pets.getJournal)

// Anyone logged in can cheer for any pet; everything else is owner-only
router.post('/:id/cheer', requireLogin, pets.cheerPet)
router.post('/:id/actions/:slug', requireOwner, pets.doActivity)
router.post('/:id/buy', requireOwner, pets.buyItem)
router.post('/:id/gift', requireOwner, pets.giftItem)
router.post('/:id/music', requireOwner, pets.listenTogether)
router.post('/:id/home/:spot', requireOwner, pets.useHomeSpot)
router.post('/:id/unequip-all', requireOwner, pets.unequipAll)

router.post('/:id/items/:itemId/use', requireOwner, pets.useItem)
router.post('/:id/items/:itemId/sell', requireOwner, pets.sellItem)
router.patch('/:id/items/:itemId', requireOwner, pets.equipItem)

export default router
