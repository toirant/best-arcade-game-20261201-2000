// Lumen Drift — tuning constants and palette.
// One job: every number the rest of the game balances on lives here, so a
// difficulty tweak never means hunting through the update loop.

export const VIEW_WIDTH = 960;
export const VIEW_HEIGHT = 600;

export const SHIP_RADIUS = 14;
export const SHIP_ACCEL = 2400;
export const SHIP_MAX_SPEED = 380;
export const SHIP_DRAG = 3.2;

export const START_LIVES = 3;
export const PULSE_COST = 18;
export const PULSE_MAX_ENERGY = 100;
export const PULSE_REGEN_PER_SECOND = 14;

export const SHARD_SCORE = 50;
export const NEAR_MISS_SCORE = 25;
export const ROCK_SCORE = 120;
export const COMBO_WINDOW_SECONDS = 3.0;
export const COMBO_MAX_MULTIPLIER = 8;

export const WAVE_SHARD_TARGET = 8;
export const WAVE_CLEAR_BONUS = 250;

// How fast each wave gets: rocks spawn sooner and drift faster.
export function waveSpawnInterval(wave) {
  return Math.max(0.55, 1.5 - wave * 0.11);
}

export function waveRockSpeed(wave) {
  return 70 + wave * 16;
}

export function waveRockCount(wave) {
  return Math.min(4 + wave, 14);
}

export const PALETTE = {
  spaceTop: '#070a1e',
  spaceBottom: '#12082e',
  nebulaPink: '#ff4d8d',
  nebulaTeal: '#22e6c8',
  nebulaViolet: '#7a5cff',
  shardGold: '#ffd94d',
  shipCyan: '#4df3ff',
  shipWhite: '#eafcff',
  rockGrey: '#8a93b8',
  rockDark: '#4a5170',
  dangerRed: '#ff5470',
  hudText: '#eafcff',
  hudDim: '#9fb4d8',
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  fire: ['Space'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
};
