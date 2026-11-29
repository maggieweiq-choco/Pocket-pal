import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { api } from './api'

const STORAGE_KEY = 'pocketpal-pet-id'
const AppContext = createContext(null)

function readStoredPetId() {
  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || null
  } catch {
    return null
  }
}

export function AppProvider({ children }) {
  // undefined while we ask the server, then null (logged out) or the GitHub user
  const [user, setUser] = useState(undefined)
  const [petId, setPetIdState] = useState(readStoredPetId)
  const [pet, setPet] = useState(null)
  const [toasts, setToasts] = useState([])
  // Today's weather where the owner is: { type, temperature, city, fallback } or null while loading
  const [weather, setWeather] = useState(null)
  const [locating, setLocating] = useState(false)
  const nextToastId = useRef(0)

  const setPetId = useCallback((id) => {
    setPetIdState(id)
    if (!id) setPet(null)
    try {
      if (id) localStorage.setItem(STORAGE_KEY, String(id))
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      // The app still works without saved state
    }
  }, [])

  const petIdRef = useRef(petId)
  petIdRef.current = petId

  const refreshPet = useCallback(async (id = petIdRef.current) => {
    if (!id) return null
    const data = await api.get(`/pets/${id}`)
    setPet(data)
    return data
  }, [])

  const notify = useCallback((message, type = 'success') => {
    const id = nextToastId.current++
    setToasts((current) => [...current, { id, message, type }])
    setTimeout(() => setToasts((current) => current.filter((t) => t.id !== id)), 3500)
  }, [])

  // Who is logged in? The session cookie is sent automatically (same origin)
  const loadUser = useCallback(async () => {
    try {
      const response = await fetch('/auth/login/success')
      const json = await response.json()
      setUser(json.user ?? null)
      if (json.user?.pet_id) setPetId(json.user.pet_id)
      else setPetId(null)
      return json.user ?? null
    } catch {
      setUser(null)
      return null
    }
  }, [setPetId])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  // Any API call that comes back 401 means the session is gone: re-check who is logged in
  useEffect(() => {
    const recheck = () => loadUser()
    window.addEventListener('pocketpal:logged-out', recheck)
    return () => window.removeEventListener('pocketpal:logged-out', recheck)
  }, [loadUser])

  const logout = useCallback(async () => {
    await fetch('/auth/logout').catch(() => {})
    setPetId(null)
    window.location.href = '/'
  }, [setPetId])

  // Asks the browser for the user's location (the browser shows its "allow location?" prompt the
  // first time and remembers the answer), saves it for the pet's weather, and loads the weather.
  // If the user says no (or the browser can't tell), the weather uses the city from adopting.
  const shareLocation = useCallback((id = petIdRef.current) => {
    if (!id) return
    const fallback = () => api.get(`/pets/${id}/weather`).then(setWeather).catch(() => {})
    if (!navigator.geolocation) return fallback()
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude, longitude } }) => {
        try {
          setWeather(await api.put(`/pets/${id}/location`, { latitude, longitude, city: await cityName(latitude, longitude) }))
        } catch {
          await fallback()
        } finally {
          setLocating(false)
        }
      },
      () => { setLocating(false); fallback() },
      { maximumAge: 30 * 60 * 1000, timeout: 10_000 }
    )
  }, [])

  // Each time you come in as a pet owner: update the location and the weather
  const ownsPet = Boolean(user?.pet_id && user.pet_id === petId)
  useEffect(() => {
    setWeather(null)
    if (ownsPet) shareLocation(petId)
  }, [ownsPet, petId, shareLocation])

  // Load the saved pet's coins for the navbar on first visit
  useEffect(() => {
    if (petId && !pet) refreshPet(petId).catch(() => setPetId(null))
  }, [petId, pet, refreshPet, setPetId])

  return (
    <AppContext.Provider value={{ user, loadUser, logout, petId, setPetId, pet, setPet, refreshPet, notify, toasts, weather, locating, shareLocation }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)

// A readable place name for coordinates (BigDataCloud's free, keyless lookup made for browsers).
// Only used as the label next to the weather; null if it doesn't answer.
async function cityName(latitude, longitude) {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`,
      { signal: AbortSignal.timeout(5000) }
    )
    const place = await response.json()
    return place.city || place.locality || place.principalSubdivision || null
  } catch {
    return null
  }
}
