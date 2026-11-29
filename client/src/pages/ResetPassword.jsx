import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../AppContext'

// Opened from the link in the "reset your password" email
export default function ResetPassword() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { loadUser, notify } = useApp()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (password !== confirm) {
      setError("The two passwords don't match")
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Something went wrong')
      await loadUser()
      notify('Password updated. You are logged in 🎉')
      navigate('/')
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  if (!token) {
    return (
      <section className="login-card card">
        <h1>Reset password</h1>
        <p className="muted">This link is missing its code. Open the link from your email again.</p>
        <Link to="/">Back to log in</Link>
      </section>
    )
  }

  return (
    <section className="login-card card">
      <h1>Set a new password</h1>
      <form className="login-form" onSubmit={submit}>
        <fieldset className="form-lock" disabled={busy}>
          <label>
            New password
            <input name="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <label>
            Type it again
            <input name="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          <small className="muted">At least 8 characters. This also logs you out on other devices.</small>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="btn btn-primary btn-github" type="submit">{busy ? 'Saving…' : 'Save password'}</button>
        </fieldset>
      </form>
      <Link className="login-gallery" to="/">Back to log in</Link>
    </section>
  )
}
