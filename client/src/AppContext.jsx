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

  // Load the saved pet's coins for the navbar on first visit
  useEffect(() => {
    if (petId && !pet) refreshPet(petId).catch(() => setPetId(null))
  }, [petId, pet, refreshPet, setPetId])

  return (
    <AppContext.Provider value={{ petId, setPetId, pet, setPet, refreshPet, notify, toasts }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => useContext(AppContext)
