import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import { effectChips, itemEmoji } from '../constants'
import Modal, { ConfirmModal } from '../components/Modal'

const emptyItem = { name: '', category: 'food', price: 20, hunger_effect: 0, energy_effect: 0, happiness_effect: 0 }

function validate(form) {
  if (!form.name.trim()) return 'Give your item a name'
  if (form.price < 5 || form.price > 200) return 'Price must be between 5 and 200 coins'
  const effects = [form.hunger_effect, form.energy_effect, form.happiness_effect]
  if (effects.some((v) => v < 0 || v > 50)) return 'Each effect must be between 0 and 50'
  if (effects.every((v) => v === 0)) return 'An item needs at least one effect above 0'
  return ''
}

export default function Cafe() {
  const { pet, setPet, notify } = useApp()
  const [menu, setMenu] = useState([])
  const [busyId, setBusyId] = useState(null)
  const [editing, setEditing] = useState(null) // null, 'new', or an item
  const [deleting, setDeleting] = useState(null)
  const [form, setForm] = useState(emptyItem)
  const [error, setError] = useState('')

  const loadMenu = useCallback(() => api.get('/items?sold_at=cafe&sort=price_asc').then(setMenu), [])
  useEffect(() => {
    loadMenu().catch((err) => notify(err.message, 'error'))
  }, [loadMenu, notify])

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

  function openEditor(item) {
    setForm(item === 'new' ? emptyItem : {
      name: item.name, category: item.category, price: item.price,
      hunger_effect: item.hunger_effect, energy_effect: item.energy_effect, happiness_effect: item.happiness_effect
    })
    setError('')
    setEditing(item)
  }

  async function save(event) {
    event.preventDefault()
    const problem = validate(form)
    if (problem) return setError(problem)
    try {
      const body = { ...form, pet_id: pet.id }
      if (editing === 'new') await api.post('/items', body)
      else await api.patch(`/items/${editing.id}`, body)
      notify(editing === 'new' ? `${form.name} is on the menu!` : 'Menu item updated')
      setEditing(null)
      loadMenu()
    } catch (err) {
      setError(err.message)
    }
  }

  async function remove() {
    try {
      await api.delete(`/items/${deleting.id}?pet_id=${pet.id}`)
      notify(`${deleting.name} was removed from the menu`)
      setDeleting(null)
      loadMenu()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const numberField = (field) => (e) => setForm({ ...form, [field]: Number(e.target.value) })

  return (
    <>
      <div className="title-row">
        <h1 className="page-title">Café</h1>
        <button className="btn btn-primary" onClick={() => openEditor('new')}>+ Create a menu item</button>
      </div>
      <p className="muted">Treats are enjoyed right away. Energy {pet.energy} · Hunger {pet.hunger} · Happiness {pet.happiness}</p>

      <div className="card-grid">
        {menu.map((item) => {
          const short = item.price - pet.coins
          const mine = item.created_by === pet.owner.id
          return (
            <article key={item.id} className={`card item-card ${short > 0 ? 'is-disabled' : ''}`}>
              <div className="item-icon">{itemEmoji(item)}</div>
              <h3>{item.name}</h3>
              <div className="item-meta">
                <span>{item.category}</span>
                <strong>{item.price} coins</strong>
              </div>
              <div className="chips">{effectChips(item).map((c) => <span key={c} className="chip">{c}</span>)}</div>
              {item.creator_name && <p className="small muted">Recipe by {item.creator_name}</p>}
              <button className="btn btn-primary" disabled={short > 0 || busyId !== null} onClick={() => buy(item)}>
                {short > 0 ? `Need ${short} more` : busyId === item.id ? 'Ordering…' : 'Buy'}
              </button>
              {mine && (
                <div className="button-row">
                  <button className="btn btn-small" onClick={() => openEditor(item)}>Edit</button>
                  <button className="btn btn-small" onClick={() => setDeleting(item)}>Delete</button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Create a café item' : `Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save}>
            <div className="form-row">
              <label>
                Name
                <input value={form.name} maxLength={30} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Matcha Cake" />
              </label>
              <label>
                Type
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="food">Food</option>
                  <option value="drink">Drink</option>
                </select>
              </label>
            </div>
            <label>
              Price (5–200 coins)
              <input type="number" min={5} max={200} value={form.price} onChange={numberField('price')} />
            </label>
            <div className="form-row three">
              <label>Hunger +<input type="number" min={0} max={50} value={form.hunger_effect} onChange={numberField('hunger_effect')} /></label>
              <label>Energy +<input type="number" min={0} max={50} value={form.energy_effect} onChange={numberField('energy_effect')} /></label>
              <label>Happiness +<input type="number" min={0} max={50} value={form.happiness_effect} onChange={numberField('happiness_effect')} /></label>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <ConfirmModal
          title={`Delete ${deleting.name}?`}
          message="It will be removed from the menu and from every pet's inventory."
          confirmLabel="Delete"
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
