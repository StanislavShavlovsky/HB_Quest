import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { friends, villain, type Friend } from '../data/characters'

type Props = { onWin: () => void; power?: number }
type Status = 'fight' | 'won'
type CurseKind = 'silence' | 'seal' | 'cipher' | 'static' | 'bind'

type StaticNode = { id: number; x: number; y: number; cleared: boolean }

type CurseState = {
  kind: CurseKind
  expiresAt: number
  mash: number
  mashTarget: number
  hold: number
  cipherOrder: string[]
  cipherChips: string[]
  cipherStep: number
  nodes: StaticNode[]
  bindOrder: string[]
  bindDisplay: string[]
  bindStep: number
}

const BOSS_HP = 1200
const COOLDOWN_MS = 520
const ERASE_WINDOW_MS = 3200

const CURSE_META: Record<
  CurseKind,
  { title: string; hint: string; bossLine: string; durationMs: number; mashTarget?: number }
> = {
  silence: {
    title: 'Проклятие тишины',
    hint: 'Канал заглушён. Жми «Прорвать связь!» быстро — верни голос друзьям.',
    bossLine: '…Тишина. Сейчас никто вас не услышит.',
    durationMs: 4800,
    mashTarget: 10,
  },
  seal: {
    title: 'Печать архива',
    hint: 'Удерживай кнопку, пока печать не треснет. Не отпускай!',
    bossLine: 'Печать на канале. Молчите — или сломайте её.',
    durationMs: 5200,
  },
  cipher: {
    title: 'Шифр даты',
    hint: 'Введи код по порядку — иначе друзья останутся в тени.',
    bossLine: 'Без кода 26·06 связь мёртва. Вспоминай.',
    durationMs: 6200,
  },
  static: {
    title: 'Помехи на канале',
    hint: 'Гаси все всплески помех, пока они не сожрали запись.',
    bossLine: 'Помехи! Я перекрою вам все частоты.',
    durationMs: 5600,
  },
  bind: {
    title: 'Связующие нити',
    hint: 'Архивариус связал имена. Жми их по порядку — разрежь нити.',
    bossLine: 'Их имена — мои нити. Вырежь их — если успеешь.',
    durationMs: 6800,
  },
}

const BOSS_SPEECH = {
  intro: '26 июня почти стёрто. Ещё один импульс — и праздника не будет.',
  phase2: 'Вы цепляетесь за воспоминания? Я перепишу их в пустоту.',
  phase3: 'Полное стирание. Object 26-06… исчезнет навсегда.',
  erase: 'СТИРАНИЕ! Удержи дату — отрази импульс!',
  eraseFail: 'Ха. Запись снова трескается. Ещё разок — и июня не будет.',
  eraseOk: '…Помеха. Ладно. Вы только оттягиваете неизбежное.',
  curseBreak: 'Связь восстановлена! Бей, пока канал открыт!',
  curseFail: 'Проклятие сработало. Запись «26 июня» ослабла…',
  lowHp: 'Невозможно… дата… возвращается в архив…',
  win: '26 июня… снова в календаре…',
} as const

const FRIEND_LINES: Record<string, string[]> = {
  vika: ['Вика: «Держим связь, брат!»', 'Вика: «Семья не стирается!»'],
  stas: ['Стас: «Частота на тебя, Архивариус!»', 'Стас: «Сигнал пробит!»'],
  polina: ['Полина: «Коридор открыт — бей!»', 'Полина: «Я знаю выход!»'],
  'egor-m': ['Егор М: «Щит держит!»', 'Егор М: «Тактика работает!»'],
  egor: ['Егор: «Вот тебе скука!»', 'Егор: «Прямо в ядро!»'],
  sergey: ['Сергей: «Канал чиню — бей!»', 'Сергей: «Отражено!»'],
  masha: ['Маша: «Свет включён!»', 'Маша: «Не потемнеет!»'],
  andrey: ['Андрей: «Object 26-06 — огонь!»', 'Андрей: «Ангар открыт!»'],
}

function pick<T>(arr: T[]) {
  return arr[Math.floor(Math.random() * arr.length)]!
}

