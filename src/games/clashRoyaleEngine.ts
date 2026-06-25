const W = 400
const H = 560
const RIVER_Y = H * 0.48
const BRIDGE_W = 70
const BRIDGE_L = W * 0.22
const BRIDGE_R = W - BRIDGE_L - BRIDGE_W
const MAX_ELIXIR = 10
const ELIXIR_REGEN_SEC = 2.35
const START_ELIXIR = 6
const VICTORY_TEXT = 'Башня скуки уничтожена!'

type Side = 'player' | 'enemy'
type UnitType = 'knight' | 'archer' | 'giant' | 'skeleton' | 'minion'
type TowerType = 'king' | 'princess'
type CardType = 'troop' | 'spell'
type SpawnType = UnitType

interface SpawnDef {
  type: SpawnType
  count: number
}

interface TroopCard {
  id: string
  name: string
  cost: number
  icon: string
  type: 'troop'
  spawn: SpawnDef[]
}

interface SpellCard {
  id: string
  name: string
  cost: number
  icon: string
  type: 'spell'
  radius: number
  damage: number
}

type Card = TroopCard | SpellCard

interface UnitStats {
  hp: number
  dmg: number
  speed: number
  range: number
  atkSpeed: number
  target: 'ground' | 'air_ground' | 'building'
  radius: number
  color: string
}

interface TowerArcher {
  ox: number
  oy: number
}

interface Tower {
  x: number
  y: number
  hp: number
  maxHp: number
  type: TowerType
  side: Side
  w: number
  h: number
  dead?: boolean
  range: number
  dmg: number
  atkSpeed: number
  atkCd: number
  aimAngle: number
  shootAnim: number
  lastTarget: Unit | null
  archers: TowerArcher[]
}

interface Unit {
  type: UnitType
  x: number
  y: number
  side: Side
  hp: number
  maxHp: number
  dmg: number
  speed: number
  range: number
  atkSpeed: number
  target: UnitStats['target']
  radius: number
  color: string
  atkCd: number
  anim: number
  portraitId?: string
}

interface Projectile {
  x: number
  y: number
  target: Unit | null
  hitTower?: Tower | null
  tx: number
  ty: number
  speed: number
  side: Side
  dmg: number
  type: 'arrow'
  fromTower: boolean
  angle: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  t: number
  color: string
}

interface FireballEffect {
  type: 'fireball'
  x: number
  y: number
  r: number
  maxR: number
  t: number
  dmg: number
}

type Effect = FireballEffect

interface TargetRef {
  kind: 'unit' | 'tower'
  ref: Unit | Tower
}

interface Point {
  x: number
  y: number
}

export interface ClashRoyaleUI {
  elixirFill: HTMLElement
  elixirText: HTMLElement
  cardsContainer: HTMLElement
  timerEl: HTMLElement
  hintEl?: HTMLElement
}

export interface ClashRoyaleCallbacks {
  onWin: () => void
  onLose?: () => void
}

declare global {
  interface Window {
    GameSfx?: { play: (name: string) => void }
  }
}

const CARD_POOL: Card[] = [
  { id: 'vika', name: 'Вика', cost: 3, icon: '🌸', type: 'troop', spawn: [{ type: 'archer', count: 2 }] },
  { id: 'stas', name: 'Стас', cost: 3, icon: '⚡', type: 'troop', spawn: [{ type: 'knight', count: 1 }] },
  { id: 'polina', name: 'Полина', cost: 4, icon: '🗺️', type: 'troop', spawn: [{ type: 'giant', count: 1 }] },
  { id: 'egor-m', name: 'Егор М', cost: 3, icon: '🛡️', type: 'troop', spawn: [{ type: 'skeleton', count: 3 }] },
  { id: 'egor', name: 'Егор', cost: 3, icon: '🔥', type: 'troop', spawn: [{ type: 'knight', count: 1 }] },
  { id: 'sergey', name: 'Сергей', cost: 3, icon: '🔧', type: 'troop', spawn: [{ type: 'archer', count: 1 }, { type: 'skeleton', count: 1 }] },
  { id: 'masha', name: 'Маша', cost: 3, icon: '✨', type: 'troop', spawn: [{ type: 'minion', count: 2 }] },
  { id: 'andrey', name: 'Андрей', cost: 5, icon: '🎖️', type: 'troop', spawn: [{ type: 'giant', count: 1 }] },
  { id: 'salute', name: 'Сальют', cost: 3, icon: '🎆', type: 'spell', radius: 58, damage: 380 },
]

const PORTRAIT_MAP: Record<string, string> = {
  vika: '/assets/Vika.jpg',
  stas: '/assets/Stas.jpg',
  polina: '/assets/Polina.jpg',
  'egor-m': '/assets/Yahor M.jpg',
  egor: '/assets/Yahor.jpg',
  sergey: '/assets/Sergay.jpg',
  masha: '/assets/Masha.jpg',
  andrey: '/assets/Andrey.jpg',
}

const portraitImages: Record<string, HTMLImageElement> = {}
Object.entries(PORTRAIT_MAP).forEach(([id, src]) => {
  const img = new Image()
  img.src = src
  portraitImages[id] = img
})

