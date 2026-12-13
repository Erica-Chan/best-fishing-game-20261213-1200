// Tiny WebAudio blips — no audio files, everything synthesized.
let ctx = null;
let muted = false;
export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  cast() { tone(520, 0.18, 'sine', 0.08, 380); },
  splash() { tone(220, 0.22, 'triangle', 0.14, -140); },
  bite() { tone(880, 0.1, 'square', 0.07); setTimeout(() => tone(1180, 0.12, 'square', 0.07), 90); },
  hook() { tone(660, 0.14, 'triangle', 0.14, 300); },
  reel() { tone(180 + Math.random() * 60, 0.05, 'square', 0.03); },
  snap() { tone(1400, 0.2, 'sawtooth', 0.1, -1100); },
  catchFish() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.13), i * 95)); },
  coin() { tone(1320, 0.09, 'square', 0.06); setTimeout(() => tone(1760, 0.14, 'square', 0.06), 70); },
  buy() { tone(740, 0.1, 'triangle', 0.12); setTimeout(() => tone(990, 0.16, 'triangle', 0.12), 80); },
  tide() { tone(392, 0.5, 'sine', 0.1); setTimeout(() => tone(587, 0.6, 'sine', 0.1), 180); },
};
