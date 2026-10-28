// Real local weather from Open-Meteo, simplified to the weather types the game understands
const CACHE_MS = 10 * 60 * 1000
const cache = new Map()

function toWeatherType(code) {
  if (code >= 95) return 'storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if (code >= 2) return 'cloudy'
  return 'sunny'
}

export async function getWeather(latitude, longitude) {
  if (latitude == null || longitude == null) {
    return { type: 'sunny', temperature: null, fallback: true }
  }

  const key = `${Number(latitude).toFixed(2)},${Number(longitude).toFixed(2)}`
  const cached = cache.get(key)
  if (cached && Date.now() - cached.fetchedAt < CACHE_MS) return cached.weather

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code`
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error(`Open-Meteo responded ${response.status}`)
    const { current } = await response.json()
    const weather = {
      type: toWeatherType(current.weather_code),
      temperature: Math.round(current.temperature_2m),
      code: current.weather_code
    }
    cache.set(key, { weather, fetchedAt: Date.now() })
    return weather
  } catch (error) {
    console.warn('Weather lookup failed, defaulting to sunny:', error.message)
    return { type: 'sunny', temperature: null, fallback: true }
  }
}

// Turns a city name into coordinates with the Open-Meteo geocoding API
export async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    const { results } = await response.json()
    if (!results?.length) return null
    const [place] = results
    return { city: place.name, latitude: place.latitude, longitude: place.longitude }
  } catch (error) {
    console.warn('Geocoding failed:', error.message)
    return null
  }
}
