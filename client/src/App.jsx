import { Link, Route, Routes, useLocation } from 'react-router-dom'
import NavBar from './components/NavBar'
import Toasts from './components/Toasts'
import Welcome from './pages/Welcome'
import PetLayout from './pages/PetLayout'
import PetHome from './pages/PetHome'
import GoOut from './pages/GoOut'
import Cafe from './pages/Cafe'
import Shop from './pages/Shop'
import Wardrobe from './pages/Wardrobe'
import Gallery from './pages/Gallery'
import ResetPassword from './pages/ResetPassword'
import Privacy from './pages/Privacy'

export default function App() {
  // The pet's home (with the game) uses a wider page than the others
  const wide = /^\/pets\/\d+\/?$/.test(useLocation().pathname)
  return (
    <>
      <NavBar />
      <main className={wide ? 'page page-wide' : 'page'}>
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/adopt" element={<Welcome />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/pets" element={<Gallery />} />
          <Route path="/pets/:id" element={<PetLayout />}>
            <Route index element={<PetHome />} />
            <Route path="explore" element={<GoOut />} />
            <Route path="cafe" element={<Cafe />} />
            <Route path="shop" element={<Shop />} />
            <Route path="wardrobe" element={<Wardrobe />} />
          </Route>
          <Route
            path="*"
            element={
              <section className="empty-state">
                <h1>Page not found</h1>
                <Link className="btn btn-primary" to="/">Back home</Link>
              </section>
            }
          />
        </Routes>
      </main>
      {/* The pet's home fills the window, so the footer only shows on the other pages */}
      {!wide && (
        <footer className="site-footer">
          <Link to="/privacy">Privacy</Link>
          <span aria-hidden="true">·</span>
          <a href="https://github.com/maggieweiq-choco/Pocket-pal" target="_blank" rel="noreferrer">Source on GitHub</a>
        </footer>
      )}
      <Toasts />
    </>
  )
}
