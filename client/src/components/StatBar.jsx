// A labelled bar. With `hints`, hovering (or focusing) it shows what raises the stat.
export default function StatBar({ label, value, max = 100, kind, hints }) {
  const percent = Math.round((value / max) * 100)
  const level = kind === 'xp' ? 'xp' : percent < 30 ? 'low' : percent < 60 ? 'mid' : 'high'
  return (
    <div className={`stat ${hints ? 'stat-has-hint' : ''}`} tabIndex={hints ? 0 : undefined}>
      <span className="stat-label">{label}</span>
      <div className="stat-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div className={`stat-fill stat-${level}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="stat-value">{value}/{max}</span>
      {hints && (
        <div className="stat-hint" role="tooltip">
          <strong>{level === 'low' ? '⚠️ Running low! Try:' : kind === 'xp' ? `${max - value} XP to the next level` : 'To raise it:'}</strong>
          <ul>{hints.map((hint) => <li key={hint}>{hint}</li>)}</ul>
        </div>
      )}
    </div>
  )
}
