import { useEffect, useState } from 'react'
import { api } from './api'
import { useApp } from './AppContext'

// Today's real weather where the owner is (kept in AppContext, shown in the navbar)
// plus the activity list it affects
export function useWorld() {
  const { weather } = useApp()
  const [activities, setActivities] = useState([])

  useEffect(() => {
    let cancelled = false
    api.get('/activities')
      .then((data) => { if (!cancelled) setActivities(data) })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return { weather, activities }
}
