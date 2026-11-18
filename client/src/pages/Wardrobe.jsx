import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import Spinner from '../components/Spinner'
import { OUTFIT_CATEGORIES, OUTFIT_LABELS, effectChips, itemEmoji } from '../constants'
import { ConfirmModal } from '../components/Modal'
import PetSprite from '../components/PetSprite'
import PalLayers from '../components/PalLayers'

const TABS = [
  ['outfits', 'Outfits', (i) => OUTFIT_CATEGORIES.includes(i.category)],
  ['food', 'Fridge', (i) => i.category === 'food' || i.category === 'drink'],
  ['harvest', 'Crops & Fish', (i) => i.category === 'crop' || i.category === 'fish']
]

export default function Wardrobe() {
  const { pet, setPet, notify } = useApp()
  const [inventory, setInventory] = useState(null)
  const [tab, setTab] = useState('outfits')
  const [selling, setSelling] = useState(null)
  const [busy, setBusy] = useState(false)

  const loadInventory = useCallback(
    () => api.get(`/pets/${pet.id}/inventory`).then(setInventory).catch((err) => { setInventory((current) => current ?? []); notify(err.message, 'error') }),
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

  const [, , matchesTab] = TABS.find(([key]) => key === tab)
  const rows = (inventory ?? []).filter(matchesTab)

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
              <button key={key} className={`chip-btn ${tab === key ? 'active' : ''}`} disabled={tab === key} onClick={() => setTab(key)}>
                {label} ({(inventory ?? []).filter(match).length})
              </button>
            ))}
          </div>

          {inventory === null ? (
            <Spinner inline label="Loading your items…" />
          ) : rows.length ? (
            <table className="inventory">
              <thead>
                <tr><th /><th>Item</th><th>Qty</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td className="inv-icon">
                      {tab === 'outfits'
                        ? <PalLayers sheetUrl={pet.sheet_url} items={[item]} />
                        : itemEmoji(item)}
                    </td>
                    <td>
                      <strong>{item.name}</strong>
                      {tab === 'outfits' && <span className="small muted"> · {OUTFIT_LABELS[item.category]}</span>}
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
    </>
  )
}
