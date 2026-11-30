// Comet Courier — game state and rules. Fixed 1/60 s step, seeded RNG,
// no network, no assets. The skiff slides along the bottom of a neon
// asteroid field, catching falling star-shards and dodging tumbling rocks.
import { COMBO, GROUND_Y, INVULN, LIVES_START, ROCK, SHARD, SKIFF, SPAWN, STEP, VIEW_H, VIEW_W, WAVE_LEN } from './config.js';
import { clamp, mulberry32, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_CATCH = 1;
export const EVENT_MISS = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_START = 32;

const SHARD_KINDS = [
  { key: 'gold', value: 10, color: '#ffd75e', glow: '#ff9d00', weight: 0.75 },
  { key: 'cyan', value: 25, color: '#6ef3ff', glow: '#00a8ff', weight: 0.25 },
];

export function multFor(streak) {
  return Math.min(1 + Math.floor(streak / COMBO.perStep), COMBO.maxMult);
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 110; i++) {
    stars.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, r: 0.6 + rng() * 1.7, tw: rng() * Math.PI * 2 });
  }
  const nebulae = [
    { x: 220, y: 110, r: 260, color: 'rgba(88, 40, 160, 0.20)' },
    { x: 1020, y: 300, r: 300, color: 'rgba(16, 90, 120, 0.18)' },
    { x: 640, y: 60, r: 200, color: 'rgba(160, 40, 90, 0.14)' },
  ];
  const world = {
    seed, rng, stars, nebulae,
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    score: 0,
    lives: LIVES_START,
    wave: 1,
    waveT: 0,
    streak: 0,
    mult: 1,
    bestCombo: 0,
    caught: 0,
    missed: 0,
    skiff: { x: VIEW_W / 2, vx: 0, invuln: 0, tilt: 0 },
    shards: [],
    rocks: [],
    particles: [],
    texts: [],
    banner: null,
    shake: 0,
    shardTimer: 0.4,
    rockTimer: 1.6,
  };
  return world;
}

export function reset(world) {
  const fresh = createWorld(world.seed);
  // keep the same starfield object references by copying fields over
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.rng = mulberry32(world.seed);
}

function spawnShard(world) {
  const kind = world.rng() < SHARD_KINDS[0].weight ? SHARD_KINDS[0] : SHARD_KINDS[1];
  const fall = SHARD.baseFall + SHARD.fallPerWave * (world.wave - 1);
  world.shards.push({
    x: 30 + world.rng() * (VIEW_W - 60),
    y: -20,
    vy: fall * range(world.rng, 0.85, 1.25),
    sway: range(world.rng, 8, SHARD.drift),
    phase: world.rng() * Math.PI * 2,
    kind,
    rot: world.rng() * Math.PI * 2,
    rotV: range(world.rng, -1.2, 1.2),
  });
}

function spawnRock(world) {
  const fall = ROCK.baseFall + ROCK.fallPerWave * (world.wave - 1);
  const r = range(world.rng, ROCK.radiusMin, ROCK.radiusMax);
  const verts = [];
  const n = 8 + Math.floor(world.rng() * 3);
  for (let i = 0; i < n; i++) {
    verts.push(range(world.rng, 0.75, 1.15));
  }
  world.rocks.push({
    x: 30 + world.rng() * (VIEW_W - 60),
    y: -30,
    vy: fall * range(world.rng, 0.85, 1.3),
    vx: range(world.rng, -28, 28),
    rot: world.rng() * Math.PI * 2,
    rotV: range(world.rng, -1.6, 1.6),
    r,
    verts,
    shade: range(world.rng, 0, 1),
  });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const v = speed * range(world.rng, 0.3, 1);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      color,
      size: range(world.rng, 1.5, 3.5),
    });
  }
}

function addText(world, x, y, text, color) {
  world.texts.push({ x, y, text, color, life: 0.9 });
}

function startWave(world, n) {
  world.wave = n;
  world.waveT = 0;
  world.banner = { text: `WAVE ${n}`, t: 1.6 };
}

function startGame(world) {
  reset(world);
  world.screen = SCREEN_PLAY;
  world.banner = { text: 'CATCH THE SHARDS — DODGE THE ROCKS', t: 2.0 };
  // pre-seed the field so the first seconds are already busy
  for (let i = 0; i < 4; i++) spawnShard(world);
  const seedHeights = [90, 160, 40, 220];
  world.shards.forEach((s, i) => { s.y = seedHeights[i % seedHeights.length]; });
  spawnRock(world);
  world.rocks[0].y = 60;
}

