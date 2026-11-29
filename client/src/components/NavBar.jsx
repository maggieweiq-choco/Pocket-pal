import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import Modal, { ConfirmModal } from './Modal'
import Login from '../pages/Login'
import { WEATHER } from '../constants'

export default function NavBar() {
  const { user, loadUser, logout, petId, setPetId, pet, notify, weather, locating, shareLocation } = useApp()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [saving, setSaving] = useState(false) // the "Save progress" window for demo guests

  const links = petId
    ? [
        [`/pets/${petId}`, 'My Pet', true],
        [`/pets/${petId}/explore`, 'Go Out'],
        [`/pets/${petId}/cafe`, 'Café'],
        [`/pets/${petId}/shop`, 'Shop'],
        [`/pets/${petId}/wardrobe`, 'Wardrobe']
      ]
    : user ? [['/adopt', 'Adopt']] : []

  async function resetData() {
    setBusy(true)
    try {
      await api.post('/reset')
      setPetId(null)
      setConfirming(false)
      await loadUser() // sample data replaces every account, so this logs you out
      notify('Database reset! Pick a pet to play with.')
      navigate('/')
    } catch (error) {
      notify(error.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <header className="navbar">
      <NavLink to="/" className="logo">PocketPal</NavLink>
      <nav className="nav-links">
        {links.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end}>{label}</NavLink>
        ))}
        <NavLink to="/pets" end>Gallery</NavLink>
      </nav>
      <div className="nav-right">
        {user?.pet_id && user.pet_id === petId && (
          locating && !weather ? (
            <span className="weather-chip muted">📍 Finding you…</span>
          ) : weather?.fallback ? (
            // No location yet (the browser said no, or none was shared): offer to try again
            <button className="weather-chip weather-chip-ask" onClick={() => shareLocation()}>📍 Show my weather</button>
          ) : weather ? (
            <NavLink
              className="weather-chip"
              to={`/pets/${petId}/explore`}
              title="Real weather where you are. It changes what your pet can do when it goes out."
            >
              {WEATHER[weather.type]?.emoji} {weather.temperature != null && `${weather.temperature}°C`}
              <span className="weather-city">{weather.city || 'Your location'}</span>
            </NavLink>
          ) : null
        )}
        {pet && <span className="coin-pill" title={`${pet.coins} coins`}>🪙 {pet.coins}</span>}
        {/* Wipes everyone's data, so it only shows in local development (the server blocks it in production too) */}
        {user && import.meta.env.DEV && <button className="btn btn-small" disabled={confirming || busy || loggingOut} onClick={() => setConfirming(true)}>Reset Data</button>}
        {user ? (
          <span className="nav-user">
            {user.avatar_url && <img className="nav-avatar" src={user.avatar_url} alt="" />}
            <span className="nav-username">{user.username}</span>
            {user.is_guest && (
              <button className="btn btn-small btn-primary" onClick={() => setSaving(true)} title="Demo accounts are removed after a day">
                💾<span className="hide-small"> Save progress</span>
              </button>
            )}
            <button className="btn btn-small" disabled={loggingOut || busy} onClick={() => { setLoggingOut(true); logout() }}>
              {loggingOut ? 'Logging out…' : 'Logout'}
            </button>
          </span>
        ) : user === null ? (
          <NavLink className="btn btn-small btn-primary" to="/">Log in</NavLink>
        ) : null}
      </div>
      {saving && user?.is_guest && (
        <Modal title="Keep your pet" onClose={() => setSaving(false)}>
          <Login
            compact
            initialMode="register"
            message={`You're playing a demo. Create an account to keep ${pet?.name ?? 'your pet'} and everything it has. Demo accounts are removed after a day.`}
          />
        </Modal>
      )}
      {confirming && (
        <ConfirmModal
          title="Reset all data?"
          message="Every pet and item goes back to the sample data. This can't be undone."
          confirmLabel="Reset"
          busy={busy}
          onConfirm={resetData}
          onClose={() => setConfirming(false)}
        />
      )}
    </header>
  )
}
