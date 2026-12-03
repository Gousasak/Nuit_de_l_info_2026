// @ts-nocheck
import { LEVELS } from './levels';
import { BONUSES, BONUS_IDS } from './bonuses';

export const W = 900;
export const H = 620;

const PADDLE_BASE_W = 134;
const PADDLE_H = 14;
const PADDLE_Y = 556;
const BALL_R = 8.5;
const GAP = 4;
const WALL = 12;
const BEST_KEY = 'nuit2019.best';

const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);

/** La raquette est repérée par son centre ; on garde 4 px de marge avec les murs. */
const PADDLE_INSET = WALL + 4;

function paddleBounds(paddle) {
  const half = paddle.w / 2;
  return { min: PADDLE_INSET + half, max: W - PADDLE_INSET - half };
}

const KIND = {
  '#': { hp: 1, points: 10 },
  '=': { hp: 2, points: 25 },
  '%': { hp: 3, points: 45 },
  X: { hp: Infinity, points: 0, steel: true },
};

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* stockage indisponible */
  }
}

function currentSpeed(game) {
  return LEVELS[game.levelIndex]?.speed ?? 380;
}

function createBall(game) {
  return {
    x: game.paddle.x,
    y: game.paddle.y - BALL_R - 1,
    vx: 0,
    vy: 0,
    r: BALL_R,
    stuck: true,
    trail: [],
  };
}

function buildBricks(def) {
  const rows = def.pattern.length;
  const cols = Math.max(...def.pattern.map((row) => row.length));
  const marginX = def.marginX ?? 54;
  const top = def.top ?? 104;
  const brickH = def.brickH ?? 25;
  const brickW = (W - marginX * 2 - GAP * (cols - 1)) / cols;
  const bricks = [];

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const char = def.pattern[y][x] || '.';
      const kind = KIND[char];
      if (!kind) continue;
      bricks.push({
        x: marginX + x * (brickW + GAP),
        y: top + y * (brickH + GAP),
        w: brickW,
        h: brickH,
        hp: kind.hp,
        maxHp: kind.hp,
        steel: Boolean(kind.steel),
        points: kind.points,
        color: kind.steel ? '#2b3550' : def.colors[kind.hp] || def.colors[1],
        alive: true,
        flash: 0,
      });
    }
  }
  return bricks;
}

function setPaddleWidth(game, width) {
  const paddle = game.paddle;
  const center = paddle.x;
  paddle.w = width;
  const { min, max } = paddleBounds(paddle);
  paddle.x = clamp(center, min, max);
  paddle.targetX = clamp(paddle.targetX, min, max);
}

function loadLevel(game, index) {
  const def = LEVELS[index];
  game.levelIndex = index;
  game.bricks = buildBricks(def);
  game.drops = [];
  game.shots = [];
  game.particles = [];
  game.floats = [];
  game.effects = { gagarine: 0, starlink: 0, perestroika: 0, javelin: 0 };
  game.cannonTimer = 0;
  game.combo = 0;
  setPaddleWidth(game, PADDLE_BASE_W);
  game.paddle.x = W / 2;
  game.paddle.targetX = W / 2;
  game.balls = [createBall(game)];
  game.clearTimer = 0;
}

export function createGame() {
  const game = {
    status: 'menu',
    score: 0,
    best: readBest(),
    lives: 3,
    levelIndex: 0,
    combo: 0,
    shake: 0,
    time: 0,
    clearTimer: 0,
    cannonTimer: 0,
    paddle: {
      x: W / 2,
      y: PADDLE_Y,
      w: PADDLE_BASE_W,
      baseW: PADDLE_BASE_W,
      h: PADDLE_H,
      targetX: W / 2,
    },
    balls: [],
    bricks: [],
    drops: [],
    shots: [],
    particles: [],
    floats: [],
    effects: { gagarine: 0, starlink: 0, perestroika: 0, javelin: 0 },
    input: { left: false, right: false, pointer: false },
  };
  loadLevel(game, 0);
  game.status = 'menu';
  return game;
}

function startRun(game) {
  game.score = 0;
  game.lives = 3;
  game.combo = 0;
  game.shake = 0;
  loadLevel(game, 0);
  game.status = 'playing';
  launchStuck(game);
}

