// Screenshot scenes behind ?shot=start|play|wave|end. Each plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot: chase the nearest falling shard, sidestep rocks that are
// about to land on the skiff. The same seed always gives the same frame.
import { SKIFF, STEP, VIEW_W } from './config.js';
import { EVENT_OVER, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, reset, step } from './world.js';

const WAVE_SECONDS = 16;
const END_LIMIT_SECONDS = 150;

export function autopilot(world, kamikaze) {
  const skiff = world.skiff;
  const ctl = { x: 0, startPressed: false, mouseActive: false, mouseX: skiff.x };
  if (kamikaze) {
    // steer straight into the lowest rock
    let best = null;
    let bestY = -Infinity;
    for (const r of world.rocks) {
      if (r.y > bestY) { bestY = r.y; best = r; }
    }
    if (best) {
      const dx = best.x - skiff.x;
      ctl.x = dx > 6 ? 1 : dx < -6 ? -1 : 0;
    }
    return ctl;
  }
  // dodge: any rock headed for the skiff's column. Steer away from where
  // the rock will be when it reaches the skiff's height, and keep clear
  // until it has passed — a hard zone edge makes the skiff ping-pong back
  // under a drifting rock while it chases a shard.
  let threat = null;
  let threatD = Infinity;
  for (const r of world.rocks) {
    const dy = SKIFF.y - r.y;
    // a rock counts as a threat until its whole body has cleared the
    // skiff's band, not just until its centre passes the skiff's line:
    // otherwise the skiff chases a shard straight into the rock's tail
    if (dy <= -70 || dy > 260) continue;
    const predX = r.x + r.vx * (dy / r.vy);
    const d = Math.abs(predX - skiff.x);
    if (d < r.r + 140 && d < threatD) { threatD = d; threat = { predX, r }; }
  }
  if (threat) {
    ctl.x = threat.predX >= skiff.x ? -1 : 1;
    // if the dodge would run off the edge, go the other way
    if (ctl.x < 0 && skiff.x < 90) ctl.x = 1;
    if (ctl.x > 0 && skiff.x > VIEW_W - 90) ctl.x = -1;
    return ctl;
  }
  // chase the shard that reaches the skiff soonest *and can be reached*:
  // a shard the skiff cannot get under before it lands is a lost cause,
  // and chasing it just strands the skiff far from the next one
  const SKIFF_SPEED = 560;
  let best = null;
  let bestT = Infinity;
  for (const s of world.shards) {
    const t = (SKIFF.y - s.y) / s.vy;
    if (t <= 0) continue;
    const reach = Math.max(0, Math.abs(s.x - skiff.x) - (34 + 11));
    if (reach / SKIFF_SPEED > t) continue; // cannot get there in time
    if (t < bestT) { bestT = t; best = s; }
  }
  if (!best) {
    // nothing reachable: drift toward the middle to meet the next spawn
    const dx = VIEW_W / 2 - skiff.x;
    ctl.x = dx > 20 ? 1 : dx < -20 ? -1 : 0;
    return ctl;
  }
  const dx = best.x - skiff.x;
  ctl.x = dx > 8 ? 1 : dx < -8 ? -1 : 0;
  return ctl;
}

function runFor(world, seconds, kamikaze = false) {
  for (let i = 0; i < seconds / STEP; i++) {
    const ev = step(world, autopilot(world, kamikaze));
    if (ev & EVENT_OVER) return ev;
  }
  return 0;
}

/** Step in small chunks until `done(world)` holds, or the cap runs out. */
function runUntil(world, done, capSeconds, kamikaze = false, chunk = 0.5) {
  for (let t = 0; t < capSeconds; t += chunk) {
    const ev = runFor(world, chunk, kamikaze);
    if (ev & EVENT_OVER) return ev;
    if (done(world)) return 0;
  }
  return 0;
}

function launch(world) {
  // start through the real rules: title -> play, field pre-seeded
  step(world, { x: 0, startPressed: true, mouseActive: false, mouseX: VIEW_W / 2 });
}

export function stageShot(name, world) {
  reset(world);
  if (name === 'start') {
    // title over a busy field: shards and rocks already falling
    world.screen = SCREEN_TITLE;
    world.skiff.x = VIEW_W / 2;
    const spots = [
      { x: 180, y: 120 }, { x: 420, y: 70 }, { x: 700, y: 150 },
      { x: 940, y: 90 }, { x: 1120, y: 180 }, { x: 560, y: 230 },
    ];
    for (const p of spots) {
      world.shards.push({
        x: p.x, y: p.y, vy: 130, sway: 14, phase: p.x * 0.01,
        kind: p.x % 3 === 0 ? { key: 'cyan', value: 25, color: '#6ef3ff', glow: '#00a8ff' } : { key: 'gold', value: 10, color: '#ffd75e', glow: '#ff9d00' },
        rot: 0.4, rotV: 0.5,
      });
    }
    for (const [x, y, r] of [[300, 90, 18], [820, 140, 24], [1080, 60, 15]]) {
      world.rocks.push({
        x, y, vy: 100, vx: 0, rot: 0.7, rotV: 0.4, r,
        verts: [1, 0.85, 1.1, 0.9, 1.05, 0.8, 1.12, 0.95], shade: 0.5,
      });
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'wave') {
    // wave 4, hectic: faster falls, more rocks, combo already running
    launch(world);
    world.wave = 4;
    world.waveT = 6;
    // check every tenth of a second: the combo comes and goes with each
    // caught or missed shard, so a coarse check can walk straight past it
    runUntil(world, (w) => w.streak >= 4 && w.score >= 150, 45, false, 0.1);
    return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen };
  }
  if (name === 'end') {
    // build a real score first, then fly into the rocks until the hull gives out
    launch(world);
    runUntil(world, (w) => w.score >= 150, 25);
    if (world.screen === SCREEN_PLAY) runFor(world, END_LIMIT_SECONDS, true);
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : world.screen };
  }
  // 'play': wave 1 in full flight, shards being caught, hull intact
  launch(world);
  runUntil(world, (w) => w.score >= 60 && w.streak >= 2, 20);
  return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen };
}