const UNIT_STATS: Record<UnitType, UnitStats> = {
  knight: { hp: 1200, dmg: 120, speed: 1.2, range: 28, atkSpeed: 1.0, target: 'ground', radius: 14, color: '#6b8cce' },
  archer: { hp: 250, dmg: 85, speed: 1.4, range: 120, atkSpeed: 0.9, target: 'air_ground', radius: 10, color: '#e8a0c8' },
  giant: { hp: 3200, dmg: 150, speed: 0.7, range: 30, atkSpeed: 1.4, target: 'building', radius: 22, color: '#8b7355' },
  skeleton: { hp: 60, dmg: 40, speed: 2.0, range: 20, atkSpeed: 0.6, target: 'ground', radius: 8, color: '#ccc' },
  minion: { hp: 180, dmg: 70, speed: 1.8, range: 25, atkSpeed: 0.8, target: 'ground', radius: 11, color: '#9b59b6' },
}

function shuffleCards<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function sfx(name: string): void {
  window.GameSfx?.play(name)
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function onBridge(x: number): boolean {
  return (x > BRIDGE_L && x < BRIDGE_L + BRIDGE_W) || (x > BRIDGE_R && x < BRIDGE_R + BRIDGE_W)
}

function initTowerCombat(t: Tower): void {
  t.range = t.type === 'king' ? 155 : 138
  t.dmg = t.type === 'king' ? 70 : 52
  t.atkSpeed = t.type === 'king' ? 0.95 : 0.72
  t.atkCd = Math.random() * 0.5
  t.aimAngle = t.side === 'player' ? -Math.PI / 2 : Math.PI / 2
  t.shootAnim = 0
  t.lastTarget = null
  if (t.type === 'king') {
    t.archers = [
      { ox: -12, oy: -t.h / 2 - 6 },
      { ox: 12, oy: -t.h / 2 - 6 },
    ]
  } else {
    t.archers = [
      { ox: -8, oy: -t.h / 2 - 4 },
      { ox: 8, oy: -t.h / 2 - 4 },
    ]
  }
}

function createTowers(): { player: Tower[]; enemy: Tower[] } {
  const towers = {
    player: [
      { x: W / 2, y: H - 55, hp: 2400, maxHp: 2400, type: 'king' as const, side: 'player' as const, w: 44, h: 50 },
      { x: W * 0.22, y: H - 120, hp: 1400, maxHp: 1400, type: 'princess' as const, side: 'player' as const, w: 32, h: 36 },
      { x: W * 0.78, y: H - 120, hp: 1400, maxHp: 1400, type: 'princess' as const, side: 'player' as const, w: 32, h: 36 },
    ],
    enemy: [
      { x: W / 2, y: 55, hp: 2400, maxHp: 2400, type: 'king' as const, side: 'enemy' as const, w: 44, h: 50 },
      { x: W * 0.22, y: 120, hp: 1400, maxHp: 1400, type: 'princess' as const, side: 'enemy' as const, w: 32, h: 36 },
      { x: W * 0.78, y: 120, hp: 1400, maxHp: 1400, type: 'princess' as const, side: 'enemy' as const, w: 32, h: 36 },
    ],
  }
  ;[...towers.player, ...towers.enemy].forEach((t) => initTowerCombat(t as Tower))
  return towers as { player: Tower[]; enemy: Tower[] }
}

export function mountClashRoyale(
  canvas: HTMLCanvasElement,
  ui: ClashRoyaleUI,
  callbacks: ClashRoyaleCallbacks,
): () => void {
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not get 2d context from canvas')
  }

  let elixir = START_ELIXIR
  let selectedCard: Card | null = null
  let selectedHandIndex = -1
  let units: Unit[] = []
  let projectiles: Projectile[] = []
  let effects: Effect[] = []
  let sparks: Spark[] = []
  let gameTime = 180
  let gameOver = false
  let lastTime = 0
  let elixirAcc = 0
  let aiTimer = 4
  let animTime = 0
  let rafId = 0
  let cleanedUp = false

  const timeouts: ReturnType<typeof setTimeout>[] = []
  const cardElements: HTMLElement[] = []
  let towers = createTowers()
  let deckQueue: Card[] = shuffleCards([...CARD_POOL])
  let hand: Card[] = []
  let deployAdvanceLeft = 0
  let deployAdvanceRight = 0

  const DEPLOY_ADVANCE_STEP = 82
  const DEPLOY_ADVANCE_MAX = 185

  function occupiedCardIds(skipHandIndex?: number): Set<string> {
    const ids = new Set<string>()
    hand.forEach((card, i) => {
      if (skipHandIndex !== undefined && i === skipHandIndex) return
      ids.add(card.id)
    })
    return ids
  }

  function pullNextCard(excluded: Set<string>, skipHandIndex?: number): Card {
    const inHand = hand.filter((_, i) => skipHandIndex === undefined || i !== skipHandIndex)
    const lowCount = inHand.filter((c) => c.cost <= 3).length
    const highCount = inHand.filter((c) => c.cost >= 5).length

    let candidates = CARD_POOL.filter((card) => !excluded.has(card.id))
    if (lowCount < 2) {
      const cheap = candidates.filter((c) => c.cost <= 3)
      if (cheap.length) candidates = cheap
    } else if (highCount >= 1) {
      const affordable = candidates.filter((c) => c.cost < 5)
      if (affordable.length) candidates = affordable
    }

    for (let i = 0; i < deckQueue.length; i++) {
      const card = deckQueue[i]!
      if (!excluded.has(card.id) && candidates.some((c) => c.id === card.id)) {
        deckQueue.splice(i, 1)
        return card
      }
    }

    const fresh = candidates.length ? candidates : CARD_POOL.filter((card) => !excluded.has(card.id))
    deckQueue = shuffleCards(fresh.length ? fresh : [...CARD_POOL])
    return deckQueue.shift()!
  }

  function fillHand(): void {
    while (hand.length < 4) {
      hand.push(pullNextCard(occupiedCardIds()))
    }
  }

  function getTroopDeployMinY(x: number): number {
    const base = RIVER_Y + 20
    const t = Math.max(0, Math.min(1, x / W))
    const advance = deployAdvanceLeft * (1 - t) + deployAdvanceRight * t
    return base - advance
  }

  function onEnemyPrincessDestroyed(tower: Tower): void {
    if (tower.type !== 'princess') return
    if (tower.x < W / 2) {
      deployAdvanceLeft = Math.min(DEPLOY_ADVANCE_MAX, deployAdvanceLeft + DEPLOY_ADVANCE_STEP)
    } else {
      deployAdvanceRight = Math.min(DEPLOY_ADVANCE_MAX, deployAdvanceRight + DEPLOY_ADVANCE_STEP)
    }
    if (ui.hintEl) ui.hintEl.textContent = 'Территория расширена — можно ставить ближе к реке!'
    scheduleTimeout(() => {
      if (ui.hintEl) ui.hintEl.textContent = 'Сальют — только на половине врага · карты меняются'
    }, 2500)
  }

  const scheduleTimeout = (fn: () => void, ms: number): void => {
    const id = setTimeout(() => {
      if (cleanedUp) return
      fn()
    }, ms)
    timeouts.push(id)
  }

  function allTowers(side: Side): Tower[] {
    return side === 'player' ? towers.player : towers.enemy
  }

  function livingTowers(side: Side): Tower[] {
    return allTowers(side).filter((t) => !t.dead && t.hp > 0)
  }

  function canWalk(x: number, y: number): boolean {
    if (y < 30 || y > H - 30) return false
    const inRiver = y > RIVER_Y - 25 && y < RIVER_Y + 25
    if (inRiver && !onBridge(x)) return false
    return true
  }

  function addSpark(x: number, y: number, color?: string): void {
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * Math.PI * 2
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * (40 + Math.random() * 60),
        vy: Math.sin(a) * (40 + Math.random() * 60),
        life: 0.25 + Math.random() * 0.2,
        t: 0,
        color: color || '#ffd700',
      })
    }
  }

  function spawnArrow(x: number, y: number, target: Unit, side: Side, dmg: number, fromTower: boolean): void {
    projectiles.push({
      x,
      y,
      target,
      tx: target.x,
      ty: target.y,
      speed: fromTower ? 310 : 270,
      side,
      dmg,
      type: 'arrow',
      fromTower,
      angle: Math.atan2(target.y - y, target.x - x),
    })
    sfx(fromTower ? 'towerArrow' : 'arrow')
  }

  function spawnArrowAtPoint(
    x: number,
    y: number,
    tx: number,
    ty: number,
    side: Side,
    dmg: number,
    hitTower: Tower | null,
  ): void {
    projectiles.push({
      x,
      y,
      target: null,
      hitTower,
      tx,
      ty,
      speed: 280,
      side,
      dmg,
      type: 'arrow',
      fromTower: false,
      angle: Math.atan2(ty - y, tx - x),
    })
    sfx('arrow')
  }

  function spawnUnit(type: UnitType, x: number, y: number, side: Side, portraitId?: string): void {
    const s = UNIT_STATS[type]
    units.push({
      type,
      x,
      y,
      side,
      hp: s.hp,
      maxHp: s.hp,
      dmg: s.dmg,
      speed: s.speed,
      range: s.range,
      atkSpeed: s.atkSpeed,
      target: s.target,
      radius: s.radius,
      color: s.color,
      atkCd: 0,
      anim: 0,
      portraitId,
    })
  }

  function deployCard(card: Card, x: number, y: number, handIndex: number): boolean {
    if (elixir < card.cost) return false
    if (card.type === 'spell') {
      if (y > RIVER_Y - 30) return false
      elixir -= card.cost
      sfx('fireballCast')
      effects.push({ type: 'fireball', x, y, r: 0, maxR: card.radius, t: 0, dmg: card.damage })
      scheduleTimeout(() => {
        sfx('explode')
        addSpark(x, y, '#ff6600')
        units.forEach((u) => {
          if (u.side === 'enemy' && dist({ x, y }, u) < card.radius) {
            u.hp -= card.damage
          }
        })
        towers.enemy.forEach((t) => {
          if (!t.dead && dist({ x, y }, t) < card.radius + 30) t.hp -= card.damage * 0.65
        })
      }, 400)
      cycleHandCard(handIndex)
      return true
    }
    if (y < getTroopDeployMinY(x)) return false
    elixir -= card.cost
    let spawnX = x
    card.spawn.forEach((sp, si) => {
      for (let i = 0; i < sp.count; i++) {
        const spread = (i - (sp.count - 1) / 2) * 22 + si * 14
        spawnUnit(sp.type, spawnX + spread, y, 'player', card.id)
      }
    })
    sfx('deploy')
    cycleHandCard(handIndex)
    return true
  }

  function cycleHandCard(handIndex: number): void {
    if (handIndex < 0 || handIndex >= hand.length) return
    hand[handIndex] = pullNextCard(occupiedCardIds(handIndex), handIndex)
    renderCards()
  }

  function aiDeploy(): void {
    const choices = [
      () => spawnUnit('skeleton', BRIDGE_L + BRIDGE_W / 2 + (Math.random() - 0.5) * 20, 100, 'enemy'),
      () => spawnUnit('skeleton', BRIDGE_R + BRIDGE_W / 2, 100, 'enemy'),
      () => spawnUnit('minion', W / 2 + (Math.random() - 0.5) * 60, 130, 'enemy'),
      () => spawnUnit('knight', BRIDGE_L + BRIDGE_W / 2, 150, 'enemy'),
      () => {
        spawnUnit('archer', W * 0.3, 140, 'enemy')
        spawnUnit('archer', W * 0.7, 140, 'enemy')
      },
    ]
    choices[Math.floor(Math.random() * choices.length)]!()
  }

  function findTarget(unit: Unit): TargetRef | null {
    let best: TargetRef | null = null
    let bestD = Infinity
    const enemies: Side = unit.side === 'player' ? 'enemy' : 'player'
    const enemyUnits = units.filter((u) => u.side !== unit.side && u.hp > 0)
    const enemyTowers = livingTowers(enemies)

    if (unit.target === 'building') {
      enemyTowers.forEach((t) => {
        const d = dist(unit, t)
        if (d < bestD) {
          bestD = d
          best = { kind: 'tower', ref: t }
        }
      })
      return best
    }

    enemyUnits.forEach((u) => {
      const d = dist(unit, u)
      if (d < bestD) {
        bestD = d
        best = { kind: 'unit', ref: u }
      }
    })

    if (!best || bestD > unit.range + 20) {
      enemyTowers.forEach((t) => {
        const d = dist(unit, t)
        if (d < bestD) {
          bestD = d
          best = { kind: 'tower', ref: t }
        }
      })
    }
    return best
  }

  function moveToward(unit: Unit, tx: number, ty: number, dt: number): void {
    const dx = tx - unit.x
    const dy = ty - unit.y
    const d = Math.hypot(dx, dy) || 1
    const step = unit.speed * 45 * dt
    const nx = unit.x + (dx / d) * step
    const ny = unit.y + (dy / d) * step
    if (canWalk(nx, ny)) {
      unit.x = nx
      unit.y = ny
    } else if (canWalk(nx, unit.y)) {
      unit.x = nx
    } else if (canWalk(unit.x, ny)) {
      unit.y = ny
    }
  }

  function updateUnits(dt: number): void {
    units = units.filter((u) => u.hp > 0)
    units.forEach((u) => {
      u.anim += dt * 8
      u.atkCd = Math.max(0, u.atkCd - dt)
      const target = findTarget(u)
      if (!target) {
        const dir = u.side === 'player' ? -1 : 1
        moveToward(u, u.x, u.y + dir * 100, dt)
        return
      }
      const t = target.ref
      const d = dist(u, t)
      if (d <= u.range) {
        if (u.atkCd <= 0) {
          u.atkCd = u.atkSpeed
          if (target.kind === 'unit') {
            const enemyUnit = t as Unit
            if (u.type === 'archer') {
              spawnArrow(u.x, u.y, enemyUnit, u.side, u.dmg, false)
            } else {
              enemyUnit.hp -= u.dmg
              sfx('sword')
              addSpark(enemyUnit.x, enemyUnit.y, '#ccc')
            }
          } else {
            const enemyTower = t as Tower
            if (u.type === 'archer') {
              spawnArrowAtPoint(u.x, u.y, enemyTower.x, enemyTower.y, u.side, u.dmg, enemyTower)
            } else {
              enemyTower.hp -= u.dmg
              sfx('hit')
              addSpark(enemyTower.x, enemyTower.y, '#ffaa00')
            }
          }
        }
      } else {
        moveToward(u, t.x, t.y, dt)
      }
    })
  }

  function updateTowers(dt: number): void {
    ;[...towers.player, ...towers.enemy].forEach((tower) => {
      if (tower.dead || tower.hp <= 0) {
        if (!tower.dead) {
          tower.dead = true
          sfx('towerFall')
          addSpark(tower.x, tower.y, '#888')
          if (tower.side === 'enemy' && tower.type === 'princess') onEnemyPrincessDestroyed(tower)
        }
        return
      }

      tower.atkCd = Math.max(0, tower.atkCd - dt)
      tower.shootAnim = Math.max(0, tower.shootAnim - dt * 4)

      const foes = units
        .filter((u) => u.side !== tower.side && u.hp > 0 && dist(u, tower) < tower.range)
        .sort((a, b) => dist(a, tower) - dist(b, tower))

      if (!foes.length) {
        tower.lastTarget = null
        tower.aimAngle = tower.side === 'player' ? -Math.PI / 2 : Math.PI / 2
        return
      }

      const target = foes[0]!
      tower.lastTarget = target
      tower.aimAngle = Math.atan2(target.y - tower.y, target.x - tower.x)

      if (tower.atkCd <= 0) {
        tower.atkCd = tower.atkSpeed
        tower.shootAnim = 1

        tower.archers.forEach((ar, i) => {
          scheduleTimeout(() => {
            if (tower.dead || target.hp <= 0) return
            const ax = tower.x + ar.ox
            const ay = tower.y + ar.oy
            const tgt = target.hp > 0 ? target : foes[0]
            if (tgt) spawnArrow(ax, ay, tgt, tower.side, tower.dmg, true)
          }, i * 80)
        })
      }
    })
  }

  function updateProjectiles(dt: number): void {
    projectiles = projectiles.filter((p) => {
      if (p.target && p.target.hp > 0) {
        p.tx = p.target.x
        p.ty = p.target.y
      }
      const dx = p.tx - p.x
      const dy = p.ty - p.y
      const d = Math.hypot(dx, dy) || 1
      const step = p.speed * dt

      if (step >= d) {
        if (p.target && p.target.hp > 0) {
          p.target.hp -= p.dmg
          addSpark(p.tx, p.ty, p.side === 'player' ? '#7ec8ff' : '#ff8888')
        } else if (p.hitTower && !p.hitTower.dead && p.hitTower.hp > 0) {
          p.hitTower.hp -= p.dmg
          addSpark(p.tx, p.ty, '#ffaa00')
        } else {
          addSpark(p.tx, p.ty, '#ccc')
        }
        sfx('hit')
        return false
      }

      p.x += (dx / d) * step
      p.y += (dy / d) * step
      p.angle = Math.atan2(dy, dx)
      return true
    })
  }

  function updateSparks(dt: number): void {
    sparks = sparks.filter((s) => {
      s.t += dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vy += 80 * dt
      return s.t < s.life
    })
  }

  function updateEffects(dt: number): void {
    effects = effects.filter((e) => {
      e.t += dt
      if (e.type === 'fireball') e.r = Math.min(e.maxR, e.t * 120)
      return e.t < 1.2
    })
  }

  function endGame(victory: boolean): void {
    if (gameOver) return
    gameOver = true
    sfx(victory ? 'victory' : 'defeat')
    if (ui.hintEl) {
      ui.hintEl.textContent = victory ? VICTORY_TEXT : 'Вражеская башня устояла. Ещё раз!'
    }
    if (victory) {
      callbacks.onWin()
    } else {
      callbacks.onLose?.()
    }
  }

  function checkWin(): void {
    const enemyKing = towers.enemy[0]!
    const playerKing = towers.player[0]!
    if (enemyKing.dead || enemyKing.hp <= 0) {
      endGame(true)
      return
    }
    if (playerKing.dead || playerKing.hp <= 0) {
      endGame(false)
      return
    }
    if (gameTime <= 0) {
      const eHp = livingTowers('enemy').reduce((s, t) => s + t.hp, 0)
      const pHp = livingTowers('player').reduce((s, t) => s + t.hp, 0)
      endGame(pHp >= eHp)
    }
  }

  function drawArena(): void {
    const g = ctx.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#1a1028')
    g.addColorStop(0.45, '#120818')
    g.addColorStop(0.5, '#0a1620')
    g.addColorStop(0.55, '#120818')
    g.addColorStop(1, '#1a1028')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)

    for (let i = 0; i < 50; i++) {
      const gx = (i * 73 + 17) % W
      const gy = (i * 47 + 31) % H
      ctx.fillStyle = `rgba(${40 + (i % 3) * 10}, ${20 + (i % 4) * 8}, ${50 + (i % 2) * 12}, 0.2)`
      ctx.beginPath()
      ctx.ellipse(gx, gy, 8 + (i % 5), 4 + (i % 3), i, 0, Math.PI * 2)
      ctx.fill()
    }

    const wave = Math.sin(animTime * 2) * 3
    ctx.fillStyle = '#1a2840'
    ctx.fillRect(0, RIVER_Y - 24 + wave * 0.3, W, 48)
    ctx.fillStyle = 'rgba(80,60,120,0.35)'
    ctx.fillRect(0, RIVER_Y - 18 + wave * 0.5, W, 12)

    ctx.fillStyle = '#3a2838'
    ;(
      [
        [BRIDGE_L, BRIDGE_W],
        [BRIDGE_R, BRIDGE_W],
      ] as const
    ).forEach(([bx, bw]) => {
      ctx.fillRect(bx, RIVER_Y - 20, bw, 40)
      ctx.fillStyle = '#2a2030'
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(bx + 6 + i * 13, RIVER_Y - 16, 10, 32)
      }
      ctx.fillStyle = '#3a2838'
      ctx.strokeStyle = '#1a1020'
      ctx.lineWidth = 2
      ctx.strokeRect(bx, RIVER_Y - 20, bw, 40)
    })

    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    ctx.setLineDash([6, 10])
    ctx.beginPath()
    ctx.moveTo(0, RIVER_Y)
    ctx.lineTo(W, RIVER_Y)
    ctx.stroke()
    ctx.setLineDash([])

    ctx.fillStyle = 'rgba(0,0,0,0.08)'
    ctx.fillRect(0, 0, W, 8)
    ctx.fillRect(0, H - 8, W, 8)

    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.font = 'bold 11px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Архивариус', W / 2, 18)
  }

  function drawTowerArchers(t: Tower, isPlayer: boolean): void {
    if (t.dead || !t.archers) return
    const hood = isPlayer ? '#e8a0c8' : '#ff8888'
    const skin = '#f5d0a9'

    t.archers.forEach((ar) => {
      const ax = t.x + ar.ox
      const ay = t.y + ar.oy
      const pull = t.shootAnim * 5
      const ang = t.aimAngle

      ctx.save()
      ctx.translate(ax, ay)
      ctx.rotate(ang)

      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.beginPath()
      ctx.ellipse(0, 5, 7, 3, 0, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = hood
      ctx.beginPath()
      ctx.arc(0, 0, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = skin
      ctx.beginPath()
      ctx.arc(2, 1, 4, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = '#5a3a2a'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(-pull, 0, 9, -1.1, 1.1)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(-pull, 0)
      ctx.lineTo(12, 0)
      ctx.stroke()

      if (t.shootAnim > 0.3) {
        ctx.strokeStyle = 'rgba(255,255,200,0.6)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(12, 0)
        ctx.lineTo(12 + t.shootAnim * 14, 0)
        ctx.stroke()
      }

      ctx.restore()
    })
  }

  function drawTower(t: Tower, isPlayer: boolean): void {
    if (t.dead) return
    const color = isPlayer ? '#5ab0ff' : '#ff5555'
    const dark = isPlayer ? '#2a5090' : '#902828'
    const stone = isPlayer ? '#3a6090' : '#803030'
    ctx.save()
    ctx.translate(t.x, t.y)

    ctx.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.beginPath()
    ctx.ellipse(0, t.h / 2 + 6, t.w * 0.6, 8, 0, 0, Math.PI * 2)
    ctx.fill()

    if (t.type === 'king') {
      ctx.fillStyle = stone
      ctx.fillRect(-t.w / 2, -t.h / 2, t.w, t.h)
      ctx.fillStyle = dark
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillRect(-t.w / 2 + 4 + col * 14, -t.h / 2 + 4 + row * 12, 10, 8)
        }
      }
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0, -t.h / 2 - 16)
      ctx.lineTo(-16, -t.h / 2 + 2)
      ctx.lineTo(16, -t.h / 2 + 2)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#ffd700'
      ctx.font = 'bold 18px serif'
      ctx.textAlign = 'center'
      ctx.fillText('♔', 0, 8)
      ctx.strokeStyle = '#ffd700'
      ctx.lineWidth = 2
      ctx.strokeRect(-t.w / 2, -t.h / 2, t.w, t.h)
    } else {
      ctx.fillStyle = stone
      ctx.fillRect(-t.w / 2, -t.h / 2, t.w, t.h)
      ctx.fillStyle = '#555'
      ctx.fillRect(-t.w / 2 - 2, -t.h / 2 - 8, t.w + 4, 6)
      ctx.fillStyle = color
      ctx.fillRect(-t.w / 2 + 3, -t.h / 2 + 3, t.w - 6, 8)
      ctx.fillRect(-t.w / 2 + 3, -t.h / 2 + 14, t.w - 6, t.h - 20)
      ctx.fillStyle = dark
      ctx.fillRect(-4, -t.h / 2 - 6, 8, 8)
      ctx.fillRect(-t.w / 2 + 2, -t.h / 2 - 4, 6, 6)
      ctx.fillRect(t.w / 2 - 8, -t.h / 2 - 4, 6, 6)
    }

    if (t.type === 'king') {
      ctx.fillStyle = '#555'
      ctx.fillRect(-t.w / 2 - 2, -t.h / 2 - 10, t.w + 4, 6)
    }

    const pct = t.hp / t.maxHp
    ctx.fillStyle = '#1a1a1a'
    ctx.fillRect(-22, t.h / 2 + 6, 44, 6)
    ctx.fillStyle = pct > 0.5 ? '#4caf50' : pct > 0.25 ? '#ff9800' : '#f44336'
    ctx.fillRect(-22, t.h / 2 + 6, 44 * pct, 6)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1
    ctx.strokeRect(-22, t.h / 2 + 6, 44, 6)
    ctx.restore()

    drawTowerArchers(t, isPlayer)
  }

  function drawKnight(u: Unit): void {
    const dir = u.side === 'player' ? 1 : -1
    ctx.fillStyle = '#888'
    ctx.fillRect(-4, -u.radius - 6, 8, 10)
    ctx.fillStyle = '#555'
    ctx.beginPath()
    ctx.moveTo(-8, -u.radius - 4)
    ctx.lineTo(0, -u.radius - 14)
    ctx.lineTo(8, -u.radius - 4)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = u.color
    ctx.fillRect(-10, -4, 20, 16)
    ctx.fillStyle = '#4a6a9a'
    ctx.fillRect(-12, 2, 6, 12)
    ctx.fillStyle = '#ccc'
    ctx.save()
    ctx.rotate(0.4 * dir)
    ctx.fillRect(8, -2, 4, 18)
    ctx.fillStyle = '#aaa'
    ctx.fillRect(10, 14, 8, 3)
    ctx.restore()
    ctx.fillStyle = '#f5d0a9'
    ctx.beginPath()
    ctx.arc(0, -u.radius + 2, 7, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawArcher(u: Unit): void {
    ctx.fillStyle = '#e8a0c8'
    ctx.beginPath()
    ctx.arc(0, 2, u.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#8b4513'
    ctx.beginPath()
    ctx.moveTo(-8, -6)
    ctx.lineTo(0, -u.radius - 4)
    ctx.lineTo(8, -6)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#5a3a2a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(6, 0, 12, -0.8, 0.8)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-6, 0)
    ctx.lineTo(14, 0)
    ctx.stroke()
    ctx.fillStyle = '#f5d0a9'
    ctx.beginPath()
    ctx.arc(0, -2, 6, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawGiant(u: Unit): void {
    ctx.fillStyle = '#6b5344'
    ctx.beginPath()
    ctx.ellipse(0, 4, u.radius + 4, u.radius + 8, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#8b7355'
    ctx.beginPath()
    ctx.ellipse(0, 0, u.radius, u.radius * 1.05, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f5d0a9'
    ctx.beginPath()
    ctx.arc(0, -u.radius + 4, 10, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#333'
    ctx.fillRect(-8, -u.radius + 2, 16, 4)
    ctx.fillStyle = '#6b5344'
    ctx.fillRect(-u.radius - 6, 0, 8, 20)
    ctx.fillRect(u.radius - 2, 0, 8, 20)
  }

  function drawSkeleton(u: Unit): void {
    ctx.fillStyle = '#e8e8e8'
    ctx.beginPath()
    ctx.arc(0, 0, u.radius, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#333'
    ctx.font = 'bold 12px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('💀', 0, 4)
    ctx.strokeStyle = '#aaa'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-6, 8)
    ctx.lineTo(-10, 18)
    ctx.moveTo(6, 8)
    ctx.lineTo(10, 18)
    ctx.stroke()
  }

  function drawMinion(u: Unit): void {
    ctx.fillStyle = '#7b4a9e'
    ctx.beginPath()
    ctx.ellipse(0, 2, u.radius, u.radius * 0.85, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#9b59b6'
    ctx.beginPath()
    ctx.ellipse(0, -4, u.radius - 2, u.radius - 4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffd700'
    ctx.beginPath()
    ctx.moveTo(-6, -u.radius)
    ctx.lineTo(0, -u.radius - 8)
    ctx.lineTo(6, -u.radius)
    ctx.fill()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(-4, -2, 3, 0, Math.PI * 2)
    ctx.arc(4, -2, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#222'
    ctx.beginPath()
    ctx.arc(-4, -2, 1.5, 0, Math.PI * 2)
    ctx.arc(4, -2, 1.5, 0, Math.PI * 2)
    ctx.fill()
  }

  function drawArrow(p: Projectile): void {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.angle || 0)

    const col = p.side === 'player' ? '#ffe082' : '#ff8a65'
    ctx.strokeStyle = col
    ctx.lineWidth = p.fromTower ? 2 : 1.5
    ctx.beginPath()
    ctx.moveTo(-10, 0)
    ctx.lineTo(8, 0)
    ctx.stroke()

    ctx.fillStyle = '#aaa'
    ctx.beginPath()
    ctx.moveTo(8, 0)
    ctx.lineTo(4, -3)
    ctx.lineTo(4, 3)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = p.side === 'player' ? '#7ec8ff' : '#ff6666'
    ctx.beginPath()
    ctx.moveTo(-10, 0)
    ctx.lineTo(-14, -3)
    ctx.lineTo(-14, 3)
    ctx.closePath()
    ctx.fill()

    if (p.fromTower) {
      ctx.fillStyle = 'rgba(255,255,255,0.4)'
      ctx.beginPath()
      ctx.arc(-4, 0, 2, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }

  function drawSparks(): void {
    sparks.forEach((s) => {
      const alpha = 1 - s.t / s.life
      ctx.fillStyle = s.color
      ctx.globalAlpha = alpha
      ctx.beginPath()
      ctx.arc(s.x, s.y, 2 + alpha * 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    })
  }

  function drawUnit(u: Unit): void {
    ctx.save()
    ctx.translate(u.x, u.y)
    const bob = Math.sin(u.anim) * 2
    ctx.translate(0, bob)

    const portrait = u.portraitId ? portraitImages[u.portraitId] : null
    if (u.side === 'player' && portrait?.complete && portrait.naturalWidth) {
      const r = u.radius + 6
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fillStyle = '#111'
      ctx.fill()
      ctx.save()
      ctx.beginPath()
      ctx.arc(0, 0, r - 2, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(portrait, -r, -r, r * 2, r * 2)
      ctx.restore()
      ctx.strokeStyle = '#ffd700'
      ctx.lineWidth = 2
      ctx.stroke()
    } else if (u.type === 'knight') drawKnight(u)
    else if (u.type === 'archer') drawArcher(u)
    else if (u.type === 'giant') drawGiant(u)
    else if (u.type === 'skeleton') drawSkeleton(u)
    else if (u.type === 'minion') drawMinion(u)
    else {
      ctx.fillStyle = u.color
      ctx.beginPath()
      ctx.arc(0, 0, u.radius, 0, Math.PI * 2)
      ctx.fill()
    }

    const pct = u.hp / u.maxHp
    ctx.fillStyle = '#222'
    ctx.fillRect(-16, -u.radius - 14, 32, 5)
    ctx.fillStyle = '#4caf50'
    ctx.fillRect(-16, -u.radius - 14, 32 * pct, 5)
    ctx.restore()
  }

  function draw(): void {
    drawArena()
    towers.enemy.forEach((t) => drawTower(t, false))
    towers.player.forEach((t) => drawTower(t, true))
    units.forEach(drawUnit)
    projectiles.forEach(drawArrow)
    drawSparks()

    effects.forEach((e) => {
      if (e.type === 'fireball') {
        const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r)
        grad.addColorStop(0, 'rgba(255,240,150,1)')
        grad.addColorStop(0.3, 'rgba(255,120,30,0.85)')
        grad.addColorStop(0.6, 'rgba(255,40,0,0.5)')
        grad.addColorStop(1, 'rgba(80,0,0,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2)
        ctx.fill()
        if (e.t < 0.15) {
          ctx.fillStyle = 'rgba(255,255,200,0.8)'
          ctx.beginPath()
          ctx.arc(e.x, e.y - e.t * 30, 8, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    })

    if (selectedCard && selectedCard.type === 'troop') {
      ctx.fillStyle = 'rgba(100,200,100,0.08)'
      ctx.fillRect(0, getTroopDeployMinY(W / 2), W, H - getTroopDeployMinY(W / 2))
      ctx.strokeStyle = 'rgba(255,215,0,0.55)'
      ctx.lineWidth = 2
      ctx.setLineDash([6, 6])
      ctx.beginPath()
      ctx.moveTo(0, getTroopDeployMinY(0))
      ctx.lineTo(W / 2, getTroopDeployMinY(W / 2))
      ctx.lineTo(W, getTroopDeployMinY(W))
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (selectedCard && selectedCard.type === 'spell') {
      ctx.fillStyle = 'rgba(255,100,50,0.12)'
      ctx.fillRect(0, 0, W, RIVER_Y - 20)
      ctx.strokeStyle = 'rgba(255,120,40,0.7)'
      ctx.lineWidth = 2
      ctx.strokeRect(4, 4, W - 8, RIVER_Y - 28)
    }
  }

  function updateElixirUI(): void {
    ui.elixirFill.style.width = `${(elixir / MAX_ELIXIR) * 100}%`
    ui.elixirText.textContent = `${Math.floor(elixir)} / ${MAX_ELIXIR}`
  }

  function refreshCardStates(): void {
    cardElements.forEach((el, i) => {
      const card = hand[i]
      if (!card) return
      el.classList.toggle('disabled', elixir < card.cost)
    })
  }

  function clearCardSelection(): void {
    cardElements.forEach((c) => c.classList.remove('selected'))
    selectedCard = null
    selectedHandIndex = -1
  }

  function renderCards(): void {
    ui.cardsContainer.innerHTML = ''
    cardElements.length = 0
    hand.forEach((card, i) => {
      const el = document.createElement('div')
      el.className = 'card'
      el.dataset.handIndex = String(i)
      const portrait = PORTRAIT_MAP[card.id]
      el.innerHTML = `
        <span class="card-cost">${card.cost}</span>
        ${portrait ? `<img class="card-photo" src="${portrait}" alt="" />` : `<span class="card-icon">${card.icon}</span>`}
        <span class="card-name">${card.name}</span>
      `
      el.addEventListener('click', onCardClick)
      ui.cardsContainer.appendChild(el)
      cardElements.push(el)
    })
    refreshCardStates()
  }

  function onCardClick(this: HTMLElement): void {
    if (gameOver) return
    const index = Number(this.dataset.handIndex)
    if (index < 0 || index >= hand.length) return
    const card = hand[index]!
    if (elixir < card.cost) return
    if (selectedHandIndex === index) {
      selectedCard = null
      selectedHandIndex = -1
      this.classList.remove('selected')
    } else {
      clearCardSelection()
      selectedCard = card
      selectedHandIndex = index
      this.classList.add('selected')
      if (ui.hintEl) {
        ui.hintEl.textContent =
          card.type === 'spell'
            ? 'Сальют — тапни на половине Архивариуса (верх арены)'
            : 'Тапни на своей половине, чтобы поставить друга'
      }
    }
  }

  function resetGame(): void {
    elixir = START_ELIXIR
    units = []
    projectiles = []
    effects = []
    sparks = []
    gameTime = 180
    gameOver = false
    selectedCard = null
    selectedHandIndex = -1
    aiTimer = 4
    animTime = 0
    deployAdvanceLeft = 0
    deployAdvanceRight = 0
    deckQueue = shuffleCards([...CARD_POOL])
    hand = []
    fillHand()
    towers = createTowers()
    clearCardSelection()
    renderCards()
    updateElixirUI()
    if (ui.hintEl) ui.hintEl.textContent = 'Карты меняются · Сальют = огненный шар на врага'
  }

  function gameLoop(ts: number): void {
    if (cleanedUp) return
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016)
    lastTime = ts

    if (!gameOver) {
      animTime += dt
      elixirAcc += dt
      if (elixirAcc >= ELIXIR_REGEN_SEC) {
        elixirAcc = 0
        if (elixir < MAX_ELIXIR) {
          elixir++
          sfx('elixir')
        }
        updateElixirUI()
        refreshCardStates()
      }

      gameTime -= dt
      const m = Math.floor(gameTime / 60)
      const s = Math.floor(gameTime % 60)
      ui.timerEl.textContent = `${m}:${s.toString().padStart(2, '0')}`

      aiTimer -= dt
      if (aiTimer <= 0) {
        aiDeploy()
        aiTimer = 3 + Math.random() * 4
      }

      updateUnits(dt)
      updateTowers(dt)
      updateProjectiles(dt)
      updateSparks(dt)
      updateEffects(dt)
      checkWin()
    }

    draw()
    rafId = requestAnimationFrame(gameLoop)
  }

  function getCanvasPos(e: MouseEvent | TouchEvent): Point {
    const rect = canvas.getBoundingClientRect()
    const scaleX = W / rect.width
    const scaleY = H / rect.height
    const clientX = 'touches' in e ? e.touches[0]!.clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0]!.clientY : e.clientY
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    }
  }

  function handlePlace(e: MouseEvent | TouchEvent): void {
    if (gameOver || !selectedCard || selectedHandIndex < 0) return
    const { x, y } = getCanvasPos(e)
    if (deployCard(selectedCard, x, y, selectedHandIndex)) {
      clearCardSelection()
      updateElixirUI()
      refreshCardStates()
    }
  }

  function onTouchEnd(e: TouchEvent): void {
    e.preventDefault()
    if (e.changedTouches[0]) {
      const rect = canvas.getBoundingClientRect()
      const scaleX = W / rect.width
      const scaleY = H / rect.height
      const touch = e.changedTouches[0]
      const x = (touch.clientX - rect.left) * scaleX
      const y = (touch.clientY - rect.top) * scaleY
      if (gameOver || !selectedCard || selectedHandIndex < 0) return
      if (deployCard(selectedCard, x, y, selectedHandIndex)) {
        clearCardSelection()
        updateElixirUI()
        refreshCardStates()
      }
    }
  }

  canvas.addEventListener('click', handlePlace)
  canvas.addEventListener('touchend', onTouchEnd, { passive: false })

  resetGame()
  rafId = requestAnimationFrame(gameLoop)

  return () => {
    cleanedUp = true
    cancelAnimationFrame(rafId)
    timeouts.forEach(clearTimeout)
    canvas.removeEventListener('click', handlePlace)
    canvas.removeEventListener('touchend', onTouchEnd)
    cardElements.forEach((el) => el.removeEventListener('click', onCardClick))
    ui.cardsContainer.innerHTML = ''
  }
}
