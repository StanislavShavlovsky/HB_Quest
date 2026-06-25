import { useEffect, useState } from 'react'
import { GALLERY_PHOTOS, GALLERY_VIDEO } from '../data/assets'

type Props = { onContinue: () => void }

export function Gallery({ onContinue }: Props) {
  const [index, setIndex] = useState<number | null>(null)
  const [seen, setSeen] = useState(0)
  const total = GALLERY_PHOTOS.length + 1

  const open = (i: number) => {
    setIndex(i)
    setSeen((s) => Math.min(total, s + 1))
  }

  const close = () => setIndex(null)

  const prev = () => {
    if (index === null) return
    setIndex((index - 1 + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length)
  }

  const next = () => {
    if (index === null) return
    setIndex((index + 1) % GALLERY_PHOTOS.length)
  }

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index])

  return (
    <section className="gallery-screen">
      <header className="gallery-head">
        <p className="case-tag">Архив · не стёрто</p>
        <h2>Галерея Никиты</h2>
        <p>Фото и видео, которые Архивариус не смог удалить. Просмотрено: {seen}/{total}</p>
      </header>

      <div className="gallery-grid">
        {GALLERY_PHOTOS.map((src, i) => (
          <button key={src} type="button" className="gallery-item" onClick={() => open(i)}>
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
        <div className="gallery-video-wrap">
          <video className="gallery-video" src={GALLERY_VIDEO} controls playsInline preload="metadata" />
          <span>видео</span>
        </div>
      </div>

      {index !== null && (
        <div className="gallery-lightbox" onClick={close}>
          <button type="button" className="gallery-nav gallery-prev" onClick={(e) => { e.stopPropagation(); prev() }} aria-label="назад">
            ‹
          </button>
          <img src={GALLERY_PHOTOS[index]} alt="" onClick={(e) => e.stopPropagation()} />
          <button type="button" className="gallery-nav gallery-next" onClick={(e) => { e.stopPropagation(); next() }} aria-label="вперёд">
            ›
          </button>
          <span className="gallery-counter">{index + 1} / {GALLERY_PHOTOS.length}</span>
        </div>
      )}

      <footer className="gallery-foot">
        <button type="button" className="game-btn" onClick={onContinue}>
          Дальше — финал ▶
        </button>
      </footer>
    </section>
  )
}