function shuffle<T>(arr: T[]) {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

function makeStaticNodes(): StaticNode[] {
  return Array.from({ length: 4 }, (_, id) => ({
    id,
    x: 12 + Math.random() * 76,
    y: 18 + Math.random() * 58,
    cleared: false,
  }))
}

function pickCurseKind(phase: number, last: CurseKind | null): CurseKind {
  const pool: CurseKind[] =
    phase === 1
      ? ['silence', 'seal', 'cipher', 'static']
      : phase === 2
        ? ['silence', 'seal', 'cipher', 'static', 'bind']
        : ['seal', 'cipher', 'static', 'bind', 'silence']
  const filtered = last ? pool.filter((k) => k !== last) : pool
  return pick(filtered.length ? filtered : pool)
}

function buildCurse(kind: CurseKind, phase: number): CurseState {
  const meta = CURSE_META[kind]
  const cipherOrder = phase >= 3 ? ['26', '06', '2006'] : ['26', '06']
  const bindFriends = shuffle(friends).slice(0, 3)
  const bindIds = bindFriends.map((f) => f.id)
  return {
    kind,
    expiresAt: Date.now() + meta.durationMs,
    mash: 0,
    mashTarget: meta.mashTarget ?? 10,
    hold: 0,
    cipherOrder,
    cipherChips: shuffle(cipherOrder),
    cipherStep: 0,
    nodes: kind === 'static' ? makeStaticNodes() : [],
    bindOrder: bindIds,
    bindDisplay: shuffle(bindIds),
    bindStep: 0,
  }
}

export function FinalBoss({ onWin, power = 0 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const usedRef = useRef<Set<string>>(new Set())
  const streakRef = useRef<string[]>([])
  const eraseCounteredRef = useRef(false)
  const bonusRef = useRef(0)
  const curseRef = useRef<CurseState | null>(null)
  const eraseActiveRef = useRef(false)
  const holdingRef = useRef(false)
  const lastCurseKindRef = useRef<CurseKind | null>(null)

  const [hp, setHp] = useState(BOSS_HP)
  const [phase, setPhase] = useState(1)
  const [dateIntegrity, setDateIntegrity] = useState(100)
  const [shake, setShake] = useState(false)
  const [flash, setFlash] = useState(false)
  const [status, setStatus] = useState<Status>('fight')
  const [bossSpeech, setBossSpeech] = useState<string>(BOSS_SPEECH.intro)
  const [actionLog, setActionLog] = useState(
    'Жми разных друзей подряд — комбо растёт. Иногда Архивариус накладывает проклятия — снимай их!',
  )
  const [combo, setCombo] = useState(0)
  const [lastHit, setLastHit] = useState(0)
  const [cooldowns, setCooldowns] = useState<Record<string, number>>({})
  const [eraseActive, setEraseActive] = useState(false)
  const [curse, setCurse] = useState<CurseState | null>(null)
  const [curseTick, setCurseTick] = useState(0)

  const hpRef = useRef(hp)
  const phaseRef = useRef(phase)
  const statusRef = useRef(status)
  hpRef.current = hp
  phaseRef.current = phase
  statusRef.current = status
  eraseActiveRef.current = eraseActive
  curseRef.current = curse

  const speak = useCallback((line: string) => setBossSpeech(line), [])

  const dealBonusHit = useCallback((amount: number, log: string) => {
    setHp((h) => {
      const next = Math.max(0, h - amount)
      if (next <= 0) {
        setStatus('won')
        speak(BOSS_SPEECH.win)
        setActionLog('26 июня возвращено в архив!')
        window.setTimeout(onWin, 2000)
      }
      return next
    })
    setLastHit(amount)
    setActionLog(log)
    setShake(true)
    window.setTimeout(() => setShake(false), 220)
  }, [onWin, speak])

  const breakCurse = useCallback(() => {
    if (!curseRef.current) return
    const kind = curseRef.current.kind
    lastCurseKindRef.current = kind
    curseRef.current = null
    holdingRef.current = false
    setCurse(null)
    bonusRef.current = 1.3
    setDateIntegrity((d) => Math.min(100, d + 6))
    speak(BOSS_SPEECH.curseBreak)
    const riposte = 22 + phaseRef.current * 8
    dealBonusHit(riposte, `${CURSE_META[kind].title} снято! Контрудар −${riposte} HP · следующая атака ×1.3`)
    setFlash(true)
    window.setTimeout(() => setFlash(false), 200)
  }, [dealBonusHit, speak])

  const failCurse = useCallback(() => {
    if (!curseRef.current) return
    const kind = curseRef.current.kind
    lastCurseKindRef.current = kind
    curseRef.current = null
    holdingRef.current = false
    setCurse(null)
    setDateIntegrity((d) => Math.max(0, d - 14))
    speak(BOSS_SPEECH.curseFail)
    setActionLog(`${CURSE_META[kind].title} сработало — друзья снова доступны, но запись ослабла.`)
    setShake(true)
    window.setTimeout(() => setShake(false), 280)
  }, [speak])

  const startCurse = useCallback(() => {
    if (statusRef.current !== 'fight' || curseRef.current) return
    const kind = pickCurseKind(phaseRef.current, lastCurseKindRef.current)
    const next = buildCurse(kind, phaseRef.current)
    curseRef.current = next
    setCurse(next)
    setEraseActive(false)
    eraseCounteredRef.current = true
    speak(CURSE_META[kind].bossLine)
    setActionLog(CURSE_META[kind].hint)
  }, [speak])

  useEffect(() => {
    const img = new Image()
    img.src = villain.portrait
    imgRef.current = img
  }, [])

  useEffect(() => {
    const t = window.setInterval(() => {
      setCooldowns((c) => {
        const next = { ...c }
        let changed = false
        Object.keys(next).forEach((k) => {
          if (next[k]! > 0) {
            next[k] = Math.max(0, next[k]! - 100)
            changed = true
          }
        })
        return changed ? next : c
      })
    }, 100)
    return () => window.clearInterval(t)
  }, [])

  useEffect(() => {
    if (status !== 'fight') return
    const interval = phase === 1 ? 11000 : phase === 2 ? 8500 : 6200

    const pulse = () => {
      if (statusRef.current !== 'fight' || curseRef.current) return
      eraseCounteredRef.current = false
      setEraseActive(true)
      speak(BOSS_SPEECH.erase)

      window.setTimeout(() => {
        setEraseActive(false)
        if (!eraseCounteredRef.current && !curseRef.current) {
          setDateIntegrity((d) => Math.max(0, d - 18))
          speak(BOSS_SPEECH.eraseFail)
          setActionLog('Пропущено стирание — запись «26 июня» ослабла. Жми «Отразить» или атакуй вовремя!')
          setShake(true)
          window.setTimeout(() => setShake(false), 280)
        }
      }, ERASE_WINDOW_MS)
    }

    const first = window.setTimeout(pulse, interval)
    const loop = window.setInterval(pulse, interval + ERASE_WINDOW_MS + 1200)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(loop)
    }
  }, [phase, status, speak])

  useEffect(() => {
    if (status !== 'fight') return
    const gap = phase === 1 ? 17000 : phase === 2 ? 13000 : 10000

    const tryCurse = () => {
      if (statusRef.current !== 'fight' || curseRef.current || eraseActiveRef.current) return
      startCurse()
    }

    const first = window.setTimeout(tryCurse, Math.round(gap * 0.65))
    const loop = window.setInterval(tryCurse, gap)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(loop)
    }
  }, [phase, status, startCurse])

  useEffect(() => {
    if (!curse) return
    const tick = window.setInterval(() => {
      const c = curseRef.current
      if (!c) return

      if (Date.now() >= c.expiresAt) {
        failCurse()
        return
      }

      if (holdingRef.current && c.kind === 'seal') {
        setCurse((prev) => {
          if (!prev || prev.kind !== 'seal') return prev
          const hold = Math.min(100, prev.hold + 5)
          if (hold >= 100) {
            window.setTimeout(breakCurse, 0)
          }
          return { ...prev, hold }
        })
      }

      setCurseTick((t) => t + 1)
    }, 100)
    return () => window.clearInterval(tick)
  }, [curse, breakCurse, failCurse])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || status !== 'fight') return
    const ctx = canvas.getContext('2d')!
    canvas.width = 800
    canvas.height = 420
    let raf = 0
    let t = 0

    const draw = () => {
      t += 0.016
      ctx.clearRect(0, 0, 800, 420)

      const pulse = 0.5 + Math.sin(t * 2.2) * 0.5
      const g = ctx.createRadialGradient(400, 200, 10, 400, 200, 420)
      g.addColorStop(0, `rgba(${80 + phase * 30},10,${20 + phase * 8},${0.4 + phase * 0.06})`)
      g.addColorStop(1, '#030303')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 800, 420)

      for (let i = 0; i < 22; i++) {
        const a = t * (0.35 + phase * 0.08) + i
        ctx.strokeStyle = `rgba(196,30,58,${0.06 + (i % 3) * 0.035})`
        ctx.beginPath()
        ctx.arc(400, 210, 28 + i * 15 + Math.sin(a) * 10, 0, Math.PI * 2)
        ctx.stroke()
      }

      if (curse) {
        ctx.fillStyle = `rgba(40, 0, 20, ${0.35 + Math.sin(t * 5) * 0.08})`
        ctx.fillRect(0, 0, 800, 420)
        ctx.strokeStyle = `rgba(120, 20, 50, ${0.25 + pulse * 0.2})`
        ctx.lineWidth = 2
        for (let i = 0; i < 6; i++) {
          const y = 80 + i * 55 + Math.sin(t * 2 + i) * 8
          ctx.beginPath()
          ctx.moveTo(0, y)
          ctx.bezierCurveTo(200, y + 30, 600, y - 30, 800, y + 10)
          ctx.stroke()
        }
      }

      if (eraseActive) {
        const beam = 0.35 + Math.sin(t * 14) * 0.25
        ctx.fillStyle = `rgba(196,30,58,${beam * 0.35})`
        ctx.fillRect(0, 0, 800, 420)
        ctx.strokeStyle = `rgba(255,80,112,${0.5 + pulse * 0.4})`
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(400, 20)
        ctx.lineTo(400 + Math.sin(t * 8) * 120, 400)
        ctx.stroke()
      }

      if (imgRef.current?.complete) {
        const w = 158 + phase * 14 + Math.sin(t * 3) * 8
        ctx.save()
        ctx.shadowColor = curse ? '#6a1030' : eraseActive ? '#ff2040' : '#c41e3a'
        ctx.shadowBlur = (curse ? 45 : eraseActive ? 55 : 35) + phase * 12
        ctx.drawImage(imgRef.current, 400 - w / 2, 112 - w / 2 + Math.sin(t * 2) * 5, w, w)
        ctx.restore()
      }

      ctx.fillStyle = '#fff'
      ctx.font = 'bold 26px Manrope, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(villain.name, 400, 46)
      ctx.font = '13px JetBrains Mono, monospace'
      ctx.fillStyle = '#888'
      ctx.fillText(`${villain.title} · Фаза ${phase}`, 400, 66)

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [phase, status, eraseActive, curse])

  const counterErase = () => {
    if (!eraseActive || status !== 'fight' || curse) return
    eraseCounteredRef.current = true
    setEraseActive(false)
    bonusRef.current = 1.35
    setDateIntegrity((d) => Math.min(100, d + 8))
    speak(BOSS_SPEECH.eraseOk)
    setActionLog('Импульс отражён! Следующая атака — ×1.35.')
    setFlash(true)
    window.setTimeout(() => setFlash(false), 200)
  }

  const onMashCurse = () => {
    setCurse((prev) => {
      if (!prev || prev.kind !== 'silence') return prev
      const mash = prev.mash + 1
      if (mash >= prev.mashTarget) window.setTimeout(breakCurse, 0)
      return { ...prev, mash }
    })
  }

  const onCipherChip = (chip: string) => {
    setCurse((prev) => {
      if (!prev || prev.kind !== 'cipher') return prev
      const expected = prev.cipherOrder[prev.cipherStep]
      if (chip !== expected) {
        setActionLog(`Неверно! Нужен код: ${prev.cipherOrder.join(' → ')}`)
        return { ...prev, cipherStep: 0 }
      }
      const cipherStep = prev.cipherStep + 1
      if (cipherStep >= prev.cipherOrder.length) window.setTimeout(breakCurse, 0)
      return { ...prev, cipherStep }
    })
  }

  const onStaticNode = (id: number) => {
    setCurse((prev) => {
      if (!prev || prev.kind !== 'static') return prev
      const nodes = prev.nodes.map((n) => (n.id === id ? { ...n, cleared: true } : n))
      if (nodes.every((n) => n.cleared)) window.setTimeout(breakCurse, 0)
      return { ...prev, nodes }
    })
  }

  const onBindFriend = (friendId: string) => {
    setCurse((prev) => {
      if (!prev || prev.kind !== 'bind') return prev
      const expected = prev.bindOrder[prev.bindStep]
      if (friendId !== expected) {
        setActionLog('Не та нить! Смотри порядок сверху.')
        return { ...prev, bindStep: 0 }
      }
      const bindStep = prev.bindStep + 1
      if (bindStep >= prev.bindOrder.length) window.setTimeout(breakCurse, 0)
      return { ...prev, bindStep }
    })
  }

  const attack = (friend: Friend) => {
    if (status !== 'fight' || curse) return
    if ((cooldowns[friend.id] ?? 0) > 0) return

    if (eraseActive) counterErase()

    const base = Math.round(friend.power / 2.6) + Math.floor(power * 0.65) + phase * 5

    const prev = streakRef.current
    let streak: string[]
    if (prev.length > 0 && prev[prev.length - 1] === friend.id) {
      streak = [friend.id]
    } else {
      streak = [...prev, friend.id]
    }
    streakRef.current = streak

    const streakLen = streak.length
    const comboMul =
      streakLen >= 4 ? 1.65 : streakLen === 3 ? 1.45 : streakLen === 2 ? 1.25 : 1
    setCombo(streakLen >= 2 ? streakLen : 0)

    const repeat = usedRef.current.has(friend.id) ? 0.88 : 1
    const bonus = bonusRef.current > 1 ? bonusRef.current : 1
    bonusRef.current = 0
    const dmg = Math.max(12, Math.round(base * repeat * comboMul * bonus))

    usedRef.current.add(friend.id)
    setCooldowns((c) => ({ ...c, [friend.id]: COOLDOWN_MS }))
    setShake(true)
    window.setTimeout(() => setShake(false), 220)
    setDateIntegrity((d) => Math.min(100, d + 4))
    setLastHit(dmg)

    const quip = pick(FRIEND_LINES[friend.id] ?? [`${friend.name} атакует!`])
    setActionLog(
      `${quip} → −${dmg} HP${comboMul > 1 ? ` · комбо ×${comboMul.toFixed(2)} (${streakLen} подряд)` : ''}${bonus > 1 ? ' · бонус!' : ''}`,
    )

    setHp((h) => {
      const next = Math.max(0, h - dmg)
      const pct = (next / BOSS_HP) * 100

      if (pct <= 66 && phaseRef.current === 1) {
        setPhase(2)
        speak(BOSS_SPEECH.phase2)
      }
      if (pct <= 33 && phaseRef.current === 2) {
        setPhase(3)
        speak(BOSS_SPEECH.phase3)
      }
      if (pct <= 18 && next > 0) speak(BOSS_SPEECH.lowHp)

      if (next <= 0) {
        setStatus('won')
        speak(BOSS_SPEECH.win)
        setActionLog('26 июня возвращено в архив!')
        window.setTimeout(onWin, 2000)
      }
      return next
    })
  }

  const hpPct = Math.round((hp / BOSS_HP) * 100)
  const datePct = Math.round(dateIntegrity)
  const friendsLocked = curse !== null
  const curseRemaining = curse ? Math.max(0, curse.expiresAt - Date.now()) : 0
  void curseTick

  const bindFriends = curse?.kind === 'bind'
    ? curse.bindOrder.map((id) => friends.find((f) => f.id === id)!)
    : []

  return (
    <section className={`boss-screen ${shake ? 'shake' : ''} ${flash ? 'boss-flash' : ''}`}>
      <div className="boss-phase-row">
        <span className="boss-phase">Фаза {phase}</span>
        {combo >= 2 && (
          <span className="boss-combo">
            Комбо {combo} · ×{combo >= 4 ? '1.65' : combo === 3 ? '1.45' : '1.25'}
          </span>
        )}
        {lastHit > 0 && <span className="boss-last-hit">−{lastHit}</span>}
        {friendsLocked && <span className="boss-curse-badge">⛓ Проклятие</span>}
      </div>

      <div className="boss-speech">
        <img src={villain.portrait} alt="" className="boss-speech-portrait" />
        <div className="boss-speech-bubble">
          <span className="boss-speech-name">{villain.name}</span>
          <p>{bossSpeech}</p>
        </div>
      </div>

      <div className="boss-canvas-wrap">
        <canvas ref={canvasRef} className="boss-canvas" />
        {curse?.kind === 'static' && (
          <div className="boss-static-layer">
            {curse.nodes.map((node) =>
              node.cleared ? null : (
                <button
                  key={node.id}
                  type="button"
                  className="boss-static-node"
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  onClick={() => onStaticNode(node.id)}
                  aria-label="Погасить помеху"
                />
              ),
            )}
          </div>
        )}
      </div>

      <div className="boss-bars">
        <div className="boss-bar-block">
          <label>Архивариус</label>
          <div className="boss-hp">
            <i style={{ width: `${hpPct}%` }} />
            <span>{hp} / {BOSS_HP}</span>
          </div>
        </div>
        <div className="boss-bar-block">
          <label>Запись «26 июня»</label>
          <div className="boss-date-bar">
            <i style={{ width: `${datePct}%` }} />
            <span>{datePct}%</span>
          </div>
        </div>
      </div>

      {curse && (
        <div className="boss-curse-panel">
          <div className="boss-curse-head">
            <strong>{CURSE_META[curse.kind].title}</strong>
            <span>{(curseRemaining / 1000).toFixed(1)}с</span>
          </div>
          <div className="boss-curse-timer">
            <i style={{ width: `${Math.max(0, (curseRemaining / CURSE_META[curse.kind].durationMs) * 100)}%` }} />
          </div>

          {curse.kind === 'silence' && (
            <div className="boss-curse-body">
              <button type="button" className="boss-curse-mash" onClick={onMashCurse}>
                Прорвать связь!
              </button>
              <span className="boss-curse-progress">
                {curse.mash} / {curse.mashTarget}
              </span>
            </div>
          )}

          {curse.kind === 'seal' && (
            <div className="boss-curse-body">
              <button
                type="button"
                className="boss-curse-hold"
                onMouseDown={() => { holdingRef.current = true }}
                onMouseUp={() => { holdingRef.current = false }}
                onMouseLeave={() => { holdingRef.current = false }}
                onTouchStart={() => { holdingRef.current = true }}
                onTouchEnd={() => { holdingRef.current = false }}
              >
                Удерживай · {curse.hold}%
              </button>
              <div className="boss-curse-hold-bar">
                <i style={{ width: `${curse.hold}%` }} />
              </div>
            </div>
          )}

          {curse.kind === 'cipher' && (
            <div className="boss-curse-body boss-curse-cipher">
              <span className="boss-curse-seq">
                {curse.cipherOrder.map((chip, i) => (
                  <em key={chip + i} className={i < curse.cipherStep ? 'done' : i === curse.cipherStep ? 'active' : ''}>
                    {chip}
                  </em>
                ))}
              </span>
              <div className="boss-curse-chips">
                {curse.cipherChips.map((chip, i) => (
                  <button key={`${chip}-${i}`} type="button" onClick={() => onCipherChip(chip)}>
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {curse.kind === 'bind' && (
            <div className="boss-curse-body boss-curse-bind">
              <span className="boss-curse-seq">
                {bindFriends.map((f, i) => (
                  <em key={f.id} className={i < curse.bindStep ? 'done' : i === curse.bindStep ? 'active' : ''}>
                    {f.emoji} {f.name}
                  </em>
                ))}
              </span>
              <div className="boss-curse-bind-row">
                {curse.bindDisplay.map((id) => {
                  const f = friends.find((x) => x.id === id)!
                  return (
                    <button key={f.id} type="button" onClick={() => onBindFriend(f.id)}>
                      <img src={f.portrait} alt="" />
                      {f.name}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {curse.kind === 'static' && (
            <p className="boss-curse-static-hint">Жми всплески на экране боя ↑</p>
          )}
        </div>
      )}

      {eraseActive && !curse && (
        <button type="button" className="boss-erase-btn" onClick={counterErase}>
          ⚡ Отразить стирание!
        </button>
      )}

      <p className="boss-hint">{actionLog}</p>
      <p className="boss-subhint">
        {friendsLocked
          ? 'Друзья заблокированы — сними проклятие!'
          : 'Комбо · стирание · проклятия — три угрозы. Разнообразь тактику.'}
      </p>

      <div className={`boss-friends ${friendsLocked ? 'locked' : ''}`}>
        {friends.map((f) => {
          const cd = cooldowns[f.id] ?? 0
          return (
            <button
              key={f.id}
              type="button"
              className={`boss-friend ${cd > 0 ? 'cooldown' : ''} ${eraseActive && !friendsLocked ? 'erase-pulse' : ''}`}
              style={{ '--accent': f.color } as CSSProperties}
              disabled={status === 'won' || cd > 0 || friendsLocked}
              onClick={() => attack(f)}
              title={friendsLocked ? 'Сначала сними проклятие' : f.ability}
            >
              <img src={f.portrait} alt={f.name} />
              <strong>{f.name}</strong>
              <span className="boss-friend-role">{f.emoji}</span>
              {friendsLocked && <span className="boss-lock">🔒</span>}
              {cd > 0 && !friendsLocked && <span className="boss-cd">{Math.ceil(cd / 1000)}с</span>}
            </button>
          )
        })}
      </div>

      {status === 'won' && <div className="boss-win">26 июня возвращено в архив</div>}
    </section>
  )
}
