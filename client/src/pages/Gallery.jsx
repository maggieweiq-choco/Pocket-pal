import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import { MOODS } from '../constants'

const SORTS = [
  ['cheers', 'Most cheers'],
  ['level', 'Highest level'],
  ['name', 'Name (A–Z)'],
  ['newest', 'Newest']
]

export default function Gallery() {
  const { petId, notify } = useApp()
  const [pets, setPets] = useState([])
  const [speciesList, setSpeciesList] = useState([])
  const [species, setSpecies] = useState('')
  const [sort, setSort] = useState('cheers')

  useEffect(() => {
    api.get('/pets/options').then((o) => setSpeciesList(o.species.map((s) => s.name))).catch(() => {})
  }, [])

  useEffect(() => {
    const params = new URLSearchParams({ sort })
    if (species) params.set('species', species)
    api.get(`/pets?${params}`).then(setPets).catch((err) => notify(err.message, 'error'))
  }, [species, sort, notify])

  async function cheer(target) {
    try {
      const { cheers } = await api.post(`/pets/${target.id}/cheer`)
      setPets((current) => current.map((p) => (p.id === target.id ? { ...p, cheers } : p)))
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  return (
    <>
      <h1 className="page-title">Pet Gallery</h1>
      <div className="toolbar">
        <select value={species} onChange={(e) => setSpecies(e.target.value)} aria-label="Filter by species">
          <option value="">All species</option>
          {speciesList.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort pets">
          {SORTS.map(([value, label]) => <option key={value} value={value}>Sort: {label}</option>)}
        </select>
      </div>

      {pets.length ? (
        <div className="card-grid">
          {pets.map((p) => (
            <article key={p.id} className="card gallery-card">
              <img className="gallery-sprite" src={p.sprite_url} alt={`${p.name} the ${p.species}`} />
              <h3>{p.name}</h3>
              <p className="small muted">{p.species} · Level {p.level} · {MOODS[p.mood].emoji} {MOODS[p.mood].label}</p>
              <div className="owner">
                <img src={p.avatar_url} alt="" />
                <span className="small">{p.username}{p.city && ` · ${p.city}`}</span>
              </div>
              <button className="btn btn-primary" disabled={p.id === petId} onClick={() => cheer(p)}>
                {p.id === petId ? `💖 ${p.cheers} (your pet)` : `💖 Cheer · ${p.cheers}`}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">No pets match that filter.</p>
      )}
    </>
  )
}
