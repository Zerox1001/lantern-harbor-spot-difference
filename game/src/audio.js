// Tiny Web-Audio sounds, all synthesised: no audio files, nothing loads over the network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playFind() {
  tone(880, 0, 0.16, 'sine', 0.18);
  tone(1318, 0.07, 0.22, 'sine', 0.16);
  tone(1760, 0.13, 0.18, 'triangle', 0.08);
}
export function playWrong() {
  tone(160, 0, 0.18, 'square', 0.07);
  tone(120, 0.06, 0.2, 'square', 0.06);
}
export function playHint() {
  tone(660, 0, 0.3, 'sine', 0.1);
  tone(660, 0.18, 0.3, 'sine', 0.07);
}
export function playWin() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.15));
}
export function playClick() {
  tone(520, 0, 0.08, 'triangle', 0.08);
}
