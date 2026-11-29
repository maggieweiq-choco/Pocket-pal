import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { EDIBLE_CATEGORIES, MOODS, effectChips, itemEmoji, wornItems } from '../constants'
import GameFrame, { sendToGame } from '../components/GameFrame'
import PalLayers from '../components/PalLayers'
import StatBar from '../components/StatBar'
import Modal, { ConfirmModal } from '../components/Modal'

export default function PetHome() {
  const { pet, setPet, setPetId, loadUser, notify } = useApp()
  const navigate = useNavigate()
  const [playlist, setPlaylist] = useState(null)
  const [modal, setModal] = useState(null)
  const [personalities, setPersonalities] = useState([])
  const [fridge, setFridge] = useState([])
  const [editForm, setEditForm] = useState({ name: pet.name, personality: pet.personality })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const gameRef = useRef(null)

  // Side dock: `peeked` follows the mouse, `pinned` is set by clicking a tab
  const [peeked, setPeeked] = useState(null)
  const [pinned, setPinned] = useState(null)
  const closeTimer = useRef(null)
  const shown = pinned ?? peeked
  const cancelClose = () => clearTimeout(closeTimer.current)
  const closeSoon = () => {
    cancelClose()
    closeTimer.current = setTimeout(() => setPeeked(null), 300)
  }
  const peek = (panel) => { cancelClose(); setPeeked(panel) }
  const pin = (panel) => setPinned((current) => (current === panel ? null : panel))

  // A pinned panel closes with Escape or a click anywhere outside the dock
  useEffect(() => {
    if (!pinned) return
    const onKey = (e) => e.key === 'Escape' && setPinned(null)
    const onDown = (e) => { if (!e.target.closest?.('.dock, .modal-backdrop, .modal')) setPinned(null) }
    // Clicks inside the game frame don't reach this page; the page only sees focus move into it
    const onBlur = () => setTimeout(() => { if (document.activeElement === gameRef.current) setPinned(null) })
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('blur', onBlur)
    }
  }, [pinned])
  useEffect(() => () => clearTimeout(closeTimer.current), [])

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

  // The game asks for a website screen (the fridge for now)
  function openFromGame(page) {
    if (page === 'fridge') openFridge()
    else sendToGame(gameRef.current, { type: 'closed' })
  }

  function closeModal() {
    if (modal === 'fridge') sendToGame(gameRef.current, { type: 'closed' })
    setModal(null)
  }

  // The fridge holds the food the pet owns (bought at the café, or from farming and fishing)
  async function openFridge() {
    try {
      const items = await api.get(`/pets/${pet.id}/inventory`)
      setFridge(items.filter((item) => EDIBLE_CATEGORIES.includes(item.category)))
      setModal('fridge')
    } catch (err) {
      notify(err.message, 'error')
      sendToGame(gameRef.current, { type: 'closed' })
    }
  }

  async function eat(item) {
    setBusy(true)
    try {
      const { pet: updated, message } = await api.post(`/pets/${pet.id}/items/${item.id}/use`)
      setPet(updated)
      sendToGame(gameRef.current, { type: 'pet', pet: updated })
      notify(message)
      closeModal()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const mood = MOODS[pet.mood]

  return (
    <>
      <div className="home-layout">
        {/* The room gets most of the screen; everything else sits in the side panel */}
        <GameFrame petId={pet.id} frameRef={gameRef} onPet={setPet} onOpen={openFromGame} />

        {/* Side dock: two tabs on the right edge. Hover to peek, click to keep a panel open.
            Both panels stay mounted, so the Spotify player keeps playing while hidden. */}
        <aside className="dock" onMouseLeave={closeSoon} onMouseEnter={cancelClose}>
          <div className="dock-tabs">
            <button
              className={`dock-tab ${shown === 'pet' ? 'active' : ''}`}
              aria-expanded={shown === 'pet'}
              aria-label={`${pet.name}'s stats`}
              title={`${pet.name}'s stats`}
              onMouseEnter={() => peek('pet')}
              onClick={() => pin('pet')}
            >
              🐾<span className="dock-badge">{mood.emoji}</span>
            </button>
            <button
              className={`dock-tab ${shown === 'music' ? 'active' : ''}`}
              aria-expanded={shown === 'music'}
              aria-label="Mood music"
              title="Mood music"
              onMouseEnter={() => peek('music')}
              onClick={() => pin('music')}
            >
              🎵
            </button>
          </div>

          <section className={`dock-panel home-hud ${shown === 'pet' ? 'open' : ''}`} onMouseEnter={cancelClose}>
            <div className="hud-pet">
              <span className="hud-avatar"><PalLayers sheetUrl={pet.sheet_url} items={wornItems(pet)} /></span>
              <div>
                <h1 className="hud-name">{pet.name}</h1>
                <p className="hud-meta">
                  {pet.species} · Lv {pet.level}
                  <span className={`mood-pill mood-pill-${pet.mood}`}>{mood.emoji} {mood.label}</span>
                </p>
              </div>
            </div>
            <div className="hud-stats">
              <StatBar label="🍙 Hunger" value={pet.hunger} />
              <StatBar label="⚡ Energy" value={pet.energy} />
              <StatBar label="💖 Happy" value={pet.happiness} />
              <StatBar label="🫧 Hygiene" value={pet.hygiene ?? 0} />
              <StatBar label="⭐ XP" value={pet.xp} max={pet.xp_per_level} kind="xp" />
            </div>
            <div className="hud-actions">
              <button className="btn btn-small" disabled={modal !== null || busy} onClick={openEdit}>Edit</button>
              <button className="btn btn-small" disabled={modal !== null || busy} onClick={() => setModal('release')}>Release</button>
            </div>
          </section>

          <section className={`dock-panel card card-compact music-card ${shown === 'music' ? 'open' : ''}`} onMouseEnter={cancelClose}>
            <div className="card-header">
              <h3>🎵 Mood Music</h3>
              <span className="source">Spotify</span>
            </div>
            {playlist ? (
              <>
                <p className="small">{mood.label} → <strong>&ldquo;{playlist.playlist_name}&rdquo;</strong></p>
                <iframe
                  className="spotify"
                  title={playlist.playlist_name}
                  src={`https://open.spotify.com/embed/playlist/${playlist.spotify_playlist_id}`}
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                />
                <button className="btn btn-small music-together" disabled={listening} onClick={listenTogether}>
                  {listening ? 'Listening…' : 'Listen together +5 💖'}
                </button>
              </>
            ) : (
              <p className="muted">No playlist for this mood yet.</p>
            )}
          </section>
        </aside>
      </div>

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
        <Modal title="🧊 Fridge" onClose={closeModal}>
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
            <button className="btn" disabled={busy} onClick={closeModal}>Close</button>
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
