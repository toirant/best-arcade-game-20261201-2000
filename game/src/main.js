// Lumen Drift — the game loop and the rules that bind it all together.
// One job: boot the canvas, step the simulation, resolve every collision
// and drive the title / playing / paused / game-over flow. Drawing lives in
// render.js; spawning lives in waves.js; this file only decides what happens.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  SHIP_RADIUS,
  SHIP_ACCEL,
  SHIP_MAX_SPEED,
  SHIP_DRAG,
  PULSE_COST,
  PULSE_REGEN_PER_SECOND,
  PULSE_MAX_ENERGY,
  SHARD_SCORE,
  NEAR_MISS_SCORE,
  ROCK_SCORE,
  WAVE_CLEAR_BONUS,
  COMBO_WINDOW_SECONDS,
} from './config.js';
import { createRunState, resetRunForNewWave, addScore, bumpCombo, loseLife, isRunOver } from './state.js';
import { createInput, attachInput, movementVector, consumeEdgeTriggers } from './input.js';
import {
  spawnPulse,
  spawnPickup,
  spawnExplosion,
  spawnThrustPuff,
  circlesOverlap,
  distanceBetween,
  updateRocks,
  updateShards,
  updatePulses,
  updatePickups,
  updateParticles,
} from './entities.js';
import { createDirector, updateDirector, seedWaveField } from './waves.js';
import { createStarfield, renderGame } from './render.js';
import { stageScreenshot } from './shots.js';
import {
  unlockAudio,
  toggleMute,
  playShardPickup,
  playNearMiss,
  playPulseFire,
  playRockShatter,
  playShipHit,
  playWaveClear,
  playGameOver,
  playPickupPower,
  startMusicLoop,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = createRunState();
state.stars = createStarfield(130);
const input = createInput();
attachInput(input, canvas);
const director = createDirector();

let lastTimestamp = 0;
let bestScoreStored = 0;
try {
  bestScoreStored = Number(window.localStorage.getItem('lumen-drift-best') || 0) || 0;
} catch (error) {
  bestScoreStored = 0;
}
state.bestScore = bestScoreStored;

function saveBestScore() {
  if (state.score > state.bestScore) state.bestScore = state.score;
  try {
    window.localStorage.setItem('lumen-drift-best', String(state.bestScore));
  } catch (error) {
    // Storage may be unavailable (private mode, hosted sandbox); the
    // in-memory best score still shows on the title screen.
  }
}

function startNewRun() {
  const best = state.bestScore;
  const fresh = createRunState();
  Object.assign(state, fresh);
  state.bestScore = best;
  state.stars = createStarfield(130);
  state.bannerText = 'WAVE 1';
  state.bannerSeconds = 1.8;
  seedWaveField(state, director);
  state.phase = 'playing';
  unlockAudio();
  startMusicLoop();
}

function firePulse() {
  if (state.energy < PULSE_COST) return;
  state.energy -= PULSE_COST;
  state.pulses.push(spawnPulse(state.ship));
  playPulseFire();
}

function steerShip(dt, move) {
  const ship = state.ship;
  // Mouse steering: the skiff chases the cursor when the mouse has moved
  // recently and no arrow key is held — keyboard always wins a tie.
  const usingKeys = move.x !== 0 || move.y !== 0;
  if (usingKeys) {
    ship.vx += move.x * SHIP_ACCEL * dt;
    ship.vy += move.y * SHIP_ACCEL * dt;
    ship.thrusting = true;
  } else if (input.mouseX !== null && input.mouseY !== null) {
    const dx = input.mouseX - ship.x;
    const dy = input.mouseY - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      ship.vx += (dx / dist) * SHIP_ACCEL * 0.8 * dt;
      ship.vy += (dy / dist) * SHIP_ACCEL * 0.8 * dt;
      ship.thrusting = true;
    } else {
      ship.thrusting = false;
    }
  } else {
    ship.thrusting = false;
  }

  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP_RADIUS, Math.min(VIEW_WIDTH - SHIP_RADIUS, ship.x));
  ship.y = Math.max(SHIP_RADIUS, Math.min(VIEW_HEIGHT - SHIP_RADIUS, ship.y));

  // The nose follows the velocity; at rest it points up.
  if (speed > 30) ship.angle = Math.atan2(ship.vy, ship.vx);
  if (ship.thrusting && Math.random() < 0.6) spawnThrustPuff(state.particles, ship);
}