function launchStuck(game) {
  let launched = false;
  for (const ball of game.balls) {
    if (!ball.stuck) continue;
    ball.stuck = false;
    const speed = currentSpeed(game);
    const direction = Math.random() < 0.5 ? -1 : 1;
    const angle = 0.3 + Math.random() * 0.18;
    ball.vx = Math.sin(angle) * speed * direction;
    ball.vy = -Math.cos(angle) * speed;
    launched = true;
  }
  return launched;
}

export function launchOrStart(game) {
  if (game.status === 'menu' || game.status === 'gameover' || game.status === 'victory') {
    startRun(game);
    return;
  }
  if (game.status === 'paused') {
    game.status = 'playing';
    return;
  }
  if (game.status === 'levelclear') {
    advanceLevel(game, []);
    return;
  }
  launchStuck(game);
}

export function togglePause(game) {
  if (game.status === 'playing') {
    game.status = 'paused';
    return true;
  }
  if (game.status === 'paused') {
    game.status = 'playing';
    return true;
  }
  return false;
}

export function pause(game) {
  if (game.status === 'playing') game.status = 'paused';
}

export function setPointer(game, x) {
  game.input.pointer = true;
  game.paddle.targetX = clamp(x, 0, W);
}

export function setKey(game, direction, down) {
  if (direction === 'left') game.input.left = down;
  if (direction === 'right') game.input.right = down;
  if (down) game.input.pointer = false;
}

export function releaseKeys(game) {
  game.input.left = false;
  game.input.right = false;
}

function syncStuckBalls(game) {
  for (const ball of game.balls) {
    if (!ball.stuck) continue;
    ball.x = game.paddle.x;
    ball.y = game.paddle.y - ball.r - 1;
    ball.trail.length = 0;
  }
}

function updatePaddle(game, dt) {
  const paddle = game.paddle;
  const { min, max } = paddleBounds(paddle);

  if (game.input.left || game.input.right) {
    const direction = (game.input.right ? 1 : 0) - (game.input.left ? 1 : 0);
    paddle.x = clamp(paddle.x + direction * 760 * dt, min, max);
    paddle.targetX = paddle.x;
    return;
  }

  if (game.input.pointer) {
    const target = clamp(paddle.targetX, min, max);
    paddle.x += (target - paddle.x) * Math.min(1, dt * 22);
    if (Math.abs(target - paddle.x) < 0.3) paddle.x = target;
    paddle.x = clamp(paddle.x, min, max);
  }
}

function spawnDebris(game, brick) {
  for (let i = 0; i < 10; i += 1) {
    const life = 0.45 + Math.random() * 0.5;
    game.particles.push({
      x: brick.x + Math.random() * brick.w,
      y: brick.y + Math.random() * brick.h,
      vx: (Math.random() - 0.5) * 260,
      vy: (Math.random() - 0.8) * 220,
      size: 2 + Math.random() * 3,
      life,
      maxLife: life,
      gravity: 620,
      color: brick.color,
    });
  }
}

function spawnSparks(game, x, y, color, count = 4) {
  for (let i = 0; i < count; i += 1) {
    const life = 0.2 + Math.random() * 0.25;
    game.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 240,
      vy: (Math.random() - 0.5) * 240,
      size: 1.5 + Math.random() * 2,
      life,
      maxLife: life,
      gravity: 120,
      color,
    });
  }
}

function pickBonus(game) {
  const falling = new Set(game.drops.map((drop) => drop.id));
  const candidates = BONUS_IDS.filter(
    (id) => !falling.has(id) && !(game.effects[id] > 0),
  );
  if (candidates.length === 0) return null;
  const total = candidates.reduce((sum, id) => sum + (BONUSES[id].weight ?? 1), 0);
  let roll = Math.random() * total;
  for (const id of candidates) {
    roll -= BONUSES[id].weight ?? 1;
    if (roll <= 0) return id;
  }
  return candidates[candidates.length - 1];
}

function maybeDrop(game, brick) {
  if (game.drops.length >= 3) return;
  const chance = LEVELS[game.levelIndex]?.dropRate ?? 0.15;
  if (Math.random() > chance) return;
  const id = pickBonus(game);
  if (!id) return;
  game.drops.push({
    x: brick.x + brick.w / 2,
    y: brick.y + brick.h / 2,
    vy: 118,
    id,
  });
}

function checkClear(game, events) {
  if (game.status !== 'playing') return;
  const remaining = game.bricks.some((brick) => brick.alive && !brick.steel);
  if (remaining) return;
  game.status = 'levelclear';
  game.clearTimer = 2.1;
  game.balls = [];
  game.drops = [];
  game.shots = [];
  events.push('clear');
}

