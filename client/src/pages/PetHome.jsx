import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { useWorld } from '../hooks'
import { EDIBLE_CATEGORIES, MOODS, WEATHER, effectChips, itemEmoji, weatherEffect } from '../constants'
import Room from '../components/Room'
import StatBar from '../components/StatBar'
import Modal, { ConfirmModal } from '../components/Modal'

export default function PetHome() {
  const { pet, setPet, setPetId, loadUser, notify } = useApp()
  const navigate = useNavigate()
  const { weather, activities } = useWorld(pet.id)
  const [playlist, setPlaylist] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [modal, setModal] = useState(null)
  const [personalities, setPersonalities] = useState([])
  const [fridge, setFridge] = useState([])
  const [editForm, setEditForm] = useState({ name: pet.name, personality: pet.personality })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [usingSpot, setUsingSpot] = useState(false)

  useEffect(() => {
    api.get(`/playlists/${pet.mood}`).then(setPlaylist).catch(() => setPlaylist(null))
  }, [pet.mood])

  useEffect(() => {
    api.get('/pets/options')
      .then((o) => setPersonalities(o.personalities))
      .catch(() => {})
  }, [])

  function openEdit() {
    setEditForm({ name: pet.name, personality: pet.personality })
    setError('')
    setModal('edit')
  }

  async function saveEdit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      setPet(await api.patch(`/pets/${pet.id}`, editForm))
      setModal(null)
      notify('Saved!')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function release() {
    setBusy(true)
    try {
      await api.delete(`/pets/${pet.id}`)
      notify(`${pet.name} was released. Goodbye, friend 👋`)
      setPetId(null)
      await loadUser()
      navigate('/')
    } catch (err) {
      notify(err.message, 'error')
      setBusy(false)
    }
  }

  async function listenTogether() {
    setListening(true)
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/music`)
      setPet(updated)
      notify(message)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setListening(false)
    }
  }

  // Clicking furniture in the room
  async function useFurniture(key) {
    if (key === 'closet') return navigate('wardrobe')
    if (key === 'door') return navigate('explore')
    if (key === 'radio') {
      setPlaying(true)
      return listenTogether()
    }
    if (key === 'fridge') return openFridge()
    setUsingSpot(true)
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/home/${key}`)
      setPet(updated)
      notify(message)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setUsingSpot(false)
    }
  }

  async function openFridge() {
    setUsingSpot(true)
    try {
      const items = await api.get(`/pets/${pet.id}/inventory`)
      setFridge(items.filter((item) => EDIBLE_CATEGORIES.includes(item.category)))
      setModal('fridge')
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setUsingSpot(false)
    }
  }

  async function eat(item) {
    setBusy(true)
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/items/${item.id}/use`)
      setPet(updated)
      notify(message)
      setModal(null)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const effects = weather
    ? activities.map((a) => ({ name: a.name, ...weatherEffect(a, weather.type) }))
        .filter((e) => e.text !== 'Any weather' && e.text !== 'Normal today')
    : []
  const mood = MOODS[pet.mood]

  return (
    <>
      <section className="home-hud">
        <div className="hud-pet">
          <img className="hud-avatar" src={pet.sprite_url} alt="" />
          <div>
            <h1 className="hud-name">{pet.name}</h1>
            <p className="hud-meta">
              {pet.species} · Lv {pet.level} · 🪙 {pet.coins}
              <span className={`mood-pill mood-pill-${pet.mood}`}>{mood.emoji} {mood.label}</span>
            </p>
          </div>
          <div className="hud-actions">
            <button className="btn btn-small" disabled={modal !== null || busy} onClick={openEdit}>Edit</button>
            <button className="btn btn-small" disabled={modal !== null || busy} onClick={() => setModal('release')}>Release</button>
          </div>
        </div>
        <div className="hud-stats">
          <StatBar label="🍙 Hunger" value={pet.hunger} />
          <StatBar label="⚡ Energy" value={pet.energy} />
          <StatBar label="💖 Happiness" value={pet.happiness} />
          <StatBar label="🫧 Hygiene" value={pet.hygiene ?? 0} />
        </div>
        <StatBar label="⭐ XP" value={pet.xp} max={pet.xp_per_level} kind="xp" />
      </section>

      <Room pet={pet} weather={weather} onUse={useFurniture} busy={usingSpot || listening || busy} />

      <div className="home-row">
        <section className="card card-compact">
          <div className="card-header">
            <h3>{WEATHER[weather?.type]?.emoji ?? '⛅'} Weather{pet.owner.city && ` · ${pet.owner.city}`}</h3>
            <span className="source">Open-Meteo</span>
          </div>
          {weather ? (
            <>
              <p className="weather-line">
                <strong>{WEATHER[weather.type]?.label}</strong>
                {weather.temperature != null && ` · ${weather.temperature}°C`}
              </p>
              {weather.fallback && <p className="small muted">No city set, so it&rsquo;s always sunny here.</p>}
              {effects.map((e) => <p key={e.name} className="small">{e.name}: {e.text}</p>)}
              {!effects.length && <p className="small muted">A normal day. Every activity is open.</p>}
            </>
          ) : (
            <p className="muted">Checking the sky…</p>
          )}
        </section>

        <section className="card card-compact">
          <div className="card-header">
            <h3>🎵 Mood Music</h3>
            <span className="source">Spotify</span>
          </div>
          {playlist ? (
            <>
              <p className="small">{mood.label} → <strong>&ldquo;{playlist.playlist_name}&rdquo;</strong></p>
              <div className="button-row">
                <button className="btn btn-small btn-primary" onClick={() => setPlaying(!playing)}>
                  {playing ? 'Hide player' : 'Play'}
                </button>
                <button className="btn btn-small" disabled={listening} onClick={listenTogether}>
                  {listening ? 'Listening…' : 'Listen together +5 💖'}
                </button>
              </div>
            </>
          ) : (
            <p className="muted">No playlist for this mood yet.</p>
          )}
        </section>
      </div>

      {playing && playlist && (
        <iframe
          className="spotify"
          title={playlist.playlist_name}
          src={`https://open.spotify.com/embed/playlist/${playlist.spotify_playlist_id}`}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      )}

      {modal === 'edit' && (
        <Modal title={`Edit ${pet.name}`} onClose={() => setModal(null)}>
          <form onSubmit={saveEdit} className="stack">
            <fieldset className="form-lock" disabled={busy}>
            <label>
              Name
              <input value={editForm.name} maxLength={20} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </label>
            <label>
              Personality
              <select value={editForm.personality} onChange={(e) => setEditForm({ ...editForm, personality: e.target.value })}>
                {personalities.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            </fieldset>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" disabled={busy} onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </Modal>
      )}
      {modal === 'fridge' && (
        <Modal title="🧊 Fridge" onClose={() => setModal(null)}>
          {fridge.length ? (
            <ul className="fridge-list">
              {fridge.map((item) => (
                <li key={item.id}>
                  <span className="fridge-emoji">{itemEmoji(item)}</span>
                  <span className="fridge-name">
                    <strong>{item.name}</strong> x{item.quantity}
                    <span className="small muted">{effectChips(item).join(' · ')}</span>
                  </span>
                  <button className="btn btn-small btn-primary" disabled={busy} onClick={() => eat(item)}>Eat</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">The fridge is empty. Buy snacks at the café, or go farming and fishing.</p>
          )}
          <div className="modal-actions">
            <Link className="btn" to="cafe">Go to Café</Link>
            <button className="btn" disabled={busy} onClick={() => setModal(null)}>Close</button>
          </div>
        </Modal>
      )}
      {modal === 'release' && (
        <ConfirmModal
          title={`Release ${pet.name}?`}
          message={`${pet.name} and its items will be gone for good.`}
          confirmLabel="Release"
          busy={busy}
          onConfirm={release}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