function resolveShardPickups() {
  const ship = state.ship;
  for (const shard of [...state.shards]) {
    if (distanceBetween(shard, ship) < shard.radius + SHIP_RADIUS + 4) {
      state.shards = state.shards.filter((kept) => kept !== shard);
      const overdrive = state.overdriveSeconds > 0 ? 2 : 1;
      addScore(state, SHARD_SCORE * overdrive, 'shard', shard.x, shard.y);
      bumpCombo(state);
      state.shardsCollected += 1;
      playShardPickup(state.combo);
      spawnExplosion(state.particles, shard.x, shard.y, '#ffd94d', 8, 120);
      if (state.shardsCollected >= state.shardsNeeded) clearWave();
    }
  }
}

function clearWave() {
  const bonus = WAVE_CLEAR_BONUS * state.wave;
  state.score += bonus;
  state.popups.push({ x: VIEW_WIDTH / 2, y: VIEW_HEIGHT / 2 - 20, text: `WAVE BONUS +${bonus}`, life: 1.2, maxLife: 1.2 });
  playWaveClear();
  resetRunForNewWave(state);
  seedWaveField(state, director);
}

function resolveRockCollisions() {
  const ship = state.ship;
  for (const rock of [...state.rocks]) {
    const dist = distanceBetween(rock, ship);
    if (dist < rock.radius + SHIP_RADIUS) {
      if (state.shieldSeconds > 0) {
        shatterRock(rock, true);
        continue;
      }
      const died = loseLife(state, rock.kind === 'chaser' ? 'A hunter rock ran you down.' : 'Clipped by a rock at full speed.', ship.x, ship.y);
      spawnExplosion(state.particles, ship.x, ship.y, '#ff5470', 26, 260);
      playShipHit();
      if (died && isRunOver(state)) endRun();
      return;
    }
    // A near miss: a rock that screams past the hull pays for the risk.
    if (!rock.countedNearMiss && dist < rock.radius + SHIP_RADIUS + 26 && rock.y > ship.y - 10) {
      rock.countedNearMiss = true;
      addScore(state, NEAR_MISS_SCORE, 'near miss', ship.x, ship.y - 30);
      bumpCombo(state);
      playNearMiss();
    }
  }
}

function shatterRock(rock, byShield) {
  state.rocks = state.rocks.filter((kept) => kept !== rock);
  addScore(state, ROCK_SCORE, 'rock', rock.x, rock.y);
  spawnExplosion(state.particles, rock.x, rock.y, '#8a93b8', 16, 200);
  playRockShatter();
  if (rock.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      state.rocks.push({
        kind: 'drifter',
        x: rock.x + (i === 0 ? -14 : 14),
        y: rock.y,
        vx: (i === 0 ? -70 : 70),
        vy: 90,
        radius: 12,
        spin: 2,
        angle: 0,
        vertices: [
          { x: -12, y: -6 }, { x: 0, y: -12 }, { x: 12, y: -4 },
          { x: 10, y: 8 }, { x: 0, y: 12 }, { x: -10, y: 6 },
        ],
        hp: 1,
        countedNearMiss: true,
      });
    }
  } else if (Math.random() < 0.12) {
    state.pickups.push(spawnPickup(rock.x, rock.y));
  }
}

function resolvePulseHits() {
  for (const pulse of [...state.pulses]) {
    for (const rock of [...state.rocks]) {
      if (distanceBetween(pulse, rock) < pulse.radius + rock.radius) {
        state.pulses = state.pulses.filter((kept) => kept !== pulse);
        rock.hp -= 1;
        if (rock.hp <= 0) shatterRock(rock, false);
        else spawnExplosion(state.particles, pulse.x, pulse.y, '#aefcff', 6, 120);
        break;
      }
    }
  }
}

