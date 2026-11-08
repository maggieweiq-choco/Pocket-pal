const WALLPAPER_LABELS = { plain: 'Plain', stripes: 'Stripes', dots: 'Polka dots', plaid: 'Plaid', stars: 'Stars' }
const FLOOR_LABELS = { wood: '🪵 Wood', carpet: '🧶 Carpet', tile: '🔲 Tile' }

// Edits a draft copy of the room; the parent previews it live and saves or discards it
export default function RoomEditor({ draft, options, onChange, onSave, onCancel, saving, error }) {
  const set = (field, value) => onChange({ ...draft, [field]: value })

  return (
    <section className="card room-editor">
      <h3>🎨 Decorate the room</h3>

      <div className="editor-group">
        <span className="editor-label">Wall color</span>
        <div className="swatches">
          {options.wall_colors.map((color) => (
            <button
              key={color}
              type="button"
              className={`swatch ${draft.wall_color === color ? 'selected' : ''}`}
              style={{ background: color }}
              onClick={() => set('wall_color', color)}
              aria-label={`Wall color ${color}`}
            />
          ))}
          <label className="swatch swatch-custom" title="Pick any color">
            <input type="color" value={draft.wall_color} onChange={(e) => set('wall_color', e.target.value)} />
            <span className="sr-only">Custom color</span>
          </label>
        </div>
      </div>

      <div className="editor-group">
        <span className="editor-label">Wallpaper</span>
        <div className="chips">
          {options.wallpapers.map((w) => (
            <button
              key={w}
              type="button"
              className={`pattern-btn wallpaper-${w} ${draft.wallpaper === w ? 'active' : ''}`}
              style={{ '--wall': draft.wall_color }}
              onClick={() => set('wallpaper', w)}
            >
              <span className="pattern-preview room-wall" />
              {WALLPAPER_LABELS[w] ?? w}
            </button>
          ))}
        </div>
      </div>

      <div className="editor-group">
        <span className="editor-label">Floor</span>
        <div className="chips">
          {options.floors.map((f) => (
            <button
              key={f}
              type="button"
              className={`chip-btn ${draft.floor === f ? 'active' : ''}`}
              onClick={() => set('floor', f)}
            >
              {FLOOR_LABELS[f] ?? f}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save room'}
        </button>
      </div>
    </section>
  )
}
