import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { friends } from '../data/characters'
import type { DialogueLine } from '../data/story'

type Props = {
  lines: DialogueLine[]
  onComplete: () => void
}

export function DialogueBox({ lines, onComplete }: Props) {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState('')
  const line = lines[index]
  const isLast = index >= lines.length - 1

  useEffect(() => {
    setVisible('')
    let i = 0
    const timer = window.setInterval(() => {
      i += 1
      setVisible(line.text.slice(0, i))
      if (i >= line.text.length) window.clearInterval(timer)
    }, 18)
    return () => window.clearInterval(timer)
  }, [index, line.text])

  const advance = () => {
    if (visible.length < line.text.length) {
      setVisible(line.text)
      return
    }
    if (isLast) onComplete()
    else setIndex((v) => v + 1)
  }

  const speakerFriend = friends.find((f) => f.name === line.speaker)

  return (
    <div className="dialogue-overlay" onClick={advance}>
      <div className={`dialogue-box mood-${line.mood ?? 'normal'}`}>
        <div
          className="dialogue-portrait"
          style={{ '--accent': line.speakerColor ?? speakerFriend?.color ?? '#9cf6ff' } as CSSProperties}
        >
          <span>
            {speakerFriend?.emoji ??
              (line.speaker === 'Никита' ? '🎮' : line.speaker === 'Хроноед' || line.speaker === '???' ? '⏳' : '📖')}
          </span>
        </div>
        <div className="dialogue-content">
          <strong style={{ color: line.speakerColor ?? '#9cf6ff' }}>{line.speaker}</strong>
          <p>
            {visible}
            <span className="dialogue-cursor">|</span>
          </p>
          <em>{isLast ? 'Нажми, чтобы продолжить ▶' : 'Нажми ▶'}</em>
        </div>
      </div>
    </div>
  )
}
