// Synthesised Web Audio effects — no asset files, no network.
let ctx = null;
let master = null;
let noiseBuf = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.4;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

function noise(dur, filterFreq, gainVal, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + dur);
}

function tone(freq0, freq1, dur, type, gainVal, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur);
}

export const sfx = {
  // catch blip rises in pitch with the combo multiplier
  catch(mult) {
    const base = 520 + (mult - 1) * 110;
    tone(base, base * 1.5, 0.09, 'sine', 0.32);
    tone(base * 2, base * 2, 0.07, 'triangle', 0.14, 0.04);
  },
  miss() {
    tone(220, 140, 0.18, 'sine', 0.2);
  },
  hit() {
    noise(0.25, 800, 0.5);
    tone(160, 50, 0.3, 'square', 0.3);
  },
  wave() {
    tone(392, 392, 0.12, 'triangle', 0.3);
    tone(523, 523, 0.12, 'triangle', 0.3, 0.11);
    tone(659, 659, 0.2, 'triangle', 0.35, 0.22);
  },
  launch() {
    tone(330, 660, 0.25, 'triangle', 0.3);
    noise(0.3, 2000, 0.12, 0.05);
  },
  over() {
    tone(392, 392, 0.25, 'triangle', 0.3);
    tone(311, 311, 0.25, 'triangle', 0.3, 0.22);
    tone(233, 180, 0.55, 'triangle', 0.3, 0.44);
  },
};