function damageBrick(game, brick, damage, hitX, hitY, events) {
  if (!brick.alive) return;
  if (brick.steel) {
    brick.flash = 0.18;
    game.shake = Math.max(game.shake, 0.18);
    events.push('steel');
    return;
  }
  brick.flash = 0.16;
  brick.hp -= damage;
  if (brick.hp > 0) {
    events.push('brick');
    spawnSparks(game, hitX, hitY, brick.color, 3);
    return;
  }

  brick.alive = false;
  game.combo += 1;
  const multiplier = 1 + Math.min(4, Math.floor(game.combo / 4));
  game.score += brick.points * multiplier;
  if (game.score > game.best) {
    game.best = game.score;
    writeBest(game.best);
  }
  events.push('break');
  spawnDebris(game, brick);
  if (game.combo >= 4 && game.combo % 4 === 0) {
    game.floats.push({
      x: brick.x + brick.w / 2,
      y: brick.y,
      text: `×${multiplier}`,
      life: 0.9,
      maxLife: 0.9,
      color: '#ffd166',
    });
  }
  maybeDrop(game, brick);
  checkClear(game, events);
}

function blast(game, x, y, events) {
  const radius = 150;
  game.shake = Math.max(game.shake, 0.8);
  for (const brick of game.bricks) {
    if (!brick.alive || brick.steel) continue;
    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;
    if (Math.hypot(cx - x, cy - y) <= radius) {
      damageBrick(game, brick, 99, cx, cy, events);
    }
  }
}

function breach(game, events) {
  const columns = new Map();
  for (const brick of game.bricks) {
    if (!brick.alive || brick.steel) continue;
    const key = Math.round(brick.x);
    columns.set(key, (columns.get(key) || 0) + 1);
  }
  let bestX = null;
  let bestCount = 0;
  for (const [x, count] of columns) {
    if (count > bestCount) {
      bestCount = count;
      bestX = x;
    }
  }
  if (bestX === null) return;
  game.shake = Math.max(game.shake, 0.8);
  for (const brick of game.bricks) {
    if (!brick.alive || brick.steel) continue;
    if (Math.abs(brick.x - bestX) < 2) {
      damageBrick(game, brick, 99, brick.x + brick.w / 2, brick.y + brick.h / 2, events);
    }
  }
}

function applyBonus(game, id, events) {
  const meta = BONUSES[id];
  if (!meta) return;
  events.push('bonus');
  game.floats.push({
    x: game.paddle.x,
    y: game.paddle.y - 34,
    text: `${meta.year} · ${meta.name}`,
    life: 1.7,
    maxLife: 1.7,
    color: meta.color,
  });

  switch (id) {
    case 'spoutnik': {
      launchStuck(game);
      const source = game.balls[0];
      if (!source) break;
      const speed = currentSpeed(game);
      const angle = Math.atan2(source.vy, source.vx) || -Math.PI / 2;
      for (const offset of [0.5, -0.5]) {
        if (game.balls.length >= 6) break;
        game.balls.push({
          x: source.x,
          y: source.y,
          vx: Math.cos(angle + offset) * speed,
          vy: Math.sin(angle + offset) * speed,
          r: BALL_R,
          stuck: false,
          trail: [],
        });
      }
      break;
    }
    case 'gagarine':
      game.effects.gagarine = 12;
      break;
    case 'starlink':
      game.effects.starlink = 16;
      setPaddleWidth(game, Math.round(game.paddle.baseW * 1.7));
      break;
    case 'perestroika':
      game.effects.perestroika = 12;
      break;
    case 'javelin':
      game.effects.javelin = 14;
      game.cannonTimer = 0;
      break;
    case 'tchernobyl': {
      let target = null;
      for (const brick of game.bricks) {
        if (!brick.alive || brick.steel) continue;
        if (!target || brick.y > target.y) target = brick;
      }
      blast(
        game,
        target ? target.x + target.w / 2 : W / 2,
        target ? target.y + target.h / 2 : 300,
        events,
      );
      break;
    }
    case 'le_mur':
      breach(game, events);
      break;
    default:
      break;
  }
}

function updateDrops(game, dt, events) {
  const paddle = game.paddle;
  const keep = [];
  for (const drop of game.drops) {
    drop.y += drop.vy * dt;
    const caught =
      drop.y + 12 >= paddle.y &&
      drop.y - 18 <= paddle.y + paddle.h &&
      drop.x >= paddle.x - paddle.w / 2 - 16 &&
      drop.x <= paddle.x + paddle.w / 2 + 16;
    if (caught) {
      applyBonus(game, drop.id, events);
      continue;
    }
    if (drop.y < H + 30) keep.push(drop);
  }
  game.drops = keep;
}

