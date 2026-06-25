import { useEffect, useRef, useState } from 'react'
import { isJump } from '../engine/keyboard'

const W = 840
const H = 540
const FLOOR = 460
const PW = 28
const PH = 28
const SCREEN_X = 120
const SCROLL = 198
const GRAV = 960
const JUMP_V = -386
const GOAL_X = 3280
const COYOTE = 5
const JUMP_BUF = 7

type Platform = { x: number; y: number; w: number; float?: boolean }
type Spike = { x: number; w: number }
type Candle = { x: number; y: number; got: boolean }

/** Пол + висячие платформы — зазоры и высоты под текущую физику прыжка. */
const PLATFORMS: Platform[] = [
  { x: 0, y: FLOOR, w: 300 },
  { x: 370, y: FLOOR, w: 245 },

  /* Первая висячая — низко и близко к полу, дальше лестница */
  { x: 630, y: 442, w: 195, float: true },
  { x: 825, y: 408, w: 168, float: true },
  { x: 1010, y: 368, w: 168, float: true },
  { x: 1200, y: 408, w: 158, float: true },

  { x: 1370, y: FLOOR, w: 250 },

  { x: 1660, y: 388, w: 168, float: true },
  { x: 1855, y: 344, w: 162, float: true },
  { x: 2040, y: FLOOR, w: 220 },

  { x: 2290, y: 378, w: 158, float: true },
  { x: 2475, y: 328, w: 162, float: true },
  { x: 2660, y: 378, w: 158, float: true },
  { x: 2845, y: 328, w: 162, float: true },

  { x: 3030, y: FLOOR, w: 210 },
  { x: 3260, y: FLOOR, w: 240 },
]

const SPIKES: Spike[] = [
  { x: 300, w: 70 },
  { x: 615, w: 15 },
  { x: 1335, w: 35 },
  { x: 1630, w: 30 },
  { x: 2260, w: 30 },
  { x: 3000, w: 30 },
]

const CANDLES: Candle[] = [
  { x: 470, y: FLOOR - 38, got: false },
  { x: 900, y: 372, got: false },
  { x: 1920, y: 308, got: false },
  { x: 2565, y: 292, got: false },
]

type Game = {
  status: 'idle' | 'play' | 'won'
  cam: number
  y: number
  vy: number
  onGround: boolean
  coyote: number
  jumpBuf: number
  candles: Candle[]
  t: number
}

function makeGame(): Game {
  return {
    status: 'idle',
    cam: 0,
    y: FLOOR - PH,
    vy: 0,
    onGround: true,
    coyote: COYOTE,
    jumpBuf: 0,
    candles: CANDLES.map((c) => ({ ...c })),
    t: 0,
  }
}

function wx(g: Game) {
  return g.cam + SCREEN_X
}

function loseLastCandle(g: Game) {
  for (let i = g.candles.length - 1; i >= 0; i--) {
    if (g.candles[i]!.got) {
      g.candles[i]!.got = false
      return
    }
  }
}

function overlapX(x: number, pl: Platform) {
  return x + PW > pl.x && x + 1 < pl.x + pl.w
}

function feetOnPlatform(x: number, foot: number): number | null {
  let best: number | null = null
  for (const pl of PLATFORMS) {
    if (!overlapX(x, pl)) continue
    if (Math.abs(foot - pl.y) > 7) continue
    if (best === null || pl.y < best) best = pl.y
  }
  return best
}

function applyJump(g: Game) {
  if (g.jumpBuf <= 0) return
  if (!g.onGround && g.coyote <= 0) return
  g.vy = JUMP_V
  g.onGround = false
  g.coyote = 0
  g.jumpBuf = 0
}

function resolveLanding(g: Game, prevY: number) {
  if (g.vy < 0) {
    g.onGround = false
    return
  }

  const x = wx(g)
  const foot = g.y + PH
  const prevFoot = prevY + PH
  let surface: number | null = null

  for (const pl of PLATFORMS) {
    if (!overlapX(x, pl)) continue
    if (prevFoot <= pl.y + 5 && foot >= pl.y - 4) {
      if (surface === null || pl.y < surface) surface = pl.y
    }
  }

  if (surface !== null) {
    g.y = surface - PH
    g.vy = 0
    g.onGround = true
  }
}

