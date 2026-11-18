import { Link } from 'react-router-dom'
import PalLayers from '../components/PalLayers'

// Shown to logged-out visitors, and in place of any page that needs a login
export default function Login({ message = 'Log in to adopt a pet and take care of it.' }) {
  return (
    <section className="login-card card">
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
      <p className="muted">{message}</p>
      {/* A normal link (not fetch): the browser has to leave for GitHub's login page */}
      <a className="btn btn-primary btn-github" href="/auth/github">🔒 Log in with GitHub</a>
      <Link className="login-gallery" to="/pets">Or just browse the pet gallery →</Link>
    </section>
  )
}
