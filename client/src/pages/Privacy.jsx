import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../AppContext'
import { ConfirmModal } from '../components/Modal'

// What PocketPal stores and why, plus "Delete my account"
export default function Privacy() {
  const { user, setPetId, loadUser, notify } = useApp()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function deleteAccount() {
    setBusy(true)
    try {
      const response = await fetch('/auth/account', { method: 'DELETE' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Could not delete the account')
      setPetId(null)
      await loadUser()
      notify('Your account and your pet were deleted. Goodbye 👋')
      navigate('/')
    } catch (err) {
      notify(err.message, 'error')
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <article className="card privacy">
      <h1 className="page-title">Privacy</h1>
      <p className="muted">PocketPal is a personal portfolio project. It keeps only what it needs to run the game, and nothing is sold or shared for advertising.</p>

      <h2>What we store</h2>
      <ul>
        <li><strong>Your account.</strong> For email accounts: your email, your username, and a scrambled (hashed) version of your password, never the password itself. For GitHub logins: your GitHub username and profile picture link.</li>
        <li><strong>Your pet.</strong> Its name, stats, coins, items, game progress (garden, diary), and a history of what it did (used for things like the 30-minute music cooldown).</li>
        <li><strong>Your rough location, only if you allow it.</strong> Used for the local weather. It is rounded to about 1 km before it's saved, with the city name.</li>
        <li><strong>Café items and photos you add.</strong> Everyone can see these on the café menu. Photos are stored on Cloudinary.</li>
      </ul>

      <h2>Cookies and other services</h2>
      <ul>
        <li>One cookie keeps you logged in. There are no analytics or advertising cookies.</li>
        <li>To show a city name next to the weather, your browser asks <a href="https://www.bigdatacloud.com/" target="_blank" rel="noreferrer">BigDataCloud</a> which city your location is in.</li>
        <li>The music player is Spotify's own player, and Spotify may set its own cookies. Avatars come from DiceBear or GitHub.</li>
        <li>Password reset emails are sent through an email service, which sees your email address.</li>
      </ul>

      <h2>How long we keep it</h2>
      <ul>
        <li>Demo (guest) accounts and their pets are deleted automatically after a day.</li>
        <li>Everything else stays until you delete your account.</li>
      </ul>

      <h2>Delete your account</h2>
      {user && !user.is_guest ? (
        <>
          <p>This removes your account, your pet and everything it owns, its history, and the café items you created. It can't be undone.</p>
          <button className="btn btn-danger" disabled={busy} onClick={() => setConfirming(true)}>Delete my account</button>
        </>
      ) : user?.is_guest ? (
        <p>You're using a demo account, which is deleted automatically after a day.</p>
      ) : (
        <p>Log in, then come back to this page to delete your account.</p>
      )}

      {confirming && (
        <ConfirmModal
          title="Delete your account?"
          message="Your account, your pet and everything it owns will be gone for good."
          confirmLabel="Delete forever"
          busy={busy}
          onConfirm={deleteAccount}
          onClose={() => setConfirming(false)}
        />
      )}
    </article>
  )
}
