import { useState } from 'react'
import { api } from '../api'
import { useApp } from '../AppContext'
import { useWorld } from '../hooks'
import { ACTIVITY_SCENES, WEATHER, weatherEffect } from '../constants'
import Modal from '../components/Modal'
import PetSprite from '../components/PetSprite'

function rewardText(activity) {
  const parts = []
  if (activity.max_coins) {
    parts.push(activity.min_coins === activity.max_coins
      ? `${activity.max_coins} coins`
      : `${activity.min_coins}–${activity.max_coins} coins`)
  }
  if (activity.reward_item_name) parts.push(activity.reward_item_name.toLowerCase())
  if (activity.happiness_reward) parts.push(`+${activity.happiness_reward} happiness`)
  parts.push(`${activity.xp_reward} XP`)
  return parts.join(' + ')
}

export default function GoOut() {
  const { pet, setPet, notify } = useApp()
  const { weather, activities } = useWorld(pet.id)
  const [busySlug, setBusySlug] = useState(null)
  const [result, setResult] = useState(null)

  async function go(activity) {
    setBusySlug(activity.slug)
    try {
      const { pet: updated, result: outcome } = await api.post(`/pets/${pet.id}/actions/${activity.slug}`)
      setPet(updated)
      setResult(outcome)
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setBusySlug(null)
    }
  }

  const weatherInfo = weather && WEATHER[weather.type]

  return (
    <>
      <h1 className="page-title">Go Out</h1>
      <section className="card summary-bar">
        <strong>{pet.name}</strong>
        <span>Energy {pet.energy}/100</span>
        <span>Coins {pet.coins}</span>
        {weatherInfo && (
          <span className="summary-weather">
            {weatherInfo.emoji} {weatherInfo.label}
            {weather.temperature != null && ` ${weather.temperature}°C`} today
          </span>
        )}
      </section>

      <div className="card-grid">
        {activities.map((activity) => {
          const effect = weather ? weatherEffect(activity, weather.type) : { blocked: false, text: '…' }
          const tooTired = pet.energy < activity.energy_cost
          const disabled = effect.blocked || tooTired || busySlug !== null
          return (
            <article key={activity.id} className={`card activity ${effect.blocked ? 'is-disabled' : ''}`}>
              <div className="scene">{ACTIVITY_SCENES[activity.slug] ?? '🗺️'}</div>
              <h3>{activity.name}</h3>
              <p className="small">⚡ Costs {activity.energy_cost} energy</p>
              <p className="small up">🪙 Earns {rewardText(activity)}</p>
              <span className="tag">{effect.text}</span>
              <button className="btn btn-primary" disabled={disabled} onClick={() => go(activity)}>
                {busySlug === activity.slug ? 'On the way…'
                  : effect.blocked ? 'Unavailable'
                  : tooTired ? `Needs ${activity.energy_cost} energy`
                  : 'Go!'}
              </button>
            </article>
          )
        })}
      </div>

      {result && (
        <Modal
          title={`${pet.name} is back from ${result.activity}!`}
          onClose={() => setResult(null)}
          actions={<button className="btn btn-primary" onClick={() => setResult(null)}>Nice!</button>}
        >
          <div className="result">
            <PetSprite pet={pet} size="small" />
            <ul>
              {result.coins > 0 && <li className="up">+{result.coins} coins (now {pet.coins})</li>}
              {result.item && <li>+{result.item.quantity} {result.item.name}</li>}
              {result.happiness > 0 && <li>+{result.happiness} happiness</li>}
              <li>{result.energy} energy</li>
              <li>+{result.xp} XP</li>
              {result.multiplier !== 1 && <li className="muted">Weather: x{result.multiplier} ({result.weather})</li>}
              {result.leveledUp && <li><strong>🎉 Level up! Now level {pet.level}</strong></li>}
            </ul>
          </div>
        </Modal>
      )}
    </>
  )
}
