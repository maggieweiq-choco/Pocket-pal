import { useEffect, useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { useApp } from '../AppContext'

// Loads the pet from the URL and makes it the current pet for every /pets/:id page
export default function PetLayout() {
  const { id } = useParams()
  const { pet, setPetId, refreshPet } = useApp()
  const [error, setError] = useState(null)
  const petId = Number(id)

  useEffect(() => {
    setError(null)
    refreshPet(petId)
      .then(() => setPetId(petId))
      .catch((err) => setError(err.message))
  }, [petId, refreshPet, setPetId])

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