function updateGroundState(g: Game) {
  const x = wx(g)
  const foot = g.y + PH
  const surface = feetOnPlatform(x, foot)

  if (surface !== null && g.vy >= 0) {
    g.y = surface - PH
    g.vy = 0
    g.onGround = true
    g.coyote = COYOTE
    return
  }

  if (g.onGround) {
    g.onGround = false
    g.coyote = COYOTE
  } else if (g.coyote > 0) {
    g.coyote -= 1
  }
}

function updateGame(g: Game, dt: number) {
  g.t += dt
  applyJump(g)
  if (g.jumpBuf > 0) g.jumpBuf -= 1

  const steps = Math.max(1, Math.ceil((SCROLL * dt + Math.abs(g.vy * dt)) / 5))
  const sub = dt / steps

  for (let i = 0; i < steps; i++) {
    g.cam += SCROLL * sub
    const prevY = g.y
    g.vy += GRAV * sub
    g.y += g.vy * sub
    resolveLanding(g, prevY)

    const x = wx(g)
    const foot = g.y + PH
    for (const sp of SPIKES) {
      if (x + 8 > sp.x && x + PW - 8 < sp.x + sp.w && foot >= FLOOR - 4) {
        g.cam = Math.max(0, g.cam - 240)
        g.y = FLOOR - PH
        g.vy = -80
        g.onGround = true
        g.coyote = 0
        loseLastCandle(g)
      }
    }
  }

  updateGroundState(g)

  const x = wx(g)
  g.candles.forEach((c) => {
    if (c.got) return
    if (Math.hypot(x + PW / 2 - c.x, g.y + PH / 2 - c.y) < 36) c.got = true
  })

  if (g.y > H + 40) {
    g.cam = Math.max(0, g.cam - 320)
    g.y = FLOOR - PH
    g.vy = 0
    g.onGround = true
    g.coyote = COYOTE
    loseLastCandle(g)
  }

  if (g.candles.every((c) => c.got) && x >= GOAL_X) {
    g.status = 'won'
  }
}

function drawPlatform(ctx: CanvasRenderingContext2D, pl: Platform, sx: number, t: number) {
  if (pl.float) {
    const slabH = 16
    const chainX = sx + pl.w * 0.22
    const chainX2 = sx + pl.w * 0.78
    ctx.strokeStyle = 'rgba(201,162,39,0.35)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(chainX, 0)
    ctx.lineTo(chainX, pl.y + 2)
    ctx.moveTo(chainX2, 0)
    ctx.lineTo(chainX2, pl.y + 2)
    ctx.stroke()

    ctx.shadowColor = 'rgba(176,108,255,0.45)'
    ctx.shadowBlur = 14
    const slab = ctx.createLinearGradient(sx, pl.y, sx + pl.w, pl.y + slabH)
    slab.addColorStop(0, '#2a1838')
    slab.addColorStop(0.5, '#1a1024')
    slab.addColorStop(1, '#2a1838')
    ctx.fillStyle = slab
    ctx.fillRect(sx, pl.y, pl.w, slabH)

    const top = ctx.createLinearGradient(sx, pl.y, sx + pl.w, pl.y + 5)
    top.addColorStop(0, '#c9a227')
    top.addColorStop(0.5, '#b06cff')
    top.addColorStop(1, '#ff5070')
    ctx.fillStyle = top
    ctx.fillRect(sx, pl.y, pl.w, 5)
    ctx.shadowBlur = 0

    ctx.strokeStyle = 'rgba(176,108,255,0.6)'
    ctx.lineWidth = 1.5
    ctx.strokeRect(sx + 0.5, pl.y + 0.5, pl.w - 1, slabH - 1)

    ctx.fillStyle = `rgba(255,80,112,${0.08 + Math.sin(t * 3 + pl.x) * 0.04})`
    ctx.fillRect(sx + 8, pl.y + slabH + 4, pl.w - 16, 28)
    return
  }

  const h = H - pl.y + 24
  const body = ctx.createLinearGradient(sx, pl.y, sx, pl.y + h)
  body.addColorStop(0, '#241030')
  body.addColorStop(1, '#0c0612')
  ctx.fillStyle = body
  ctx.fillRect(sx, pl.y, pl.w, h)

  const top = ctx.createLinearGradient(sx, pl.y, sx + pl.w, pl.y + 8)
  top.addColorStop(0, '#c9a227')
  top.addColorStop(0.5, '#b06cff')
  top.addColorStop(1, '#c41e3a')
  ctx.fillStyle = top
  ctx.fillRect(sx, pl.y, pl.w, 6)

  ctx.strokeStyle = 'rgba(176,108,255,0.55)'
  ctx.lineWidth = 2
  ctx.strokeRect(sx + 0.5, pl.y + 0.5, pl.w - 1, h - 1)

  ctx.fillStyle = 'rgba(255,255,255,0.05)'
  for (let i = 8; i < pl.w - 8; i += 24) ctx.fillRect(sx + i, pl.y + 10, 10, 4)
}

