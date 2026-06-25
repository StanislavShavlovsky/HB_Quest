import { useEffect, useRef, useState } from 'react'

type Phase = 'stream' | 'dossier' | 'purge' | 'won' | 'lost'
type Shard = { id: number; char: string; x: number; y: number; speed: number; rot: number }
type Props = { onWin: () => void }

const SHARD_CHARS = '26062006'.split('')
const TARGET_PACKETS = 12
const STREAM_TIME = 38
const CAL_STEPS = [
  { label: 'Июнь', check: (m: number) => m === 5 },
  { label: '26', check: (_m: number, d: number) => d === 26 },
  { label: '2006', check: (_m: number, _d: number, y: number) => y === 2006 },
]

export function DateStealGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<Phase>('stream')
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(STREAM_TIME)
  const [calStep, setCalStep] = useState(0)
  const [pickedMonth, setPickedMonth] = useState<number | null>(null)
  const [pickedDay, setPickedDay] = useState<number | null>(null)
  const [pickedYear, setPickedYear] = useState(2006)
  const [purge, setPurge] = useState(0)
  const [pulses, setPulses] = useState(0)
  const state = useRef({ aimX: 410, shards: [] as Shard[], score: 0, time: STREAM_TIME, id: 0 })
  const wonRef = useRef(false)

  useEffect(() => {
    if (phase !== 'stream') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = 820 * dpr
    canvas.height = 420 * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const onMove = (e: MouseEvent | TouchEvent) => {
      const rect = canvas.getBoundingClientRect()
      const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
      state.current.aimX = ((clientX - rect.left) / rect.width) * 820
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('touchmove', onMove as EventListener, { passive: true })

    let last = performance.now()
    let spawn = 0
    let sweep = 0
    let raf = 0
    let dt = 0.016

    const loop = (now: number) => {
      dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const s = state.current
      s.time -= dt
      setTimeLeft(Math.ceil(Math.max(0, s.time)))
      spawn += dt
      if (spawn > 0.28) {
        spawn = 0
        const char = SHARD_CHARS[Math.floor(Math.random() * SHARD_CHARS.length)]!
        s.shards.push({
          id: s.id++,
          char,
          x: 30 + Math.random() * 760,
          y: -20,
          speed: 55 + Math.random() * 50,
          rot: Math.random() * 6.28,
        })
      }

      s.shards.forEach((sh) => {
        sh.y += sh.speed * dt
        sh.rot += dt * 2
      })
      s.shards = s.shards.filter((sh) => {
        const dx = sh.x - s.aimX
        const dy = sh.y - 340
        if (dy > -12 && dy < 32 && Math.abs(dx) < 50) {
          s.score += 1
          setScore(s.score)
          return false
        }
        return sh.y < 440
      })

      if (s.score >= TARGET_PACKETS) {
        setPhase('dossier')
        setCalStep(0)
        setPickedMonth(null)
        setPickedDay(null)
        cancelAnimationFrame(raf)
        return
      }
      if (s.time <= 0 && s.score < TARGET_PACKETS) {
        setPhase('lost')
        cancelAnimationFrame(raf)
        return
      }

      ctx.fillStyle = '#0a0506'
      ctx.fillRect(0, 0, 820, 420)
      ctx.strokeStyle = 'rgba(196, 30, 58, 0.14)'
      ctx.lineWidth = 1
      for (let x = 0; x < 820; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, 420)
        ctx.stroke()
      }
      for (let y = 0; y < 420; y += 40) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(820, y)
        ctx.stroke()
      }
      sweep = (sweep + dt * 80) % 820
      ctx.fillStyle = 'rgba(196, 30, 58, 0.07)'
      ctx.fillRect(sweep, 0, 3, 420)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)'
      ctx.fillRect(0, 0, 820, 50)
      ctx.fillStyle = '#ff6b7a'
      ctx.font = '11px JetBrains Mono, monospace'
      ctx.fillText('INTERCEPT · DATA STREAM · TARGET: 26.06.2006', 16, 32)
      ctx.fillStyle = 'rgba(255, 107, 122, 0.55)'
      ctx.fillText(`PACKETS ${s.score}/${TARGET_PACKETS} · T-${Math.ceil(Math.max(0, s.time))}s`, 580, 32)

      s.shards.forEach((sh) => {
        ctx.save()
        ctx.translate(sh.x, sh.y)
        ctx.rotate(sh.rot)
        ctx.shadowColor = '#c41e3a'
        ctx.shadowBlur = 14
        ctx.fillStyle = '#ff5070'
        ctx.font = 'bold 16px JetBrains Mono, monospace'
        ctx.fillText(sh.char, -6, 6)
        ctx.restore()
      })
      ctx.shadowBlur = 0

      const ax = s.aimX
      ctx.strokeStyle = 'rgba(196, 30, 58, 0.85)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(ax, 340, 34, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(ax - 44, 340)
      ctx.lineTo(ax - 18, 340)
      ctx.moveTo(ax + 18, 340)
      ctx.lineTo(ax + 44, 340)
      ctx.moveTo(ax, 340 - 44)
      ctx.lineTo(ax, 340 - 18)
      ctx.moveTo(ax, 340 + 18)
      ctx.lineTo(ax, 340 + 44)
      ctx.stroke()
      ctx.fillStyle = 'rgba(196, 30, 58, 0.18)'
      ctx.fillRect(ax - 36, 328, 72, 24)

      raf = requestAnimationFrame(loop)
    }

    state.current = { aimX: 410, shards: [], score: 0, time: STREAM_TIME, id: 0 }
    setScore(0)
    setTimeLeft(STREAM_TIME)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('touchmove', onMove as EventListener)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'purge') return
    const drain = window.setInterval(() => {
      setPurge((p) => Math.max(0, p - 0.72))
    }, 100)
    return () => window.clearInterval(drain)
  }, [phase])

  useEffect(() => {
    if (phase === 'purge' && purge <= 0 && !wonRef.current) setPhase('lost')
  }, [phase, purge])

  const pickMonth = (m: number) => {
    setPickedMonth(m)
    if (calStep === 0 && CAL_STEPS[0]!.check(m)) setCalStep(1)
    else setCalStep(0)
  }

  const pickDay = (d: number) => {
    setPickedDay(d)
    if (calStep === 1 && pickedMonth !== null && CAL_STEPS[1]!.check(pickedMonth, d)) setCalStep(2)
    else if (calStep === 1) setCalStep(0)
  }

  const confirmTarget = () => {
    if (calStep !== 2 || pickedMonth === null || pickedDay === null) return
    if (!CAL_STEPS[2]!.check(pickedMonth, pickedDay, pickedYear)) return
    setPurge(40)
    setPulses(0)
    setPhase('purge')
  }

  const purgeTap = () => {
    if (phase !== 'purge') return
    setPurge((p) => {
      const next = Math.min(100, p + 8)
      if (next >= 100 && !wonRef.current) {
        wonRef.current = true
        setPhase('won')
        window.setTimeout(onWin, 1100)
      }
      return next
    })
    setPulses((g) => g + 1)
  }

  const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']

  const statusText =
    phase === 'stream'
      ? `Перехват ${score}/${TARGET_PACKETS} · ${timeLeft}с`
      : phase === 'dossier'
        ? `Цель ${calStep + 1}/3 · ${CAL_STEPS[calStep]?.label ?? '—'}`
        : phase === 'purge'
          ? `Удаление ${Math.floor(purge)}%`
          : phase === 'won'
            ? 'Запись стёрта'
            : 'Протокол восстановлен'

  return (
    <div className="spy-mission date-steal">
      <div className="spy-mission-scan" aria-hidden />
      <header className="spy-mission-head">
        <span className="spy-classified">CLASSIFIED · OP DATE-PURGE</span>
        <span className="spy-op">КРАЖА ДАТЫ</span>
        <span className="spy-status">{statusText}</span>
      </header>

      <div className="spy-mission-body">
        {phase === 'stream' && (
          <div className="spy-stream">
            <p className="spy-brief">Наведи перекрестие на пакеты — собери {TARGET_PACKETS} фрагментов записи.</p>
            <canvas ref={canvasRef} className="spy-canvas" />
          </div>
        )}

        {phase === 'dossier' && (
          <div className="spy-dossier">
            <p className="spy-brief">
              Досье цели — отметь дату для изъятия: <strong>{CAL_STEPS[calStep]?.label}</strong>
            </p>
            <div className="spy-dossier-file">
              <div className="spy-dossier-stamp">TARGET FILE</div>
              <p className="spy-dossier-name">SUBJECT: NIKITA · BIRTH RECORD</p>
              <div className="spy-dossier-grid date-months">
                {months.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    className={`spy-pick ${pickedMonth === i ? 'on' : ''}`}
                    onClick={() => pickMonth(i)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              {calStep >= 1 && (
                <div className="spy-dossier-grid date-days">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`spy-pick sm ${pickedDay === d ? 'on' : ''}`}
                      onClick={() => pickDay(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              )}
              {calStep >= 2 && (
                <div className="spy-year-row">
                  <button type="button" className="spy-pick sm" onClick={() => setPickedYear((y) => y - 1)}>
                    −
                  </button>
                  <strong>{pickedYear}</strong>
                  <button type="button" className="spy-pick sm" onClick={() => setPickedYear((y) => y + 1)}>
                    +
                  </button>
                  <button type="button" className="game-btn primary spy-action" onClick={confirmTarget}>
                    Подтвердить цель
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === 'purge' && (
          <div className="spy-purge">
            <p className="spy-brief">Запусти протокол безвозвратного удаления — не дай резервной копии восстановить запись.</p>
            <div className="spy-purge-screen">
              <p>&gt; rm -rf /calendar/nikita/26-06-2006</p>
              <p>&gt; wiping sectors... {Math.floor(purge)}%</p>
              <p className={purge > 50 ? 'ghost' : ''}>&gt; backup daemon: retry in 3s</p>
              <div className="spy-purge-date">
                <span className={purge > 55 ? 'ghost' : ''}>26</span>
                <span className={purge > 30 ? 'ghost' : ''}>JUN</span>
                <span className={purge > 8 ? 'ghost' : ''}>2006</span>
              </div>
            </div>
            <button type="button" className="game-btn primary spy-action" onPointerDown={purgeTap}>
              Подавить восстановление
            </button>
            <div className="spy-bar danger">
              <i style={{ width: `${purge}%` }} />
            </div>
            <p className="spy-muted">Импульсов: {pulses}</p>
          </div>
        )}

        {phase === 'won' && <p className="spy-win">26 июня удалено из архива. Следов не осталось.</p>}
        {phase === 'lost' && (
          <div className="spy-fail">
            <p>Резервный протокол восстановил запись. Операция провалена.</p>
            <button
              type="button"
              className="game-btn"
              onClick={() => {
                wonRef.current = false
                setPhase('stream')
              }}
            >
              Повторить операцию
            </button>
          </div>
        )}
      </div>

      <footer className="spy-mission-foot">
        <span>CHANNEL: ENCRYPTED</span>
        <span>AGENT: ARCHIVIST</span>
        <span>TARGET: 26.06.2006</span>
      </footer>
    </div>
  )
}
