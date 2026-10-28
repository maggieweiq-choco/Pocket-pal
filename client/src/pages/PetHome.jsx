import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { useWorld } from '../hooks'
import { MOODS, WEATHER, weatherEffect } from '../constants'
import PetSprite from '../components/PetSprite'
import StatBar from '../components/StatBar'
import JournalList from '../components/JournalList'
import Modal, { ConfirmModal } from '../components/Modal'

export default function PetHome() {
  const { pet, setPet, setPetId, notify } = useApp()
  const navigate = useNavigate()
  const { weather, activities } = useWorld(pet.id)
  const [journal, setJournal] = useState([])
  const [playlist, setPlaylist] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [modal, setModal] = useState(null)
  const [personalities, setPersonalities] = useState([])
  const [editForm, setEditForm] = useState({ name: pet.name, personality: pet.personality })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const loadJournal = useCallback(
    () => api.get(`/pets/${pet.id}/journal?today=true&limit=5`).then(setJournal).catch(() => {}),
    [pet.id]
  )

  useEffect(() => {
    loadJournal()
  }, [loadJournal, pet.coins, pet.happiness])

  useEffect(() => {
    api.get(`/playlists/${pet.mood}`).then(setPlaylist).catch(() => setPlaylist(null))
  }, [pet.mood])

  useEffect(() => {
    api.get('/pets/options').then((o) => setPersonalities(o.personalities)).catch(() => {})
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
      navigate('/')
    } catch (err) {
      notify(err.message, 'error')
      setBusy(false)
    }
  }

  async function listenTogether() {
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/music`)
      setPet(updated)
      notify(message)
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const effects = weather
    ? activities.map((a) => ({ name: a.name, ...weatherEffect(a, weather.type) }))
        .filter((e) => e.text !== 'Any weather' && e.text !== 'Normal today')
    : []
  const mood = MOODS[pet.mood]

  return (
    <>
      <h1 className="page-title">{pet.name}&rsquo;s Home</h1>
      <div className="home-grid">
        <section className="card pet-card">
          <div className="pet-card-top">
            <PetSprite pet={pet} />
            <div>
              <h2 className="pet-name">{pet.name}</h2>
              <p className="muted">{pet.species} · Level {pet.level} · {pet.personality}</p>
              <span className={`mood-pill mood-pill-${pet.mood}`}>{mood.emoji} Mood: {mood.label}</span>
              <div className="button-row">
                <button className="btn" onClick={openEdit}>Edit Pet</button>
                <button className="btn" onClick={() => setModal('release')}>Release</button>
              </div>
            </div>
          </div>
          <StatBar label="Hunger" value={pet.hunger} />
          <StatBar label="Energy" value={pet.energy} />
          <StatBar label="Happiness" value={pet.happiness} />
          <StatBar label="XP" value={pet.xp} max={pet.xp_per_level} kind="xp" />
        </section>

        <div className="stack">
          <section className="card">
            <div className="card-header">
              <h3>Today&rsquo;s Weather{pet.owner.city && ` · ${pet.owner.city}`}</h3>
              <span className="source">via Open-Meteo</span>
            </div>
            {weather ? (
              <div className="weather">
                <span className="weather-icon">{WEATHER[weather.type]?.emoji}</span>
                <div>
                  <strong className="weather-title">
                    {WEATHER[weather.type]?.label}
                    {weather.temperature != null && ` · ${weather.temperature}°C`}
                  </strong>
                  {weather.fallback && <p className="muted">No city set, so it&rsquo;s always sunny here.</p>}
                  {effects.map((e) => <p key={e.name} className="small">{e.name}: {e.text}</p>)}
                  {!effects.length && <p className="small">A normal day. Every activity is open.</p>}
                </div>
              </div>
            ) : (
              <p className="muted">Checking the sky…</p>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h3>Mood Music</h3>
              <span className="source">via Spotify</span>
            </div>
            {playlist ? (
              <>
                <p>
                  <strong>{mood.label} → &ldquo;{playlist.playlist_name}&rdquo;</strong>
                </p>
                <div className="button-row">
                  <button className="btn btn-primary" onClick={() => setPlaying(!playing)}>
                    {playing ? 'Hide player' : 'Play'}
                  </button>
                  <button className="btn" onClick={listenTogether}>Listen Together (+5 happiness)</button>
                </div>
                {playing && (
                  <iframe
                    className="spotify"
                    title={playlist.playlist_name}
                    src={`https://open.spotify.com/embed/playlist/${playlist.spotify_playlist_id}`}
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                  />
                )}
              </>
            ) : (
              <p className="muted">No playlist for this mood yet.</p>
            )}
          </section>

          <section className="card">
            <h3>Where should {pet.name} go?</h3>
            <div className="go-grid">
              <Link className="btn btn-primary" to="explore">Go Out (farm, fish, work)</Link>
              <Link className="btn" to="cafe">Café</Link>
              <Link className="btn" to="shop">Shop</Link>
              <Link className="btn" to="wardrobe">Wardrobe</Link>
            </div>
          </section>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h3>Today&rsquo;s Journal</h3>
          <Link to="journal">View all &gt;</Link>
        </div>
        <JournalList entries={journal} />
      </section>

      {modal === 'edit' && (
        <Modal title={`Edit ${pet.name}`} onClose={() => setModal(null)}>
          <form onSubmit={saveEdit} className="stack">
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
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy}>Save</button>
            </div>
          </form>
        </Modal>
      )}
      {modal === 'release' && (
        <ConfirmModal
          title={`Release ${pet.name}?`}
          message={`${pet.name}, its items, and its journal will be gone for good.`}
          confirmLabel="Release"
          busy={busy}
          onConfirm={release}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
