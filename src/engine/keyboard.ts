/** Раскладка-независимый ввод через e.code (физическая клавиша). */

export function isLeft(e: KeyboardEvent): boolean {
  return e.code === 'KeyA' || e.code === 'ArrowLeft'
}

export function isRight(e: KeyboardEvent): boolean {
  return e.code === 'KeyD' || e.code === 'ArrowRight'
}

export function isUp(e: KeyboardEvent): boolean {
  return e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space'
}

export function isDown(e: KeyboardEvent): boolean {
  return e.code === 'KeyS' || e.code === 'ArrowDown'
}

export function isJump(e: KeyboardEvent): boolean {
  return e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp'
}

export function rhythmLane(e: KeyboardEvent): number {
  const map: Record<string, number> = {
    KeyA: 0,
    KeyS: 1,
    KeyD: 2,
    KeyF: 3,
    Digit1: 0,
    Digit2: 1,
    Digit3: 2,
    Digit4: 3,
    ArrowLeft: 0,
    ArrowDown: 1,
    ArrowRight: 2,
    ArrowUp: 3,
  }
  return map[e.code] ?? -1
}

export function bindKeyState(set: { current: Set<string> }) {
  const down = (e: KeyboardEvent) => {
    if (isLeft(e)) set.current.add('left')
    if (isRight(e)) set.current.add('right')
    if (isJump(e)) set.current.add('jump')
    if (isDown(e)) set.current.add('down')
  }
  const up = (e: KeyboardEvent) => {
    if (isLeft(e)) set.current.delete('left')
    if (isRight(e)) set.current.delete('right')
    if (isJump(e)) set.current.delete('jump')
    if (isDown(e)) set.current.delete('down')
  }
  return { down, up }
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
