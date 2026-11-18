import { useEffect, useRef, useState } from 'react'
import WornOutfit from './WornOutfit'
import { wornItems } from '../constants'
import { PALETTE, SPRITES } from '../pixelArt'

// The scene is drawn on a small pixel grid and scaled up, like a 2D game
const W = 208
const H = 100
const FLOOR_Y = 58 // where the wall meets the floor
const BASE_Y = 70 // furniture stands on this line
const RUG_Y = 82

// Rooms from the Pocket Pal build plan. Each piece of furniture fills a stat when clicked.
// x is the left edge on the 208px-wide grid; decor is just for looks.
export const ROOMS = [
  {
    key: 'living',
    label: 'Living Room & Kitchen',
    icon: '🛋️',
    window: 46,
    items: [
      { key: 'fridge', sprite: 'fridge', x: 6, label: 'Fridge', hint: 'Eat food: +hunger' },
      { key: 'stove', sprite: 'stove', x: 23, label: 'Stove', hint: 'Cook: +20 hunger' },
      { key: 'tv', sprite: 'tv', x: 86, label: 'TV', hint: 'Watch: +15 happiness' },
      { key: 'book', sprite: 'sofa', x: 110, label: 'Sofa', hint: 'Read a book: +happiness, +energy' },
      { key: 'door', sprite: 'door', x: 186, label: 'Front Door', hint: 'Go out: earn coins' }
    ],
    decor: [
      { sprite: 'frame', x: 117, y: 24 },
      { sprite: 'plant', x: 146, y: BASE_Y - 18 }
    ],
    rug: { x: 72, w: 62, color: 'p' }
  },
  {
    key: 'bedroom',
    label: 'Bedroom',
    icon: '🛏️',
    window: 92,
    items: [
      { key: 'bed', sprite: 'bed', x: 8, label: 'Bed', hint: 'Nap: +30 energy' },
      { key: 'radio', sprite: 'radio', x: 44, label: 'Radio', hint: 'Music: +happiness' },
      { key: 'closet', sprite: 'closet', x: 178, label: 'Closet', hint: 'Change outfits' }
    ],
    decor: [
      { sprite: 'frame', x: 16, y: 26 },
      { sprite: 'plant', x: 156, y: BASE_Y - 18 }
    ],
    rug: { x: 70, w: 66, color: 'u' }
  },
  {
    key: 'bathroom',
    label: 'Bathroom',
    icon: '🛁',
    window: 92,
    items: [
      { key: 'sink', sprite: 'sink', x: 8, label: 'Sink', hint: 'Wash up: +10 hygiene' },
      { key: 'toilet', sprite: 'toilet', x: 34, label: 'Toilet', hint: '+15 hygiene' },
      { key: 'shower', sprite: 'bathtub', x: 150, label: 'Bath & Shower', hint: '+40 hygiene' }
    ],
    decor: [
      { sprite: 'towel', x: 58, y: 30 },
      { sprite: 'plant', x: 128, y: BASE_Y - 18 }
    ],
    rug: { x: 148, w: 38, color: 'G' }
  }
]

const size = (name) => ({ w: SPRITES[name][0].length, h: SPRITES[name].length })

// Turns a sprite's rows of letters into SVG rectangles (one per run of the same color)
const rectCache = {}
function spriteRects(name) {
  if (rectCache[name]) return rectCache[name]
  const rects = []
  SPRITES[name].forEach((row, y) => {
    let start = 0
    for (let x = 1; x <= row.length; x++) {
      if (x === row.length || row[x] !== row[start]) {
        if (row[start] !== '.') rects.push({ x: start, y, w: x - start, c: PALETTE[row[start]] })
        start = x
      }
    }
  })
  rectCache[name] = rects
  return rects
}

function Sprite({ name, x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {spriteRects(name).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />)}
    </g>
  )
}

const SKY = {
  sunny: '#8fd3ff', cloudy: '#c3ced9', rain: '#8796a8', snow: '#dfe8f0', storm: '#5c6573'
}

