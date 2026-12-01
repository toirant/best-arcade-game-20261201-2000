// Lumen Drift — deterministic frames for the entry's screenshots.
// One job: when the page is opened with ?shot=<name>, stage one exact
// scene so the screenshots are real renders of the game's own code, not
// hand-drawn mockups. Normal play never passes ?shot, so it never fires.

// A tiny deterministic random source so a staged frame is identical every
// time it is rendered.
function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function stageRocks(state, rand, count, spreadY) {
  state.rocks = [];
  for (let i = 0; i < count; i += 1) {
    const radius = 18 + rand() * 20;
    const points = [];
    for (let k = 0; k < 9; k += 1) {
      const angle = (k / 9) * Math.PI * 2;
      const wobble = 0.75 + rand() * 0.5;
      points.push({ x: Math.cos(angle) * radius * wobble, y: Math.sin(angle) * radius * wobble });
    }
    state.rocks.push({
      kind: i === 2 ? 'chaser' : i === 5 ? 'splitter' : 'drifter',
      x: 90 + rand() * 780,
      y: 110 + rand() * spreadY,
      vx: 0,
      vy: 0,
      radius,
      spin: 0,
      angle: rand() * Math.PI * 2,
      vertices: points,
      hp: 1,
      countedNearMiss: false,
    });
  }
}

function stageShards(state, rand, count) {
  state.shards = [];
  for (let i = 0; i < count; i += 1) {
    state.shards.push({
      x: 130 + rand() * 700,
      y: 130 + rand() * 300,
      vx: 0,
      vy: 0,
      radius: 9,
      spin: rand() * Math.PI * 2,
      spinSpeed: 0,
      bobPhase: rand() * Math.PI * 2,
    });
  }
}

export function stageScreenshot(state, shotName) {
  const rand = seededRandom(20261201);
  state.stars = [];
  for (let i = 0; i < 110; i += 1) {
    state.stars.push({
      x: rand() * 960,
      y: rand() * 600,
      size: 0.6 + rand() * 1.8,
      speed: 0,
      twinkle: rand() * Math.PI * 2,
    });
  }

  if (shotName === 'title') {
    state.phase = 'title';
    state.bestScore = 12450;
    stageRocks(state, rand, 5, 200);
    stageShards(state, rand, 5);
    return;
  }

  if (shotName === 'play') {
    state.phase = 'playing';
    state.score = 2840;
    state.wave = 3;
    state.lives = 3;
    state.shardsCollected = 5;
    state.shardsNeeded = 8;
    state.combo = 6;
    state.multiplier = 2;
    state.energy = 72;
    state.ship.x = 480;
    state.ship.y = 430;
    state.ship.angle = -Math.PI / 2;
    state.ship.thrusting = true;
    stageRocks(state, rand, 8, 260);
    stageShards(state, rand, 7);
    state.pulses = [{ x: 480, y: 380, vx: 0, vy: -620, radius: 5, life: 0.9 }];
    state.pickups = [{ kind: 'shield', x: 720, y: 300, vy: 0, radius: 13, bobPhase: 1 }];
    state.particles = [];
    for (let i = 0; i < 14; i += 1) {
      state.particles.push({
        x: 480 + (rand() - 0.5) * 90,
        y: 460 + (rand() - 0.5) * 40,
        vx: 0,
        vy: 0,
        life: 0.6,
        maxLife: 1,
        size: 3,
        colour: '#4df3ff',
      });
    }
    state.popups = [{ x: 620, y: 210, text: '+100', life: 0.7, maxLife: 0.9 }];
    state.bannerText = '';
    return;
  }

  if (shotName === 'wave') {
    state.phase = 'playing';
    state.score = 7310;
    state.wave = 5;
    state.lives = 2;
    state.shardsCollected = 2;
    state.shardsNeeded = 10;
    state.combo = 12;
    state.multiplier = 4;
    state.energy = 45;
    state.shieldSeconds = 6;
    state.ship.x = 300;
    state.ship.y = 400;
    state.ship.angle = -Math.PI / 2;
    state.ship.thrusting = false;
    stageRocks(state, rand, 10, 300);
    stageShards(state, rand, 6);
    state.pulses = [
      { x: 300, y: 340, vx: 0, vy: -620, radius: 5, life: 0.9 },
      { x: 330, y: 350, vx: 120, vy: -600, radius: 5, life: 0.9 },
    ];
    state.pickups = [{ kind: 'magnet', x: 640, y: 220, vy: 0, radius: 13, bobPhase: 2 }];
    state.bannerText = 'WAVE 5';
    state.bannerSeconds = 1.8;
    return;
  }

  if (shotName === 'gameover') {
    state.phase = 'gameover';
    state.score = 12450;
    state.bestScore = 12450;
    state.wave = 6;
    state.lives = 0;
    state.shardsCollected = 4;
    state.shardsNeeded = 11;
    state.deathReason = 'Clipped by a rock at full speed — the belt shows no mercy.';
    stageRocks(state, rand, 6, 220);
    stageShards(state, rand, 4);
    state.particles = [];
    for (let i = 0; i < 26; i += 1) {
      state.particles.push({
        x: 480 + (rand() - 0.5) * 160,
        y: 300 + (rand() - 0.5) * 120,
        vx: 0,
        vy: 0,
        life: 0.8,
        maxLife: 1,
        size: 2 + rand() * 3,
        colour: i % 2 ? '#ff5470' : '#ffd94d',
      });
    }
  }
}
