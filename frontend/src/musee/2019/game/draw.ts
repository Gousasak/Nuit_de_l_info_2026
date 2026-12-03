// @ts-nocheck
import { BONUSES } from './bonuses';

export const W = 900;
export const H = 620;
const WALL = 12;

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const strength = Math.abs(amount);
  const channel = (shift) => {
    const base = (value >> shift) & 255;
    return Math.round(base + (target - base) * strength);
  };
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

function drawBackground(ctx, game) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, '#070d1b');
  gradient.addColorStop(0.58, '#0a1426');
  gradient.addColorStop(1, '#05080f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W / 2, 100, 20, W / 2, 100, 540);
  glow.addColorStop(0, 'rgba(76, 157, 255, 0.17)');
  glow.addColorStop(1, 'rgba(76, 157, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const field = ctx.createLinearGradient(0, H - 170, 0, H);
  field.addColorStop(0, 'rgba(255, 209, 102, 0)');
  field.addColorStop(1, 'rgba(255, 209, 102, 0.06)');
  ctx.fillStyle = field;
  ctx.fillRect(0, H - 170, W, 170);

  ctx.save();
  ctx.globalAlpha = 0.035;
  ctx.fillStyle = '#cfe2ff';
  ctx.font = '700 150px "Cascadia Mono", Consolas, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('2019', W - 26, H - 62);
  ctx.restore();

  ctx.strokeStyle = 'rgba(140, 170, 220, 0.055)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 45; x < W; x += 45) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = 45; y < H; y += 45) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(170, 195, 235, 0.09)';
  ctx.strokeRect(WALL + 0.5, WALL + 0.5, W - WALL * 2 - 1, H - WALL * 2 - 1);
  ctx.fillStyle = 'rgba(170, 195, 235, 0.14)';
  for (const [x, y] of [
    [WALL, WALL],
    [W - WALL, WALL],
    [WALL, H - WALL],
    [W - WALL, H - WALL],
  ]) {
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }

  void game;
}

function drawBricks(ctx, game) {
  for (const brick of game.bricks) {
    if (!brick.alive) continue;
    ctx.save();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    roundRect(ctx, brick.x + 2, brick.y + 3, brick.w, brick.h, 5);
    ctx.fill();

    const gradient = ctx.createLinearGradient(0, brick.y, 0, brick.y + brick.h);
    gradient.addColorStop(0, shade(brick.color, 0.2));
    gradient.addColorStop(0.55, brick.color);
    gradient.addColorStop(1, shade(brick.color, -0.24));
    ctx.fillStyle = gradient;
    roundRect(ctx, brick.x, brick.y, brick.w, brick.h, 5);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    roundRect(ctx, brick.x + 3, brick.y + 2, brick.w - 6, 2.5, 1.25);
    ctx.fill();

    ctx.strokeStyle = brick.steel ? 'rgba(150, 170, 210, 0.55)' : 'rgba(6, 11, 22, 0.6)';
    ctx.lineWidth = 1;
    roundRect(ctx, brick.x + 0.5, brick.y + 0.5, brick.w - 1, brick.h - 1, 5);
    ctx.stroke();

    if (brick.maxHp > 1 && !brick.steel) {
      ctx.fillStyle = 'rgba(8, 14, 26, 0.5)';
      ctx.beginPath();
      ctx.arc(brick.x + 7, brick.y + brick.h / 2, 1.8, 0, Math.PI * 2);
      ctx.arc(brick.x + brick.w - 7, brick.y + brick.h / 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (brick.steel) {
      ctx.strokeStyle = 'rgba(150, 170, 210, 0.28)';
      ctx.beginPath();
      ctx.moveTo(brick.x + 4, brick.y + brick.h - 5);
      ctx.lineTo(brick.x + brick.w - 4, brick.y + 5);
      ctx.stroke();
    }

    if (brick.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.8, brick.flash * 3.4)})`;
      roundRect(ctx, brick.x, brick.y, brick.w, brick.h, 5);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawDrops(ctx, game) {
  for (const drop of game.drops) {
    const meta = BONUSES[drop.id];
    if (!meta) continue;
    const width = 58;
    const height = 30;
    const x = drop.x - width / 2;
    const y = drop.y - height / 2;

    ctx.save();
    ctx.shadowColor = meta.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(8, 14, 26, 0.94)';
    roundRect(ctx, x, y, width, height, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x + 0.5, y + 0.5, width - 1, height - 1, 6);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = meta.color;
    ctx.font = '700 11px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(meta.code, drop.x, y + 11);
    ctx.fillStyle = 'rgba(215, 230, 255, 0.62)';
    ctx.font = '9px "Cascadia Mono", Consolas, monospace';
    ctx.fillText(String(meta.year), drop.x, y + 22);
    ctx.restore();
  }
}

function drawShots(ctx, game) {
  ctx.save();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#fb7185';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  for (const shot of game.shots) {
    ctx.moveTo(shot.x, shot.y);
    ctx.lineTo(shot.x, shot.y + 14);
  }
  ctx.stroke();
  ctx.restore();
}

function drawPaddle(ctx, game) {
  const paddle = game.paddle;
  const wide = game.effects.starlink > 0;

  ctx.save();
  ctx.shadowColor = wide ? 'rgba(96, 165, 250, 0.7)' : 'rgba(255, 209, 102, 0.4)';
  ctx.shadowBlur = 18;

  const gradient = ctx.createLinearGradient(0, paddle.y, 0, paddle.y + paddle.h);
  gradient.addColorStop(0, '#fff3c9');
  gradient.addColorStop(0.5, '#ffd166');
  gradient.addColorStop(1, '#b8862b');
  ctx.fillStyle = gradient;
  roundRect(ctx, paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, 7);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(8, 14, 26, 0.4)';
  ctx.fillRect(paddle.x - paddle.w / 2 + 12, paddle.y + paddle.h - 3, paddle.w - 24, 2);

  if (game.effects.javelin > 0) {
    const cx = paddle.x;
    ctx.fillStyle = 'rgba(251, 113, 133, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, paddle.y + 4, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(cx - 7, paddle.y);
    ctx.lineTo(cx, paddle.y - 13);
    ctx.lineTo(cx + 7, paddle.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBalls(ctx, game) {
  for (const ball of game.balls) {
    for (let i = 0; i < ball.trail.length; i += 1) {
      const ratio = i / ball.trail.length;
      ctx.fillStyle = `rgba(255, 230, 160, ${0.02 + ratio * 0.1})`;
      ctx.beginPath();
      ctx.arc(ball.trail[i].x, ball.trail[i].y, ball.r * (0.35 + ratio * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.shadowColor = game.effects.gagarine > 0 ? '#e2e8f0' : '#ffe6a3';
    ctx.shadowBlur = 16;
    const gradient = ctx.createRadialGradient(
      ball.x - ball.r * 0.35,
      ball.y - ball.r * 0.35,
      1,
      ball.x,
      ball.y,
      ball.r,
    );
    gradient.addColorStop(0, '#fffdf6');
    gradient.addColorStop(0.7, '#ffe6a3');
    gradient.addColorStop(1, '#f0b429');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const waitingBall = game.balls.find((ball) => ball.stuck);
  if (waitingBall && game.status === 'playing') {
    const pulse = 0.5 + 0.5 * Math.sin(game.time * 4);
    ctx.save();
    ctx.globalAlpha = 0.3 + pulse * 0.4;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(waitingBall.x, waitingBall.y - 18);
    ctx.lineTo(waitingBall.x, waitingBall.y - 58);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(waitingBall.x - 5, waitingBall.y - 52);
    ctx.lineTo(waitingBall.x, waitingBall.y - 60);
    ctx.lineTo(waitingBall.x + 5, waitingBall.y - 52);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const particle of game.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.fillRect(
      particle.x - particle.size / 2,
      particle.y - particle.size / 2,
      particle.size,
      particle.size,
    );
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, game) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 13px "Cascadia Mono", Consolas, monospace';
  for (const float of game.floats) {
    ctx.globalAlpha = clamp(float.life / float.maxLife, 0, 1);
    ctx.fillStyle = float.color;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 6;
    ctx.fillText(float.text, float.x, float.y);
  }
  ctx.restore();
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.46)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

export function draw(ctx, game) {
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, game);

  ctx.save();
  if (game.shake > 0.001) {
    const strength = game.shake * 9;
    ctx.translate(
      (Math.random() - 0.5) * strength,
      (Math.random() - 0.5) * strength,
    );
  }
  drawBricks(ctx, game);
  drawDrops(ctx, game);
  drawShots(ctx, game);
  drawPaddle(ctx, game);
  drawBalls(ctx, game);
  drawParticles(ctx, game);
  drawFloats(ctx, game);
  ctx.restore();

  drawVignette(ctx);

  if (game.effects.perestroika > 0) {
    ctx.fillStyle = 'rgba(167, 139, 250, 0.045)';
    ctx.fillRect(0, 0, W, H);
  }
  if (game.effects.gagarine > 0) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.025)';
    ctx.fillRect(0, 0, W, H);
  }
}
