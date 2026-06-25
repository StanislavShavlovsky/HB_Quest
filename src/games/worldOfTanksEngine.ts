const W = 900;
const H = 600;

type Side = 'player' | 'enemy';

type Obstacle = { x: number; y: number; w: number; h: number };

type Tank = {
  x: number;
  y: number;
  angle: number;
  turret: number;
  hp: number;
  maxHp: number;
  speed: number;
  rotSpeed: number;
  reload: number;
  reloadTime: number;
  dmg: number;
  side: Side;
  w: number;
  h: number;
  aiTimer?: number;
  aiState?: 'patrol' | 'attack';
  patrolTarget?: { x: number; y: number };
  id?: number;
};

type Bullet = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  side: Side;
  dmg: number;
  life: number;
};

type Explosion = {
  x: number;
  y: number;
  r: number;
  maxR: number;
  t: number;
};

export type WorldOfTanksUi = {
  hpFill: HTMLElement;
  hpText: HTMLElement;
  reloadFill: HTMLElement;
  reloadLabel: HTMLElement;
  killsEl: HTMLElement;
  totalEl: HTMLElement;
  focusHint?: HTMLElement;
};

export type WorldOfTanksCallbacks = {
  onWin: () => void;
  onLose?: () => void;
};

const OBSTACLES: Obstacle[] = [
  { x: 150, y: 120, w: 80, h: 60 },
  { x: 400, y: 80, w: 100, h: 50 },
  { x: 650, y: 150, w: 70, h: 90 },
  { x: 200, y: 350, w: 120, h: 70 },
  { x: 500, y: 280, w: 60, h: 120 },
  { x: 700, y: 400, w: 90, h: 60 },
  { x: 80, y: 480, w: 100, h: 50 },
  { x: 350, y: 420, w: 140, h: 55 },
  { x: 600, y: 500, w: 80, h: 70 },
];

const ENEMY_COUNT = 3;
const ENEMY_SPAWN_CANDIDATES = [
  { x: 95, y: 75 },
  { x: 805, y: 78 },
  { x: 450, y: 215 },
  { x: 285, y: 68 },
  { x: 615, y: 72 },
  { x: 760, y: 240 },
  { x: 175, y: 235 },
  { x: 450, y: 95 },
  { x: 340, y: 180 },
  { x: 560, y: 185 },
];

const MOVE_KEYS = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyЦ',
  'KeyФ',
  'KeyЫ',
  'KeyВ',
  'Space',
]);

