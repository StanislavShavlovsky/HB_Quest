import { useEffect, useRef, useState } from 'react'
import { mountClashRoyale } from './clashRoyaleEngine'

type Props = { onWin: () => void }

export function ClashGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const elixirFillRef = useRef<HTMLDivElement>(null)
  const elixirTextRef = useRef<HTMLSpanElement>(null)
  const cardsRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<HTMLSpanElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const [gameKey, setGameKey] = useState(0)
  const [overlay, setOverlay] = useState<'win' | 'lose' | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const elixirFill = elixirFillRef.current
    const elixirText = elixirTextRef.current
    const cardsContainer = cardsRef.current
    const timerEl = timerRef.current
    if (!canvas || !elixirFill || !elixirText || !cardsContainer || !timerEl) return

    setOverlay(null)
    if (hintRef.current) hintRef.current.textContent = 'Выбери карту → тапни на арену, чтобы поставить друзей'

    const cleanup = mountClashRoyale(
      canvas,
      { elixirFill, elixirText, cardsContainer, timerEl, hintEl: hintRef.current ?? undefined },
      {
        onWin: () => {
          setOverlay('win')
          window.setTimeout(onWin, 1400)
        },
        onLose: () => setOverlay('lose'),
      },
    )

    return cleanup
  }, [gameKey, onWin])

  return (
    <div className="clash-cr">
      <header className="clash-cr-header">
        <span className="clash-cr-enemy">Архивариус · Башня скуки</span>
        <span className="clash-cr-title">Clash of Friends</span>
        <span className="clash-cr-timer" ref={timerRef}>
          3:00
        </span>
      </header>

      <div className="clash-cr-arena">
        <canvas ref={canvasRef} width={400} height={560} />
        {overlay && (
          <div className="clash-cr-overlay">
            <h2>{overlay === 'win' ? 'Победа!' : 'Поражение'}</h2>
            <p>{overlay === 'win' ? 'Башня скуки уничтожена!' : 'Торт-база пала. Попробуй ещё раз!'}</p>
            {overlay === 'lose' && (
              <button className="game-btn primary" type="button" onClick={() => setGameKey((k) => k + 1)}>
                Играть снова
              </button>
            )}
          </div>
        )}
      </div>

      <div className="clash-cr-bottom">
        <div className="clash-cr-elixir">
          <div className="clash-cr-elixir-fill" ref={elixirFillRef} />
          <span ref={elixirTextRef}>5 / 10</span>
        </div>
        <div className="clash-cr-cards" ref={cardsRef} />
      </div>

      <p className="clash-cr-hint" ref={hintRef}>
        Выбери карту → тапни на арену, чтобы поставить друзей
      </p>
    </div>
  )
}