function updateShots(game, dt, events) {
  if (game.effects.javelin > 0) {
    game.cannonTimer -= dt;
    if (game.cannonTimer <= 0) {
      game.cannonTimer = 0.45;
      game.shots.push({ x: game.paddle.x, y: game.paddle.y - 10, vy: -900 });
      events.push('shoot');
    }
  }
  if (game.shots.length === 0) return;

  const keep = [];
  for (const shot of game.shots) {
    shot.y += shot.vy * dt;
    if (shot.y < -24) continue;
    let hit = null;
    for (const brick of game.bricks) {
      if (!brick.alive) continue;
      if (
        shot.x >= brick.x &&
        shot.x <= brick.x + brick.w &&
        shot.y >= brick.y &&
        shot.y <= brick.y + brick.h
      ) {
        hit = brick;
        break;
      }
    }
    if (hit) {
      damageBrick(game, hit, 1, shot.x, shot.y, events);
      spawnSparks(game, shot.x, shot.y, '#fb7185', 6);
      continue;
    }
    keep.push(shot);
  }
  game.shots = keep;
}

function bounceWalls(ball, events) {
  if (ball.x - ball.r < WALL) {
    ball.x = WALL + ball.r;
    ball.vx = Math.abs(ball.vx);
    events.push('wall');
  } else if (ball.x + ball.r > W - WALL) {
    ball.x = W - WALL - ball.r;
    ball.vx = -Math.abs(ball.vx);
    events.push('wall');
  }
  if (ball.y - ball.r < WALL) {
    ball.y = WALL + ball.r;
    ball.vy = Math.abs(ball.vy);
    events.push('wall');
  }
}

function bouncePaddle(game, ball, events) {
  const paddle = game.paddle;
  if (ball.vy <= 0) return;
  const withinX =
    ball.x >= paddle.x - paddle.w / 2 - ball.r &&
    ball.x <= paddle.x + paddle.w / 2 + ball.r;
  const withinY = ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h;
  if (!withinX || !withinY) return;

  const speed = Math.hypot(ball.vx, ball.vy) || currentSpeed(game);
  const relative = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
  const angle = relative * (Math.PI / 3);
  ball.vx = Math.sin(angle) * speed;
  ball.vy = -Math.cos(angle) * speed;
  ball.y = paddle.y - ball.r - 1;
  game.combo = 0;
  events.push('paddle');
}

function hitBricks(game, ball, pierce, events) {
  for (const brick of game.bricks) {
    if (!brick.alive) continue;
    const nearestX = clamp(ball.x, brick.x, brick.x + brick.w);
    const nearestY = clamp(ball.y, brick.y, brick.y + brick.h);
    const dx = ball.x - nearestX;
    const dy = ball.y - nearestY;
    if (dx * dx + dy * dy > ball.r * ball.r) continue;

    if (!pierce) {
      const cx = brick.x + brick.w / 2;
      const cy = brick.y + brick.h / 2;
      const overlapX = brick.w / 2 + ball.r - Math.abs(ball.x - cx);
      const overlapY = brick.h / 2 + ball.r - Math.abs(ball.y - cy);
      if (overlapX < overlapY) {
        ball.vx = -ball.vx;
        ball.x += ball.x < cx ? -(overlapX + 0.5) : overlapX + 0.5;
      } else {
        ball.vy = -ball.vy;
        ball.y += ball.y < cy ? -(overlapY + 0.5) : overlapY + 0.5;
      }
    }

    damageBrick(game, brick, 1, ball.x, ball.y, events);
    if (!pierce) break;
  }
}

function loseLife(game, events) {
  game.lives -= 1;
  game.combo = 0;
  if (game.lives <= 0) {
    game.status = 'gameover';
    game.balls = [];
    game.effects = { gagarine: 0, starlink: 0, perestroika: 0, javelin: 0 };
    events.push('gameover');
    if (game.score > game.best) {
      game.best = game.score;
      writeBest(game.best);
    }
    return;
  }
  events.push('lose');
  game.balls = [createBall(game)];
}