// The view through the window: sky color plus a few pixels for the weather
function Sky({ x, y, weather, night }) {
  const inner = { x: x + 2, y: y + 2, w: 22, h: 18 }
  const color = night ? '#26305c' : SKY[weather] ?? SKY.sunny
  return (
    <g>
      <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} fill={color} />
      {night && <rect x={inner.x + 4} y={inner.y + 3} width={3} height={3} fill="#f6edc2" />}
      {!night && weather === 'sunny' && <rect x={inner.x + 3} y={inner.y + 3} width={4} height={4} fill="#ffd95e" />}
      {(weather === 'cloudy' || weather === 'rain' || weather === 'storm') && (
        <rect x={inner.x + 2} y={inner.y + 4} width={8} height={3} fill="#eef2f6" opacity={0.8} />
      )}
      {(weather === 'rain' || weather === 'storm') &&
        [[4, 10], [9, 13], [15, 9], [19, 14], [12, 6]].map(([dx, dy]) => (
          <rect key={`${dx}-${dy}`} x={inner.x + dx} y={inner.y + dy} width={1} height={2} fill="#dbe9f7" />
        ))}
      {weather === 'snow' &&
        [[4, 9], [9, 13], [15, 7], [19, 12], [12, 4]].map(([dx, dy]) => (
          <rect key={`${dx}-${dy}`} x={inner.x + dx} y={inner.y + dy} width={1} height={1} fill="#fff" />
        ))}
    </g>
  )
}

