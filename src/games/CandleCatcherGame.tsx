import { useEffect, useRef, useState } from 'react'

type Props = { onWin: () => void }

export function CandleCatcherGame({ onWin }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(30)
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing')
  const state = useRef({
    basketX: 400,
    candles: [] as { x: number; y: number; speed: number }[],
    score: 0,
    time: 30,
    status: 'playing' as 'playing' | 'won' | 'lost',
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    canvas.width = 800 * devicePixelRatio
    canvas.height = 480 * devicePixelRatio
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      state.current.basketX = ((e.clientX - rect.left) / rect.width) * 800
    }
    const onTouch = (e: TouchEvent) => {
      const rect = canvas.getBoundingClientRect()
      state.current.basketX = ((e.touches[0].clientX - rect.left) / rect.width) * 800
    }
    canvas.addEventListener('mousemove', onMove)
    canvas.addEventListener('touchmove', onTouch)

    let last = performance.now()
    let spawn = 0
    let raf = 0

    const loop = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      const s = state.current
      if (s.status !== 'playing') {
        raf = requestAnimationFrame(loop)
        return
      }

      s.time -= dt
      setTimeLeft(Math.ceil(Math.max(0, s.time)))
      spawn += dt
      if (spawn > 0.55) {
        spawn = 0
        s.candles.push({ x: 60 + Math.random() * 680, y: -20, speed: 120 + Math.random() * 80 })
      }

      s.candles.forEach((c) => {
        c.y += c.speed * dt
      })
      s.candles = s.candles.filter((c) => {
        if (c.y > 430 && Math.abs(c.x - s.basketX) < 50) {
          s.score += 1
          setScore(s.score)
          return false
        }
        return c.y < 500
      })

      if (s.score >= 15) {
        s.status = 'won'
        setStatus('won')
        window.setTimeout(onWin, 900)
      }
      if (s.time <= 0 && s.score < 15) {
        s.status = 'lost'
        setStatus('lost')
      }

      ctx.clearRect(0, 0, 800, 480)
      ctx.fillStyle = '#12091f'
      ctx.fillRect(0, 0, 800, 480)
      s.candles.forEach((c) => {
        ctx.fillStyle = '#fff4a8'
        ctx.fillRect(c.x - 5, c.y, 10, 22)
        ctx.fillStyle = '#ff758f'
        ctx.beginPath()
        ctx.arc(c.x, c.y - 6, 6, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.fillStyle = '#9cf6ff'
      ctx.fillRect(s.basketX - 45, 440, 90, 16)

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('mousemove', onMove)
      canvas.removeEventListener('touchmove', onTouch)
    }
  }, [onWin])

  return (
    <div className="candle-game">
      <div className="tank-hud">
        <span>Поймано: {score}/15</span>
        <span>Время: {timeLeft}с</span>
        <span>Двигай мышью / пальцем</span>
      </div>
      <canvas ref={canvasRef} style={{ width: '100%', maxWidth: 800, aspectRatio: '800/480' }} />
      {status === 'lost' && (
        <button className="menu-btn primary" onClick={() => window.location.reload()}>Ещё раз</button>
      )}
      {status === 'won' && <p className="mini-win">Свечи пойманы!</p>}
    </div>
  )
}
