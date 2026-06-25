import { useEffect, useRef, useState } from 'react'

type Phase = 'intercept' | 'cipher' | 'exfil' | 'won' | 'lost'
type Props = { onWin: () => void }

const INTERCEPT_KEYS = ['26', '06', '2006']
const CIPHER_TARGETS = ['26', '06', '2006']
const ZONE_W = 24
/** Стрелка при rotate(0) смотрит вниз → +180° даёт угол «от 12 часов по часовой». */
const DIAL_ARM_OFFSET = 180
/** Совпадает с красной дугой в .hack-dial-zone (conic 258°–360°). */
const DIAL_ZONE_START = 258

function isDialInZone(cipherAngle: number) {
  const armDir = (cipherAngle + DIAL_ARM_OFFSET) % 360
  return armDir >= DIAL_ZONE_START || armDir <= 8
}

function randZone() {
  return 12 + Math.floor(Math.random() * 58)
}

export function ArchiveHackGame({ onWin }: Props) {
  const [phase, setPhase] = useState<Phase>('intercept')
  const [interceptRound, setInterceptRound] = useState(0)
  const [zoneStart, setZoneStart] = useState(() => randZone())
  const [needle, setNeedle] = useState(0)
  const [cipherRound, setCipherRound] = useState(0)
  const [cipherAngle, setCipherAngle] = useState(0)
  const [exfil, setExfil] = useState(20)
  const [failMsg, setFailMsg] = useState('')
  const angleRef = useRef(0)
  const wonRef = useRef(false)

  useEffect(() => {
    if (phase !== 'intercept') return
    let raf = 0
    let pos = 0
    let dir = 1
    const loop = () => {
      pos += dir * 1.15
      if (pos >= 100) {
        pos = 100
        dir = -1
      } else if (pos <= 0) {
        pos = 0
        dir = 1
      }
      setNeedle(pos)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase, interceptRound])

  useEffect(() => {
    if (phase !== 'cipher') return
    let raf = 0
    const loop = () => {
      angleRef.current = (angleRef.current + 1.75) % 360
      setCipherAngle(angleRef.current)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  useEffect(() => {
    if (phase !== 'exfil') return
    const drain = window.setInterval(() => {
      setExfil((p) => Math.max(0, p - 0.24))
    }, 120)
    return () => window.clearInterval(drain)
  }, [phase])

  useEffect(() => {
    if (phase === 'exfil' && exfil <= 0) setPhase('lost')
  }, [phase, exfil])

  const captureSignal = () => {
    if (phase !== 'intercept') return
    const ok = needle >= zoneStart && needle <= zoneStart + ZONE_W
    if (!ok) {
      setFailMsg('Сигнал не захвачен — дождись совпадения частоты.')
      return
    }
    setFailMsg('')
    if (interceptRound + 1 >= INTERCEPT_KEYS.length) {
      setCipherRound(0)
      setPhase('cipher')
      return
    }
    setInterceptRound((r) => r + 1)
    setZoneStart(randZone())
  }

  const lockHit = () => {
    if (phase !== 'cipher') return
    const ok = isDialInZone(cipherAngle)
    if (!ok) {
      setFailMsg('Сектор замка не совпал. Наведи метку на красную дугу.')
      return
    }
    setFailMsg('')
    if (cipherRound + 1 >= CIPHER_TARGETS.length) {
      setExfil(38)
      setPhase('exfil')
      return
    }
    setCipherRound((r) => r + 1)
  }

  const exfilTap = () => {
    if (phase !== 'exfil') return
    setExfil((p) => {
      const next = Math.min(100, p + 8.5)
      if (next >= 100 && !wonRef.current) {
        wonRef.current = true
        setPhase('won')
        window.setTimeout(onWin, 1000)
      }
      return next
    })
  }

  const restart = () => {
    wonRef.current = false
    setFailMsg('')
    if (phase === 'lost' || phase === 'intercept') {
      setInterceptRound(0)
      setZoneStart(randZone())
      setPhase('intercept')
    } else if (phase === 'cipher') {
      setCipherRound(0)
      setPhase('cipher')
    } else {
      setExfil(38)
      setPhase('exfil')
    }
  }

  const statusText =
    phase === 'intercept'
      ? `Перехват ${interceptRound + 1}/${INTERCEPT_KEYS.length} · ключ ${INTERCEPT_KEYS[interceptRound]}`
      : phase === 'cipher'
        ? `Роторный замок ${cipherRound + 1}/${CIPHER_TARGETS.length}`
        : phase === 'exfil'
          ? `Выгрузка ${Math.floor(exfil)}%`
          : phase === 'won'
            ? 'Доступ к ядру получен'
            : 'Операция сорвана'

  return (
    <div className="spy-mission archive-hack">
      <div className="spy-mission-scan" aria-hidden />
      <header className="spy-mission-head">
        <span className="spy-classified">CLASSIFIED · OP NIGHT-VAULT</span>
        <span className="spy-op">ВЗЛОМ ХРАНИЛИЩА</span>
        <span className="spy-status">{statusText}</span>
      </header>

      <div className="spy-mission-body">
        {phase === 'intercept' && (
          <div className="spy-scope">
            <p className="spy-brief">
              Перехвати частоту канала — ключи: <strong>26 · 06 · 2006</strong>
            </p>
            <div className="spy-scope-screen">
              <div className="spy-scope-grid" />
              <div className="spy-scope-wave" />
              <div className="spy-scope-zone" style={{ left: `${zoneStart}%`, width: `${ZONE_W}%` }} />
              <div className="spy-scope-needle" style={{ left: `${needle}%` }} />
              <span className="spy-scope-key">{INTERCEPT_KEYS[interceptRound]}</span>
            </div>
            <div className="spy-scope-readout">
              <span>FREQ</span>
              <span>{Math.round(needle * 9.7 + 120)} MHz</span>
              <span>SYNC</span>
              <span className={needle >= zoneStart && needle <= zoneStart + ZONE_W ? 'ok' : ''}>
                {needle >= zoneStart && needle <= zoneStart + ZONE_W ? 'LOCK' : 'SCAN'}
              </span>
            </div>
            <button type="button" className="game-btn primary spy-action" onClick={captureSignal}>
              Захватить сигнал
            </button>
          </div>
        )}

        {phase === 'cipher' && (
          <div className="spy-cipher">
            <p className="spy-brief">
              Роторный сейф — когда метка на <strong>красной дуге</strong>, зафиксируй код{' '}
              <strong>{CIPHER_TARGETS[cipherRound]}</strong>
            </p>
            <div className="hack-dial spy-dial">
              <div className="hack-dial-zone" />
              <div className="hack-dial-hub" aria-hidden />
              <div className="hack-dial-arm" style={{ transform: `rotate(${cipherAngle}deg)` }} />
              <span className="hack-dial-label">{CIPHER_TARGETS[cipherRound]}</span>
            </div>
            <p className={`spy-dial-sync ${isDialInZone(cipherAngle) ? 'ok' : ''}`}>
              {isDialInZone(cipherAngle) ? '● SYNC · можно открывать' : '○ SCAN · жди красную дугу'}
            </p>
            <button type="button" className="game-btn primary spy-action" onClick={lockHit}>
              Открыть сектор
            </button>
          </div>
        )}

        {phase === 'exfil' && (
          <div className="spy-exfil">
            <p className="spy-brief">Система отслеживает канал — удерживай передачу ядра, пока не завершится выгрузка.</p>
            <div className="spy-exfil-terminal">
              <p>&gt; uplink active...</p>
              <p>&gt; calendar_core.bin — {Math.floor(exfil)}%</p>
              <p className="spy-exfil-blink">&gt; trace countermeasures detected_</p>
            </div>
            <button type="button" className="spy-exfil-btn" onPointerDown={exfilTap}>
              Удержать канал
            </button>
            <div className="spy-bar">
              <i style={{ width: `${exfil}%` }} />
            </div>
          </div>
        )}

        {phase === 'won' && <p className="spy-win">Сейф открыт. Календарное ядро извлечено.</p>}
        {phase === 'lost' && (
          <div className="spy-fail">
            <p>Тревога. Сессия оборвана протоколом «Стена».</p>
            <button type="button" className="game-btn" onClick={restart}>
              Повторить операцию
            </button>
          </div>
        )}

        {failMsg && phase !== 'lost' && phase !== 'won' && <p className="spy-error">{failMsg}</p>}
      </div>

      <footer className="spy-mission-foot">
        <span>CHANNEL: ENCRYPTED</span>
        <span>AGENT: ARCHIVIST</span>
        <span>TRACE: MINIMAL</span>
      </footer>
    </div>
  )
}
