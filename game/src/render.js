// Comet Courier — canvas rendering. One logical stage, 1280x480, scaled to
// the window. Neon arcade look: dark space, glowing shards, tumbling rocks,
// and a HUD with score on top, lives in a corner and the wave number.
import { COMBO, GROUND_Y, SKIFF, VIEW_H, VIEW_W, WAVE_LEN } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const TITLE_FONT = '"Trebuchet MS", Verdana, sans-serif';
const NUM_FONT = '"Courier New", monospace';

export function createRenderer(canvas) {
  return { canvas, g: canvas.getContext('2d') };
}

/** Small skiff glyph, used for the ship and for the lives icons. */
function drawSkiff(g, x, y, s, tilt, flame, body, glass) {
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(s, s);
  if (flame > 0) {
    g.fillStyle = 'rgba(255, 170, 60, 0.9)';
    g.beginPath();
    g.moveTo(-7, 12);
    g.lineTo(0, 12 + 10 + flame * 8);
    g.lineTo(7, 12);
    g.closePath();
    g.fill();
  }
  // wings
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-30, 10);
  g.lineTo(-8, -6);
  g.lineTo(8, -6);
  g.lineTo(30, 10);
  g.lineTo(14, 12);
  g.lineTo(-14, 12);
  g.closePath();
  g.fill();
  // hull
  g.beginPath();
  g.moveTo(0, -20);
  g.lineTo(10, 6);
  g.lineTo(5, 12);
  g.lineTo(-5, 12);
  g.lineTo(-10, 6);
  g.closePath();
  g.fill();
  // cockpit
  g.fillStyle = glass;
  g.beginPath();
  g.ellipse(0, -6, 4.5, 7, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawShard(g, s, time) {
  g.save();
  g.translate(s.x, s.y);
  g.rotate(s.rot);
  g.shadowColor = s.kind.glow;
  g.shadowBlur = 16;
  g.fillStyle = s.kind.color;
  const r = 11;
  const pulse = 1 + 0.12 * Math.sin(time * 5 + s.phase);
  g.beginPath();
  g.moveTo(0, -r * pulse);
  g.lineTo(r * 0.62 * pulse, 0);
  g.lineTo(0, r * pulse);
  g.lineTo(-r * 0.62 * pulse, 0);
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.moveTo(0, -r * 0.45);
  g.lineTo(r * 0.28, 0);
  g.lineTo(0, r * 0.45);
  g.lineTo(-r * 0.28, 0);
  g.closePath();
  g.fill();
  g.restore();
}

function drawRock(g, r) {
  g.save();
  g.translate(r.x, r.y);
  g.rotate(r.rot);
  const shade = 110 + Math.floor(r.shade * 40);
  g.fillStyle = `rgb(${shade + 30}, ${shade - 10}, ${shade - 30})`;
  g.strokeStyle = 'rgba(20, 12, 18, 0.9)';
  g.lineWidth = 2;
  g.beginPath();
  const n = r.verts.length;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r.r * r.verts[i];
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
  g.fill();
  g.stroke();
  // craters
  g.fillStyle = 'rgba(30, 18, 24, 0.55)';
  g.beginPath();
  g.arc(-r.r * 0.3, -r.r * 0.2, r.r * 0.28, 0, Math.PI * 2);
  g.arc(r.r * 0.35, r.r * 0.3, r.r * 0.2, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

function drawHud(g, world) {
  const pad = 16;
  // --- score, top centre ---
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(180, 220, 255, 0.85)';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('S C O R E', VIEW_W / 2, 26);
  g.shadowColor = '#4db8ff';
  g.shadowBlur = 14;
  g.fillStyle = '#ffffff';
  g.font = `bold 34px ${NUM_FONT}`;
  g.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 60);
  g.shadowBlur = 0;
  // combo meter under the score
  if (world.mult > 1) {
    g.fillStyle = '#ff9d5c';
    g.font = `bold 16px ${NUM_FONT}`;
    g.fillText(`COMBO x${world.mult}`, VIEW_W / 2, 84);
    const frac = (world.streak % COMBO.perStep) / COMBO.perStep;
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(VIEW_W / 2 - 60, 92, 120, 5);
    g.fillStyle = '#ff9d5c';
    g.fillRect(VIEW_W / 2 - 60, 92, 120 * frac, 5);
  }
  // --- lives, top-left corner ---
  g.textAlign = 'left';
  g.fillStyle = 'rgba(180, 220, 255, 0.85)';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('L I V E S', pad, 26);
  for (let i = 0; i < 3; i++) {
    const x = pad + 22 + i * 44;
    const y = 48;
    if (i < world.lives) {
      drawSkiff(g, x, y, 0.55, 0, 0, '#7fd4ff', '#eaf7ff');
    } else {
      g.save();
      g.globalAlpha = 0.25;
      drawSkiff(g, x, y, 0.55, 0, 0, '#7fd4ff', '#eaf7ff');
      g.restore();
    }
  }
  // --- wave, top-right ---
  g.textAlign = 'right';
  g.fillStyle = 'rgba(180, 220, 255, 0.85)';
  g.font = `bold 13px ${NUM_FONT}`;
  g.fillText('W A V E', VIEW_W - pad, 26);
  g.shadowColor = '#ff5c8a';
  g.shadowBlur = 12;
  g.fillStyle = '#ffffff';
  g.font = `bold 34px ${NUM_FONT}`;
  g.fillText(String(world.wave).padStart(2, '0'), VIEW_W - pad, 60);
  g.shadowBlur = 0;
  // wave progress bar, thin, under the wave number
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(VIEW_W - pad - 110, 72, 110, 5);
  g.fillStyle = '#ff5c8a';
  g.fillRect(VIEW_W - pad - 110, 72, 110 * Math.min(1, world.waveT / WAVE_LEN), 5);
  // --- hint, bottom centre ---
  if (world.screen === SCREEN_PLAY) {
    g.textAlign = 'center';
    g.fillStyle = 'rgba(200, 220, 255, 0.55)';
    g.font = `13px ${NUM_FONT}`;
    g.fillText('ARROWS / A D move  ·  mouse steers  ·  P pause', VIEW_W / 2, VIEW_H - 12);
  }
}

function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(8, 10, 34, 0.82)';
  g.strokeStyle = 'rgba(127, 212, 255, 0.8)';
  g.lineWidth = 2;
  g.beginPath();
  g.roundRect(x, y, w, h, 14);
  g.fill();
  g.stroke();
}

function drawTitle(g, world) {
  g.fillStyle = 'rgba(6, 8, 26, 0.55)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(g, VIEW_W / 2 - 360, 74, 720, 300);
  g.textAlign = 'center';
  g.shadowColor = '#4db8ff';
  g.shadowBlur = 22;
  g.fillStyle = '#ffffff';
  g.font = `bold 64px ${TITLE_FONT}`;
  g.fillText('COMET COURIER', VIEW_W / 2, 158);
  g.shadowBlur = 0;
  g.fillStyle = '#ffd75e';
  g.font = `bold 20px ${TITLE_FONT}`;
  g.fillText('Salvage the falling star-shards. Dodge the rocks.', VIEW_W / 2, 196);
  g.fillStyle = '#cfe6ff';
  g.font = `17px ${NUM_FONT}`;
  g.fillText('Gold shards 10 pts  ·  Cyan shards 25 pts', VIEW_W / 2, 238);
  g.fillText('Catch in a row to raise your COMBO — up to x5', VIEW_W / 2, 264);
  g.fillText('A missed shard breaks the combo. A rock costs a life.', VIEW_W / 2, 290);
  g.fillText('3 lives. Waves get faster and rockier.', VIEW_W / 2, 316);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    g.shadowColor = '#ffd75e';
    g.shadowBlur = 16;
    g.fillStyle = '#ffffff';
    g.font = `bold 24px ${TITLE_FONT}`;
    g.fillText('PRESS SPACE TO LAUNCH', VIEW_W / 2, 356);
    g.shadowBlur = 0;
  }
}

