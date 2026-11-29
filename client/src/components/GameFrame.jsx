import { useEffect, useRef, useState } from 'react'

// The Pocket Pal game (src/game, built as /game.html) runs in this frame.
// The game talks to the server on its own (same site, so the login cookie is sent);
// this component only passes messages between the game and the page around it.
// Message types are listed in src/game/net/server.ts.
const FROM_GAME = 'pocketpal-game'
const FROM_SITE = 'pocketpal-site'

export function sendToGame(frame, message) {
  frame?.contentWindow?.postMessage({ source: FROM_SITE, ...message }, window.location.origin)
}

export default function GameFrame({ petId, frameRef, onPet, onOpen }) {
  // Keep the latest handlers without re-adding the listener on every render
  const handlers = useRef({ onPet, onOpen })
  handlers.current = { onPet, onOpen }

  // "Full screen": the frame covers the whole window (handy on phones). Only the CSS changes,
  // so the game keeps running. (iPhone Safari has no real fullscreen for page elements.)
  const [expanded, setExpanded] = useState(false)
  useEffect(() => {
    if (!expanded) return
    const onKey = (e) => e.key === 'Escape' && setExpanded(false)
    window.addEventListener('keydown', onKey)
    document.body.classList.add('no-scroll')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('no-scroll')
    }
  }, [expanded])

  useEffect(() => {
    function onMessage(event) {
      if (event.origin !== window.location.origin || event.data?.source !== FROM_GAME) return
      if (event.data.type === 'pet') handlers.current.onPet?.(event.data.pet)
      if (event.data.type === 'open') handlers.current.onOpen?.(event.data.page)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return (
    <section className={`game-frame ${expanded ? 'expanded' : ''}`}>
      <iframe ref={frameRef} src={`/game.html?pet=${petId}`} title="Pocket Pal game" />
      <button
        className="game-expand"
        onClick={() => setExpanded(!expanded)}
        aria-label={expanded ? 'Exit full screen' : 'Full screen'}
        title={expanded ? 'Exit full screen (Esc)' : 'Full screen'}
      >
        {expanded ? '✕' : '⤢'}
      </button>
      {expanded && <p className="rotate-hint">↻ Turn your phone sideways for a bigger room</p>}
    </section>
  )
}
