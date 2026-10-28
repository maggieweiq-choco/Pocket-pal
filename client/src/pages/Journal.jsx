import { useEffect, useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import JournalList from '../components/JournalList'

export default function Journal() {
  const { pet, notify } = useApp()
  const [entries, setEntries] = useState(null)

  useEffect(() => {
    api.get(`/pets/${pet.id}/journal?limit=200`).then(setEntries).catch((err) => notify(err.message, 'error'))
  }, [pet.id, notify])

  const earned = entries?.reduce((sum, e) => sum + Math.max(0, e.coins_change), 0) ?? 0
  const spent = entries?.reduce((sum, e) => sum + Math.max(0, -e.coins_change), 0) ?? 0

  return (
    <>
      <h1 className="page-title">{pet.name}&rsquo;s Journal</h1>
      <section className="card">
        {entries ? (
          <>
            <p className="muted">
              {entries.length} entries · <span className="up">+{earned} coins earned</span> ·{' '}
              <span className="down">-{spent} coins spent</span>
            </p>
            <JournalList entries={entries} showDate />
          </>
        ) : (
          <p className="muted">Loading…</p>
        )}
      </section>
    </>
  )
}
