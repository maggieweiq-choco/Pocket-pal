import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import Spinner from '../components/Spinner'
import Login from './Login'
import PalLayers from '../components/PalLayers'

const emptyForm = { city: '', name: '', species: 'Axolotl', personality: 'Cheerful' }

export default function Welcome() {
  const { user, loadUser, pet, setPetId, setPet, notify } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [options, setOptions] = useState({ species: [], personalities: [] })
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/pets/options').then(setOptions).catch(() => {})
  }, [])

  useEffect(() => {
    if (location.pathname === '/adopt') document.getElementById('adopt')?.scrollIntoView()
  }, [location.pathname])

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  async function adopt(event) {
    event.preventDefault()
    setError('')
    if (form.name.trim().length < 1 || form.name.trim().length > 20) {
      setError('Pet name must be 1–20 characters')
      return
    }
    setBusy(true)
    try {
      const created = await api.post('/pets', form)
      setPet(created)
      setPetId(created.id)
      await loadUser()
      notify(`Welcome home, ${created.name}! You got a starter kit 🎁`)
      navigate(`/pets/${created.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Logged-out landing page
  if (user === undefined) return <Spinner />
  if (!user) return <Login />

  return (
    <>
      <section className="hero">
        <div>
          <h1>A tiny friend that lives in your browser.</h1>
          <p>
            Adopt a pet, send it out to farm, fish, or work, and spend what it earns at the café and shop.
            The world follows your real local weather, so every day feels a little different.
          </p>
          <div className="hero-actions">
            {user.pet_id ? (
              <Link className="btn btn-primary" to={`/pets/${user.pet_id}`}>Visit {pet?.name ?? 'your pet'}</Link>
            ) : (
              <a className="btn btn-primary" href="#adopt">Adopt a pet</a>
            )}
            <Link className="btn" to="/pets">Browse the gallery</Link>
          </div>
        </div>
        <div className="hero-sprites" aria-hidden="true">
          {options.species.slice(0, 4).map((s) => <PalLayers key={s.name} sheetUrl={s.sheet_url} />)}
        </div>
      </section>

      {!user.pet_id && (
        <form id="adopt" className="card" onSubmit={adopt}>
          <h2>Adopt a pet</h2>
          <p className="muted">Every new pet gets 100 coins, a Yellow Tee, and a few snacks in the fridge.</p>

          <fieldset className="form-lock" disabled={busy}>
          <fieldset className="species-picker">
            <legend>Character</legend>
            {options.species.map((s) => (
              <label key={s.name} className={form.species === s.name ? 'selected' : ''}>
                <input type="radio" name="species" value={s.name} checked={form.species === s.name} onChange={update('species')} />
                <span title={s.description}><PalLayers sheetUrl={s.sheet_url} /></span>
                <span>{s.name}</span>
              </label>
            ))}
          </fieldset>

          <div className="form-row">
            <label>
              Pet name
              <input name="pet-name" value={form.name} onChange={update('name')} maxLength={20} placeholder="Mochi" required />
            </label>
            <label>
              Personality
              <select name="personality" value={form.personality} onChange={update('personality')}>
                {options.personalities.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          </div>
          <label>
            Your city (for real weather)
            <input name="city" value={form.city} onChange={update('city')} placeholder="New York" />
          </label>

          </fieldset>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Adopting…' : 'Adopt'}</button>
        </form>
      )}
    </>
  )
}
