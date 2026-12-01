// TETHERSTORM sound: every effect is synthesized with WebAudio, so the game
// ships no audio files and makes no network request. The context is created
// lazily on the first user gesture (browsers forbid audio before one).
let ctx = null;
let master = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  return ctx;
}

/** Call from any user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') void c.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 1, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c || !master) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 1, lowpass = 1200, delay = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c || !master) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(t0);
}

export const sfx = {
  // Pitch climbs with the combo chain, so a hot streak sounds hot.
  pickup(chain) {
    const base = 520 + Math.min(chain, 24) * 22;
    tone(base, 0.09, 'sine', 0.9);
    tone(base * 1.5, 0.12, 'sine', 0.5, null, 0.05);
  },
  graze() {
    tone(1400, 0.05, 'triangle', 0.35);
  },
  pulse() {
    tone(320, 0.28, 'sawtooth', 0.7, 60);
    noise(0.2, 0.5, 900);
  },
  rockPop() {
    noise(0.18, 0.6, 1600);
    tone(180, 0.15, 'square', 0.4, 70);
  },
  death() {
    noise(0.5, 1, 900);
    tone(220, 0.5, 'sawtooth', 0.8, 40);
  },
  waveClear(wave) {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => tone(f, 0.16, 'triangle', 0.7, null, i * 0.07));
    void wave;
  },
  coreSpawn() {
    [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'sine', 0.6, null, i * 0.09));
  },
  win() {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.8, null, i * 0.11));
  },
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'sawtooth', 0.6, null, i * 0.16));
  },
  click() {
    tone(880, 0.06, 'square', 0.4);
  },
};
