import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'

const MAX_CUSTOM_ITEMS = 5 // same as server/controllers/items.js
import { effectChips, itemEmoji } from '../constants'
import Modal, { ConfirmModal } from '../components/Modal'
import Spinner from '../components/Spinner'

const emptyItem = { name: '', category: 'food', price: 20, hunger_effect: 0, energy_effect: 0, happiness_effect: 0, image_url: null }
const MAX_PHOTO_MB = 5

function validate(form) {
  if (!form.name.trim()) return 'Give your item a name'
  if (form.price < 5 || form.price > 200) return 'Price must be between 5 and 200 coins'
  const effects = [form.hunger_effect, form.energy_effect, form.happiness_effect]
  if (effects.some((v) => v < 0 || v > 50)) return 'Each effect must be between 0 and 50'
  if (effects.every((v) => v === 0)) return 'An item needs at least one effect above 0'
  return ''
}

export default function Cafe() {
  const { user, pet, setPet, notify } = useApp()
  const [menu, setMenu] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [editing, setEditing] = useState(null) // null, 'new', or an item
  const [deleting, setDeleting] = useState(null)
  const [form, setForm] = useState(emptyItem)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const loadMenu = useCallback(() => api.get('/items?sold_at=cafe&sort=price_asc').then(setMenu), [])
  useEffect(() => {
    loadMenu().catch((err) => { setMenu([]); notify(err.message, 'error') })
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
      hunger_effect: item.hunger_effect, energy_effect: item.energy_effect, happiness_effect: item.happiness_effect,
      image_url: item.image_url
    })
    setError('')
    setEditing(item)
  }

  async function save(event) {
    event.preventDefault()
    const problem = validate(form)
    if (problem) return setError(problem)
    setSaving(true)
    try {
      const body = { ...form, pet_id: pet.id }
      if (editing === 'new') await api.post('/items', body)
      else await api.patch(`/items/${editing.id}`, body)
      notify(editing === 'new' ? `${form.name} is on the menu!` : 'Menu item updated')
      setEditing(null)
      loadMenu()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    setSaving(true)
    try {
      await api.delete(`/items/${deleting.id}?pet_id=${pet.id}`)
      notify(`${deleting.name} was removed from the menu`)
      setDeleting(null)
      loadMenu()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function uploadPhoto(event) {
    const file = event.target.files[0]
    event.target.value = '' // lets the same file be picked again
    if (!file) return
    if (!file.type.startsWith('image/')) return setError('Please choose an image file')
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return setError(`Photos must be ${MAX_PHOTO_MB} MB or smaller`)
    setError('')
    setUploading(true)
    try {
      const { url } = await api.upload(file)
      setForm((current) => ({ ...current, image_url: url }))
      notify('Photo uploaded!')
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  const numberField = (field) => (e) => setForm({ ...form, [field]: Number(e.target.value) })

  // Each player can add up to 5 items (the server checks this too)
  const myItemCount = (menu ?? []).filter((item) => item.created_by === pet.owner.id).length

  return (
    <>
      <div className="title-row">
        <h1 className="page-title">Café</h1>
        {user?.is_guest ? (
          <span className="small muted">💾 Save progress to create your own menu items</span>
        ) : (
          <button
            className="btn btn-primary"
            disabled={editing !== null || myItemCount >= MAX_CUSTOM_ITEMS}
            title={myItemCount >= MAX_CUSTOM_ITEMS ? `You can have up to ${MAX_CUSTOM_ITEMS} menu items. Delete one to add another.` : undefined}
            onClick={() => openEditor('new')}
          >
            + Create a menu item ({myItemCount}/{MAX_CUSTOM_ITEMS})
          </button>
        )}
      </div>
      <p className="muted">Food you buy goes into the fridge. Click the fridge in {pet.name}&rsquo;s house to eat it. Energy {pet.energy} · Hunger {pet.hunger} · Happiness {pet.happiness}</p>

      {menu === null && <Spinner label="Loading the menu…" />}
      <div className="card-grid">
        {(menu ?? []).map((item) => {
          const short = item.price - pet.coins
          const mine = item.created_by === pet.owner.id
          return (
            <article key={item.id} className={`card item-card ${short > 0 ? 'is-disabled' : ''}`}>
              {item.image_url
                ? <img className="item-photo" src={item.image_url} alt={item.name} loading="lazy" />
                : <div className="item-icon">{itemEmoji(item)}</div>}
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
                  <button className="btn btn-small" disabled={busyId !== null || saving || editing !== null} onClick={() => openEditor(item)}>Edit</button>
                  <button className="btn btn-small" disabled={busyId !== null || saving || deleting !== null} onClick={() => setDeleting(item)}>Delete</button>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {editing && (
        <Modal title={editing === 'new' ? 'Create a café item' : `Edit ${editing.name}`} onClose={() => setEditing(null)}>
          <form className="stack" onSubmit={save}>
            <fieldset className="form-lock" disabled={saving}>
            <div className="form-row">
              <label>
                Name
                <input name="item-name" value={form.name} maxLength={30} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Matcha Cake" />
              </label>
              <label>
                Type
                <select name="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="food">Food</option>
                  <option value="drink">Drink</option>
                </select>
              </label>
            </div>
            <label>
              Price (5–200 coins)
              <input name="price" type="number" min={5} max={200} value={form.price} onChange={numberField('price')} />
            </label>
            <div className="form-row three">
              <label>Hunger +<input name="hunger" type="number" min={0} max={50} value={form.hunger_effect} onChange={numberField('hunger_effect')} /></label>
              <label>Energy +<input name="energy" type="number" min={0} max={50} value={form.energy_effect} onChange={numberField('energy_effect')} /></label>
              <label>Happiness +<input name="happiness" type="number" min={0} max={50} value={form.happiness_effect} onChange={numberField('happiness_effect')} /></label>
            </div>
            <div className="photo-field">
              <span>Photo (optional)</span>
              <div className="photo-row">
                {form.image_url
                  ? <img className="photo-preview" src={form.image_url} alt="Item preview" />
                  : <div className="photo-preview empty">{uploading ? '' : 'No photo'}</div>}
                {uploading ? (
                  <Spinner inline label="Uploading…" />
                ) : (
                  <div className="button-row">
                    <label className="btn btn-small file-btn">
                      {form.image_url ? 'Change photo' : 'Upload photo'}
                      <input name="photo" type="file" accept="image/png,image/jpeg,image/gif,image/webp" onChange={uploadPhoto} hidden />
                    </label>
                    {form.image_url && (
                      <button type="button" className="btn btn-small" onClick={() => setForm({ ...form, image_url: null })}>Remove</button>
                    )}
                  </div>
                )}
              </div>
            </div>
            </fieldset>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" disabled={saving || uploading} onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
      {deleting && (
        <ConfirmModal
          title={`Delete ${deleting.name}?`}
          message="It will be removed from the menu and from every pet's inventory."
          confirmLabel="Delete"
          busy={saving}
          onConfirm={remove}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}
