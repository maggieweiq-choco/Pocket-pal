import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'

const emptyForm = { username: '', city: '', name: '', species: 'Pikachu', personality: 'Cheerful' }

export default function Welcome() {
  const { pet, setPetId, setPet, notify } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [options, setOptions] = useState({ species: [], personalities: [] })
  const [samples, setSamples] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/pets/options').then(setOptions).catch(() => {})
    api.get('/pets?sort=newest').then(setSamples).catch(() => {})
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
      notify(`Welcome home, ${created.name}! You got a starter kit 🎁`)
      navigate(`/pets/${created.id}`)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function playAs(sample) {
    setPetId(sample.id)
    navigate(`/pets/${sample.id}`)
  }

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
            {pet ? (
              <Link className="btn btn-primary" to={`/pets/${pet.id}`}>Visit {pet.name}</Link>
            ) : (
              <a className="btn btn-primary" href="#adopt">Adopt a pet</a>
            )}
            <Link className="btn" to="/pets">Browse the gallery</Link>
          </div>
        </div>
        <div className="hero-sprites" aria-hidden="true">
          {options.species.slice(0, 4).map((s) => <img key={s.name} src={s.sprite_url} alt="" />)}
        </div>
      </section>

      <div className="grid-2">
        <form id="adopt" className="card" onSubmit={adopt}>
          <h2>Adopt a pet</h2>
          <p className="muted">Every new pet gets 100 coins, a Basic Tee, and a few snacks.</p>

          <fieldset className="species-picker">
            <legend>Species</legend>
            {options.species.map((s) => (
              <label key={s.name} className={form.species === s.name ? 'selected' : ''}>
                <input type="radio" name="species" value={s.name} checked={form.species === s.name} onChange={update('species')} />
                <img src={s.sprite_url} alt="" />
                <span>{s.name}</span>
              </label>
            ))}
          </fieldset>

          <div className="form-row">
            <label>
              Pet name
              <input value={form.name} onChange={update('name')} maxLength={20} placeholder="Mochi" required />
            </label>
            <label>
              Personality
              <select value={form.personality} onChange={update('personality')}>
                {options.personalities.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          </div>
          <div className="form-row">
            <label>
              Your name
              <input value={form.username} onChange={update('username')} maxLength={20} placeholder="maggie" required />
            </label>
            <label>
              Your city (for real weather)
              <input value={form.city} onChange={update('city')} placeholder="New York" />
            </label>
          </div>

          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Adopting…' : 'Adopt'}</button>
        </form>

        <section className="card">
          <h2>Or play as a sample pet</h2>
          <p className="muted">No account needed. Pick any pet to look after.</p>
          <ul className="sample-list">
            {samples.map((s) => (
              <li key={s.id}>
                <img src={s.sprite_url} alt="" />
                <div>
                  <strong>{s.name}</strong>
                  <span className="muted">{s.species} · Lv {s.level} · {s.username}</span>
                </div>
                <button className="btn btn-small" onClick={() => playAs(s)}>Play</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
