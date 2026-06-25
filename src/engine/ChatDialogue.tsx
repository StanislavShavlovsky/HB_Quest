import { useEffect, useRef, useState } from 'react'
import { hero, getPortraitForSpeaker } from '../data/characters'
import type { ChatMessage } from '../data/story'

type Props = {
  sceneId: string
  title?: string
  lines: ChatMessage[]
  onComplete: () => void
}

function isVillainLine(m: ChatMessage) {
  return m.isVillain || m.speaker === 'Архивариус' || m.speaker === '???'
}

function GlitchMiniGame({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0.35)
  const doneRef = useRef(false)

  useEffect(() => {
    const drain = window.setInterval(() => {
      setProgress((p) => Math.max(0, p - 0.018))
    }, 40)
    return () => window.clearInterval(drain)
  }, [])

  const tap = () => {
    if (doneRef.current) return
    setProgress((p) => {
      const next = Math.min(1, p + 0.14)
      if (next >= 1) {
        doneRef.current = true
        window.setTimeout(onDone, 200)
      }
      return next
    })
  }

  return (
    <div className="chat-glitch-game">
      <p>Архивариус ломает канал — жми, чтобы удержать связь!</p>
      <button type="button" className="chat-glitch-btn" onPointerDown={tap}>
        🛡️ Блокировать помеху
      </button>
      <div className="chat-glitch-bar">
        <i style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  )
}

export function ChatDialogue({ sceneId, title, lines, onComplete }: Props) {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState<ChatMessage[]>([])
  const [typingDone, setTypingDone] = useState(false)
  const [miniGameDone, setMiniGameDone] = useState(false)
  const feedRef = useRef<HTMLDivElement>(null)
  const onCompleteRef = useRef(onComplete)

  onCompleteRef.current = onComplete

  useEffect(() => {
    setIndex(0)
    setVisible([])
    setTypingDone(false)
    setMiniGameDone(false)
  }, [sceneId])

  const line = lines[index]
  const isLast = index >= lines.length - 1
  const needsMiniGame = Boolean(line?.miniGame === 'glitch')
  const miniGameBlocking = needsMiniGame && typingDone && !miniGameDone

  useEffect(() => {
    const content = lines[index]
    if (!content) return

    setTypingDone(false)
    setMiniGameDone(false)
    let charIndex = 0

    setVisible(() => {
      const done = lines.slice(0, index).map((l) => ({ ...l }))
      return [...done, { ...content, text: '' }]
    })

    const timer = window.setInterval(() => {
      charIndex += 1
      setVisible(() => {
        const done = lines.slice(0, index).map((l) => ({ ...l }))
        return [...done, { ...content, text: content.text.slice(0, charIndex) }]
      })
      if (charIndex >= content.text.length) {
        window.clearInterval(timer)
        setTypingDone(true)
      }
    }, 18)

    return () => window.clearInterval(timer)
  }, [index, lines, sceneId])

  useEffect(() => {
    const feed = feedRef.current
    if (!feed) return
    feed.scrollTop = feed.scrollHeight
  }, [visible, miniGameBlocking])

  const advance = () => {
    if (!line) {
      onCompleteRef.current()
      return
    }

    if (miniGameBlocking) return

    const current = visible[visible.length - 1]
    if (current && current.text.length < line.text.length) {
      setVisible((v) => {
        const next = [...v]
        next[next.length - 1] = { ...line, text: line.text }
        return next
      })
      setTypingDone(true)
      return
    }

    if (isLast) onCompleteRef.current()
    else setIndex((v) => v + 1)
  }

  if (!lines.length) return null

  return (
    <div className="chat-scene">
      <header className="chat-header">
        <button className="chat-back" type="button" aria-label="назад">
          ←
        </button>
        <div>
          <strong>{title ?? line?.speaker ?? 'Чат'}</strong>
          <span>зашифрованный канал · онлайн</span>
        </div>
        <span className="chat-live">● live</span>
      </header>

      <div className="chat-feed no-scrollbar" ref={feedRef}>
        {visible.map((m, i) => {
          if (!m.text) return null
          const mine = m.speaker === 'Никита'
          const sys = m.speaker === 'Система' || m.isSystem
          const villain = isVillainLine(m)
          return (
            <div
              className={`chat-bubble-wrap ${mine ? 'mine' : ''} ${sys ? 'system' : ''} ${villain ? 'villain' : ''}`}
              key={`${i}-${m.speaker}-${m.text.slice(0, 12)}`}
            >
              {!mine && !sys && (
                <img className="chat-avatar" src={m.portrait ?? getPortraitForSpeaker(m.speaker)} alt="" />
              )}
              <div className={`chat-bubble mood-${m.mood ?? 'normal'}`}>
                {!mine && !sys && <em>{m.speaker}</em>}
                <p>{m.text}</p>
                {m.time && <time>{m.time}</time>}
              </div>
              {mine && <img className="chat-avatar" src={hero.portrait} alt="" />}
            </div>
          )
        })}
      </div>

      <footer className="chat-footer">
        {miniGameBlocking ? (
          <GlitchMiniGame onDone={() => setMiniGameDone(true)} />
        ) : (
          <button className="chat-send" type="button" onClick={advance}>
            {isLast ? 'Продолжить ▶' : 'Далее ▶'}
          </button>
        )}
      </footer>
    </div>
  )
}
