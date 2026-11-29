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
router.put('/:id/location', requireOwner, pets.setLocation)
router.get('/:id/inventory', pets.getInventory)

// Only the owner can take care of a pet
router.post('/:id/actions/:slug', requireOwner, pets.doActivity)
router.post('/:id/buy', requireOwner, pets.buyItem)
router.post('/:id/music', requireOwner, pets.listenTogether)
router.post('/:id/unequip-all', requireOwner, pets.unequipAll)

router.post('/:id/items/:itemId/use', requireOwner, pets.useItem)
router.post('/:id/items/:itemId/sell', requireOwner, pets.sellItem)
router.patch('/:id/items/:itemId', requireOwner, pets.equipItem)

// The Pocket Pal game (client/src/game) — owner only
router.get('/:id/game', requireOwner, pets.getGame)
router.post('/:id/game/actions', requireOwner, pets.gameAction)
router.put('/:id/game/save', requireOwner, pets.saveGame)

export default router
