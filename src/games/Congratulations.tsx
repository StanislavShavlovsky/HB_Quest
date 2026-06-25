import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { CONGRATS_CARDS, type CongratsCardData } from '../data/congratsCards'
import { hero, villain } from '../data/characters'

type Props = { onRestart: () => void }

type Phase = 'intro' | 'villain' | 'pack' | 'opening' | 'deal' | 'collect'

const CLICKS_TO_OPEN = 10
const OPEN_MS = 5000
const SCRATCH_REVEAL_RATIO = 0.48
const CARD_SWITCH_MS = 420

export function Congratulations({ onRestart }: Props) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [packClicks, setPackClicks] = useState(0)
  const [packShake, setPackShake] = useState(0)
  const [packBurst, setPackBurst] = useState(false)
  const [dealIndex, setDealIndex] = useState(0)
  const [cardReady, setCardReady] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const openStart = useRef(0)
  const openTimer = useRef(0)
  const openingDone = useRef(false)

  useEffect(() => {
    if (phase !== 'intro') return
    const t = window.setTimeout(() => setPhase('villain'), 2800)
    return () => window.clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'villain') return
    const t = window.setTimeout(() => setPhase('pack'), 2600)
    return () => window.clearTimeout(t)
  }, [phase])

  const finishOpening = useCallback(() => {
    if (openingDone.current) return
    openingDone.current = true
    window.clearInterval(openTimer.current)
    setPackBurst(true)
    window.setTimeout(() => {
      setPhase('deal')
      setDealIndex(0)
      setCanNext(false)
      setPackBurst(false)
    }, 650)
  }, [])

  useEffect(() => {
    if (phase !== 'opening') return
    if (openStart.current === 0) openStart.current = performance.now()
    openTimer.current = window.setInterval(() => {
      if (performance.now() - openStart.current >= OPEN_MS) finishOpening()
    }, 200)
    return () => window.clearInterval(openTimer.current)
  }, [phase, finishOpening])

  useEffect(() => {
    if (phase !== 'deal') return
    setCanNext(false)
    setCardReady(false)
    const delay = dealIndex === 0 ? 220 : CARD_SWITCH_MS
    const t = window.setTimeout(() => setCardReady(true), delay)
    return () => window.clearTimeout(t)
  }, [phase, dealIndex])

  const hitPack = () => {
    setPackShake((s) => s + 1)
    if (phase === 'pack') {
      openStart.current = performance.now()
      setPhase('opening')
      setPackClicks(1)
      return
    }
    if (phase !== 'opening') return
    setPackClicks((n) => {
      const next = n + 1
      if (next >= CLICKS_TO_OPEN) window.setTimeout(finishOpening, 280)
      return next
    })
  }

  const nextCard = () => {
    if (dealIndex + 1 >= CONGRATS_CARDS.length) {
      setPhase('collect')
      return
    }
    setCanNext(false)
    setCardReady(false)
    setDealIndex((i) => i + 1)
  }

  const tear = Math.min(1, packClicks / CLICKS_TO_OPEN)
  const currentCard = CONGRATS_CARDS[dealIndex]
  const showPack = ['pack', 'opening'].includes(phase)

  return (
    <section className="finale-screen">
      {phase === 'intro' && (
        <div className="finale-layer finale-intro show">
          <p className="case-tag">Финал · дело 26.06</p>
          <h1 className="finale-title">Поздравляем!</h1>
          <p className="finale-lead">Ты вернул свой день рождения.</p>
          <p className="finale-sub">26 июня снова в календаре — праздник восстановлен.</p>
          <div className="finale-sparkles" aria-hidden />
        </div>
      )}

      {phase === 'villain' && (
        <div className="finale-layer finale-villain show">
          <div className="villain-defeat">
            <img src={villain.portrait} alt="" className="villain-crush" />
            <div className="villain-shatter" aria-hidden />
          </div>
          <h2>Архивариус повержен</h2>
          <p>26 июня снова в календаре. Остался последний приз.</p>
        </div>
      )}

      {showPack && (
        <div className="finale-layer finale-pack-zone show">
          <div
            className={`card-pack ${packBurst ? 'burst' : ''} ${phase === 'opening' ? 'ripping' : ''}`}
            style={{ '--tear': tear, '--hits': packClicks } as CSSProperties}
            data-shake={packShake > 0 ? packShake : undefined}
            onPointerDown={hitPack}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                hitPack()
              }
            }}
          >
            <div className="pack-aura" aria-hidden />
            <div className="pack-sparkles" aria-hidden />
            <div className="pack-shell">
              <div className="pack-top-flap" aria-hidden />
              <div className="pack-foil" aria-hidden />
              <div className="pack-inner-glow" aria-hidden />

              <div className="pack-face">
                <p className="pack-case-tag">CONFIDENTIAL · PRIZE</p>
                <h3 className="pack-title">Дело 26.06</h3>
                <p className="pack-subtitle">Колода поздравлений</p>
                <div className="pack-card-peek" aria-hidden>
                  <span />
                  <span />
                  <span />
                </div>
                <p className="pack-edition">Limited · 20 лет</p>
                <p className="pack-count">{CONGRATS_CARDS.length} карты внутри</p>
                <div className="pack-wax">
                  <span>26</span>
                </div>
              </div>

              <div className="pack-tear-line" aria-hidden />
              <div className="pack-shred pack-shred-a" aria-hidden />
              <div className="pack-shred pack-shred-b" aria-hidden />

              {tear > 0 && (
                <div className="pack-cracks" aria-hidden>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                    <span key={i} style={{ '--i': i, '--t': tear } as CSSProperties} />
                  ))}
                </div>
              )}
              {packBurst && (
                <div className="pack-burst-debris" aria-hidden>
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={i} className="pack-bit" style={{ '--i': i } as CSSProperties} />
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="pack-hint">
            {phase === 'pack'
              ? 'Чтобы открыть — ударьте по набору несколько раз'
              : `Рви упаковку! ${Math.min(packClicks, CLICKS_TO_OPEN)} / ${CLICKS_TO_OPEN}`}
          </p>
        </div>
      )}

      {phase === 'deal' && currentCard && (
        <div className="finale-layer finale-deal-zone show">
          <div className="finale-deal">
            <p className="deal-counter">
              Карта {dealIndex + 1} из {CONGRATS_CARDS.length}
            </p>
            <div className={`deal-reveal ${cardReady ? 'ready' : ''}`}>
              {cardReady && (
                <ScratchCard
                  key={currentCard.id}
                  card={currentCard}
                  large
                  onRevealed={() => setCanNext(true)}
                />
              )}
            </div>
            <p className={`scratch-prompt ${canNext ? 'done' : ''}`}>
              {canNext
                ? 'Поздравление открыто!'
                : 'Сотри серебристый слой — нужно стереть примерно половину'}
            </p>
            {canNext && (
              <button type="button" className="game-btn primary deal-next-btn" onClick={nextCard}>
                {dealIndex + 1 >= CONGRATS_CARDS.length ? 'Вся коллекция ▶' : 'Следующая карта ▶'}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === 'collect' && (
        <div className="finale-layer finale-collection-zone show">
          <div className="finale-collection">
            <header className="collection-head">
              <p className="case-tag">Коллекция поздравлений</p>
              <h2>{hero.name}, с двадцатилетием!</h2>
              <p>Все карты команды — читай поздравления от друзей</p>
            </header>
            <div className="collection-scroll no-scrollbar">
              <div className="collection-grid">
                {CONGRATS_CARDS.map((card, i) => (
                  <FriendCard key={card.id} card={card} index={i} />
                ))}
              </div>
            </div>
            <footer className="congrats-ending">
              <p>Пусть следующий уровень будет ярче. Команда всегда на связи — где бы ни были.</p>
              <button type="button" className="game-btn" onClick={onRestart}>
                Пройти заново
              </button>
            </footer>
          </div>
        </div>
      )}
    </section>
  )
}

function CardContent({
  card,
  revealed = true,
  bodyRef,
  children,
}: {
  card: CongratsCardData
  revealed?: boolean
  bodyRef?: RefObject<HTMLDivElement | null>
  children?: ReactNode
}) {
  return (
    <>
      <header className="lottery-card-head">
        <img src={card.portrait} alt={card.name} />
        <div>
          <span className="lottery-rarity">{card.rarity}</span>
          <strong>{card.name}</strong>
          <em>{card.theme}</em>
        </div>
      </header>
      <div className="lottery-badge">{card.badge}</div>
      <div
        ref={bodyRef}
        className={`lottery-body no-scrollbar ${revealed ? 'is-revealed' : 'is-scratching'}`}
      >
        <div className="lottery-text no-scrollbar">
          {card.sections.map((sec, si) => (
            <div key={si} className="lottery-sec">
              {sec.heading && <h4>{sec.heading}</h4>}
              {sec.lines.map((line, li) => (
                <p key={li}>{line}</p>
              ))}
            </div>
          ))}
        </div>
        {children}
      </div>
    </>
  )
}

function FriendCard({ card, index }: { card: CongratsCardData; index: number }) {
  return (
    <article
      className="lottery-card collection-card is-revealed"
      style={{ '--accent': card.color, '--i': index } as CSSProperties}
    >
      <CardContent card={card} revealed />
    </article>
  )
}

function ScratchCard({
  card,
  large,
  onRevealed,
}: {
  card: CongratsCardData
  large?: boolean
  onRevealed?: () => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [revealed, setRevealed] = useState(false)
  const drawing = useRef(false)
  const erasedRef = useRef(0)
  const totalRef = useRef(1)

  const finishReveal = useCallback(() => {
    setRevealed(true)
    onRevealed?.()
  }, [onRevealed])

  const paintScratch = useCallback(() => {
    if (revealed) return
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const w = wrap.clientWidth
    const h = wrap.clientHeight
    if (w < 2 || h < 2) return

    totalRef.current = w * h
    erasedRef.current = 0

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    const ctx = canvas.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#a8b0c0')
    g.addColorStop(0.35, '#e4e8f0')
    g.addColorStop(0.55, '#f5f0d8')
    g.addColorStop(0.75, '#d8dce8')
    g.addColorStop(1, '#9098a8')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    for (let x = 0; x < w; x += 10) ctx.fillRect(x, 0, 5, h)
    ctx.fillStyle = 'rgba(30,30,40,0.55)'
    ctx.font = 'bold 13px Manrope, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('СОТРИ ЗДЕСЬ', w / 2, h / 2 - 6)
    ctx.font = '10px Manrope, sans-serif'
    ctx.fillStyle = 'rgba(30,30,40,0.45)'
    ctx.fillText('~50% — откроется всё', w / 2, h / 2 + 12)
  }, [revealed])

  useEffect(() => {
    paintScratch()
    const wrap = wrapRef.current
    if (!wrap) return
    const ro = new ResizeObserver(() => {
      if (revealed || erasedRef.current > 0) return
      paintScratch()
    })
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [paintScratch, card.id, revealed])

  const addScratch = (clientX: number, clientY: number) => {
    if (revealed) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    const rect = canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top
    const r = large ? 26 : 22
    ctx.globalCompositeOperation = 'destination-out'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()

    erasedRef.current += Math.PI * r * r * 0.5
    if (erasedRef.current / totalRef.current >= SCRATCH_REVEAL_RATIO) finishReveal()
  }

  return (
    <article
      className={`lottery-card scratch-card ${large ? 'large' : ''} ${revealed ? 'is-revealed' : ''}`}
      style={{ '--accent': card.color } as CSSProperties}
    >
      <CardContent card={card} revealed={revealed} bodyRef={wrapRef}>
        {!revealed && (
          <canvas
            ref={canvasRef}
            className="lottery-scratch"
            onPointerDown={(e) => {
              e.preventDefault()
              drawing.current = true
              addScratch(e.clientX, e.clientY)
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return
              addScratch(e.clientX, e.clientY)
            }}
            onPointerUp={() => {
              drawing.current = false
            }}
            onPointerLeave={() => {
              drawing.current = false
            }}
          />
        )}
      </CardContent>
    </article>
  )
}
