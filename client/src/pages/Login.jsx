import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PalLayers from '../components/PalLayers'
import { useApp } from '../AppContext'

// Shown to logged-out visitors, and in place of any page that needs a login.
// `compact` is the version inside the "Save progress" window for demo guests (just the form).
export default function Login({ message = 'Log in to adopt a pet and take care of it.', initialMode = 'login', compact = false }) {
  const { loadUser } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState(initialMode) // 'login', 'register', or 'forgot'
  const [demoBusy, setDemoBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [nameStatus, setNameStatus] = useState(null) // null, 'checking', 'available', 'taken', 'invalid'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false) // "forgot password" email requested

  const signingUp = mode === 'register'
  const forgot = mode === 'forgot'
  const switchTo = (next) => { setMode(next); setError(''); setSent(false) }

  // While signing up, check the username as the user types (after a short pause)
  useEffect(() => {
    if (!signingUp || !username.trim()) {
      setNameStatus(null)
      return
    }
    setNameStatus('checking')
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/auth/username-available?username=${encodeURIComponent(username.trim())}`)
        const data = await response.json()
        setNameStatus(data.invalid ? 'invalid' : data.available ? 'available' : 'taken')
      } catch {
        setNameStatus(null)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [username, signingUp])

  // "Try the demo": a guest account with a ready-made pet, then straight to its home
  async function tryDemo() {
    setDemoBusy(true)
    setError('')
    try {
      const response = await fetch('/auth/demo', { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Could not start the demo')
      const user = await loadUser()
      if (user?.pet_id) navigate(`/pets/${user.pet_id}`)
    } catch (err) {
      setError(err.message)
      setDemoBusy(false)
    }
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(forgot ? { email } : signingUp ? { email, username, password } : { email, password })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Something went wrong')
      if (forgot) {
        setSent(true)
        setBusy(false)
        return
      }
      await loadUser() // the session cookie is set; the page re-renders as logged in
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <section className={compact ? 'login-card login-compact' : 'login-card card'}>
      {!compact && (<>
      <div className="login-sprites" aria-hidden="true">
        {/* The characters in a few outfits from the shop */}
        {[
          ['pal_walk', [{ sprite_key: 'shirt_yellow' }]],
          ['pal_bunny_walk', [{ sprite_key: 'shirt_stripes' }, { sprite_key: 'hat_sun' }]],
          ['pal_cat_walk', [{ sprite_key: 'skirt_mint' }, { sprite_key: 'bow_red' }]],
          ['pal_dog_walk', [{ sprite_key: 'pants_denim' }, { sprite_key: 'shirt_yellow' }]]
        ].map(([sheet, items]) => (
          <PalLayers key={sheet} sheetUrl={`/assets/sprites/${sheet}.png`} items={items} />
        ))}
      </div>
      <h1>PocketPal 🐾</h1>
      </>)}
      <p className="muted">{message}</p>

      {!compact && mode === 'login' && (
        <>
          <button type="button" className="btn btn-primary btn-github btn-demo" disabled={demoBusy} onClick={tryDemo}>
            {demoBusy ? 'Setting up your pet…' : '🎮 Try the demo, no sign-up'}
          </button>
          <div className="login-divider"><span>or log in</span></div>
        </>
      )}

      {forgot && <p className="login-hint">Enter your email and we'll send you a link to set a new password.</p>}

      {forgot && sent ? (
        <p className="login-sent" role="status">
          📬 If there's an account for <strong>{email}</strong>, a reset link is on its way. Check your inbox (and spam).
        </p>
      ) : (
        <form className="login-form" onSubmit={submit}>
          <fieldset className="form-lock" disabled={busy}>
            <label>
              Email
              <input name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            {signingUp && (
              <label>
                Username
                <input name="username"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={20}
                  pattern="[A-Za-z0-9_\-]{3,20}"
                  title="3–20 characters: letters, numbers, _ or -"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                {nameStatus && (
                  <small className={`name-status name-${nameStatus}`}>
                    {{
                      checking: 'Checking…',
                      available: '✓ Available',
                      taken: '✗ That username is taken',
                      invalid: '3–20 characters: letters, numbers, _ or -'
                    }[nameStatus]}
                  </small>
                )}
              </label>
            )}
            {!forgot && (
              <label>
                Password
                <input name="password"
                  type="password"
                  autoComplete={signingUp ? 'new-password' : 'current-password'}
                  required
                  minLength={signingUp ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            {signingUp && <small className="muted">At least 8 characters.</small>}
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-github" type="submit">
              {busy ? 'One moment…' : forgot ? 'Send reset link' : signingUp ? 'Create account' : 'Log in'}
            </button>
          </fieldset>
        </form>
      )}

      <div className="login-links">
        {mode === 'login' && !compact && (
          <>
            <button type="button" className="login-switch" onClick={() => switchTo('register')}>New here? Create an account</button>
            <button type="button" className="login-switch" onClick={() => switchTo('forgot')}>Forgot password?</button>
          </>
        )}
        {mode !== 'login' && !compact && (
          <button type="button" className="login-switch" onClick={() => switchTo('login')}>← Back to log in</button>
        )}
      </div>

      {!compact && (
        <>
          <div className="login-divider"><span>or</span></div>
          {/* A normal link (not fetch): the browser has to leave for GitHub's login page */}
          <a className="btn btn-github" href="/auth/github">Continue with GitHub</a>
          <Link className="login-gallery" to="/pets">Or just browse the pet gallery →</Link>
        </>
      )}
    </section>
  )
}