function drawOver(g, world) {
  g.fillStyle = 'rgba(10, 4, 12, 0.6)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(g, VIEW_W / 2 - 330, 84, 660, 300);
  g.textAlign = 'center';
  g.shadowColor = '#ff5c5c';
  g.shadowBlur = 22;
  g.fillStyle = '#ff6b6b';
  g.font = `bold 58px ${TITLE_FONT}`;
  g.fillText('GAME OVER', VIEW_W / 2, 158);
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(180, 220, 255, 0.85)';
  g.font = `bold 15px ${NUM_FONT}`;
  g.fillText('F I N A L   S C O R E', VIEW_W / 2, 202);
  g.shadowColor = '#ffd75e';
  g.shadowBlur = 16;
  g.fillStyle = '#ffffff';
  g.font = `bold 52px ${NUM_FONT}`;
  g.fillText(String(world.score), VIEW_W / 2, 258);
  g.shadowBlur = 0;
  g.fillStyle = '#cfe6ff';
  g.font = `19px ${NUM_FONT}`;
  g.fillText(`Best wave reached:  ${world.wave}        Shards caught:  ${world.caught}`, VIEW_W / 2, 298);
  g.fillText(`Best combo:  x${Math.max(1, Math.min(5, 1 + Math.floor(world.bestCombo / COMBO.perStep)))}`, VIEW_W / 2, 324);
  const blink = Math.sin(world.time * 4) > -0.2;
  if (blink) {
    g.fillStyle = '#ffffff';
    g.font = `bold 22px ${TITLE_FONT}`;
    g.fillText('PRESS SPACE TO FLY AGAIN', VIEW_W / 2, 358);
  }
}

