import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import Spinner from '../components/Spinner'
import { OUTFIT_LABELS } from '../constants'
import PalLayers from '../components/PalLayers'

// Clothes, by the game's outfit slots
const FILTERS = [
  ['', 'All'],
  ['head', 'Head'],
  ['top', 'Tops'],
  ['bottom', 'Bottoms']
]

const SORTS = [
  ['price_asc', 'Price (low to high)'],
  ['price_desc', 'Price (high to low)'],
  ['name', 'Name (A–Z)']
]

export default function Shop() {
  const { pet, setPet, notify } = useApp()
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('price_asc')
  const [items, setItems] = useState(null)
  const [ownedIds, setOwnedIds] = useState(new Set())
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    const params = new URLSearchParams({ sold_at: 'shop', sort })
    if (category) params.set('category', category)
    setItems(null)
    api.get(`/items?${params}`).then(setItems).catch((err) => { setItems([]); notify(err.message, 'error') })
  }, [category, sort, notify])

  useEffect(() => {
    api.get(`/pets/${pet.id}/inventory`)
      .then((inventory) => setOwnedIds(new Set(inventory.map((i) => i.id))))
      .catch(() => {})
  }, [pet.id, pet.coins])

  async function buy(item) {
    setBusyId(item.id)
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/buy`, { item_id: item.id })
      setPet(updated)
      notify(message)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <h1 className="page-title">Shop</h1>
      <div className="toolbar">
        <div className="chips">
          {FILTERS.map(([value, label]) => (
            <button key={label} className={`chip-btn ${category === value ? 'active' : ''}`} disabled={category === value || items === null} onClick={() => setCategory(value)}>
              {label}
            </button>
          ))}
        </div>
        <label className="sort">
          <span className="sr-only">Sort</span>
          <select name="sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            {SORTS.map(([value, label]) => <option key={value} value={value}>Sort: {label}</option>)}
          </select>
        </label>
      </div>

      {items === null && <Spinner label="Loading the shop…" />}
      <div className="card-grid">
        {(items ?? []).map((item) => {
          const owned = ownedIds.has(item.id)
          const short = item.price - pet.coins
          const disabled = owned || short > 0 || busyId !== null
          return (
            <article key={item.id} className={`card item-card ${owned || short > 0 ? 'is-disabled' : ''}`}>
              <div className="item-icon item-icon-pal">
                <PalLayers sheetUrl={pet.sheet_url} items={[item]} label={`${pet.name} wearing ${item.name}`} />
              </div>
              <h3>{item.name}</h3>
              <div className="item-meta">
                <span>{OUTFIT_LABELS[item.category] ?? item.category}</span>
                <strong>{item.price} coins</strong>
              </div>
              <button className="btn btn-primary" disabled={disabled} onClick={() => buy(item)}>
                {owned ? 'Owned' : short > 0 ? `Need ${short} more` : busyId === item.id ? 'Buying…' : 'Buy'}
              </button>
            </article>
          )
        })}
      </div>
    </>
  )
}
