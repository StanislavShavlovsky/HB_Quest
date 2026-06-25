import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { rhythmLane } from '../engine/keyboard'
import { AUDIO } from '../data/assets'

const LANES = 4
const KEY_LABELS = ['A', 'S', 'D', 'F']
const LANE_NAMES = ['Удар', 'Бас', 'Синт', 'Салют']
const LANE_COLORS = ['#ff3d5a', '#a855ff', '#ffd24a', '#4ade80']
const LANE_GLOW = ['#ff7090', '#c084fc', '#ffe08a', '#86efac']
const HIT_WINDOW = 0.28
const FALL_TIME = 2.4
const SONG_LENGTH = 55
const WIN_HITS = 42
const VIBE_START = 100
const VIBE_MISS = 1
const VIBE_HIT = 4
const VIBE_PERFECT = 7

type Note = { id: number; time: number; lane: number }
type Particle = { x: number; y: number; vx: number; vy: number; life: number; color: string; size: number }
type Judgment = { text: string; x: number; y: number; life: number; color: string; scale: number }

function buildChart(): Note[] {
  const notes: Note[] = []
  let id = 0
  let t = 1.8
  while (t < SONG_LENGTH - 1) {
    const lane = Math.floor(Math.random() * 4)
    notes.push({ id: id++, time: t, lane })
    t += 0.72 + Math.random() * 0.35
    if (Math.random() > 0.55) {
      const lane2 = (lane + 1 + Math.floor(Math.random() * 2)) % 4
      notes.push({ id: id++, time: t + 0.08, lane: lane2 })
    }
  }
  return notes.sort((a, b) => a.time - b.time)
}

function judgeHit(dt: number): { label: string; color: string; mult: number } {
  const abs = Math.abs(dt)
  if (abs <= 0.07) return { label: 'PERFECT', color: '#ffd24a', mult: 1.5 }
  if (abs <= 0.15) return { label: 'GREAT', color: '#86efac', mult: 1.2 }
  return { label: 'GOOD', color: '#93c5fd', mult: 1 }
}

type Props = { onWin: () => void }

