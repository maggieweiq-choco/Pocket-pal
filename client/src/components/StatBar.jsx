export default function StatBar({ label, value, max = 100, kind }) {
  const percent = Math.round((value / max) * 100)
  const level = kind === 'xp' ? 'xp' : percent < 30 ? 'low' : percent < 60 ? 'mid' : 'high'
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <div className="stat-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div className={`stat-fill stat-${level}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="stat-value">{value}/{max}</span>
    </div>
  )
}