function updateBalls(game, dt, events) {
  const slowFactor = game.effects.perestroika > 0 ? 0.55 : 1;
  const pierce = game.effects.gagarine > 0;

  for (const ball of game.balls) {
    if (ball.stuck) continue;
    const speed = Math.hypot(ball.vx, ball.vy) || 1;
    const distance = speed * dt * slowFactor;
    const steps = Math.max(1, Math.ceil(distance / (ball.r * 0.8)));
    const stepDt = dt / steps;

    for (let step = 0; step < steps; step += 1) {
      ball.x += ball.vx * stepDt * slowFactor;
      ball.y += ball.vy * stepDt * slowFactor;
      bounceWalls(ball, events);
      bouncePaddle(game, ball, events);
      hitBricks(game, ball, pierce, events);
      if (ball.y > H + 40) break;
      if (game.status !== 'playing') break;
    }

    if (ball.y <= H + 40) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > 10) ball.trail.shift();
    }
  }

  game.balls = game.balls.filter((ball) => ball.y <= H + 40);
  if (game.balls.length === 0 && game.status === 'playing') loseLife(game, events);
}

function tickEffects(game, dt, events) {
  const effects = game.effects;
  if (effects.gagarine > 0) effects.gagarine = Math.max(0, effects.gagarine - dt);
  if (effects.perestroika > 0) effects.perestroika = Math.max(0, effects.perestroika - dt);
  if (effects.javelin > 0) effects.javelin = Math.max(0, effects.javelin - dt);
  if (effects.starlink > 0) {
    effects.starlink = Math.max(0, effects.starlink - dt);
    if (effects.starlink === 0) setPaddleWidth(game, game.paddle.baseW);
  }
  if (game.score > game.best) {
    game.best = game.score;
    writeBest(game.best);
  }
  void events;
}

function advanceLevel(game, events) {
  if (game.levelIndex + 1 >= LEVELS.length) {
    game.status = 'victory';
    game.balls = [];
    game.drops = [];
    game.shots = [];
    events.push('win');
    return;
  }
  const lives = game.lives;
  loadLevel(game, game.levelIndex + 1);
  game.lives = lives;
  game.status = 'playing';
  events.push('start');
}

function updateParticles(game, dt) {
  const particles = [];
  for (const particle of game.particles) {
    particle.life -= dt;
    if (particle.life <= 0) continue;
    particle.vy += (particle.gravity || 0) * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particles.push(particle);
  }
  game.particles = particles;

  const floats = [];
  for (const float of game.floats) {
    float.life -= dt;
    float.y -= 34 * dt;
    if (float.life > 0) floats.push(float);
  }
  game.floats = floats;
}

export function update(game, dtRaw) {
  const dt = Math.min(Math.max(dtRaw, 0), 1 / 30);
  const events = [];
  game.time += dt;

  if (game.status === 'paused') return events;

  updateParticles(game, dt);
  game.shake = Math.max(0, game.shake - dt * 1.8);
  for (const brick of game.bricks) {
    if (brick.flash > 0) brick.flash = Math.max(0, brick.flash - dt);
  }

  if (game.status === 'menu') {
    updatePaddle(game, dt);
    syncStuckBalls(game);
    return events;
  }

  if (game.status === 'gameover' || game.status === 'victory') return events;

  if (game.status === 'levelclear') {
    updatePaddle(game, dt);
    game.clearTimer -= dt;
    if (game.clearTimer <= 0) advanceLevel(game, events);
    return events;
  }

  tickEffects(game, dt, events);
  updatePaddle(game, dt);
  syncStuckBalls(game);
  updateBalls(game, dt, events);
  if (game.status !== 'playing') return events;
  updateShots(game, dt, events);
  if (game.status !== 'playing') return events;
  updateDrops(game, dt, events);
  return events;
}

export function snapshot(game) {
  const effects = Object.entries(game.effects)
    .filter(([, seconds]) => seconds > 0)
    .map(([id, seconds]) => ({ id, seconds: Math.ceil(seconds) }));

  return {
    status: game.status,
    score: game.score,
    best: game.best,
    lives: game.lives,
    level: game.levelIndex,
    levelName: LEVELS[game.levelIndex]?.title ?? '',
    levelRoman: LEVELS[game.levelIndex]?.roman ?? 'I',
    totalLevels: LEVELS.length,
    combo: game.combo,
    multiplier: 1 + Math.min(4, Math.floor(game.combo / 4)),
    waiting: game.balls.every((ball) => ball.stuck),
    effects,
    bricksLeft: game.bricks.filter((brick) => brick.alive && !brick.steel).length,
  };
}
