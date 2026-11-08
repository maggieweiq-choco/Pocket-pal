import WornOutfit from './WornOutfit'
import { wornItems } from '../constants'

// The pet's PokeAPI sprite with its equipped outfit drawn on top
export default function PetSprite({ pet, size = 'large' }) {
  return (
    <div className={`pet-sprite pet-sprite-${size} mood-${pet.mood}`}>
      <span className="pet-fit">
        <img src={pet.sprite_url} alt={`${pet.name} the ${pet.species}`} />
        <WornOutfit items={wornItems(pet)} src={pet.sprite_url} />
      </span>
      {pet.mood === 'sleepy' && <span className="mood-bubble">💤</span>}
      {pet.mood === 'hungry' && <span className="mood-bubble">🍽️</span>}
    </div>
  )
}