function drawGame(ctx: CanvasRenderingContext2D, g: Game) {
  ctx.clearRect(0, 0, W, H)

  const sky = ctx.createLinearGradient(0, 0, 0, H)
  sky.addColorStop(0, '#1f0a32')
  sky.addColorStop(0.45, '#120818')
  sky.addColorStop(1, '#06040a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  for (let i = 0; i < 28; i++) {
    const sx = ((i * 97 + g.cam * 0.04) % (W + 40)) - 20
    const sy = 18 + (i * 37) % 220
    ctx.fillStyle = `rgba(255,255,255,${0.08 + (i % 3) * 0.04})`
    ctx.beginPath()
    ctx.arc(sx, sy, 1 + (i % 2), 0, Math.PI * 2)
    ctx.fill()
  }

  for (let i = 0; i < 6; i++) {
    const ox = ((g.cam * (0.06 + i * 0.02) + i * 130) % 900) - 120
    ctx.fillStyle = `rgba(${90 + i * 10}, ${20 + i * 3}, ${120 + i * 8}, 0.1)`
    ctx.fillRect(ox, 30 + i * 16, 140, H - 60)
  }

  PLATFORMS.forEach((pl) => {
    const sx = pl.x - g.cam
    if (sx + pl.w < -40 || sx > W + 40) return
    drawPlatform(ctx, pl, sx, g.t)
  })

  SPIKES.forEach((sp) => {
    const sx = sp.x - g.cam
    if (sx + sp.w < -20 || sx > W + 20) return
    ctx.fillStyle = '#220810'
    for (let i = 0; i < sp.w; i += 13) {
      ctx.beginPath()
      ctx.moveTo(sx + i, FLOOR)
      ctx.lineTo(sx + i + 6.5, FLOOR - 22)
      ctx.lineTo(sx + i + 13, FLOOR)
      ctx.fill()
    }
    ctx.strokeStyle = '#ff3050'
    ctx.lineWidth = 1.5
    ctx.stroke()
  })

  g.candles.forEach((c) => {
    if (c.got) return
    const sx = c.x - g.cam
    if (sx < -40 || sx > W + 40) return
    const flicker = 6 + Math.sin(g.t * 12 + c.x) * 2
    ctx.shadowColor = '#ff5070'
    ctx.shadowBlur = 16
    ctx.fillStyle = '#c9a227'
    ctx.fillRect(sx - 5, c.y, 10, 20)
    ctx.fillStyle = '#ff6080'
    ctx.beginPath()
    ctx.arc(sx, c.y - 4, flicker, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0
  })

  if (g.candles.every((c) => c.got)) {
    const dx = GOAL_X - g.cam
    if (dx > -60 && dx < W + 60) {
      const glow = 0.35 + Math.sin(g.t * 4) * 0.12
      ctx.fillStyle = `rgba(201,162,39,${glow})`
      ctx.fillRect(dx - 8, FLOOR - 118, 64, 118)
      ctx.fillStyle = '#1a1208'
      ctx.fillRect(dx, FLOOR - 108, 48, 108)
      ctx.strokeStyle = '#e8c040'
      ctx.lineWidth = 3
      ctx.strokeRect(dx, FLOOR - 108, 48, 108)
      ctx.fillStyle = '#e8c040'
      ctx.font = 'bold 11px Manrope, sans-serif'
      ctx.fillText('26', dx + 16, FLOOR - 52)
    }
  }

  const fog = ctx.createLinearGradient(0, FLOOR - 20, 0, H)
  fog.addColorStop(0, 'rgba(10,6,14,0)')
  fog.addColorStop(1, 'rgba(6,4,8,0.85)')
  ctx.fillStyle = fog
  ctx.fillRect(0, FLOOR - 10, W, H - FLOOR + 10)

  const pulse = g.status === 'play' ? 1 + Math.sin(g.t * 10) * 0.04 : 1
  ctx.save()
  ctx.shadowColor = '#3dff9a'
  ctx.shadowBlur = 18
  ctx.fillStyle = '#2ecc71'
  ctx.fillRect(SCREEN_X, g.y, PW * pulse, PH * pulse)
  ctx.restore()
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 13px Manrope, sans-serif'
  ctx.fillText('Н', SCREEN_X + 9, g.y + 19)

  if (g.status === 'play') {
    const pct = Math.min(100, Math.floor((g.cam / GOAL_X) * 100))
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.fillRect(16, 12, 200, 9)
    ctx.fillStyle = '#9b4dff'
    ctx.fillRect(16, 12, pct * 2, 9)
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = '600 10px Manrope, sans-serif'
    ctx.fillText(`Коридор ${pct}%`, 22, 19)
  }
}

type Props = { onWin: () => void }

export function PlatformerGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game>(makeGame())
  const onWinRef = useRef(onWin)
  const [ui, setUi] = useState({ candles: 0, overlay: 'start' as 'start' | 'play' | 'won' })

  onWinRef.current = onWin

  const pressJump = () => {
    gameRef.current.jumpBuf = JUMP_BUF
  }

  const start = () => {
    gameRef.current = makeGame()
    gameRef.current.status = 'play'
    setUi({ candles: 0, overlay: 'play' })
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const onKey = (e: KeyboardEvent) => {
      if (!isJump(e) || e.repeat) return
      e.preventDefault()
      e.stopPropagation()
      gameRef.current.jumpBuf = JUMP_BUF
    }

    window.addEventListener('keydown', onKey, true)

    let raf = 0
    let last = performance.now()
    let lastCandles = -1
    let winTimer = 0

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const g = gameRef.current

      if (g.status === 'play') {
        updateGame(g, dt)
        const candles = g.candles.filter((c) => c.got).length
        if (candles !== lastCandles) {
          lastCandles = candles
          setUi((u) => ({ ...u, candles }))
        }
      }

      if (g.status === 'won' && winTimer === 0) {
        winTimer = window.setTimeout(() => onWinRef.current(), 900)
        setUi((u) => ({ candles: g.candles.length, overlay: 'won' }))
      }

      drawGame(ctx, g)
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKey, true)
      if (winTimer) window.clearTimeout(winTimer)
    }
  }, [])

  return (
    <div className="platformer-game">
      <div className="tank-hud">
        <span>Свечи: {ui.candles}/4</span>
        <span>Space / W / ↑ / клик / ▲ — прыжок</span>
      </div>
      <div className="platformer-wrap">
        <canvas ref={canvasRef} className="platformer-canvas" tabIndex={0} />
        {ui.overlay === 'start' && (
          <div className="platformer-start">
            <p>
              Авто-бег по коридору памяти: пол, висячие платформы на цепях, 4 свечи и дверь «26».
              Прыгай заранее — до каждой платформы можно допрыгнуть. Шипы и падение отбрасывают назад.
            </p>
            <p className="platformer-hint">Space · W · ↑ · клик · ▲</p>
            <button type="button" className="game-btn primary" onClick={start}>
              Старт
            </button>
          </div>
        )}
        {ui.overlay === 'play' && (
          <>
            <button
              type="button"
              className="plat-btn jump gd-jump"
              onPointerDown={(e) => {
                e.preventDefault()
                pressJump()
              }}
            >
              ▲
            </button>
            <button
              type="button"
              className="platformer-tap-zone"
              aria-label="прыжок"
              onPointerDown={(e) => {
                e.preventDefault()
                pressJump()
              }}
            />
          </>
        )}
      </div>
      {ui.overlay === 'won' && <p className="mini-win">Дверь открыта!</p>}
    </div>
  )
}
