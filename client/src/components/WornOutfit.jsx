import { itemEmoji, outfitClass } from '../constants'

// Only items that sit on the head are drawn on the pet for now (hats and glasses).
// Clothes, shoes and scarves still show in the Wardrobe's "Wearing" list.
const SHOWN_ON_PET = (item) => item.category === 'hat' || item.name === 'Star Sunglasses'

export default function WornOutfit({ items }) {
  return items.filter(SHOWN_ON_PET).map((item) => (
    <span key={item.id ?? item.name} className={outfitClass(item)} title={item.name}>{itemEmoji(item)}</span>
  ))
}
