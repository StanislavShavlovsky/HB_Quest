import type { ReactNode } from 'react'
import { hero, villain } from '../data/characters'

type Props = {
  onNewGame: () => void
  onContinue?: () => void
  hasSave?: boolean
  muted?: boolean
  onToggleMute?: () => void
}

export function MainMenu({ onNewGame, onContinue, hasSave, onToggleMute }: Props) {
  return (
    <div className="game-root menu-root">
      <div className="film-grain" aria-hidden="true" />
      <div className="menu-vignette" />
      <section className="thriller-menu">
        <p className="case-tag">CONFIDENTIAL · CASE FILE</p>
        <h1>
          Дело <span>26.06</span>
        </h1>
        <p className="menu-sub">Потерянный день рождения Никиты</p>
        <p className="menu-desc">
          Сначала — ночь, когда Архивариус взломал хранилище и украл 26 июня. Потом — расследование Никиты: 10 глав, финал и поздравления.
        </p>
        <div className="menu-portraits">
          <img src={hero.portrait} alt="Никита" />
          <span>VS</span>
          <img src={villain.portrait} alt="Архивариус" className="villain" />
        </div>
        <div className="menu-actions">
          {hasSave && onContinue && (
            <button type="button" className="game-btn" onClick={onContinue}>
              Продолжить расследование
            </button>
          )}
          <button type="button" className="game-btn primary" onClick={onNewGame}>
            {hasSave ? 'Новое дело' : 'Начать игру'}
          </button>
          {onToggleMute && (
            <button type="button" className="game-btn ghost" onClick={onToggleMute}>
              Музыка вкл/выкл
            </button>
          )}
        </div>
      </section>
    </div>
  )
}

export function GameHUD({
  act,
  actTitle,
  title,
  subtitle,
}: {
  act: number
  actTitle: string
  title: string
  subtitle?: string
}) {
  if (act <= 0) return null
  return (
    <header className="thriller-hud">
      <p className="case-tag">
        {actTitle || `Глава ${act}`}
      </p>
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </header>
  )
}

export function CutscenePanel({
  title,
  subtitle,
  lines,
  onNext,
}: {
  title: string
  subtitle?: string
  lines: { text: string; highlight?: boolean }[]
  onNext: () => void
}) {
  return (
    <section className="thriller-cutscene">
      {subtitle && <time>{subtitle}</time>}
      <h2>{title}</h2>
      <div className="cutscene-body">
        {lines.map((line) => (
          <p className={line.highlight ? 'urgent' : ''} key={line.text}>
            {line.text}
          </p>
        ))}
      </div>
      <button type="button" className="game-btn primary" onClick={onNext}>
        Дальше
      </button>
    </section>
  )
}

export function GameShell({ title, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="game-shell">
      <h3 className="shell-title">{title}</h3>
      <div className="shell-body">{children}</div>
    </section>
  )
}
