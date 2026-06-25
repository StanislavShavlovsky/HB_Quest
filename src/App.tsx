import { useCallback, useRef, useState } from 'react'
import { SCENE_MUSIC } from './data/assets'
import { getScene } from './data/story'
import { SceneMusic, useAudio } from './engine/AudioManager'
import { ChatDialogue } from './engine/ChatDialogue'
import { CutscenePanel, GameHUD, GameShell, MainMenu } from './engine/GameUI'
import { ClashGame } from './games/ClashGame'
import { Congratulations } from './games/Congratulations'
import { EscapeRunGame } from './games/EscapeRunGame'
import { FinalBoss } from './games/FinalBoss'
import { Gallery } from './games/Gallery'
import { MemoryGame } from './games/MemoryGame'
import { PlatformerGame } from './games/PlatformerGame'
import { SignalTraceGame } from './games/SignalTraceGame'
import { TankGame } from './games/TankGame'
import { RhythmGame } from './games/RhythmGame'
import { ArchiveHackGame } from './games/ArchiveHackGame'
import { DateStealGame } from './games/DateStealGame'

const SAVE_KEY = 'nikita-quest-v2'

function GameApp() {
  const savedScene = localStorage.getItem(SAVE_KEY)
  const [sceneId, setSceneId] = useState(() => savedScene ?? 'menu')
  const [chaptersDone, setChaptersDone] = useState(0)
  const { setMuted, muted } = useAudio()

  const scene = getScene(sceneId)
  const music = SCENE_MUSIC[sceneId] ?? 'ambientA'
  const sceneIdRef = useRef(sceneId)
  sceneIdRef.current = sceneId

  const goTo = useCallback((id: string | null) => {
    if (!id) return
    setSceneId(id)
    localStorage.setItem(SAVE_KEY, id)
  }, [])

  const completeGame = useCallback(() => {
    setChaptersDone((c) => c + 1)
    const next = getScene(sceneIdRef.current).next
    if (next) goTo(next)
  }, [goTo])

  const startNewGame = () => {
    localStorage.setItem(SAVE_KEY, 'prelude_intro')
    setSceneId('prelude_intro')
    setChaptersDone(0)
  }

  const continueGame = () => {
    const saved = localStorage.getItem(SAVE_KEY)
    if (saved && saved !== 'menu' && getScene(saved)) setSceneId(saved)
  }

  const restart = () => {
    localStorage.removeItem(SAVE_KEY)
    setSceneId('menu')
    setChaptersDone(0)
  }

  if (sceneId === 'menu') {
    return (
      <>
        <SceneMusic track={music} />
        <MainMenu
          hasSave={Boolean(savedScene && savedScene !== 'menu' && savedScene !== 'prelude_intro')}
          onContinue={continueGame}
          onNewGame={startNewGame}
          muted={muted}
          onToggleMute={() => setMuted(!muted)}
        />
      </>
    )
  }

  return (
    <div className="game-root">
      <SceneMusic track={music} />
      <div className="film-grain" aria-hidden="true" />
      <button type="button" className="mute-btn" onClick={() => setMuted(!muted)} aria-label="звук">
        {muted ? '🔇' : '🔊'}
      </button>

      <GameHUD act={scene.act} actTitle={scene.actTitle} title={scene.title} subtitle={scene.subtitle} />

      {scene.kind === 'cutscene' && scene.lines && (
        <CutscenePanel
          title={scene.title}
          subtitle={scene.subtitle}
          lines={scene.lines.map((l) => ({
            text: l.isSystem || l.speaker === 'Система' ? l.text : `${l.speaker}: ${l.text}`,
            highlight: l.mood === 'urgent' || l.mood === 'shock',
          }))}
          onNext={() => scene.next && goTo(scene.next)}
        />
      )}

      {scene.kind === 'dialogue' && scene.lines && (
        <ChatDialogue
          key={sceneId}
          sceneId={sceneId}
          title={scene.chatTitle}
          lines={scene.lines}
          onComplete={() => {
            const next = getScene(sceneIdRef.current).next
            if (next) goTo(next)
          }}
        />
      )}

      {scene.kind === 'game' && (
        <GameShell key={sceneId} title={scene.title}>
          {scene.game === 'escape' && <EscapeRunGame onWin={completeGame} />}
          {scene.game === 'signal' && <SignalTraceGame onWin={completeGame} />}
          {scene.game === 'clash' && <ClashGame onWin={completeGame} />}
          {scene.game === 'tanks' && <TankGame onWin={completeGame} />}
          {scene.game === 'platformer' && <PlatformerGame onWin={completeGame} />}
          {scene.game === 'memory' && <MemoryGame onWin={completeGame} />}
          {scene.game === 'rhythm' && <RhythmGame onWin={completeGame} />}
          {scene.game === 'archive_hack' && <ArchiveHackGame onWin={completeGame} />}
          {scene.game === 'date_steal' && <DateStealGame onWin={completeGame} />}
        </GameShell>
      )}

      {scene.kind === 'gallery' && <Gallery onContinue={() => scene.next && goTo(scene.next)} />}

      {scene.kind === 'boss' && <FinalBoss power={chaptersDone} onWin={() => scene.next && goTo(scene.next)} />}

      {scene.kind === 'congratulations' && <Congratulations onRestart={restart} />}
    </div>
  )
}

export default GameApp