export function RhythmGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const chart = useRef(buildChart())
  const hitNotes = useRef(new Set<number>())
  const gameStart = useRef(0)
  const particlesRef = useRef<Particle[]>([])
  const judgmentsRef = useRef<Judgment[]>([])
  const statsRef = useRef({ hits: 0, combo: 0, score: 0, rock: VIBE_START, status: 'ready' as 'ready' | 'playing' | 'won' | 'lost' })
  const uiSyncRef = useRef({ rock: VIBE_START, combo: 0 })

  const [started, setStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [hits, setHits] = useState(0)
  const [rockMeter, setRockMeter] = useState(VIBE_START)
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready')
  const [flashLane, setFlashLane] = useState<number | null>(null)
  const [lastJudge, setLastJudge] = useState('')
  const flashLaneRef = useRef<number | null>(null)
  flashLaneRef.current = flashLane

  const syncHud = useCallback((force = false) => {
    const s = statsRef.current
    if (force || s.rock !== uiSyncRef.current.rock) {
      uiSyncRef.current.rock = s.rock
      setRockMeter(s.rock)
    }
    if (force || s.combo !== uiSyncRef.current.combo) {
      uiSyncRef.current.combo = s.combo
      setCombo(s.combo)
    }
  }, [])

  const getTime = () => {
    if (gameStart.current <= 0) return 0
    return (performance.now() - gameStart.current) / 1000
  }

  const spawnHitFx = (lane: number, hitY: number, laneW: number, w: number, label: string, color: string) => {
    const x = lane * laneW + laneW / 2
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.4
      const sp = 2 + Math.random() * 5
      particlesRef.current.push({
        x,
        y: hitY,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2,
        life: 1,
        color: LANE_COLORS[lane],
        size: 2 + Math.random() * 3,
      })
    }
    judgmentsRef.current.push({
      text: label,
      x: w / 2,
      y: hitY - 52,
      life: 1,
      color,
      scale: label === 'PERFECT' ? 1.15 : 1,
    })
  }

  const hitLane = useCallback((lane: number) => {
    if (statsRef.current.status !== 'playing') return
    const t = getTime()
    const candidates = chart.current.filter(
      (n) => !hitNotes.current.has(n.id) && n.lane === lane && Math.abs(n.time - t) <= HIT_WINDOW,
    )
    if (!candidates.length) return

    const best = candidates.reduce((a, b) => (Math.abs(a.time - t) < Math.abs(b.time - t) ? a : b))
    const timing = judgeHit(best.time - t)
    hitNotes.current.add(best.id)
    statsRef.current.hits += 1
    statsRef.current.combo += 1
    statsRef.current.score += Math.round((100 + statsRef.current.combo * 8) * timing.mult)
    statsRef.current.rock = Math.min(100, statsRef.current.rock + (timing.label === 'PERFECT' ? VIBE_PERFECT : VIBE_HIT))
    setScore(statsRef.current.score)
    setHits(statsRef.current.hits)
    syncHud(true)
    setFlashLane(lane)
    setLastJudge(timing.label)
    const canvas = canvasRef.current
    if (canvas) {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      const laneW = w / LANES
      const hitY = h * 0.78
      spawnHitFx(lane, hitY, laneW, w, timing.label, timing.color)
    }
    window.setTimeout(() => setFlashLane(null), 140)
    window.setTimeout(() => setLastJudge(''), 480)
  }, [syncHud])

  const hitLaneRef = useRef(hitLane)
  hitLaneRef.current = hitLane

  const startGame = async () => {
    chart.current = buildChart()
    hitNotes.current.clear()
    particlesRef.current = []
    judgmentsRef.current = []
    statsRef.current = { hits: 0, combo: 0, score: 0, rock: VIBE_START, status: 'playing' }
    uiSyncRef.current = { rock: VIBE_START, combo: 0 }
    setScore(0)
    setCombo(0)
    setHits(0)
    setRockMeter(VIBE_START)
    setStatus('playing')
    setLastJudge('')
    gameStart.current = performance.now()
    setStarted(true)

    const audio = audioRef.current
    if (audio) {
      audio.currentTime = 0
      try {
        await audio.play()
      } catch {
        /* музыка опциональна */
      }
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const lane = rhythmLane(e)
      if (lane >= 0) {
        e.preventDefault()
        hitLaneRef.current(lane)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!started) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const audio = audioRef.current
    let beatT = 0

    const resize = () => {
      const rect = canvas.parentElement!.getBoundingClientRect()
      canvas.width = rect.width * devicePixelRatio
      canvas.height = rect.height * devicePixelRatio
      canvas.style.width = `${rect.width}px`
      canvas.style.height = `${rect.height}px`
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    const draw = () => {
      const w = canvas.width / devicePixelRatio
      const h = canvas.height / devicePixelRatio
      const t = getTime()
      const laneW = w / LANES
      const topY = 36
      const hitY = h * 0.78
      const pad = 6
      beatT += 0.016
      const beat = 0.5 + Math.sin(beatT * 8.5) * 0.5

      ctx.clearRect(0, 0, w, h)

      const bg = ctx.createLinearGradient(0, 0, w, h)
      bg.addColorStop(0, '#120818')
      bg.addColorStop(0.45, '#0c0814')
      bg.addColorStop(1, '#06060a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      ctx.fillStyle = `rgba(255, 210, 74, ${0.03 + beat * 0.04})`
      ctx.fillRect(0, 0, w, h)

      for (let row = 0; row < 8; row++) {
        const gy = topY + ((hitY - topY) / 8) * row
        ctx.strokeStyle = `rgba(255,255,255,${0.025 + (row % 2) * 0.015})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(pad, gy)
        ctx.lineTo(w - pad, gy)
        ctx.stroke()
      }

      for (let i = 0; i < LANES; i++) {
        const x = i * laneW
        const topInset = laneW * 0.22
        const botInset = pad
        const flash = flashLaneRef.current === i

        ctx.beginPath()
        ctx.moveTo(x + topInset, topY)
        ctx.lineTo(x + laneW - topInset, topY)
        ctx.lineTo(x + laneW - botInset, hitY + 40)
        ctx.lineTo(x + botInset, hitY + 40)
        ctx.closePath()

        const lg = ctx.createLinearGradient(x, topY, x, hitY)
        lg.addColorStop(0, flash ? `${LANE_COLORS[i]}33` : `${LANE_COLORS[i]}08`)
        lg.addColorStop(1, flash ? `${LANE_COLORS[i]}55` : `${LANE_COLORS[i]}18`)
        ctx.fillStyle = lg
        ctx.fill()

        ctx.strokeStyle = flash ? LANE_GLOW[i] : `${LANE_COLORS[i]}44`
        ctx.lineWidth = flash ? 2.5 : 1
        ctx.stroke()

        if (i > 0) {
          ctx.strokeStyle = 'rgba(255,255,255,0.06)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(x, topY - 8)
          ctx.lineTo(x + laneW * 0.08, hitY + 44)
          ctx.stroke()
        }
      }

      ctx.save()
      ctx.shadowColor = '#ff5070'
      ctx.shadowBlur = 22 + beat * 18
      ctx.strokeStyle = '#ff5070'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(pad, hitY)
      ctx.lineTo(w - pad, hitY)
      ctx.stroke()

      ctx.fillStyle = 'rgba(255, 61, 90, 0.12)'
      ctx.fillRect(pad, hitY - 3, w - pad * 2, 6)

      ctx.shadowBlur = 0
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 11px JetBrains Mono, monospace'
      ctx.textAlign = 'center'
      ctx.fillText('26 · 06 · HIT', w / 2, hitY - 10)
      ctx.restore()

      chart.current.forEach((note) => {
        if (hitNotes.current.has(note.id)) return
        const dt = note.time - t
        if (dt < -0.4 || dt > FALL_TIME) return
        const progress = 1 - dt / FALL_TIME
        const y = topY + (hitY - topY) * progress
        const laneCenter = note.lane * laneW + laneW / 2
        const spread = laneW * (0.28 + progress * 0.38)
        const x = laneCenter
        const size = 10 + progress * 10

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(Math.PI / 4)
        ctx.shadowColor = LANE_GLOW[note.lane]
        ctx.shadowBlur = 16 + progress * 10
        ctx.fillStyle = LANE_COLORS[note.lane]
        ctx.fillRect(-size / 2, -size / 2, size, size)
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.strokeRect(-size / 2, -size / 2, size, size)
        ctx.shadowBlur = 0

        ctx.strokeStyle = `${LANE_COLORS[note.lane]}66`
        ctx.lineWidth = 1
        ctx.strokeRect(-size / 2 - 5, -size / 2 - 5, size + 10, size + 10)
        ctx.restore()

        if (progress > 0.88) {
          ctx.beginPath()
          ctx.arc(x, y, size + 8 + beat * 4, 0, Math.PI * 2)
          ctx.strokeStyle = `${LANE_COLORS[note.lane]}${Math.round(40 + beat * 40).toString(16)}`
          ctx.lineWidth = 2
          ctx.stroke()
        }
      })

      for (let i = 0; i < LANES; i++) {
        const x = i * laneW + laneW / 2
        const active = flashLaneRef.current === i
        ctx.beginPath()
        ctx.arc(x, hitY + 38, active ? 30 : 26, 0, Math.PI * 2)
        ctx.fillStyle = active ? `${LANE_COLORS[i]}55` : 'rgba(0,0,0,0.55)'
        ctx.fill()
        ctx.strokeStyle = active ? LANE_GLOW[i] : LANE_COLORS[i]
        ctx.lineWidth = active ? 4 : 2.5
        ctx.stroke()

        if (active) {
          ctx.beginPath()
          ctx.arc(x, hitY + 38, 34 + beat * 6, 0, Math.PI * 2)
          ctx.strokeStyle = `${LANE_COLORS[i]}88`
          ctx.lineWidth = 2
          ctx.stroke()
        }

        ctx.fillStyle = '#fff'
        ctx.font = `bold ${active ? 17 : 15}px JetBrains Mono, monospace`
        ctx.textAlign = 'center'
        ctx.fillText(KEY_LABELS[i], x, hitY + 44)
      }

      particlesRef.current = particlesRef.current
        .map((p) => ({
          ...p,
          x: p.x + p.vx,
          y: p.y + p.vy,
          vy: p.vy + 0.12,
          life: p.life - 0.035,
        }))
        .filter((p) => p.life > 0)

      particlesRef.current.forEach((p) => {
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1

      judgmentsRef.current = judgmentsRef.current
        .map((j) => ({ ...j, y: j.y - 1.2, life: j.life - 0.022, scale: j.scale * 0.998 }))
        .filter((j) => j.life > 0)

      judgmentsRef.current.forEach((j) => {
        ctx.save()
        ctx.globalAlpha = j.life
        ctx.translate(j.x, j.y)
        ctx.scale(j.scale, j.scale)
        ctx.font = `800 ${j.text === 'PERFECT' ? 28 : 22}px Manrope, sans-serif`
        ctx.textAlign = 'center'
        ctx.shadowColor = j.color
        ctx.shadowBlur = 16
        ctx.fillStyle = j.color
        ctx.fillText(j.text, 0, 0)
        ctx.restore()
      })

      chart.current.forEach((note) => {
        if (hitNotes.current.has(note.id)) return
        if (note.time < t - 0.4) {
          hitNotes.current.add(note.id)
          statsRef.current.combo = 0
          statsRef.current.rock = Math.max(0, statsRef.current.rock - VIBE_MISS)
          syncHud()
          judgmentsRef.current.push({
            text: 'MISS',
            x: note.lane * laneW + laneW / 2,
            y: hitY - 30,
            life: 0.9,
            color: '#ff6b7a',
            scale: 0.95,
          })
        }
      })

      if (statsRef.current.status === 'playing') {
        if (statsRef.current.hits >= WIN_HITS) {
          statsRef.current.status = 'won'
          setStatus('won')
          audio?.pause()
          window.setTimeout(onWin, 1000)
        } else if (t >= SONG_LENGTH - 0.3) {
          statsRef.current.status = 'lost'
          setStatus('lost')
          audio?.pause()
        }
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [started, onWin, syncHud])

  const retry = () => {
    audioRef.current?.pause()
    gameStart.current = 0
    particlesRef.current = []
    judgmentsRef.current = []
    setStarted(false)
    setStatus('ready')
  }

  const vibeClass = rockMeter >= 70 ? 'high' : rockMeter >= 40 ? 'mid' : 'low'

  return (
    <div className="rhythm-game">
      <audio ref={audioRef} src={AUDIO.rhythm} preload="auto" />

      <header className="rhythm-header">
        <div className="rhythm-title-block">
          <span className="rhythm-eyebrow">Финальный salute</span>
          <h2 className="rhythm-title">Ритм 26.06</h2>
        </div>
        <div className={`rhythm-combo-banner ${combo >= 5 ? 'visible' : ''}`} aria-hidden={combo < 5}>
          <span>COMBO</span>
          <strong>×{combo || 0}</strong>
        </div>
      </header>

      <div className="rhythm-hud">
        <div className="rhythm-stat">
          <span className="rhythm-stat-label">Очки</span>
          <strong>{score.toLocaleString('ru-RU')}</strong>
        </div>
        <div className="rhythm-stat">
          <span className="rhythm-stat-label">Попадания</span>
          <strong>{hits}<em>/{WIN_HITS}</em></strong>
        </div>
        <div className="rhythm-stat">
          <span className="rhythm-stat-label">Комбо</span>
          <strong className={combo >= 10 ? 'rhythm-stat-hot' : ''}>×{combo}</strong>
        </div>
        <div className={`rhythm-stat rhythm-vibe ${vibeClass}`}>
          <span className="rhythm-stat-label">Vibe</span>
          <div className="rhythm-vibe-bar">
            <i style={{ width: `${rockMeter}%` }} />
          </div>
          <strong>{rockMeter}%</strong>
        </div>
      </div>

      <div className={`rhythm-judge-slot rhythm-judge-${lastJudge ? lastJudge.toLowerCase() : 'idle'}`}>
        {lastJudge || '\u00A0'}
      </div>

      <div className="rhythm-stage">
        <div className="rhythm-canvas-wrap" tabIndex={0}>
          <canvas ref={canvasRef} />
          {status === 'ready' && (
            <div className="rhythm-start">
              <div className="rhythm-start-glow" />
              <p className="rhythm-start-kicker">Зона «Празднование»</p>
              <h3>Синхронизируй ритм</h3>
              <p className="rhythm-tip">
                Ромбы падают по четырём дорожкам — жми <strong>A S D F</strong> (или стрелки / 1 2 3 4),
                когда нота касается линии <span className="rhythm-hit-tag">26 · 06</span>
              </p>
              <button className="rhythm-play-btn" type="button" onClick={startGame}>
                ▶ Начать salute
              </button>
              <small>На телефоне — жми цветные клавиши внизу</small>
            </div>
          )}
          {status === 'lost' && (
            <div className="rhythm-start rhythm-start-fail">
              <p className="rhythm-start-kicker">Не хватило попаданий</p>
              <h3>Ещё один заход?</h3>
              <p className="rhythm-tip">Нужно {WIN_HITS} попаданий до конца трека — промахи по vibe не выбивают из игры</p>
              <button className="rhythm-play-btn" type="button" onClick={retry}>
                ↺ Ещё раз
              </button>
            </div>
          )}
          {status === 'won' && (
            <div className="rhythm-start rhythm-start-won">
              <div className="rhythm-win-burst">🎉</div>
              <h3>Ритм возвращён!</h3>
              <p>26 июня снова звучит</p>
            </div>
          )}
        </div>

        <div className="rhythm-keys rhythm-keys-4">
          {KEY_LABELS.map((k, i) => (
            <button
              key={k}
              type="button"
              className={`rhythm-key rhythm-key-${i} ${flashLane === i ? 'active' : ''}`}
              style={{ '--lane': LANE_COLORS[i], '--lane-glow': LANE_GLOW[i] } as CSSProperties}
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault()
                hitLane(i)
              }}
              onTouchStart={(e) => e.preventDefault()}
            >
              <span className="rhythm-key-label">{k}</span>
              <span className="rhythm-key-name">{LANE_NAMES[i]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
