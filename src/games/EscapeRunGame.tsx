import { useEffect, useRef, useState } from 'react'
import { isLeft, isRight } from '../engine/keyboard'

const W = 380
const H = 520
const LANES = 3
const PLAYER_Y = H - 72
const RUN_SPEED_MIN = 118
const RUN_SPEED_MAX = 198
const FALL_SPEED_MIN = 368
const FALL_SPEED_MAX = 528
const WIN_DIST = 4300
const SPAWN_INTERVAL_START = 1.22
const SPAWN_INTERVAL_END = 0.72
const COMBO_SPAWN_FROM = 0.28

type Wall = { id: number; lane: number; y: number; w: number; h: number }
type Shard = { id: number; lane: number; y: number; taken: boolean }

type GameState = {
  lane: number
  dist: number
  hp: number
  fr: number
  invuln: number
  walls: Wall[]
  shards: Shard[]
  spawnT: number
  nextId: number
  pulse: number
  lastLane: number
}

function laneX(lane: number, w = W): number {
  const pad = 52
  const span = (w - pad * 2) / (LANES - 1)
  return pad + lane * span
}

function difficulty(dist: number): number {
  return Math.min(1, dist / WIN_DIST)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function drawScene(ctx: CanvasRenderingContext2D, s: GameState) {
  const w = W
  const h = H

  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#1a0a22')
  bg.addColorStop(0.45, '#0e0818')
  bg.addColorStop(1, '#08060c')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = 'rgba(196,30,58,0.04)'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(w, 0)
  ctx.lineTo(w - 40, h - 40)
  ctx.lineTo(40, h - 40)
  ctx.closePath()
  ctx.fill()

  for (let i = 0; i < 5; i++) {
    const y = ((s.dist * 0.15 + i * 90) % (h - 80)) + 40
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + i * 0.01})`
    ctx.beginPath()
    ctx.moveTo(30, y)
    ctx.lineTo(w - 30, y)
    ctx.stroke()
  }

  for (let lane = 0; lane < LANES; lane++) {
    const cx = laneX(lane, w)
    const active = lane === s.lane
    ctx.strokeStyle = active ? 'rgba(196,30,58,0.55)' : 'rgba(255,255,255,0.06)'
    ctx.lineWidth = active ? 2 : 1
    ctx.beginPath()
    ctx.moveTo(cx, 0)
    ctx.lineTo(cx, h - 36)
    ctx.stroke()
    if (active) {
      ctx.fillStyle = 'rgba(196,30,58,0.06)'
      ctx.fillRect(cx - 38, 0, 76, h - 36)
    }
  }

  s.walls.forEach((wall) => {
    const cx = laneX(wall.lane, w)
    const x = cx - wall.w / 2
    const y = wall.y

    if (y < 100) {
      ctx.fillStyle = 'rgba(196,30,58,0.18)'
      ctx.fillRect(x - 4, 0, wall.w + 8, 32)
    }

    ctx.shadowColor = '#c41e3a'
    ctx.shadowBlur = y < 200 ? 16 : 8
    const g = ctx.createLinearGradient(x, y, x, y + wall.h)
    g.addColorStop(0, '#4a1525')
    g.addColorStop(0.5, '#8b1a30')
    g.addColorStop(1, '#c41e3a')
    ctx.fillStyle = g
    ctx.fillRect(x, y, wall.w, wall.h)
    ctx.strokeStyle = 'rgba(255,120,120,0.6)'
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, wall.w, wall.h)
    ctx.shadowBlur = 0

    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.fillRect(x + 6, y + 8, wall.w - 12, 8)
  })

  s.shards.forEach((sh) => {
    if (sh.taken) return
    const cx = laneX(sh.lane, w)
    ctx.shadowColor = '#c9a227'
    ctx.shadowBlur = 12
    ctx.fillStyle = '#c9a227'
    ctx.beginPath()
    ctx.arc(cx, sh.y, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  })

  const floorG = ctx.createLinearGradient(0, PLAYER_Y + 10, 0, h)
  floorG.addColorStop(0, 'rgba(30,20,40,0.9)')
  floorG.addColorStop(1, '#0a0a0c')
  ctx.fillStyle = floorG
  ctx.fillRect(0, PLAYER_Y + 8, w, h - PLAYER_Y)

  ctx.strokeStyle = 'rgba(196,30,58,0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, PLAYER_Y + 8)
  ctx.lineTo(w, PLAYER_Y + 8)
  ctx.stroke()

  const px = laneX(s.lane, w)
  const blink = s.invuln > 0 && Math.floor(s.invuln / 5) % 2 === 0
  ctx.shadowColor = blink ? 'transparent' : '#8b949e'
  ctx.shadowBlur = blink ? 0 : 14
  ctx.fillStyle = blink ? 'rgba(139,148,158,0.45)' : '#8b949e'
  ctx.beginPath()
  ctx.arc(px, PLAYER_Y, 18, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 14px Manrope, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Н', px, PLAYER_Y + 5)

  const prog = Math.min(1, s.dist / WIN_DIST)
  ctx.fillStyle = 'rgba(255,255,255,0.08)'
  ctx.fillRect(14, 14, w - 28, 7)
  ctx.fillStyle = '#c41e3a'
  ctx.fillRect(14, 14, (w - 28) * prog, 7)
}

type Props = { onWin: () => void }

export function EscapeRunGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [phase, setPhase] = useState<'tutorial' | 'playing' | 'won' | 'lost'>('tutorial')
  const [ui, setUi] = useState({ pct: 0, hp: 100, fr: 0, lane: 1 })
  const state = useRef<GameState>({
    lane: 1,
    dist: 0,
    hp: 100,
    fr: 0,
    invuln: 0,
    walls: [],
    shards: [],
    spawnT: 2.1,
    nextId: 0,
    pulse: 0,
    lastLane: -1,
  })

  const resetState = () => {
    state.current = {
      lane: 1,
      dist: 0,
      hp: 100,
      fr: 0,
      invuln: 0,
      walls: [],
      shards: [],
      spawnT: 2.1,
      nextId: 0,
      pulse: 0,
      lastLane: -1,
    }
  }

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (phase !== 'playing') return
      const s = state.current
      if (isLeft(e)) {
        e.preventDefault()
        s.lane = Math.max(0, s.lane - 1)
        setUi((u) => ({ ...u, lane: s.lane }))
      }
      if (isRight(e)) {
        e.preventDefault()
        s.lane = Math.min(LANES - 1, s.lane + 1)
        setUi((u) => ({ ...u, lane: s.lane }))
      }
    }
    window.addEventListener('keydown', onDown)
    return () => window.removeEventListener('keydown', onDown)
  }, [phase])

  const start = () => {
    resetState()
    setPhase('playing')
    setUi({ pct: 0, hp: 100, fr: 0, lane: 1 })
  }

  const setLane = (lane: number) => {
    if (phase !== 'playing') return
    state.current.lane = lane
    setUi((u) => ({ ...u, lane }))
  }

  const spawnWall = (s: GameState, forcedLane?: number, yOffset = 0) => {
    let lane = forcedLane ?? Math.floor(Math.random() * LANES)
    if (forcedLane === undefined && lane === s.lastLane) {
      lane = (lane + 1 + Math.floor(Math.random() * 2)) % LANES
    }
    s.lastLane = lane
    s.walls.push({
      id: s.nextId++,
      lane,
      y: -92 - Math.random() * 36 + yOffset,
      w: 56,
      h: 68 + Math.random() * 14,
    })
  }

  const spawnCombo = (s: GameState) => {
    const first = Math.floor(Math.random() * LANES)
    spawnWall(s, first)
    const others = [0, 1, 2].filter((l) => l !== first)
    const second = others[Math.floor(Math.random() * others.length)]!
    spawnWall(s, second, -70)
  }

  const spawnShard = (s: GameState) => {
    const free = [0, 1, 2].filter((l) => !s.walls.some((w) => w.lane === l && w.y < 120))
    const lane = free[Math.floor(Math.random() * free.length)] ?? 1
    s.shards.push({ id: s.nextId++, lane, y: -40, taken: false })
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || phase !== 'playing') return
    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(devicePixelRatio, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let raf = 0
    let last = performance.now()
    let uiTick = 0

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const s = state.current
      const diff = difficulty(s.dist)
      const runSpeed = lerp(RUN_SPEED_MIN, RUN_SPEED_MAX, diff)
      const fallSpeed = lerp(FALL_SPEED_MIN, FALL_SPEED_MAX, diff)
      s.pulse += dt
      s.dist += runSpeed * dt
      s.invuln = Math.max(0, s.invuln - dt * 60)
      s.spawnT -= dt

      if (s.spawnT <= 0) {
        const comboChance = diff > COMBO_SPAWN_FROM ? 0.1 + diff * 0.22 : 0
        if (Math.random() < comboChance) spawnCombo(s)
        else spawnWall(s)
        if (Math.random() > 0.58) spawnShard(s)
        const interval = lerp(SPAWN_INTERVAL_START, SPAWN_INTERVAL_END, diff)
        s.spawnT = interval + Math.random() * 0.28
      }

      s.walls.forEach((w) => {
        w.y += fallSpeed * dt
      })
      s.shards.forEach((sh) => {
        if (!sh.taken) sh.y += fallSpeed * dt * 0.88
      })

      s.walls = s.walls.filter((w) => w.y < H + 60)
      s.shards = s.shards.filter((sh) => sh.taken || sh.y < H + 40)

      const px = laneX(s.lane)
      s.walls.forEach((w) => {
        if (w.lane !== s.lane || s.invuln > 0) return
        if (Math.abs(laneX(w.lane) - px) < 36 && w.y + w.h > PLAYER_Y - 8 && w.y < PLAYER_Y + 24) {
          s.hp -= 16
          s.invuln = 28
          w.y = H + 100
        }
      })

      s.shards.forEach((sh) => {
        if (sh.taken || sh.lane !== s.lane) return
        if (Math.abs(laneX(sh.lane) - px) < 32 && Math.abs(sh.y - (PLAYER_Y - 20)) < 36) {
          sh.taken = true
          s.fr++
          s.hp = Math.min(100, s.hp + 10)
        }
      })

      if (s.hp <= 0) setPhase('lost')
      if (s.dist >= WIN_DIST) {
        setPhase('won')
        window.setTimeout(onWin, 900)
      }

      uiTick++
      if (uiTick % 12 === 0) {
        setUi({
          pct: Math.min(100, Math.floor((s.dist / WIN_DIST) * 100)),
          hp: Math.round(s.hp),
          fr: s.fr,
          lane: s.lane,
        })
      }

      drawScene(ctx, s)
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, onWin])

  return (
    <div className="escape-game escape-fall">
      <div className="escape-hud">
        <span>Путь: {ui.pct}%</span>
        <span>Осколки: {ui.fr}</span>
        <span>Стресс: {ui.hp}%</span>
      </div>

      {phase === 'tutorial' && (
        <div className="escape-tutorial">
          <h3>Коридор сжимается</h3>
          <p className="escape-tutorial-lead">
            Ты бежишь вперёд — чем дальше, тем быстрее падают блоки. Уходи в соседнюю полосу.
          </p>
          <ol>
            <li><strong>A / D</strong> или стрелки — смена полосы</li>
            <li>Красный блок падает в одной колонке — иногда в двух сразу</li>
            <li>Золотые осколки лечат — лови их на своей полосе</li>
          </ol>
          <button type="button" className="game-btn primary" onClick={start}>
            Бежать
          </button>
        </div>
      )}

      <div className="escape-arena escape-fall-arena">
        <canvas ref={canvasRef} className="escape-canvas" />
        {phase === 'lost' && (
          <div className="escape-overlay">
            <p>Блок накрыл с головы!</p>
            <button type="button" className="game-btn" onClick={start}>
              Снова
            </button>
          </div>
        )}
        {phase === 'won' && <div className="escape-overlay win">Выход из коридора!</div>}
      </div>

      {phase === 'playing' && (
        <div className="escape-lanes">
          {(['←', '●', '→'] as const).map((label, lane) => (
            <button
              key={lane}
              type="button"
              className={`escape-lane-btn ${ui.lane === lane ? 'active' : ''}`}
              onPointerDown={() => setLane(lane)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