function resolvePickupGrabs() {
  const ship = state.ship;
  for (const pickup of [...state.pickups]) {
    if (distanceBetween(pickup, ship) < pickup.radius + SHIP_RADIUS + 4) {
      state.pickups = state.pickups.filter((kept) => kept !== pickup);
      if (pickup.kind === 'shield') state.shieldSeconds = 8;
      if (pickup.kind === 'magnet') state.magnetSeconds = 10;
      if (pickup.kind === 'overdrive') state.overdriveSeconds = 12;
      state.popups.push({ x: pickup.x, y: pickup.y - 20, text: pickup.kind.toUpperCase(), life: 1, maxLife: 1 });
      playPickupPower();
    }
  }
}

function endRun() {
  state.phase = 'gameover';
  saveBestScore();
  playGameOver();
}

function tickTimers(dt) {
  state.elapsedSeconds += dt;
  state.comboTimer -= dt;
  if (state.comboTimer <= 0) {
    state.combo = 0;
    state.multiplier = 1;
  }
  state.shieldSeconds = Math.max(0, state.shieldSeconds - dt);
  state.magnetSeconds = Math.max(0, state.magnetSeconds - dt);
  state.overdriveSeconds = Math.max(0, state.overdriveSeconds - dt);
  state.ship.invulnerableSeconds = Math.max(0, state.ship.invulnerableSeconds - dt);
  state.shakeSeconds = Math.max(0, state.shakeSeconds - dt);
  state.flashSeconds = Math.max(0, state.flashSeconds - dt);
  state.bannerSeconds = Math.max(0, state.bannerSeconds - dt);
  state.energy = Math.min(PULSE_MAX_ENERGY, state.energy + PULSE_REGEN_PER_SECOND * dt);
  for (const popup of state.popups) {
    popup.life -= dt;
    popup.y -= 24 * dt;
  }
  state.popups = state.popups.filter((popup) => popup.life > 0);
}

function step(dt) {
  const edges = consumeEdgeTriggers(input);

  if (edges.mute) toggleMute();
  if (edges.restart && state.phase !== 'title') {
    startNewRun();
    return;
  }

  if (state.phase === 'title') {
    if (edges.start || input.mouseDown) startNewRun();
    return;
  }
  if (state.phase === 'gameover') {
    if (edges.restart || edges.start) startNewRun();
    return;
  }
  if (state.phase === 'paused') {
    if (edges.pause || edges.start) state.phase = 'playing';
    return;
  }

  // Playing.
  if (edges.pause) {
    state.phase = 'paused';
    return;
  }
  if (edges.fire || input.mouseDown) firePulse();

  const move = movementVector(input);
  steerShip(dt, move);
  updateDirector(state, director, dt);
  updateRocks(state, dt);
  updateShards(state, dt);
  updatePulses(state, dt);
  updatePickups(state, dt);
  updateParticles(state, dt);
  resolvePulseHits();
  resolveShardPickups();
  resolvePickupGrabs();
  resolveRockCollisions();
  tickTimers(dt);
}

function frame(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0.016);
  lastTimestamp = timestamp;
  step(dt);
  // Screenshot staging freezes the world: one render, no loop drift.
  renderGame(ctx, state, shotMode ? 0 : dt);
  window.requestAnimationFrame(frame);
}

// ?shot=title|play|wave|gameover stages a frozen scene for screenshots.
const shotParams = new URLSearchParams(window.location.search);
const shotMode = shotParams.get('shot');
if (shotMode) {
  stageScreenshot(state, shotMode);
  // 0.4s puts the pulsing "press to start" text at full brightness.
  state.elapsedSeconds = 0.4;
  renderGame(ctx, state, 0);
} else {
  window.requestAnimationFrame(frame);
}
