import type { CSSProperties } from 'react'
import { friends } from '../data/characters'

type Props = { onRestart: () => void }

export function Garage({ onRestart }: Props) {
  return (
    <section className="garage-screen">
      <div className="garage-hero">
        <p className="menu-eyebrow">Финал · Object Nikita 26-06</p>
        <h2>Гараж поздравлений</h2>
        <p>Каждый друг оставил обзор техники — замени поле review в коде на настоящие поздравления.</p>
      </div>
      <article className="tech-passport">
        <h3>Паспорт машины</h3>
        <div><span>Год</span><strong>2006</strong></div>
        <div><span>Дата</span><strong>26 июня</strong></div>
        <div><span>Возраст</span><strong>20 лет</strong></div>
        <div><span>Класс</span><strong>Праздничный герой</strong></div>
      </article>
      <div className="review-grid">
        {friends.map((friend) => (
          <article className="review-card" style={{ '--accent': friend.color } as CSSProperties} key={friend.id}>
            <header>
              <span>{friend.emoji}</span>
              <div>
                <strong>{friend.name}</strong>
                <em>{friend.rarity} · {friend.group === 'family' ? 'Сестра' : friend.group === 'distant' ? 'Другой город' : 'Одноклассник'}</em>
              </div>
            </header>
            <h4>{friend.role}</h4>
            <div className="stat-bars">
              <Stat label="Сила" value={friend.power} color={friend.color} />
              <Stat label="Скорость" value={friend.speed} color={friend.color} />
              <Stat label="Харизма" value={friend.charisma} color={friend.color} />
            </div>
            <p>{friend.review}</p>
          </article>
        ))}
      </div>
      <div className="garage-ending">
        <h3>С днём рождения, Никита!</h3>
        <p>26 июня снова в календаре. Хроноед повержен, команда собрана, следующий уровень — твой.</p>
        <button className="menu-btn primary" onClick={onRestart}>Пройти заново</button>
      </div>
    </section>
  )
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="stat-row">
      <span>{label}</span>
      <i><b style={{ width: `${value}%`, background: color }} /></i>
      <strong>{value}</strong>
    </div>
  )
}
