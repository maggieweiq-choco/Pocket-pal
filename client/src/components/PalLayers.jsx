import { outfitLayer, outfitSheet } from '../constants'

// The pal drawn from the game's walk sheets: frame 0 (facing you) of the character's sheet,
// with the clothes' sheets stacked on top. Every sheet has the same 4 x 4 layout of 32 x 48 frames,
// so showing the top-left quarter of each one lines them all up (see .pal-layers in App.css).
export default function PalLayers({ sheetUrl, items = [], label }) {
  const layers = items.filter((item) => item.sprite_key).sort((a, b) => outfitLayer(a) - outfitLayer(b))
  return (
    <span className="pal-layers" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <span style={{ backgroundImage: `url(${sheetUrl})` }} />
      {layers.map((item) => (
        <span key={item.id ?? item.sprite_key} style={{ backgroundImage: `url(${outfitSheet(item.sprite_key)})` }} title={item.name} />
      ))}
    </span>
  )
}
