import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useApp } from '../AppContext'
import { ConfirmModal } from './Modal'

export default function NavBar() {
  const { petId, setPetId, pet, notify } = useApp()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const links = petId
    ? [
        [`/pets/${petId}`, 'My Pet', true],
        [`/pets/${petId}/explore`, 'Go Out'],
        [`/pets/${petId}/cafe`, 'Café'],
        [`/pets/${petId}/shop`, 'Shop'],
        [`/pets/${petId}/wardrobe`, 'Wardrobe'],
        [`/pets/${petId}/journal`, 'Journal']
      ]
    : [['/adopt', 'Adopt']]

  async function resetData() {
    setBusy(true)
    try {
      await api.post('/reset')
      setPetId(null)
      setConfirming(false)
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
        <button className="btn btn-small" onClick={() => setConfirming(true)}>Reset Data</button>
      </div>
      {confirming && (
        <ConfirmModal
          title="Reset all data?"
          message="Every pet, item, and journal entry goes back to the sample data. This can't be undone."
          confirmLabel="Reset"
          busy={busy}
          onConfirm={resetData}
          onClose={() => setConfirming(false)}
        />
      )}
    </header>
  )
}
