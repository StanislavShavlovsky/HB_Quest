import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AUDIO, type AudioTrack } from '../data/assets'

type AudioCtx = {
  playTrack: (track: AudioTrack, loop?: boolean) => void
  setMuted: (v: boolean) => void
  muted: boolean
}

const Ctx = createContext<AudioCtx | null>(null)

export function AudioProvider({ children }: { children: ReactNode }) {
  const bgm = useRef<HTMLAudioElement | null>(null)
  const current = useRef<AudioTrack>('none')
  const [muted, setMutedState] = useState(false)

  const playTrack = useCallback((track: AudioTrack, loop = true) => {
    if (track === 'none') return
    if (track === current.current && bgm.current && !bgm.current.paused) return
    current.current = track
    if (!bgm.current) bgm.current = new Audio()
    const src = AUDIO[track as keyof typeof AUDIO]
    if (!src) return
    bgm.current.src = encodeURI(src)
    bgm.current.loop = loop
    bgm.current.volume = muted ? 0 : 0.32
    bgm.current.play().catch(() => {})
  }, [muted])

  const setMuted = useCallback((v: boolean) => {
    setMutedState(v)
    if (bgm.current) bgm.current.volume = v ? 0 : 0.32
  }, [])

  useEffect(() => {
    return () => {
      bgm.current?.pause()
    }
  }, [])

  return <Ctx.Provider value={{ playTrack, setMuted, muted }}>{children}</Ctx.Provider>
}

export function useAudio() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAudio outside provider')
  return ctx
}

export function SceneMusic({ track }: { track: AudioTrack }) {
  const { playTrack } = useAudio()
  useEffect(() => {
    playTrack(track)
  }, [track, playTrack])
  return null
}
