import { useEffect, useState } from 'react'
import { api } from './api'

// Today's real weather at the owner's city plus the activity list it affects
export function useWorld(petId) {
  const [weather, setWeather] = useState(null)
  const [activities, setActivities] = useState([])

  useEffect(() => {
    if (!petId) return
    let cancelled = false
    Promise.all([api.get(`/pets/${petId}/weather`), api.get('/activities')])
      .then(([weatherData, activityData]) => {
        if (cancelled) return
        setWeather(weatherData)
        setActivities(activityData)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [petId])

  return { weather, activities }
}
