// Sage & Sprout — synthesised WebAudio sounds only.
// No audio files: every effect is a short oscillator envelope, and a
// soft two-note motif plays when a day ends. Audio starts only after
// the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function unlockAudio() {
  ensureCtx();
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.08); },
  till() { tone(180, 0.12, 'sawtooth', 0.06, 0, 90); },
  plant() { tone(520, 0.1, 'sine', 0.12, 0, 760); },
  water() {
    tone(900, 0.16, 'sine', 0.07, 0, 420);
    tone(1100, 0.14, 'sine', 0.05, 0.07, 500);
  },
  harvest() {
    tone(740, 0.09, 'triangle', 0.12);
    tone(988, 0.12, 'triangle', 0.12, 0.08);
  },
  coin() {
    tone(1320, 0.07, 'square', 0.05);
    tone(1760, 0.14, 'square', 0.05, 0.06);
  },
  error() { tone(160, 0.16, 'sawtooth', 0.07, 0, 110); },
  weed() { tone(300, 0.08, 'square', 0.05, 0, 180); },
  rain() {
    tone(500, 0.3, 'sine', 0.04, 0, 240);
    tone(420, 0.3, 'sine', 0.04, 0.12, 200);
  },
  newDay() {
    tone(523, 0.14, 'triangle', 0.1);
    tone(659, 0.14, 'triangle', 0.1, 0.12);
    tone(784, 0.22, 'triangle', 0.1, 0.24);
  },
  seasonEnd() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, i * 0.13));
  },
};
