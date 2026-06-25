import { useEffect, useRef, useState } from 'react'
import { mountWorldOfTanks } from './worldOfTanksEngine'

type Props = { onWin: () => void }

export function TankGame({ onWin }: Props) {
  const gameRef = useRef<HTMLCanvasElement>(null)
  const minimapRef = useRef<HTMLCanvasElement>(null)
  const hpFillRef = useRef<HTMLDivElement>(null)
  const hpTextRef = useRef<HTMLSpanElement>(null)
  const reloadFillRef = useRef<HTMLDivElement>(null)
  const reloadLabelRef = useRef<HTMLSpanElement>(null)
  const killsRef = useRef<HTMLSpanElement>(null)
  const totalRef = useRef<HTMLSpanElement>(null)
  const focusHintRef = useRef<HTMLDivElement>(null)
  const onWinRef = useRef(onWin)
  const winTimerRef = useRef<number | null>(null)
  const wonRef = useRef(false)

  const [gameKey, setGameKey] = useState(0)
  const [overlay, setOverlay] = useState<'win' | 'lose' | null>(null)
  const [mounted, setMounted] = useState(false)

  onWinRef.current = onWin

  useEffect(() => {
    wonRef.current = false
    const t = window.setTimeout(() => setMounted(true), 50)
    return () => window.clearTimeout(t)
  }, [gameKey])

  useEffect(() => {
    return () => {
      if (winTimerRef.current !== null) {
        window.clearTimeout(winTimerRef.current)
        winTimerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!mounted) return
    const gameCanvas = gameRef.current
    const minimapCanvas = minimapRef.current
    const hpFill = hpFillRef.current
    const hpText = hpTextRef.current
    const reloadFill = reloadFillRef.current
    const reloadLabel = reloadLabelRef.current
    const killsEl = killsRef.current
    const totalEl = totalRef.current
    if (!gameCanvas || !minimapCanvas || !hpFill || !hpText || !reloadFill || !reloadLabel || !killsEl || !totalEl) {
      return
    }

    if (!wonRef.current) setOverlay(null)
    totalEl.textContent = '3'

    let cleanup: (() => void) | undefined
    const frame = requestAnimationFrame(() => {
      cleanup = mountWorldOfTanks(
        gameCanvas,
        minimapCanvas,
        { hpFill, hpText, reloadFill, reloadLabel, killsEl, totalEl, focusHint: focusHintRef.current ?? undefined },
        {
          onWin: () => {
            if (wonRef.current) return
            wonRef.current = true
            setOverlay('win')
            if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current)
            winTimerRef.current = window.setTimeout(() => {
              winTimerRef.current = null
              onWinRef.current()
            }, 1100)
          },
          onLose: () => {
            if (wonRef.current) return
            setOverlay('lose')
          },
        },
      )
      gameCanvas.focus()
    })

    return () => {
      cancelAnimationFrame(frame)
      cleanup?.()
    }
  }, [gameKey, mounted])

  return (
    <div className="tank-cr">
      <header className="tank-cr-header">
        <span className="tank-cr-title">Object 26-06</span>
        <span className="tank-cr-kills">
          Убито: <strong ref={killsRef}>0</strong> / <strong ref={totalRef}>3</strong>
        </span>
      </header>

      <div className="tank-cr-wrap">
        <canvas ref={gameRef} width={900} height={600} tabIndex={0} />
        <canvas ref={minimapRef} className="tank-cr-minimap" width={140} height={94} />

        <div className="tank-cr-hud">
          <div className="tank-cr-hp">
            <div className="tank-cr-hp-fill" ref={hpFillRef} />
            <span ref={hpTextRef}>1000 / 1000</span>
          </div>
          <div className="tank-cr-reload">
            <div className="tank-cr-reload-fill" ref={reloadFillRef} />
          </div>
          <span className="tank-cr-reload-label" ref={reloadLabelRef}>
            Готов
          </span>
        </div>

        <div className="tank-cr-controls">WASD — езда · мышь — башня · ЛКМ — выстрел</div>

        <div className="tank-cr-focus" ref={focusHintRef}>
          <p>Кликни по полю боя для управления</p>
          <p>WASD или стрелки — движение</p>
        </div>

        {overlay && (
          <div className="tank-cr-overlay">
            <h2>{overlay === 'win' ? 'Победа!' : 'Танк подбит'}</h2>
            <p>{overlay === 'win' ? 'Андрей одобряет: идеальный бой!' : 'Отступи и попробуй снова!'}</p>
            {overlay === 'win' && (
              <button type="button" className="game-btn primary" onClick={() => onWinRef.current()}>
                Продолжить ▶
              </button>
            )}
            {overlay === 'lose' && (
              <button className="game-btn primary" type="button" onClick={() => setGameKey((k) => k + 1)}>
                Новый бой
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
