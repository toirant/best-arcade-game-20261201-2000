// Lumen Drift — the wave director.
// One job: decide what spawns and when, so each wave reads differently and
// escalates in a way the player can see coming. Waves clear when the player
// banks enough star-shards; the director never spawns on top of the ship.

import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  waveSpawnInterval,
  waveRockSpeed,
  waveRockCount,
} from './config.js';
import { randomRock, spawnShard } from './entities.js';

export function createDirector() {
  return {
    rockTimer: 1.2,
    shardTimer: 0.8,
    patternTimer: 6,
    pattern: 'rain',
  };
}

function clearOfShip(state, x, y, margin) {
  const dx = x - state.ship.x;
  const dy = y - state.ship.y;
  return Math.hypot(dx, dy) > margin;
}

function pickSpawnX(state) {
  for (let tries = 0; tries < 8; tries += 1) {
    const x = 40 + Math.random() * (VIEW_WIDTH - 80);
    if (clearOfShip(state, x, -30, 170)) return x;
  }
  return 40 + Math.random() * (VIEW_WIDTH - 80);
}

export function updateDirector(state, director, dt) {
  director.rockTimer -= dt;
  director.shardTimer -= dt;
  director.patternTimer -= dt;

  if (director.patternTimer <= 0) {
    director.patternTimer = 7 + Math.random() * 4;
    director.pattern = Math.random() < 0.5 ? 'rain' : 'curtain';
  }

  const maxRocks = waveRockCount(state.wave);
  if (director.rockTimer <= 0 && state.rocks.length < maxRocks) {
    director.rockTimer = waveSpawnInterval(state.wave);
    if (director.pattern === 'curtain') {
      const baseX = 60 + Math.random() * (VIEW_WIDTH - 220);
      for (let i = 0; i < 3; i += 1) {
        const x = baseX + i * 80;
        if (clearOfShip(state, x, -30, 150)) {
          state.rocks.push(randomRock(x, -30 - i * 26, waveRockSpeed(state.wave), state.wave));
        }
      }
    } else {
      state.rocks.push(randomRock(pickSpawnX(state), -30, waveRockSpeed(state.wave), state.wave));
    }
  }

  if (director.shardTimer <= 0) {
    director.shardTimer = 1.1 + Math.random() * 0.9;
    const x = pickSpawnX(state);
    state.shards.push(spawnShard(x, -20));
    if (Math.random() < 0.25) {
      state.shards.push(spawnShard(Math.min(VIEW_WIDTH - 40, x + 60), -20));
    }
  }
}

export function seedWaveField(state, director) {
  state.rocks = [];
  state.shards = [];
  director.rockTimer = 1.0;
  director.shardTimer = 0.5;
  director.patternTimer = 6;
  for (let i = 0; i < 3; i += 1) {
    state.rocks.push(randomRock(pickSpawnX(state), -40 - i * 70, waveRockSpeed(state.wave), state.wave));
  }
  for (let i = 0; i < 3; i += 1) {
    state.shards.push(spawnShard(120 + i * 240, 120 + i * 60));
  }
}