export function render(renderer, world, view) {
  const { g } = renderer;
  const scale = Math.min(view.w / VIEW_W, view.h / VIEW_H);
  const ox = (view.w - VIEW_W * scale) / 2;
  const oy = (view.h - VIEW_H * scale) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#05071a';
  g.fillRect(0, 0, view.w, view.h);
  g.setTransform(scale, 0, 0, scale, ox, oy);

  // screen shake while the hull is ringing
  if (world.shake > 0) {
    const s = world.shake;
    g.translate(Math.sin(world.time * 91) * s * 0.5, Math.cos(world.time * 113) * s * 0.5);
  }

  // --- background: gradient, nebulae, stars ---
  const bg = g.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#0a0d2e');
  bg.addColorStop(0.6, '#120a33');
  bg.addColorStop(1, '#1c0b2e');
  g.fillStyle = bg;
  g.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  for (const n of world.nebulae) {
    const rg = g.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const st of world.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.4 + st.tw));
    g.globalAlpha = a;
    g.fillStyle = '#dfe9ff';
    g.beginPath();
    g.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  // ground line: the salvage deck
  g.strokeStyle = 'rgba(127, 212, 255, 0.5)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, GROUND_Y + 14);
  g.lineTo(VIEW_W, GROUND_Y + 14);
  g.stroke();
  g.fillStyle = 'rgba(127, 212, 255, 0.08)';
  g.fillRect(0, GROUND_Y + 14, VIEW_W, VIEW_H - GROUND_Y - 14);

  for (const s of world.shards) drawShard(g, s, world.time);
  for (const r of world.rocks) drawRock(g, r);

  // --- skiff ---
  if (world.screen !== SCREEN_OVER) {
    const skiff = world.skiff;
    const flashing = skiff.invuln > 0 && Math.sin(world.time * 22) > 0;
    g.save();
    if (flashing) g.globalAlpha = 0.35;
    const flame = 0.6 + 0.4 * Math.sin(world.time * 31);
    drawSkiff(g, skiff.x, SKIFF.y, 1, skiff.tilt, flame, '#7fd4ff', '#eaf7ff');
    g.restore();
  }

  for (const p of world.particles) {
    g.globalAlpha = Math.max(0, p.life / p.maxLife);
    g.fillStyle = p.color;
    g.beginPath();
    g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  for (const t of world.texts) {
    g.globalAlpha = Math.max(0, Math.min(1, t.life / 0.5));
    g.fillStyle = t.color;
    g.font = `bold 17px ${NUM_FONT}`;
    g.textAlign = 'center';
    g.fillText(t.text, t.x, t.y);
  }
  g.globalAlpha = 1;

  // wave banner
  if (world.banner) {
    g.globalAlpha = Math.min(1, world.banner.t);
    g.textAlign = 'center';
    g.shadowColor = '#ff5c8a';
    g.shadowBlur = 18;
    g.fillStyle = '#ffffff';
    g.font = `bold 40px ${TITLE_FONT}`;
    g.fillText(world.banner.text, VIEW_W / 2, 190);
    g.shadowBlur = 0;
    g.globalAlpha = 1;
  }

  drawHud(g, world);
  if (world.screen === SCREEN_TITLE) drawTitle(g, world);
  if (world.screen === SCREEN_OVER) drawOver(g, world);
  if (world.paused && world.screen === SCREEN_PLAY) {
    g.fillStyle = 'rgba(6, 8, 26, 0.55)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    g.textAlign = 'center';
    g.fillStyle = '#ffffff';
    g.font = `bold 44px ${TITLE_FONT}`;
    g.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2);
  }
}
