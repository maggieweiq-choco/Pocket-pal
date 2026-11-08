import { useEffect, useRef, useState } from 'react'

const isNight = () => {
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6
}

// Phaser version of the room: walk with arrow keys / WASD, press E next to furniture.
// Phaser is loaded only when this component is shown, so other pages stay small.
export default function RoomGame({ pet, room, onInteract }) {
  const hostRef = useRef(null)
  const onInteractRef = useRef(onInteract)
  onInteractRef.current = onInteract
  const [status, setStatus] = useState('loading')
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    let game = null
    let cancelled = false
    setStatus('loading')
    import('../game/createRoomGame')
      .then(({ createRoomGame }) => {
        if (cancelled) return
        game = createRoomGame(hostRef.current, {
          spriteUrl: pet.sprite_url,
          room,
          night: isNight(),
          onInteract: (key) => onInteractRef.current?.(key)
        })
        setStatus('ready')
      })
      .catch(() => !cancelled && setStatus('error'))
    return () => {
      cancelled = true
      game?.destroy(true)
    }
    // Rebuild the scene when the pet or the room's look changes
  }, [pet.id, pet.sprite_url, room.wall_color, room.floor, room.wallpaper])

  return (
    <div className="room-game">
      <div
        ref={hostRef}
        className="room-game-canvas"
        tabIndex={0}
        aria-label={`${pet.name}'s room. Use the arrow keys to walk and E to use furniture.`}
        onMouseDown={() => hostRef.current?.focus()}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <p className="room-game-hint muted">
        {status === 'loading' && 'Loading the room…'}
        {status === 'error' && 'The game room could not load.'}
        {status === 'ready' &&
          (focused ? 'Arrow keys / WASD to walk · E to use furniture' : `Click the room to play with ${pet.name}`)}
      </p>
    </div>
  )
}
