import { useEffect, useRef, useState } from 'react'
import { itemEmoji } from '../constants'

const LINES = {
  happy: ['Hi! I missed you!', 'What should we do today?', 'This room is so cozy~'],
  energetic: ["Let's go out!", 'I could run all day!', 'Adventure time?'],
  sleepy: ['So sleepy… 💤', 'Can I take a nap?', '*yawn*'],
  hungry: ["I'm hungry… 🍙", 'Is it snack time?', 'My tummy is rumbling'],
  sad: ['Play with me?', 'I feel a little lonely…', 'Can I have a hug?']
}
const WEATHER_LINES = {
  rain: "It's raining outside ☔",
  snow: "Look, it's snowing! ❄️",
  storm: 'The storm is scary…'
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const isNight = () => {
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6
}

// The pet's bedroom: wall, wallpaper, and floor come from its saved room settings
export default function Room({ pet, room, weather }) {
  const [x, setX] = useState(50)
  const [facingRight, setFacingRight] = useState(false)
  const [hearts, setHearts] = useState([])
  const [bubble, setBubble] = useState(null)
  const [hopping, setHopping] = useState(false)
  const [spriteSrc, setSpriteSrc] = useState(pet.animated_sprite_url)
  const bubbleTimer = useRef(null)
  const xRef = useRef(50)
  const night = isNight()

  useEffect(() => setSpriteSrc(pet.animated_sprite_url), [pet.animated_sprite_url])

  // Wander around the room; sleepy pets stay by the bed
  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    const wander = () => {
      const next = pet.mood === 'sleepy' ? 24 : 22 + Math.random() * 56
      setFacingRight(next > xRef.current)
      xRef.current = next
      setX(next)
    }
    const timer = setInterval(wander, 4500)
    return () => clearInterval(timer)
  }, [pet.mood])

  useEffect(() => () => clearTimeout(bubbleTimer.current), [])

  function say(text) {
    clearTimeout(bubbleTimer.current)
    setBubble(text)
    bubbleTimer.current = setTimeout(() => setBubble(null), 2800)
  }

  function petThePet() {
    setHearts((current) => [...current, Date.now()])
    setHopping(true)
    const weatherLine = weather && WEATHER_LINES[weather.type]
    say(weatherLine && Math.random() < 0.4 ? weatherLine : pick(LINES[pet.mood]))
  }

  const worn = Object.fromEntries((pet.equipped ?? []).map((item) => [item.category, item]))
  const sky = weather?.type ?? 'sunny'

  return (
    <div
      className={`room wallpaper-${room.wallpaper} floor-${room.floor} ${night ? 'is-night' : ''}`}
      style={{ '--wall': room.wall_color }}
    >
      <div className="room-wall" />
      <div className="room-floor" />

      <div className={`room-window sky-${sky} ${night ? 'sky-night' : ''}`} aria-label={`Window: ${sky}`}>
        <span className="sky-icon">
          {night && (sky === 'sunny' || sky === 'cloudy') ? '🌙' : { sunny: '☀️', cloudy: '☁️', rain: '🌧️', snow: '🌨️', storm: '⛈️' }[sky]}
        </span>
        {(sky === 'rain' || sky === 'storm' || sky === 'snow') && <div className={`precip precip-${sky}`} />}
      </div>

      <span className="decor decor-frame" aria-hidden="true">🖼️</span>
      <span className="decor decor-sofa" aria-hidden="true">🛋️</span>
      <span className="decor decor-bed" aria-hidden="true">🛏️</span>
      <span className="decor decor-plant" aria-hidden="true">🪴</span>
      <span className="decor decor-toy" aria-hidden="true">🧸</span>
      <div className="room-rug" aria-hidden="true" />

      <button
        type="button"
        className={`room-pet mood-${pet.mood} ${hopping ? 'is-hopping' : ''}`}
        style={{ left: `${x}%` }}
        onClick={petThePet}
        onAnimationEnd={(e) => e.animationName === 'hop' && setHopping(false)}
        aria-label={`Pet ${pet.name}`}
      >
        {bubble && <span className="speech">{bubble}</span>}
        <span className={`room-pet-body ${facingRight ? 'facing-right' : ''}`}>
          <img src={spriteSrc} alt={`${pet.name} the ${pet.species}`} onError={() => setSpriteSrc(pet.sprite_url)} />
          {Object.entries(worn).map(([category, item]) => (
            <span key={category} className={`outfit outfit-${category}`} title={item.name}>{itemEmoji(item)}</span>
          ))}
        </span>
        {pet.mood === 'sleepy' && <span className="mood-bubble">💤</span>}
        {hearts.map((id) => (
          <span
            key={id}
            className="heart"
            onAnimationEnd={() => setHearts((current) => current.filter((h) => h !== id))}
          >
            ❤️
          </span>
        ))}
        <span className="room-pet-shadow" />
      </button>

      <span className="room-hint">Click {pet.name} to say hi!</span>
    </div>
  )
}
