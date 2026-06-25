import { useCallback, useState } from 'react'
import type { CSSProperties } from 'react'
import { friends } from '../data/characters'
import { shuffle } from '../engine/keyboard'

type Card = (typeof friends)[0] & { uid: number; flipped: boolean; matched: boolean }

function buildDeck(): Card[] {
  return shuffle([...friends, ...friends]).map((f, i) => ({
    ...f,
    uid: i,
    flipped: false,
    matched: false,
  }))
}

type Props = { onWin: () => void }

export function MemoryGame({ onWin }: Props) {
  const [deck, setDeck] = useState<Card[]>(() => buildDeck())
  const [open, setOpen] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [done, setDone] = useState(false)

  const reshuffle = useCallback(() => {
    setDeck(buildDeck())
    setOpen([])
    setMoves(0)
    setDone(false)
  }, [])

  const flip = (uid: number) => {
    if (done) return
    const card = deck.find((c) => c.uid === uid)
    if (!card || card.flipped || card.matched || open.length >= 2) return

    const next = deck.map((c) => (c.uid === uid ? { ...c, flipped: true } : c))
    const nextOpen = [...open, uid]
    setDeck(next)
    setOpen(nextOpen)

    if (nextOpen.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = nextOpen.map((id) => next.find((c) => c.uid === id)!)
      window.setTimeout(() => {
        if (a.id === b.id) {
          const matched = next.map((c) => (c.id === a.id ? { ...c, matched: true, flipped: true } : c))
          setDeck(matched)
          if (matched.every((c) => c.matched)) {
            setDone(true)
            window.setTimeout(onWin, 800)
          }
        } else {
          setDeck(next.map((c) => (nextOpen.includes(c.uid) ? { ...c, flipped: false } : c)))
        }
        setOpen([])
      }, 700)
    }
  }

  return (
    <div className="memory-game">
      <div className="tank-hud">
        <span>Ходы: {moves}</span>
        <span>8 пар · каждый раз новая раскладка</span>
        <button type="button" className="game-btn ghost memory-shuffle" onClick={reshuffle}>
          Перемешать
        </button>
      </div>
      <div className="memory-grid memory-grid-8">
        {deck.map((card) => (
          <button
            key={card.uid}
            className={`memory-card ${card.flipped || card.matched ? 'open' : ''} ${card.matched ? 'matched' : ''}`}
            style={{ '--accent': card.color } as CSSProperties}
            onClick={() => flip(card.uid)}
          >
            {card.flipped || card.matched ? (
              <>
                <img src={card.portrait} alt={card.name} />
                <strong>{card.name}</strong>
              </>
            ) : (
              <span className="memory-back">?</span>
            )}
          </button>
        ))}
      </div>
      {done && <p className="mini-win">Память восстановлена!</p>}
    </div>
  )
}
