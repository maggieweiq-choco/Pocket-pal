import { Link } from 'react-router-dom'

// Shown to logged-out visitors, and in place of any page that needs a login
export default function Login({ message = 'Log in to adopt a pet and take care of it.' }) {
  return (
    <section className="login-card card">
      <div className="login-sprites" aria-hidden="true">
        {[25, 133, 39].map((id) => (
          <img key={id} src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`} alt="" />
        ))}
      </div>
      <h1>PocketPal 🐾</h1>
      <p className="muted">{message}</p>
      {/* A normal link (not fetch): the browser has to leave for GitHub's login page */}
      <a className="btn btn-primary btn-github" href="/auth/github">🔒 Log in with GitHub</a>
      <Link className="login-gallery" to="/pets">Or just browse the pet gallery →</Link>
    </section>
  )
}
