import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import { OUTFIT_CATEGORIES, effectChips, itemEmoji } from '../constants'
import Modal, { ConfirmModal } from '../components/Modal'
import PetSprite from '../components/PetSprite'

const TABS = [
  ['outfits', 'Outfits', (i) => OUTFIT_CATEGORIES.includes(i.category)],
  ['food', 'Food & Drinks', (i) => i.category === 'food' || i.category === 'drink'],
  ['harvest', 'Crops & Fish', (i) => i.category === 'crop' || i.category === 'fish']
]

export default function Wardrobe() {
  const { pet, setPet, notify } = useApp()
  const [inventory, setInventory] = useState([])
  const [tab, setTab] = useState('outfits')
  const [selling, setSelling] = useState(null)
  const [gifting, setGifting] = useState(null)
  const [otherPets, setOtherPets] = useState([])
  const [giftTo, setGiftTo] = useState('')
  const [busy, setBusy] = useState(false)

  const loadInventory = useCallback(
    () => api.get(`/pets/${pet.id}/inventory`).then(setInventory).catch((err) => notify(err.message, 'error')),
    [pet.id, notify]
  )
  useEffect(() => {
    loadInventory()
  }, [loadInventory])

  // Every inventory action returns the updated pet; reload the list afterwards
  async function act(request) {
    setBusy(true)
    try {
      const { pet: updated, message } = await request()
      setPet(updated)
      if (message) notify(message)
      await loadInventory()
      return true
    } catch (err) {
      notify(err.message, 'error')
      return false
    } finally {
      setBusy(false)
    }
  }

  const toggleEquip = (item) =>
    act(() => api.patch(`/pets/${pet.id}/items/${item.id}`, { is_equipped: !item.is_equipped }))
  const eatItem = (item) => act(() => api.post(`/pets/${pet.id}/items/${item.id}/use`))
  const unequipAll = () => act(() => api.post(`/pets/${pet.id}/unequip-all`))

  async function confirmSell() {
    if (await act(() => api.post(`/pets/${pet.id}/items/${selling.id}/sell`))) setSelling(null)
  }

  async function openGift(item) {
    setGifting(item)
    setGiftTo('')
    const pets = await api.get('/pets?sort=name').catch(() => [])
    setOtherPets(pets.filter((p) => p.id !== pet.id))
  }

  async function confirmGift() {
    const sent = await act(() => api.post(`/pets/${pet.id}/gift`, { item_id: gifting.id, to_pet_id: Number(giftTo) }))
    if (sent) setGifting(null)
  }

  const [, , matchesTab] = TABS.find(([key]) => key === tab)
  const rows = inventory.filter(matchesTab)

  return (
    <>
      <h1 className="page-title">Wardrobe &amp; Inventory</h1>
      <div className="wardrobe-grid">
        <section className="card center">
          <PetSprite pet={pet} />
          <p>
            <strong>Equipped:</strong>{' '}
            {pet.equipped.length ? pet.equipped.map((i) => i.name).join(', ') : 'Nothing yet'}
          </p>
          <button className="btn" onClick={unequipAll} disabled={busy || !pet.equipped.length}>Unequip All</button>
        </section>

        <section className="card">
          <div className="chips">
            {TABS.map(([key, label, match]) => (
              <button key={key} className={`chip-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
                {label} ({inventory.filter(match).length})
              </button>
            ))}
          </div>

          {rows.length ? (
            <table className="inventory">
              <thead>
                <tr><th /><th>Item</th><th>Qty</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td className="inv-icon">{itemEmoji(item)}</td>
                    <td>
                      <strong>{item.name}</strong>
                      {item.is_equipped && <em className="small muted"> Equipped</em>}
                      {tab !== 'outfits' && <div className="small muted">{effectChips(item).join(' · ')}</div>}
                    </td>
                    <td>x{item.quantity}</td>
                    <td>
                      <div className="actions">
                      {tab === 'outfits' ? (
                        <button className={`btn btn-small ${item.is_equipped ? '' : 'btn-primary'}`} disabled={busy} onClick={() => toggleEquip(item)}>
                          {item.is_equipped ? 'Unequip' : 'Equip'}
                        </button>
                      ) : (
                        <button className="btn btn-small btn-primary" disabled={busy} onClick={() => eatItem(item)}>Use</button>
                      )}
                      <button className="btn btn-small" disabled={busy} onClick={() => setSelling(item)}>Sell</button>
                      <button className="btn btn-small" disabled={busy} onClick={() => openGift(item)}>Gift</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted empty-tab">Nothing in this tab yet.</p>
          )}
        </section>
      </div>

      {selling && (
        <ConfirmModal
          title={`Sell ${selling.name} for ${selling.sell_price} coins?`}
          message="This item will be removed from your inventory."
          confirmLabel="Sell"
          busy={busy}
          onConfirm={confirmSell}
          onClose={() => setSelling(null)}
        />
      )}
      {gifting && (
        <Modal
          title={`Gift ${gifting.name}`}
          onClose={() => setGifting(null)}
          actions={
            <>
              <button className="btn" onClick={() => setGifting(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={!giftTo || busy} onClick={confirmGift}>Send gift</button>
            </>
          }
        >
          <label>
            Choose a pet
            <select value={giftTo} onChange={(e) => setGiftTo(e.target.value)}>
              <option value="">Select a pet…</option>
              {otherPets.map((p) => (
                <option key={p.id} value={p.id}>{p.name} the {p.species} ({p.username})</option>
              ))}
            </select>
          </label>
        </Modal>
      )}
    </>
  )
}
