import { useEffect, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { useApp } from '../AppContext'
import Login from './Login'

// Loads the pet from the URL and makes it the current pet for every /pets/:id page
export default function PetLayout() {
  const { id } = useParams()
  const { user, pet, setPetId, refreshPet } = useApp()
  const [error, setError] = useState(null)
  const petId = Number(id)

  const isMine = Boolean(user && user.pet_id === petId)

  useEffect(() => {
    if (!isMine) return
    setError(null)
    refreshPet(petId)
      .then(() => setPetId(petId))
      .catch((err) => setError(err.message))
  }, [petId, isMine, refreshPet, setPetId])

  if (user === undefined) return <p className="muted loading">Loading…</p>
  if (!user) return <Login message="Log in with GitHub to visit your pet." />
  if (!isMine) {
    return (
      <section className="empty-state">
        <h1>That&rsquo;s not your pet</h1>
        <p className="muted">You can cheer for other pets in the gallery.</p>
        <Link className="btn btn-primary" to={user.pet_id ? `/pets/${user.pet_id}` : '/adopt'}>
          {user.pet_id ? 'Go to my pet' : 'Adopt a pet'}
        </Link>
      </section>
    )
  }

  if (error) {
    return (
      <section className="empty-state">
        <h1>Pet not found</h1>
        <p className="muted">{error}</p>
        <Link className="btn btn-primary" to="/">Adopt a pet</Link>
      </section>
    )
  }
  if (!pet || pet.id !== petId) return <p className="muted loading">Loading your pet…</p>
  return <Outlet />
}
