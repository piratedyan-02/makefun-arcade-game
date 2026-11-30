// Comet Courier — entry point. One rAF loop: read input, fixed-step update,
// render. DPR-scaled canvas, deterministic ?shot= scenes.
import { STEP, VIEW_H, VIEW_W } from './config.js';
import { createInput } from './input.js';
import { createWorld, step, EVENT_CATCH, EVENT_HIT, EVENT_MISS, EVENT_OVER, EVENT_START, EVENT_WAVE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { createRenderer, render } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx } from './audio.js';
import { clamp } from './random.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const world = createWorld(seed);

let view = { w: VIEW_W, h: VIEW_H };
let lastMouseSeen = 0;
let acc = 0;
let lastNow = 0;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  renderer.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  view = { w, h };
}
window.addEventListener('resize', resize);
resize();

function syncStatus() {
  statusEl.textContent = `Score ${world.score}, lives ${world.lives}, wave ${world.wave}, ` +
    `combo x${world.mult}, ${world.screen}.`;
}

function readControl() {
  const ctl = {
    x: 0, startPressed: false, mouseActive: false, mouseX: world.skiff.x,
  };
  if (input.left) ctl.x -= 1;
  if (input.right) ctl.x += 1;
  if (input.mouseSeen) {
    // mouse position is in CSS pixels; map it onto the logical stage
    const scale = Math.min(view.w / VIEW_W, view.h / VIEW_H);
    const ox = (view.w - VIEW_W * scale) / 2;
    ctl.mouseX = clamp((input.mouseX - ox) / scale, 44, VIEW_W - 44);
    ctl.mouseActive = true;
    lastMouseSeen = performance.now();
  }
  if (performance.now() - lastMouseSeen > 3000) ctl.mouseActive = false;
  if (input.startPressed) {
    ctl.startPressed = true;
    input.startPressed = false;
    ensureAudio();
  }
  return ctl;
}

function playEvents(ev) {
  if (ev & EVENT_CATCH) sfx.catch(world.mult);
  if (ev & EVENT_MISS) sfx.miss();
  if (ev & EVENT_HIT) sfx.hit();
  if (ev & EVENT_WAVE) sfx.wave();
  if (ev & EVENT_OVER) sfx.over();
  if (ev & EVENT_START) sfx.launch();
}

function frame(now) {
  if (input.pausePressed) {
    input.pausePressed = false;
    if (world.screen === SCREEN_PLAY) world.paused = !world.paused;
  }
  const ctl = readControl();
  if (lastNow === 0) lastNow = now;
  let dt = (now - lastNow) / 1000;
  lastNow = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  let guard = 0;
  while (acc >= STEP && guard < 8) {
    const ev = step(world, ctl);
    ctl.startPressed = false; // consume the press on the first step
    playEvents(ev);
    acc -= STEP;
    guard++;
  }
  render(renderer, world, view);
  syncStatus();
  requestAnimationFrame(frame);
}

if (shotName) {
  // Stage the scene synchronously, then paint the frozen frame every frame.
  const staged = stageShot(shotName, world);
  if (staged.screen === SCREEN_TITLE) world.screen = SCREEN_TITLE;
  else if (staged.screen === SCREEN_OVER) world.screen = SCREEN_OVER;
  else world.screen = SCREEN_PLAY;
  syncStatus();
  render(renderer, world, view);
  // keep repainting the same frame (headless screenshot waits on virtual time)
  const repaint = () => {
    render(renderer, world, view);
    requestAnimationFrame(repaint);
  };
  requestAnimationFrame(repaint);
} else {
  syncStatus();
  requestAnimationFrame(frame);
}
