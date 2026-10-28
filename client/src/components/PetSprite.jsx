import { itemEmoji } from '../constants'

// The pet's PokeAPI sprite with its equipped outfit drawn on top
export default function PetSprite({ pet, size = 'large' }) {
  const worn = Object.fromEntries((pet.equipped ?? []).map((item) => [item.category, item]))
  return (
    <div className={`pet-sprite pet-sprite-${size} mood-${pet.mood}`}>
      <img src={pet.sprite_url} alt={`${pet.name} the ${pet.species}`} />
      {Object.entries(worn).map(([category, item]) => (
        <span key={category} className={`outfit outfit-${category}`} title={item.name}>{itemEmoji(item)}</span>
      ))}
      {pet.mood === 'sleepy' && <span className="mood-bubble">💤</span>}
      {pet.mood === 'hungry' && <span className="mood-bubble">🍽️</span>}
    </div>
  )
}
