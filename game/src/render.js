// Lumen Drift — everything the player sees.
// One job: draw the starfield, the ship, every entity, the HUD and the
// title / pause / game-over screens. It never changes game state.

import { VIEW_WIDTH, VIEW_HEIGHT, PALETTE, SHIP_RADIUS, START_LIVES } from './config.js';

export function createStarfield(count) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random() * VIEW_WIDTH,
      y: Math.random() * VIEW_HEIGHT,
      size: 0.6 + Math.random() * 1.8,
      speed: 12 + Math.random() * 46,
      twinkle: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

function drawStarfield(ctx, stars, dt, elapsed) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, PALETTE.spaceTop);
  gradient.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  for (const star of stars) {
    star.y += star.speed * dt;
    if (star.y > VIEW_HEIGHT) {
      star.y = -2;
      star.x = Math.random() * VIEW_WIDTH;
    }
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 1.5 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#cfe6ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Two soft nebulas, drawn as radial washes, never as image files.
  drawNebula(ctx, 180, 130, 260, 'rgba(255,77,141,0.10)');
  drawNebula(ctx, 780, 420, 300, 'rgba(34,230,200,0.08)');
  drawNebula(ctx, 700, 90, 200, 'rgba(122,92,255,0.10)');
}

function drawNebula(ctx, x, y, radius, colour) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawShip(ctx, ship, state) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle + Math.PI / 2);

  if (state.shieldSeconds > 0) {
    ctx.strokeStyle = 'rgba(77,243,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, SHIP_RADIUS + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  const blink = ship.invulnerableSeconds > 0 && Math.floor(ship.invulnerableSeconds * 12) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;

  // Hull: a swept dart with a glowing cockpit.
  ctx.fillStyle = PALETTE.shipCyan;
  ctx.beginPath();
  ctx.moveTo(0, -SHIP_RADIUS - 4);
  ctx.lineTo(SHIP_RADIUS * 0.8, SHIP_RADIUS * 0.7);
  ctx.lineTo(0, SHIP_RADIUS * 0.35);
  ctx.lineTo(-SHIP_RADIUS * 0.8, SHIP_RADIUS * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipWhite;
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Twin engine flames while thrusting.
  if (ship.thrusting) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-7, SHIP_RADIUS * 0.7);
    ctx.lineTo(-4, SHIP_RADIUS + 10 + Math.random() * 6);
    ctx.lineTo(-1, SHIP_RADIUS * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1, SHIP_RADIUS * 0.7);
    ctx.lineTo(4, SHIP_RADIUS + 10 + Math.random() * 6);
    ctx.lineTo(7, SHIP_RADIUS * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = rock.kind === 'chaser' ? '#b06a8a' : PALETTE.rockGrey;
  ctx.strokeStyle = PALETTE.rockDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  rock.vertices.forEach((point, i) => {
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.3, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  if (rock.kind === 'chaser') {
    ctx.fillStyle = PALETTE.dangerRed;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (rock.kind === 'splitter') {
    ctx.strokeStyle = 'rgba(255,217,77,0.8)';
    ctx.beginPath();
    ctx.moveTo(-rock.radius * 0.5, 0);
    ctx.lineTo(rock.radius * 0.5, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShard(ctx, shard, elapsed) {
  const bob = Math.sin(shard.bobPhase) * 2;
  ctx.save();
  ctx.translate(shard.x, shard.y + bob);
  ctx.rotate(shard.spin);
  ctx.fillStyle = PALETTE.shardGold;
  ctx.shadowColor = PALETTE.shardGold;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(3, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-3, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pickup) {
  const bob = Math.sin(pickup.bobPhase) * 3;
  const colours = { shield: '#4df3ff', magnet: '#ff9df5', overdrive: '#ffd94d' };
  const labels = { shield: 'S', magnet: 'M', overdrive: 'x2' };
  ctx.save();
  ctx.translate(pickup.x, pickup.y + bob);
  ctx.fillStyle = 'rgba(10,14,40,0.85)';
  ctx.strokeStyle = colours[pickup.kind];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, pickup.radius + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = colours[pickup.kind];
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[pickup.kind], 0, 1);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPulses(ctx, pulses) {
  for (const pulse of pulses) {
    ctx.fillStyle = '#aefcff';
    ctx.shadowColor = '#4df3ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawPopups(ctx, popups) {
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  for (const popup of popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

function drawLives(ctx, lives) {
  ctx.save();
  ctx.translate(24, 30);
  for (let i = 0; i < START_LIVES; i += 1) {
    ctx.fillStyle = i < lives ? PALETTE.shipCyan : 'rgba(120,140,180,0.3)';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.translate(22, 0);
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 52);
}

function drawHud(ctx, state) {
  // Score, dead centre at the top — the first thing the eye finds.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText('SCORE', VIEW_WIDTH / 2, 20);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_WIDTH / 2, 48);

  drawLives(ctx, state.lives);

  // Wave number, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText('WAVE', VIEW_WIDTH - 24, 20);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(state.wave), VIEW_WIDTH - 24, 46);

  // Shard progress under the score.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.shardGold;
  ctx.font = '13px monospace';
  ctx.fillText(
    `◆ ${state.shardsCollected}/${state.shardsNeeded} shards to clear the wave`,
    VIEW_WIDTH / 2,
    70,
  );

  // Combo multiplier, only while it is live.
  if (state.multiplier > 1) {
    ctx.fillStyle = state.multiplier >= 5 ? PALETTE.dangerRed : '#ffb347';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`x${state.multiplier} COMBO ${state.combo}`, VIEW_WIDTH / 2, 96);
  }

  // Energy bar, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText('PULSE ENERGY', 24, VIEW_HEIGHT - 36);
  ctx.fillStyle = 'rgba(120,140,180,0.35)';
  ctx.fillRect(24, VIEW_HEIGHT - 28, 140, 10);
  ctx.fillStyle = state.energy > 30 ? PALETTE.shipCyan : PALETTE.dangerRed;
  ctx.fillRect(24, VIEW_HEIGHT - 28, (140 * state.energy) / 100, 10);

  // Active power-up timers, bottom right.
  ctx.textAlign = 'right';
  ctx.font = '12px monospace';
  let line = 0;
  if (state.shieldSeconds > 0) {
    ctx.fillStyle = PALETTE.shipCyan;
    ctx.fillText(`SHIELD ${Math.ceil(state.shieldSeconds)}s`, VIEW_WIDTH - 24, VIEW_HEIGHT - 24 - line * 18);
    line += 1;
  }
  if (state.magnetSeconds > 0) {
    ctx.fillStyle = '#ff9df5';
    ctx.fillText(`MAGNET ${Math.ceil(state.magnetSeconds)}s`, VIEW_WIDTH - 24, VIEW_HEIGHT - 24 - line * 18);
    line += 1;
  }
  if (state.overdriveSeconds > 0) {
    ctx.fillStyle = PALETTE.shardGold;
    ctx.fillText(`OVERDRIVE x2 ${Math.ceil(state.overdriveSeconds)}s`, VIEW_WIDTH - 24, VIEW_HEIGHT - 24 - line * 18);
  }
}

function drawBanner(ctx, state) {
  if (state.bannerSeconds <= 0) return;
  ctx.globalAlpha = Math.min(1, state.bannerSeconds);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 44px monospace';
  ctx.fillText(state.bannerText, VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 60);
  ctx.globalAlpha = 1;
}

function overlayPanel(ctx) {
  ctx.fillStyle = 'rgba(4,6,24,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function drawTitle(ctx, state) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.nebulaPink;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('LUMEN DRIFT', VIEW_WIDTH / 2, 150);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '20px monospace';
  ctx.fillText('Pilot the light-skiff Aurora through the Shatter Belt.', VIEW_WIDTH / 2, 195);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('Collect star-shards. Dodge the rocks. Graze them for combo.', VIEW_WIDTH / 2, 225);
  ctx.fillText('Near misses pay. Shards clear the wave. Three lives. No mercy.', VIEW_WIDTH / 2, 250);
  ctx.fillStyle = PALETTE.shardGold;
  ctx.font = 'bold 17px monospace';
  ctx.fillText('WASD / ARROWS or MOUSE to fly  •  SPACE / CLICK to fire a pulse', VIEW_WIDTH / 2, 305);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '15px monospace';
  ctx.fillText('P pause  •  M mute  •  R restart', VIEW_WIDTH / 2, 335);
  const pulse = 0.6 + 0.4 * Math.sin(state.elapsedSeconds * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.shipCyan;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 400);
  ctx.globalAlpha = 1;
  if (state.bestScore > 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '14px monospace';
    ctx.fillText(`BEST SCORE  ${state.bestScore}`, VIEW_WIDTH / 2, 440);
  }
}

function drawPaused(ctx) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('Press P to keep flying', VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 30);
}

function drawGameOver(ctx, state) {
  overlayPanel(ctx);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dangerRed;
  ctx.font = 'bold 56px monospace';
  ctx.fillText('GAME OVER', VIEW_WIDTH / 2, 150);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '18px monospace';
  ctx.fillText(state.deathReason || 'The belt claims another pilot.', VIEW_WIDTH / 2, 195);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '15px monospace';
  ctx.fillText('FINAL SCORE', VIEW_WIDTH / 2, 260);
  ctx.fillStyle = PALETTE.shardGold;
  ctx.font = 'bold 52px monospace';
  ctx.fillText(String(state.score), VIEW_WIDTH / 2, 320);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '17px monospace';
  ctx.fillText(`Wave reached: ${state.wave}    •    Shards banked: ${state.shardsCollected}`, VIEW_WIDTH / 2, 365);
  if (state.score >= state.bestScore && state.score > 0) {
    ctx.fillStyle = PALETTE.shipCyan;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('NEW BEST SCORE!', VIEW_WIDTH / 2, 400);
  } else {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '15px monospace';
    ctx.fillText(`Best score: ${state.bestScore}`, VIEW_WIDTH / 2, 400);
  }
  const pulse = 0.6 + 0.4 * Math.sin(state.elapsedSeconds * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_WIDTH / 2, 460);
  ctx.globalAlpha = 1;
}

export function renderGame(ctx, state, dt) {
  ctx.save();
  if (state.shakeSeconds > 0) {
    const mag = 6 * (state.shakeSeconds / 0.45);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }
  drawStarfield(ctx, state.stars, dt, state.elapsedSeconds);
  for (const shard of state.shards) drawShard(ctx, shard, state.elapsedSeconds);
  for (const pickup of state.pickups) drawPickup(ctx, pickup);
  for (const rock of state.rocks) drawRock(ctx, rock);
  drawPulses(ctx, state.pulses);
  if (state.phase === 'playing' || state.phase === 'paused') drawShip(ctx, state.ship, state);
  drawParticles(ctx, state.particles);
  drawPopups(ctx, state.popups);
  ctx.restore();

  if (state.flashSeconds > 0) {
    ctx.fillStyle = `rgba(255,84,112,${0.25 * (state.flashSeconds / 0.25)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  if (state.phase === 'playing' || state.phase === 'paused') {
    drawHud(ctx, state);
    drawBanner(ctx, state);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'gameover') {
    drawHud(ctx, state);
    drawGameOver(ctx, state);
  }
}