export function mountWorldOfTanks(
  gameCanvas: HTMLCanvasElement,
  minimapCanvas: HTMLCanvasElement,
  ui: WorldOfTanksUi,
  callbacks: WorldOfTanksCallbacks,
): () => void {
  gameCanvas.width = W;
  gameCanvas.height = H;

  const ctx = gameCanvas.getContext('2d');
  const mctx = minimapCanvas.getContext('2d');
  if (!ctx || !mctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const keys: Record<string, boolean> = {};
  let mouse = { x: W / 2, y: H / 2 };
  let gameOver = false;
  let won = false;
  let callbackFired = false;

  const player: Tank = {
    x: W / 2,
    y: H - 70,
    angle: -Math.PI / 2,
    turret: -Math.PI / 2,
    hp: 1000,
    maxHp: 1000,
    speed: 160,
    rotSpeed: 3.2,
    reload: 0,
    reloadTime: 2.2,
    dmg: 180,
    side: 'player',
    w: 36,
    h: 52,
  };

  let enemies: Tank[] = [];
  let bullets: Bullet[] = [];
  let explosions: Explosion[] = [];
  let kills = 0;

  function isPressed(code: string): boolean {
    return !!keys[code];
  }

  function isMoveForward(): boolean {
    return isPressed('KeyW') || isPressed('ArrowUp') || isPressed('KeyЦ');
  }

  function isMoveBack(): boolean {
    return isPressed('KeyS') || isPressed('ArrowDown') || isPressed('KeyЫ');
  }

  function isTurnLeft(): boolean {
    return isPressed('KeyA') || isPressed('ArrowLeft') || isPressed('KeyФ');
  }

  function isTurnRight(): boolean {
    return isPressed('KeyD') || isPressed('ArrowRight') || isPressed('KeyВ');
  }

  function rectCollide(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number): boolean {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function pointInObstacle(x: number, y: number, margin = 0): boolean {
    return OBSTACLES.some(
      (o) =>
        x > o.x - margin &&
        x < o.x + o.w + margin &&
        y > o.y - margin &&
        y < o.y + o.h + margin,
    );
  }

  function tankHitsObstacle(tx: number, ty: number, tw: number, th: number): boolean {
    return OBSTACLES.some((o) => rectCollide(tx - tw / 2, ty - th / 2, tw, th, o.x, o.y, o.w, o.h));
  }

  function lineHitsObstacle(x1: number, y1: number, x2: number, y2: number): boolean {
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      if (pointInObstacle(x, y, 4)) return true;
    }
    return false;
  }

  function findSafeSpawn(): { x: number; y: number } {
    const spots = [
      { x: W / 2, y: H - 70 },
      { x: W / 2 - 120, y: H - 70 },
      { x: W / 2 + 120, y: H - 70 },
      { x: W / 2, y: H - 120 },
      { x: 150, y: H - 80 },
      { x: W - 150, y: H - 80 },
    ];
    for (const s of spots) {
      if (s.x > 40 && s.x < W - 40 && s.y > 40 && s.y < H - 40 && !tankHitsObstacle(s.x, s.y, player.w, player.h)) {
        return s;
      }
    }
    return { x: W / 2, y: H - 50 };
  }

  function tryMoveTank(tank: Tank, nx: number, ny: number): boolean {
    if (nx > 30 && nx < W - 30 && ny > 30 && ny < H - 30 && !tankHitsObstacle(nx, ny, tank.w, tank.h)) {
      tank.x = nx;
      tank.y = ny;
      return true;
    }
    if (nx > 30 && nx < W - 30 && !tankHitsObstacle(nx, tank.y, tank.w, tank.h)) {
      tank.x = nx;
      return true;
    }
    if (ny > 30 && ny < H - 30 && !tankHitsObstacle(tank.x, ny, tank.w, tank.h)) {
      tank.y = ny;
      return true;
    }
    return false;
  }

  function findEnemySpawn(existing: Tank[]): { x: number; y: number } | null {
    const trySpot = (x: number, y: number): boolean => {
      if (x < 50 || x > W - 50 || y < 50 || y > H * 0.48) return false;
      if (pointInObstacle(x, y, 36)) return false;
      if (tankHitsObstacle(x, y, 34, 48)) return false;
      if (existing.some((e) => Math.hypot(e.x - x, e.y - y) < 95)) return false;
      if (Math.hypot(x - player.x, y - player.y) < 160) return false;
      return true;
    };

    for (const s of ENEMY_SPAWN_CANDIDATES) {
      if (trySpot(s.x, s.y)) return s;
    }

    for (let y = 55; y < H * 0.45; y += 38) {
      for (let x = 70; x < W - 70; x += 42) {
        if (trySpot(x, y)) return { x, y };
      }
    }
    return null;
  }

  function spawnEnemies(): void {
    enemies = [];
    for (let i = 0; i < ENEMY_COUNT; i++) {
      const spot = findEnemySpawn(enemies);
      if (!spot) break;
      enemies.push({
        x: spot.x,
        y: spot.y,
        angle: Math.random() * Math.PI * 2,
        turret: Math.random() * Math.PI * 2,
        hp: 600 + i * 80,
        maxHp: 600 + i * 80,
        speed: 70 + i * 8,
        rotSpeed: 3.2,
        reload: 1 + Math.random(),
        reloadTime: 2.8 + Math.random() * 0.8,
        dmg: 120,
        aiTimer: 0,
        aiState: 'patrol',
        patrolTarget: { x: spot.x + (Math.random() - 0.5) * 200, y: spot.y + (Math.random() - 0.5) * 200 },
        side: 'enemy',
        w: 34,
        h: 48,
        id: i,
      });
    }
    ui.totalEl.textContent = String(ENEMY_COUNT);
  }

  function resetGame(): void {
    const spawn = findSafeSpawn();
    player.x = spawn.x;
    player.y = spawn.y;
    player.hp = player.maxHp;
    player.angle = -Math.PI / 2;
    player.turret = -Math.PI / 2;
    player.reload = 0;
    bullets = [];
    explosions = [];
    kills = 0;
    gameOver = false;
    won = false;
    callbackFired = false;
    ui.killsEl.textContent = '0';
    spawnEnemies();
    updateHud();
  }

  function fire(tank: Tank): void {
    if (tank.reload > 0) return;
    tank.reload = tank.reloadTime;
    const barrelLen = 38;
    const bx = tank.x + Math.cos(tank.turret) * barrelLen;
    const by = tank.y + Math.sin(tank.turret) * barrelLen;
    bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(tank.turret) * 520,
      vy: Math.sin(tank.turret) * 520,
      side: tank.side,
      dmg: tank.dmg,
      life: 2,
    });
  }

  function updatePlayer(dt: number): void {
    let move = 0;
    let turn = 0;
    if (isMoveForward()) move = 1;
    if (isMoveBack()) move = -1;
    if (isTurnLeft()) turn = -1;
    if (isTurnRight()) turn = 1;

    player.angle += turn * player.rotSpeed * dt;
    const nx = player.x + Math.cos(player.angle) * move * player.speed * dt;
    const ny = player.y + Math.sin(player.angle) * move * player.speed * dt;
    tryMoveTank(player, nx, ny);

    player.turret = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    player.reload = Math.max(0, player.reload - dt);
  }

  function updateEnemy(e: Tank, dt: number): void {
    e.reload = Math.max(0, e.reload - dt);
    e.aiTimer = (e.aiTimer ?? 0) - dt;

    const dPlayer = Math.hypot(player.x - e.x, player.y - e.y);
    const canSee = dPlayer < 320 && !lineHitsObstacle(e.x, e.y, player.x, player.y);

    if (canSee) {
      e.aiState = 'attack';
      e.turret = Math.atan2(player.y - e.y, player.x - e.x);
      if (e.reload <= 0 && dPlayer < 380) {
        fire(e);
      }
      if (dPlayer > 120) {
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        const nx = e.x + Math.cos(a) * e.speed * dt;
        const ny = e.y + Math.sin(a) * e.speed * dt;
        if (!tankHitsObstacle(nx, ny, e.w, e.h)) {
          e.x = nx;
          e.y = ny;
          e.angle = a;
        }
      }
    } else {
      e.aiState = 'patrol';
      const target = e.patrolTarget ?? { x: e.x, y: e.y };
      if (e.aiTimer <= 0 || Math.hypot(target.x - e.x, target.y - e.y) < 30) {
        e.patrolTarget = {
          x: 80 + Math.random() * (W - 160),
          y: 80 + Math.random() * (H - 160),
        };
        e.aiTimer = 2 + Math.random() * 3;
      }
      const patrol = e.patrolTarget ?? target;
      const a = Math.atan2(patrol.y - e.y, patrol.x - e.x);
      const nx = e.x + Math.cos(a) * e.speed * 0.5 * dt;
      const ny = e.y + Math.sin(a) * e.speed * 0.5 * dt;
      if (!tankHitsObstacle(nx, ny, e.w, e.h)) {
        e.x = nx;
        e.y = ny;
        e.angle = a;
      }
      e.turret = e.angle;
    }
  }

  function updateBullets(dt: number): void {
    bullets = bullets.filter((b) => {
      b.life -= dt;
      if (b.life <= 0) return false;

      const prevX = b.x;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) return false;
      if (lineHitsObstacle(prevX, prevY, b.x, b.y)) {
        explosions.push({ x: b.x, y: b.y, r: 0, maxR: 18, t: 0 });
        return false;
      }

      if (b.side === 'player') {
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (Math.hypot(b.x - e.x, b.y - e.y) < 24) {
            e.hp -= b.dmg;
            explosions.push({ x: b.x, y: b.y, r: 0, maxR: 22, t: 0 });
            if (e.hp <= 0) {
              explosions.push({ x: e.x, y: e.y, r: 0, maxR: 45, t: 0 });
              enemies.splice(i, 1);
              kills++;
              ui.killsEl.textContent = String(kills);
            }
            return false;
          }
        }
      } else if (Math.hypot(b.x - player.x, b.y - player.y) < 22) {
        player.hp -= b.dmg;
        explosions.push({ x: b.x, y: b.y, r: 0, maxR: 20, t: 0 });
        updateHud();
        if (player.hp <= 0) endGame(false);
        return false;
      }
      return true;
    });
  }

  function updateExplosions(dt: number): void {
    explosions = explosions.filter((ex) => {
      ex.t += dt;
      ex.r = Math.min(ex.maxR, ex.t * 80);
      return ex.t < 0.5;
    });
  }

  function checkWin(): void {
    if (enemies.length === 0 && !gameOver) endGame(true);
  }

  function endGame(victory: boolean): void {
    gameOver = true;
    won = victory;
    if (!callbackFired) {
      callbackFired = true;
      if (victory) callbacks.onWin();
      else callbacks.onLose?.();
    }
  }

  function updateHud(): void {
    const pct = Math.max(0, player.hp / player.maxHp);
    ui.hpFill.style.width = `${pct * 100}%`;
    ui.hpText.textContent = `${Math.max(0, Math.floor(player.hp))} / ${player.maxHp}`;
    const rPct = player.reload > 0 ? 1 - player.reload / player.reloadTime : 1;
    ui.reloadFill.style.width = `${rPct * 100}%`;
    ui.reloadLabel.textContent =
      player.reload > 0 ? `Перезарядка ${player.reload.toFixed(1)}с` : 'Готов';
  }

  function drawGround(): void {
    ctx.fillStyle = '#4a5c32';
    ctx.fillRect(0, 0, W, H);

    for (let x = 0; x < W; x += 40) {
      for (let y = 0; y < H; y += 40) {
        ctx.fillStyle = ((x + y) / 40) % 2 === 0 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(x, y, 40, 40);
      }
    }

    OBSTACLES.forEach((o) => {
      ctx.fillStyle = '#3a3028';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#5a5040';
      ctx.fillRect(o.x + 4, o.y + 4, o.w - 8, o.h - 8);
      ctx.strokeStyle = '#2a2018';
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    });
  }

  function drawTank(t: Tank, isPlayer: boolean): void {
    ctx.save();
    ctx.translate(t.x, t.y);

    ctx.rotate(t.angle);
    const bodyColor = isPlayer ? '#5a6b3a' : '#6b3a3a';
    const bodyDark = isPlayer ? '#3d4a28' : '#4a2828';
    const trackColor = isPlayer ? '#2a3318' : '#331818';

    ctx.fillStyle = trackColor;
    ctx.fillRect(-t.w / 2 - 4, -t.h / 2 - 2, 8, t.h + 4);
    ctx.fillRect(t.w / 2 - 4, -t.h / 2 - 2, 8, t.h + 4);
    for (let i = -t.h / 2; i < t.h / 2; i += 6) {
      ctx.fillRect(-t.w / 2 - 4, i, 8, 3);
      ctx.fillRect(t.w / 2 - 4, i, 8, 3);
    }

    ctx.fillStyle = bodyDark;
    ctx.fillRect(-t.w / 2 - 2, -t.h / 2 - 2, t.w + 4, t.h + 4);
    ctx.fillStyle = bodyColor;
    ctx.fillRect(-t.w / 2, -t.h / 2, t.w, t.h);

    ctx.fillStyle = isPlayer ? '#4a5a30' : '#5a3030';
    ctx.fillRect(-t.w / 2 + 4, -t.h / 2 + 6, t.w - 8, t.h - 16);

    if (isPlayer) {
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Н', 0, 4);
    }

    ctx.rotate(-t.angle);
    ctx.rotate(t.turret);

    ctx.fillStyle = bodyDark;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isPlayer ? '#6b7a4a' : '#7a4a4a';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = bodyDark;
    ctx.fillRect(-3, -5, 44, 10);
    ctx.fillStyle = isPlayer ? '#8a9a5a' : '#9a5a5a';
    ctx.fillRect(0, -3, 40, 6);
    ctx.beginPath();
    ctx.arc(42, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#222';
    ctx.fill();

    ctx.restore();

    if (!isPlayer && t.hp < t.maxHp) {
      const pct = t.hp / t.maxHp;
      ctx.fillStyle = '#222';
      ctx.fillRect(t.x - 20, t.y - 35, 40, 5);
      ctx.fillStyle = '#f44336';
      ctx.fillRect(t.x - 20, t.y - 35, 40 * pct, 5);
    }
  }

  function drawBullets(): void {
    bullets.forEach((b) => {
      ctx.fillStyle = b.side === 'player' ? '#ffeb3b' : '#ff7043';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.stroke();
    });
  }

  function drawExplosions(): void {
    explosions.forEach((ex) => {
      const g = ctx.createRadialGradient(ex.x, ex.y, 0, ex.x, ex.y, ex.r);
      g.addColorStop(0, 'rgba(255,200,80,0.9)');
      g.addColorStop(0.4, 'rgba(255,100,0,0.6)');
      g.addColorStop(1, 'rgba(100,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawMinimap(): void {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    const sx = mw / W;
    const sy = mh / H;

    mctx.fillStyle = '#2a3520';
    mctx.fillRect(0, 0, mw, mh);

    OBSTACLES.forEach((o) => {
      mctx.fillStyle = '#4a4030';
      mctx.fillRect(o.x * sx, o.y * sy, o.w * sx, o.h * sy);
    });

    enemies.forEach((e) => {
      mctx.fillStyle = '#f44336';
      mctx.fillRect(e.x * sx - 2, e.y * sy - 2, 4, 4);
    });

    mctx.fillStyle = '#8bc34a';
    mctx.fillRect(player.x * sx - 3, player.y * sy - 3, 6, 6);
  }

  function drawGameOver(): void {
    if (!gameOver) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(won ? 'Победа!' : 'Танк подбит', W / 2, H / 2 - 24);

    ctx.font = '18px sans-serif';
    ctx.fillText(
      won ? 'Андрей одобряет: идеальный бой!' : 'Отступи и попробуй снова, командир!',
      W / 2,
      H / 2 + 16,
    );
  }

  function draw(): void {
    drawGround();
    drawTank(player, true);
    enemies.forEach((e) => drawTank(e, false));
    drawBullets();
    drawExplosions();

    if (!gameOver) {
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(player.x, player.y);
      const aimLen = 60;
      ctx.lineTo(
        player.x + Math.cos(player.turret) * aimLen,
        player.y + Math.sin(player.turret) * aimLen,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    drawMinimap();
    drawGameOver();
  }

  let lastTime = 0;
  let rafId = 0;

  function loop(ts: number): void {
    const dt = Math.min(0.05, (ts - lastTime) / 1000 || 0.016);
    lastTime = ts;

    if (!gameOver) {
      updatePlayer(dt);
      enemies.forEach((e) => updateEnemy(e, dt));
      updateBullets(dt);
      updateExplosions(dt);
      checkWin();
      updateHud();
    } else {
      updateExplosions(dt);
    }

    draw();
    rafId = requestAnimationFrame(loop);
  }

  function setKey(e: KeyboardEvent, down: boolean): void {
    keys[e.code] = down
  }

  function onKeyDown(e: KeyboardEvent): void {
    setKey(e, true);
    if (MOVE_KEYS.has(e.code)) e.preventDefault();
  }

  function onKeyUp(e: KeyboardEvent): void {
    setKey(e, false);
  }

  function hideFocusHint(): void {
    ui.focusHint?.classList.add('hidden');
  }

  function onCanvasClick(): void {
    gameCanvas.focus();
    hideFocusHint();
  }

  function onFocusHintClick(): void {
    gameCanvas.focus();
    hideFocusHint();
  }

  function onMouseMove(e: MouseEvent): void {
    const rect = gameCanvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * W;
    mouse.y = ((e.clientY - rect.top) / rect.height) * H;
  }

  function onMouseDown(e: MouseEvent): void {
    if (gameOver || e.button !== 0) return;
    fire(player);
    updateHud();
  }

  gameCanvas.setAttribute('tabindex', '0');

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  gameCanvas.addEventListener('click', onCanvasClick);
  ui.focusHint?.addEventListener('click', onFocusHintClick);
  gameCanvas.addEventListener('mousemove', onMouseMove);
  gameCanvas.addEventListener('mousedown', onMouseDown);

  resetGame();
  rafId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    gameCanvas.removeEventListener('click', onCanvasClick);
    ui.focusHint?.removeEventListener('click', onFocusHintClick);
    gameCanvas.removeEventListener('mousemove', onMouseMove);
    gameCanvas.removeEventListener('mousedown', onMouseDown);
  };
}
