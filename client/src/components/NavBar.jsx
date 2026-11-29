import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { ConfirmModal } from './Modal'

export default function NavBar() {
  const { user, loadUser, logout, petId, setPetId, pet, notify } = useApp()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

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
        {pet && <span className="coin-pill">🪙 {pet.coins} coins</span>}
        {/* Wipes everyone's data, so it only shows in local development (the server blocks it in production too) */}
        {user && import.meta.env.DEV && <button className="btn btn-small" disabled={confirming || busy || loggingOut} onClick={() => setConfirming(true)}>Reset Data</button>}
        {user ? (
          <span className="nav-user">
            {user.avatar_url && <img className="nav-avatar" src={user.avatar_url} alt="" />}
            <span className="nav-username">{user.username}</span>
            <button className="btn btn-small" disabled={loggingOut || busy} onClick={() => { setLoggingOut(true); logout() }}>
              {loggingOut ? 'Logging out…' : 'Logout'}
            </button>
          </span>
        ) : user === null ? (
          <NavLink className="btn btn-small btn-primary" to="/">Log in</NavLink>
        ) : null}
      </div>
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
