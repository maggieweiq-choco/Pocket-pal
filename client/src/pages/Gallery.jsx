import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import { MOODS } from '../constants'
import Spinner from '../components/Spinner'
import PalLayers from '../components/PalLayers'

const SORTS = [
  ['level', 'Highest level'],
  ['name', 'Name (A–Z)'],
  ['newest', 'Newest']
]

export default function Gallery() {
  const { petId, notify } = useApp()
  const [pets, setPets] = useState(null)
  const [speciesList, setSpeciesList] = useState([])
  const [species, setSpecies] = useState('')
  const [sort, setSort] = useState('level')

  useEffect(() => {
    api.get('/pets/options').then((o) => setSpeciesList(o.species.map((s) => s.name))).catch(() => {})
  }, [])

  useEffect(() => {
    const params = new URLSearchParams({ sort })
    if (species) params.set('species', species)
    setPets(null)
    api.get(`/pets?${params}`).then(setPets).catch((err) => { setPets([]); notify(err.message, 'error') })
  }, [species, sort, notify])

  return (
    <>
      <h1 className="page-title">Pet Gallery</h1>
      <div className="toolbar">
        <select name="species" value={species} onChange={(e) => setSpecies(e.target.value)} aria-label="Filter by character">
          <option value="">All characters</option>
          {speciesList.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select name="sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort pets">
          {SORTS.map(([value, label]) => <option key={value} value={value}>Sort: {label}</option>)}
        </select>
      </div>

      {pets === null ? (
        <Spinner label="Loading pets…" />
      ) : pets.length ? (
        <div className="card-grid">
          {pets.map((p) => (
            <article key={p.id} className="card gallery-card">
              <span className="gallery-sprite">
                <PalLayers sheetUrl={p.sheet_url} items={p.equipped} label={`${p.name} the ${p.species}`} />
              </span>
              <h3>{p.name}</h3>
              <p className="small muted">{p.species} · Level {p.level} · {MOODS[p.mood]?.emoji} {MOODS[p.mood]?.label}</p>
              <div className="owner">
                <img src={p.avatar_url} alt="" />
                <span className="small">{p.username}{p.city && ` · ${p.city}`}</span>
              </div>
              {p.id === petId && <span className="your-pet-tag">Your pet</span>}
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">No pets match that filter.</p>
      )}
    </>
  )
}
