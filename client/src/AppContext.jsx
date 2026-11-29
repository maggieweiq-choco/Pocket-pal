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

  // Load the saved pet's coins for the navbar on first visit
  useEffect(() => {
    if (petId && !pet) refreshPet(petId).catch(() => setPetId(null))
  }, [petId, pet, refreshPet, setPetId])

  return (
    <AppContext.Provider value={{ user, loadUser, logout, petId, setPetId, pet, setPet, refreshPet, notify, toasts }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
