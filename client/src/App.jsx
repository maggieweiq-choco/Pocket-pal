import { Link, Route, Routes } from 'react-router-dom'
import NavBar from './components/NavBar'
import Toasts from './components/Toasts'
import Welcome from './pages/Welcome'
import PetLayout from './pages/PetLayout'
import PetHome from './pages/PetHome'
import GoOut from './pages/GoOut'
import Cafe from './pages/Cafe'
import Shop from './pages/Shop'
import Wardrobe from './pages/Wardrobe'
import Journal from './pages/Journal'
import Gallery from './pages/Gallery'

export default function App() {
  return (
    <>
      <NavBar />
      <main className="page">
        <Routes>
          <Route path="/" element={<Welcome />} />
          <Route path="/adopt" element={<Welcome />} />
          <Route path="/pets" element={<Gallery />} />
          <Route path="/pets/:id" element={<PetLayout />}>
            <Route index element={<PetHome />} />
            <Route path="explore" element={<GoOut />} />
            <Route path="cafe" element={<Cafe />} />
            <Route path="shop" element={<Shop />} />
            <Route path="wardrobe" element={<Wardrobe />} />
            <Route path="journal" element={<Journal />} />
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
      <Toasts />
    </>
  )
}
