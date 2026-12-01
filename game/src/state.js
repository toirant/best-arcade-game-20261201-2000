// Lumen Drift — the whole game state in one plain object.
// One job: create a fresh run, hold the score / lives / wave / combo, and
// nothing else. The update loop mutates this; the renderer only reads it.

import {
  START_LIVES,
  PULSE_MAX_ENERGY,
  VIEW_WIDTH,
  VIEW_HEIGHT,
  WAVE_SHARD_TARGET,
} from './config.js';

export function createRunState() {
  return {
    phase: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
    score: 0,
    bestScore: 0,
    lives: START_LIVES,
    wave: 1,
    shardsCollected: 0,
    shardsNeeded: WAVE_SHARD_TARGET,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    energy: PULSE_MAX_ENERGY,
    shieldSeconds: 0,
    magnetSeconds: 0,
    overdriveSeconds: 0,
    elapsedSeconds: 0,
    shakeSeconds: 0,
    flashSeconds: 0,
    bannerText: '',
    bannerSeconds: 0,
    ship: {
      x: VIEW_WIDTH / 2,
      y: VIEW_HEIGHT * 0.72,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invulnerableSeconds: 0,
      thrusting: false,
    },
    rocks: [],
    shards: [],
    pulses: [],
    pickups: [],
    particles: [],
    popups: [],
    stars: [],
    deathReason: '',
    deathX: 0,
    deathY: 0,
  };
}

export function resetRunForNewWave(state) {
  state.wave += 1;
  state.shardsCollected = 0;
  state.shardsNeeded = WAVE_SHARD_TARGET + Math.min(state.wave - 1, 6);
  state.bannerText = `WAVE ${state.wave}`;
  state.bannerSeconds = 1.8;
}

export function addScore(state, basePoints, label, x, y) {
  const points = basePoints * state.multiplier;
  state.score += points;
  state.popups.push({ x, y, text: `+${points}`, life: 0.9, maxLife: 0.9 });
  return points;
}

export function bumpCombo(state) {
  state.combo += 1;
  state.comboTimer = 3.0;
  state.multiplier = Math.min(1 + Math.floor(state.combo / 4), 8);
}

export function loseLife(state, reason, x, y) {
  if (state.ship.invulnerableSeconds > 0 || state.shieldSeconds > 0) return false;
  state.lives -= 1;
  state.deathReason = reason;
  state.deathX = x;
  state.deathY = y;
  state.combo = 0;
  state.multiplier = 1;
  state.shakeSeconds = 0.45;
  state.flashSeconds = 0.25;
  state.ship.invulnerableSeconds = 2.5;
  state.ship.x = VIEW_WIDTH / 2;
  state.ship.y = VIEW_HEIGHT * 0.72;
  state.ship.vx = 0;
  state.ship.vy = 0;
  return true;
}

export function isRunOver(state) {
  return state.lives <= 0;
}
