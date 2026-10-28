import { formatChanges } from '../constants'

const formatTime = (date, showDate) =>
  new Date(date).toLocaleString([], {
    ...(showDate && { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit'
  })

export default function JournalList({ entries, showDate = false }) {
  if (!entries.length) return <p className="muted">Nothing here yet. Go do something fun!</p>
  return (
    <ul className="journal">
      {entries.map((entry) => (
        <li key={entry.id}>
          <span className="journal-time">{formatTime(entry.created_at, showDate)}</span>
          <span className="journal-text">{entry.description}</span>
          <span className="journal-changes">
            {formatChanges(entry).map((change) => (
              <span key={change.label} className={change.value > 0 ? 'up' : 'down'}>{change.text}</span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  )
}
