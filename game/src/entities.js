// Lumen Drift — the things that fly around: rocks, shards, pulses,
// pickups and particles. One job: spawn each kind, move it, and answer
// "did it hit the ship". Collision and scoring live in main.js.

import { VIEW_WIDTH, VIEW_HEIGHT, SHIP_RADIUS } from './config.js';

export function randomRock(x, y, speed, wave) {
  const kind = Math.random();
  const radius = 16 + Math.random() * 22;
  return {
    kind: kind < 0.12 && wave >= 3 ? 'chaser' : kind < 0.3 && wave >= 2 ? 'splitter' : 'drifter',
    x,
    y,
    vx: (Math.random() - 0.5) * speed * 0.6,
    vy: speed * (0.6 + Math.random() * 0.7),
    radius,
    spin: (Math.random() - 0.5) * 2.4,
    angle: Math.random() * Math.PI * 2,
    vertices: rockOutline(radius),
    hp: radius > 30 ? 2 : 1,
    countedNearMiss: false,
  };
}

function rockOutline(radius) {
  const points = [];
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2;
    const wobble = 0.75 + Math.random() * 0.5;
    points.push({ x: Math.cos(angle) * radius * wobble, y: Math.sin(angle) * radius * wobble });
  }
  return points;
}

export function spawnShard(x, y) {
  return {
    x,
    y,
    vx: (Math.random() - 0.5) * 30,
    vy: 24 + Math.random() * 30,
    radius: 9,
    spin: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() - 0.5) * 4,
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function spawnPulse(ship) {
  return {
    x: ship.x + Math.cos(ship.angle) * (SHIP_RADIUS + 8),
    y: ship.y + Math.sin(ship.angle) * (SHIP_RADIUS + 8),
    vx: Math.cos(ship.angle) * 620 + ship.vx * 0.4,
    vy: Math.sin(ship.angle) * 620 + ship.vy * 0.4,
    radius: 5,
    life: 0.9,
  };
}

const PICKUP_KINDS = ['shield', 'magnet', 'overdrive'];

export function spawnPickup(x, y) {
  return {
    kind: PICKUP_KINDS[Math.floor(Math.random() * PICKUP_KINDS.length)],
    x,
    y,
    vy: 46,
    radius: 13,
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function spawnExplosion(particles, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const magnitude = speed * (0.3 + Math.random() * 0.7);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * magnitude,
      vy: Math.sin(angle) * magnitude,
      life: 0.5 + Math.random() * 0.5,
      maxLife: 1.0,
      size: 2 + Math.random() * 3,
      colour,
    });
  }
}

export function spawnThrustPuff(particles, ship) {
  const backX = ship.x - Math.cos(ship.angle) * (SHIP_RADIUS + 4);
  const backY = ship.y - Math.sin(ship.angle) * (SHIP_RADIUS + 4);
  particles.push({
    x: backX,
    y: backY,
    vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 40,
    life: 0.3,
    maxLife: 0.3,
    size: 3,
    colour: '#4df3ff',
  });
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function circlesOverlap(a, b) {
  return distanceBetween(a, b) < a.radius + b.radius;
}

export function shipHitRadius(state) {
  return SHIP_RADIUS;
}

export function updateRocks(state, dt) {
  const ship = state.ship;
  for (const rock of state.rocks) {
    if (rock.kind === 'chaser') {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const dist = Math.hypot(dx, dy) || 1;
      rock.vx += (dx / dist) * 60 * dt;
      rock.vy += (dy / dist) * 60 * dt;
      const speed = Math.hypot(rock.vx, rock.vy);
      const cap = 190;
      if (speed > cap) {
        rock.vx = (rock.vx / speed) * cap;
        rock.vy = (rock.vy / speed) * cap;
      }
    }
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    if (rock.x < -60) rock.x = VIEW_WIDTH + 50;
    if (rock.x > VIEW_WIDTH + 60) rock.x = -50;
  }
  state.rocks = state.rocks.filter((rock) => rock.y < VIEW_HEIGHT + 70);
}

export function updateShards(state, dt) {
  const ship = state.ship;
  for (const shard of state.shards) {
    if (state.magnetSeconds > 0) {
      const dx = ship.x - shard.x;
      const dy = ship.y - shard.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 220) {
        shard.vx += (dx / dist) * 900 * dt;
        shard.vy += (dy / dist) * 900 * dt;
      }
    }
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.spin += shard.spinSpeed * dt;
    shard.bobPhase += dt * 3;
  }
  state.shards = state.shards.filter((shard) => shard.y < VIEW_HEIGHT + 30);
}

export function updatePulses(state, dt) {
  for (const pulse of state.pulses) {
    pulse.x += pulse.vx * dt;
    pulse.y += pulse.vy * dt;
    pulse.life -= dt;
  }
  state.pulses = state.pulses.filter(
    (pulse) => pulse.life > 0 && pulse.x > -20 && pulse.x < VIEW_WIDTH + 20 && pulse.y > -20 && pulse.y < VIEW_HEIGHT + 20,
  );
}

export function updatePickups(state, dt) {
  for (const pickup of state.pickups) {
    pickup.y += pickup.vy * dt;
    pickup.bobPhase += dt * 3;
  }
  state.pickups = state.pickups.filter((pickup) => pickup.y < VIEW_HEIGHT + 30);
}

export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - 2.2 * dt;
    particle.vy *= 1 - 2.2 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}