export function step(world, ctl) {
  let ev = 0;
  if (world.screen === SCREEN_TITLE) {
    world.time += STEP;
    if (ctl.startPressed) {
      startGame(world);
      return EVENT_START;
    }
    return 0;
  }
  if (world.screen === SCREEN_OVER) {
    world.time += STEP;
    for (const p of world.particles) {
      p.x += p.vx * STEP;
      p.y += p.vy * STEP;
      p.life -= STEP;
    }
    world.particles = world.particles.filter((p) => p.life > 0);
    if (ctl.startPressed) {
      startGame(world);
      return EVENT_START;
    }
    return 0;
  }
  if (world.paused) return 0;

  world.time += STEP;
  world.waveT += STEP;
  if (world.waveT >= WAVE_LEN) {
    startWave(world, world.wave + 1);
    ev |= EVENT_WAVE;
  }
  if (world.banner) {
    world.banner.t -= STEP;
    if (world.banner.t <= 0) world.banner = null;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - STEP * 30);

  // --- skiff movement: keys, or mouse position ---
  const skiff = world.skiff;
  let targetVx = 0;
  if (ctl.x !== 0) targetVx = ctl.x * SKIFF.speed;
  if (ctl.mouseActive) {
    const dx = ctl.mouseX - skiff.x;
    if (Math.abs(dx) > 4) targetVx = clamp(dx * 10, -SKIFF.speed, SKIFF.speed);
  }
  skiff.vx = targetVx;
  skiff.x = clamp(skiff.x + skiff.vx * STEP, 44, VIEW_W - 44);
  skiff.tilt = clamp(skiff.vx / SKIFF.speed, -1, 1) * 0.28;
  if (skiff.invuln > 0) skiff.invuln -= STEP;

  // --- spawning, faster and rockier each wave ---
  const waveF = Math.pow(SPAWN.perWaveFaster, world.wave - 1);
  world.shardTimer -= STEP;
  if (world.shardTimer <= 0) {
    // cap the falling shards: beyond four the field is unreadable and no
    // combo can survive, whatever the wave
    if (world.shards.length < 4) spawnShard(world);
    world.shardTimer = SPAWN.shardEvery * waveF * range(world.rng, 0.75, 1.25);
  }
  world.rockTimer -= STEP;
  if (world.rockTimer <= 0) {
    spawnRock(world);
    const rockShare = Math.min(0.45, 0.1 + SPAWN.rockSharePerWave * (world.wave - 1));
    world.rockTimer = (SPAWN.rockEvery * waveF * range(world.rng, 0.7, 1.3)) / (0.5 + rockShare);
  }

  // --- shards: fall, sway, catch or miss ---
  for (const s of world.shards) {
    s.y += s.vy * STEP;
    s.x += Math.cos(world.time * 1.8 + s.phase) * s.sway * STEP;
    s.rot += s.rotV * STEP;
    if (Math.abs(s.y - SKIFF.y) < 26 && Math.abs(s.x - skiff.x) < SKIFF.halfW + SHARD.radius) {
      s.caught = true;
      world.streak += 1;
      world.mult = multFor(world.streak);
      if (world.streak > world.bestCombo) world.bestCombo = world.streak;
      const pts = s.kind.value * world.mult;
      world.score += pts;
      world.caught += 1;
      burst(world, s.x, s.y, s.kind.color, 12, 160);
      addText(world, s.x, s.y - 14, `+${pts}`, s.kind.color);
      if (world.mult > 1) addText(world, s.x, s.y - 34, `COMBO x${world.mult}`, '#ff9d5c');
      ev |= EVENT_CATCH;
    } else if (s.y > GROUND_Y) {
      s.missed = true;
      world.missed += 1;
      if (world.streak >= COMBO.perStep) addText(world, s.x, GROUND_Y - 20, 'COMBO LOST', '#ff6b6b');
      world.streak = 0;
      world.mult = 1;
      ev |= EVENT_MISS;
    }
  }
  world.shards = world.shards.filter((s) => !s.caught && !s.missed);

  // --- rocks: tumble down, cost a life on impact ---
  for (const r of world.rocks) {
    r.y += r.vy * STEP;
    r.x += r.vx * STEP;
    r.rot += r.rotV * STEP;
    if (r.x < r.r) { r.x = r.r; r.vx = Math.abs(r.vx); }
    if (r.x > VIEW_W - r.r) { r.x = VIEW_W - r.r; r.vx = -Math.abs(r.vx); }
    const dx = r.x - skiff.x;
    const dy = r.y - SKIFF.y;
    if (skiff.invuln <= 0 && dx * dx + dy * dy < (r.r + SKIFF.radius) * (r.r + SKIFF.radius)) {
      r.gone = true;
      world.lives -= 1;
      world.streak = 0;
      world.mult = 1;
      skiff.invuln = INVULN;
      world.shake = 14;
      burst(world, skiff.x, SKIFF.y, '#ff8a5c', 26, 260);
      burst(world, skiff.x, SKIFF.y, '#ffd75e', 14, 200);
      addText(world, skiff.x, SKIFF.y - 40, 'HULL HIT!', '#ff6b6b');
      ev |= EVENT_HIT;
      if (world.lives <= 0) {
        world.screen = SCREEN_OVER;
        burst(world, skiff.x, SKIFF.y, '#ffffff', 40, 320);
        ev |= EVENT_OVER;
      }
    } else if (r.y > VIEW_H + 50) {
      r.gone = true;
    }
  }
  world.rocks = world.rocks.filter((r) => !r.gone);

  // --- particles and floating texts ---
  for (const p of world.particles) {
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 60 * STEP;
    p.life -= STEP;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.texts) {
    t.y -= 34 * STEP;
    t.life -= STEP;
  }
  world.texts = world.texts.filter((t) => t.life > 0);

  return ev;
}