const LINES = {
  happy: ['Hi! I missed you!', 'What should we do today?', 'This house is so cozy~'],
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
const pct = (value, total) => `${(value / total) * 100}%`

export default function Room({ pet, weather, onUse, busy = false, initialRoom = 'living' }) {
  const [roomKey, setRoomKey] = useState(initialRoom)
  const [x, setX] = useState(50)
  const [facingRight, setFacingRight] = useState(false)
  const [hearts, setHearts] = useState([])
  const [bubble, setBubble] = useState(null)
  const [hopping, setHopping] = useState(false)
  const [spriteSrc, setSpriteSrc] = useState(pet.animated_sprite_url)
  const bubbleTimer = useRef(null)
  const xRef = useRef(50)
  const night = isNight()
  const room = ROOMS.find((r) => r.key === roomKey)
  const sky = weather?.type ?? 'sunny'

  useEffect(() => setSpriteSrc(pet.animated_sprite_url), [pet.animated_sprite_url])

  // Wander around the room every few seconds
  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    const timer = setInterval(() => walkTo(15 + Math.random() * 70), 6000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => () => clearTimeout(bubbleTimer.current), [])

  function walkTo(next) {
    setFacingRight(next > xRef.current)
    xRef.current = next
    setX(next)
  }

  function say(text) {
    clearTimeout(bubbleTimer.current)
    setBubble(text)
    bubbleTimer.current = setTimeout(() => setBubble(null), 2800)
  }

  function useItem(item) {
    const { w } = size(item.sprite)
    walkTo(((item.x + w / 2) / W) * 100)
    onUse?.(item.key)
  }

  function petThePet() {
    setHearts((current) => [...current, Date.now()])
    setHopping(true)
    const weatherLine = weather && WEATHER_LINES[weather.type]
    say(weatherLine && Math.random() < 0.4 ? weatherLine : pick(LINES[pet.mood]))
  }

  return (
    <div className="house">
      <div className="room-tabs" role="tablist" aria-label="Rooms">
        {ROOMS.map((r) => (
          <button
            key={r.key}
            type="button"
            role="tab"
            aria-selected={r.key === roomKey}
            className={`room-tab ${r.key === roomKey ? 'active' : ''}`}
            disabled={r.key === roomKey}
            onClick={() => setRoomKey(r.key)}
          >
            <span aria-hidden="true">{r.icon}</span> {r.label}
          </button>
        ))}
      </div>

      <div className={`room ${night ? 'is-night' : ''}`}>
        <svg className="room-art" viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" aria-hidden="true">
          <defs>
            <pattern id="wall-living" width="12" height="12" patternUnits="userSpaceOnUse">
              <rect width="12" height="12" fill="#f8dccb" />
              <rect width="6" height="12" fill="#fbe5d6" />
            </pattern>
            <pattern id="wall-bedroom" width="10" height="10" patternUnits="userSpaceOnUse">
              <rect width="10" height="10" fill="#ddd3f0" />
              <rect x="4" y="4" width="2" height="2" fill="#ece6f8" />
            </pattern>
            <pattern id="wall-bathroom" width="10" height="10" patternUnits="userSpaceOnUse">
              <rect width="10" height="10" fill="#d4ebee" />
              <rect width="10" height="1" fill="#eef8f9" />
              <rect width="1" height="10" fill="#eef8f9" />
            </pattern>
            <pattern id="floor-living" width="32" height="8" patternUnits="userSpaceOnUse">
              <rect width="32" height="8" fill="#cf9a68" />
              <rect y="7" width="32" height="1" fill="#b98455" />
              <rect x="20" width="1" height="7" fill="#b98455" />
            </pattern>
            <pattern id="floor-bedroom" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" fill="#c4a3c4" />
              <rect width="1" height="1" fill="#cfb2cf" />
            </pattern>
            <pattern id="floor-bathroom" width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill="#efe6dc" />
              <rect width="8" height="8" fill="#dcd0c3" />
              <rect x="8" y="8" width="8" height="8" fill="#dcd0c3" />
            </pattern>
          </defs>

          <rect width={W} height={FLOOR_Y} fill={`url(#wall-${room.key})`} />
          <rect y={FLOOR_Y} width={W} height={H - FLOOR_Y} fill={`url(#floor-${room.key})`} />
          <rect y={FLOOR_Y - 3} width={W} height={3} fill={PALETTE.B} />
          <rect y={FLOOR_Y} width={W} height={2} fill="#000" opacity={0.08} />

          <Sky x={room.window} y={10} weather={sky} night={night} />
          <Sprite name="window" x={room.window} y={10} />

          {room.rug && (
            <g>
              <rect x={room.rug.x} y={RUG_Y} width={room.rug.w} height={12} fill={PALETTE.k} />
              <rect x={room.rug.x + 1} y={RUG_Y + 1} width={room.rug.w - 2} height={10} fill={PALETTE[room.rug.color]} />
              <rect x={room.rug.x + 3} y={RUG_Y + 3} width={room.rug.w - 6} height={6} fill="#fff" opacity={0.3} />
            </g>
          )}

          {room.decor.map((d) => <Sprite key={`${d.sprite}-${d.x}`} name={d.sprite} x={d.x} y={d.y} />)}
          {room.items.map((item) => (
            <Sprite key={item.key} name={item.sprite} x={item.x} y={BASE_Y - size(item.sprite).h} />
          ))}
        </svg>

        {room.items.map((item) => {
          const { w, h } = size(item.sprite)
          return (
            <button
              key={item.key}
              type="button"
              className="furniture"
              disabled={busy}
              style={{ left: pct(item.x, W), top: pct(BASE_Y - h, H), width: pct(w, W), height: pct(h, H) }}
              onClick={() => useItem(item)}
              aria-label={`${item.label}: ${item.hint}`}
            >
              <span className="furniture-label">
                {item.label}
                <small>{item.hint}</small>
              </span>
            </button>
          )
        })}

        <button
          type="button"
          className={`room-pet mood-${pet.mood} ${hopping ? 'is-hopping' : ''}`}
          style={{ left: `${x}%` }}
          disabled={hopping}
          onClick={petThePet}
          onAnimationEnd={(e) => e.animationName === 'hop' && setHopping(false)}
          aria-label={`Pet ${pet.name}`}
        >
          {bubble && <span className="speech">{bubble}</span>}
          <span className={`room-pet-body ${facingRight ? 'facing-right' : ''}`}>
            <img src={spriteSrc} alt={`${pet.name} the ${pet.species}`} onError={() => setSpriteSrc(pet.sprite_url)} />
            <WornOutfit items={wornItems(pet)} />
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
      </div>
    </div>
  )
}
