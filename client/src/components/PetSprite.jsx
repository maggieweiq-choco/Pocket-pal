import PalLayers from './PalLayers'
import { wornItems } from '../constants'

// The pet (game art) wearing its equipped clothes
export default function PetSprite({ pet, size = 'large' }) {
  return (
    <div className={`pet-sprite pet-sprite-${size} mood-${pet.mood}`}>
      <PalLayers sheetUrl={pet.sheet_url} items={wornItems(pet)} label={`${pet.name} the ${pet.species}`} />
      {pet.mood === 'tired' && <span className="mood-bubble">💤</span>}
      {pet.mood === 'hungry' && <span className="mood-bubble">🍽️</span>}
      {pet.mood === 'dirty' && <span className="mood-bubble">🫧</span>}
    </div>
  )
}
