import { Router } from 'express'
import * as pets from '../controllers/pets.js'

const router = Router()

router.get('/', pets.listPets)
router.post('/', pets.adoptPet)
router.get('/options', pets.getOptions)

router.get('/:id', pets.getPet)
router.patch('/:id', pets.updatePet)
router.delete('/:id', pets.releasePet)

router.get('/:id/weather', pets.petWeather)
router.get('/:id/room', pets.getRoom)
router.patch('/:id/room', pets.updateRoom)
router.get('/:id/inventory', pets.getInventory)
router.get('/:id/journal', pets.getJournal)

router.post('/:id/cheer', pets.cheerPet)
router.post('/:id/actions/:slug', pets.doActivity)
router.post('/:id/buy', pets.buyItem)
router.post('/:id/gift', pets.giftItem)
router.post('/:id/music', pets.listenTogether)
router.post('/:id/unequip-all', pets.unequipAll)

router.post('/:id/items/:itemId/use', pets.useItem)
router.post('/:id/items/:itemId/sell', pets.sellItem)
router.patch('/:id/items/:itemId', pets.equipItem)

export default router
