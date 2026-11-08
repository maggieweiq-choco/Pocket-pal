import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { useWorld } from '../hooks'
import { MOODS, WEATHER, weatherEffect } from '../constants'
import Room from '../components/Room'
import RoomGame from '../components/RoomGame'
import RoomEditor from '../components/RoomEditor'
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
  const [room, setRoom] = useState(null)
  const [roomOptions, setRoomOptions] = useState(null)
  const [roomDraft, setRoomDraft] = useState(null)
  const [roomError, setRoomError] = useState('')
  const [savingRoom, setSavingRoom] = useState(false)
  const [gameRoom, setGameRoom] = useState(false)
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
    api.get('/pets/options')
      .then((o) => {
        setPersonalities(o.personalities)
        setRoomOptions(o.room)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    api.get(`/pets/${pet.id}/room`).then(setRoom).catch(() => {})
  }, [pet.id])

  function startDecorating() {
    setRoomDraft(room)
    setRoomError('')
  }

  async function saveRoom() {
    setSavingRoom(true)
    try {
      setRoom(await api.patch(`/pets/${pet.id}/room`, roomDraft))
      setRoomDraft(null)
      notify('Room saved! 🏠')
    } catch (err) {
      setRoomError(err.message)
    } finally {
      setSavingRoom(false)
    }
  }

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

  // Called when the pet presses E next to furniture in the game room.
  // TODO (game room): call a backend endpoint here that changes the pet's stats,
  // then setPet(updated) so the stat bars update.
  function handleFurniture(key) {
    const lines = {
      fridge: `${pet.name} peeks into the fridge 🧊`,
      stove: `${pet.name} cooks something tasty 🍳`,
      sink: `${pet.name} washes up 🫧`,
      sofa: `${pet.name} watches TV on the sofa 📺`,
      bed: `${pet.name} takes a little nap 💤`
    }
    notify(lines[key] ?? `${pet.name} uses the ${key}`)
  }

  const effects = weather
    ? activities.map((a) => ({ name: a.name, ...weatherEffect(a, weather.type) }))
        .filter((e) => e.text !== 'Any weather' && e.text !== 'Normal today')
    : []
  const mood = MOODS[pet.mood]

  return (
    <>
      <div className="title-row">
        <h1 className="page-title">{pet.name}&rsquo;s Room</h1>
        <div className="button-row">
          {room && (
            <button className="btn" onClick={() => setGameRoom(!gameRoom)}>
              {gameRoom ? '🏠 Classic room' : '🎮 Game room (beta)'}
            </button>
          )}
          {room && roomOptions && !roomDraft && (
            <button className="btn" onClick={startDecorating}>🎨 Decorate</button>
          )}
        </div>
      </div>

      {room && (gameRoom
        ? <RoomGame pet={pet} room={roomDraft ?? room} onInteract={handleFurniture} />
        : <Room pet={pet} room={roomDraft ?? room} weather={weather} />)}
      {roomDraft && (
        <RoomEditor
          draft={roomDraft}
          options={roomOptions}
          onChange={setRoomDraft}
          onSave={saveRoom}
          onCancel={() => setRoomDraft(null)}
          saving={savingRoom}
          error={roomError}
        />
      )}

      <div className="home-grid">
        <section className="card pet-card">
          <div className="pet-card-top">
            <img className="pet-card-avatar" src={pet.sprite_url} alt="" />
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
