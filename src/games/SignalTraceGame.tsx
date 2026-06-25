import { useEffect, useState } from 'react'
import { friends } from '../data/characters'
import { shuffle } from '../engine/keyboard'

type Node = { id: string; name: string; portrait: string }
type Phase = 'intro' | 'memorize' | 'play' | 'won' | 'lost'

function buildRound() {
  const code = shuffle([...friends]).map((f) => ({
    id: f.id,
    name: f.name,
    portrait: f.portrait,
  }))
  return {
    target: code.map((n) => n.id),
    code,
    gridNodes: shuffle(code),
  }
}

const MEMORIZE_SEC = 8
const PLAY_SEC = 60

type Props = { onWin: () => void }

export function SignalTraceGame({ onWin }: Props) {
  const [round, setRound] = useState(() => buildRound())
  const [phase, setPhase] = useState<Phase>('intro')
  const [order, setOrder] = useState<string[]>([])
  const [timeLeft, setTimeLeft] = useState(PLAY_SEC)
  const [memLeft, setMemLeft] = useState(MEMORIZE_SEC)
  const [flash, setFlash] = useState<'ok' | 'fail' | null>(null)

  const { target, code, gridNodes } = round

  useEffect(() => {
    if (phase !== 'play') return
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('lost')
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'memorize') return
    if (memLeft <= 0) {
      setPhase('play')
      setTimeLeft(PLAY_SEC)
      return
    }
    const t = window.setTimeout(() => setMemLeft((s) => s - 1), 1000)
    return () => window.clearTimeout(t)
  }, [phase, memLeft])

  const tap = (id: string) => {
    if (phase !== 'play') return
    const next = [...order, id]
    if (target[next.length - 1] !== id) {
      setOrder([])
      setFlash('fail')
      window.setTimeout(() => setFlash(null), 400)
      return
    }
    setOrder(next)
    setFlash('ok')
    window.setTimeout(() => setFlash(null), 200)
    if (next.length === target.length) {
      setPhase('won')
      window.setTimeout(onWin, 800)
    }
  }

  const begin = () => {
    const next = buildRound()
    setRound(next)
    setOrder([])
    setMemLeft(MEMORIZE_SEC)
    setTimeLeft(PLAY_SEC)
    setFlash(null)
    setPhase('memorize')
  }

  const retry = () => begin()

  return (
    <div className={`signal-game ${flash ? `signal-flash-${flash}` : ''}`}>
      <div className="signal-hud">
        <span>Узлы: {order.length}/{target.length}</span>
        {phase === 'memorize' && <span className="signal-mem">Запоминай: {memLeft}с</span>}
        {phase === 'play' && <span>Время: {timeLeft}с</span>}
      </div>

      {phase === 'intro' && (
        <div className="signal-intro">
          <p>
            Сначала запомни <strong>комбинацию из 8 друзей</strong> — она покажется по порядку. Потом карточки
            перемешаются, и нужно нажать их в том же порядке.
          </p>
          <button type="button" className="game-btn primary" onClick={begin}>
            Начать расшифровку
          </button>
        </div>
      )}

      {phase === 'memorize' && (
        <div className="signal-memorize">
          <p className="signal-mem-title">Запомни комбинацию</p>
          <ol className="signal-code">
            {code.map((n, i) => (
              <li key={n.id}>
                <img src={n.portrait} alt={n.name} />
                <span>{n.name}</span>
              </li>
            ))}
          </ol>
          <p className="signal-mem-wait">Через {memLeft}с карточки перемешаются…</p>
        </div>
      )}

      {phase === 'play' && (
        <>
          <p className="signal-shuffled-note">Карточки перемешаны — жми в запомненном порядке</p>
          <div className="signal-grid signal-grid-8">
            {gridNodes.map((n) => (
              <button
                key={n.id}
                type="button"
                className={`signal-node ${order.includes(n.id) ? 'done' : ''}`}
                onClick={() => tap(n.id)}
              >
                <img src={n.portrait} alt={n.name} />
                <span>{n.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {phase === 'won' && <p className="signal-win">Сигнал 26.06 восстановлен</p>}

      {phase === 'lost' && (
        <div className="signal-intro">
          <p>Время вышло. Запомни новую комбинацию и попробуй снова.</p>
          <button type="button" className="game-btn" onClick={retry}>
            Заново
          </button>
        </div>
      )}
    </div>
  )
}
