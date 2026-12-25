/** Web Audio only, no asset files. The context is created on the first click or key press. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let level = 0.7;
const waiting: ((ctx: AudioContext, out: AudioNode) => void)[] = [];

export function setVolume(volume: number): void {
  level = volume;
  if (ctx && master) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(level, ctx.currentTime);
  }
  wake();
}

/** The audio engine only runs when there is something to hear: sound on, and this tab in view. */
function wake(): void {
  if (!ctx) return;
  void (level > 0 && !document.hidden ? ctx.resume() : ctx.suspend());
}

export function onAudioReady(start: (ctx: AudioContext, out: AudioNode) => void): void {
  waiting.push(start);
}

function unlock(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = level;
    // keeps a smash, a bell and the music from clipping when they land together
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    master.connect(limiter).connect(ctx.destination);
    for (const start of waiting) start(ctx, master);
  }
  wake();
}
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);
document.addEventListener('visibilitychange', wake);

export function tone(
  ac: AudioContext, out: AudioNode, at: number, from: number, to: number,
  length: number, type: OscillatorType, gain: number,
): void {
  const osc = ac.createOscillator();
  const env = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

import type { Sound } from '../game/events';

export function play(name: Sound): void {
  if (!ctx || !master || !level) return;
  const t = ctx.currentTime;
  if (name === 'jump') tone(ctx, master, t, 260, 620, 0.14, 'triangle', 0.18);
  if (name === 'land') tone(ctx, master, t, 150, 60, 0.12, 'sine', 0.3);
  if (name === 'pop') tone(ctx, master, t, 500, 900, 0.08, 'sine', 0.15);
  if (name === 'thud') tone(ctx, master, t, 110, 45, 0.25, 'triangle', 0.35);
  if (name === 'ratchet') tone(ctx, master, t, 900, 300, 0.05, 'square', 0.08);
  if (name === 'boing') tone(ctx, master, t, 180, 720, 0.25, 'sine', 0.3);
  if (name === 'whoosh') tone(ctx, master, t, 200, 1400, 0.8, 'sawtooth', 0.09);
  if (name === 'boost') { tone(ctx, master, t, 300, 1300, 0.3, 'sawtooth', 0.1); tone(ctx, master, t, 600, 1900, 0.25, 'sine', 0.12); }
  if (name === 'squelch') tone(ctx, master, t, 320, 55, 0.28, 'sawtooth', 0.14);
  if (name === 'bonk') tone(ctx, master, t, 240, 190, 0.18, 'square', 0.14);
  if (name === 'phase') [660, 990, 1320].forEach((f, i) => tone(ctx!, master!, t + i * 0.09, f, f * 1.5, 0.7, 'sine', 0.09));
  if (name === 'tick') tone(ctx, master, t, 1600, 1200, 0.04, 'square', 0.05);
  if (name === 'thump') tone(ctx, master, t, 90, 38, 0.35, 'sine', 0.28);
  if (name === 'plink') tone(ctx, master, t, 900 + Math.random() * 700, 1900, 0.07, 'triangle', 0.09);
  if (name === 'crystal') [1319, 1760, 2637].forEach((f, i) => tone(ctx!, master!, t + i * 0.04, f, f, 0.45, 'sine', 0.07));
  if (name === 'mist') tone(ctx, master, t, 420, 160, 0.5, 'sine', 0.14);
  if (name === 'clunk') { tone(ctx, master, t, 140, 70, 0.1, 'square', 0.14); tone(ctx, master, t + 0.05, 220, 260, 0.25, 'sine', 0.08); }
  if (name === 'shimmer') [440, 554, 659, 880].forEach((f, i) => tone(ctx!, master!, t + i * 0.06, f, f * 1.02, 0.9, 'sine', 0.06));
  if (name === 'shutter') { tone(ctx, master, t, 2400, 200, 0.05, 'square', 0.18); tone(ctx, master, t + 0.07, 1800, 150, 0.05, 'square', 0.14); }
  if (name === 'zap') tone(ctx, master, t, 1400, 90, 0.3, 'sawtooth', 0.14);
  if (name === 'beat') tone(ctx, master, t, 660, 660, 0.14, 'triangle', 0.2);
  if (name === 'smash') { tone(ctx, master, t, 200, 30, 0.9, 'sawtooth', 0.28); [392, 494, 587, 784, 988].forEach((f) => tone(ctx!, master!, t + 0.1, f, f, 1.8, 'triangle', 0.09)); }
  if (name === 'squeak') tone(ctx, master, t, 1100, 1500, 0.07, 'sine', 0.05);
  if (name === 'lock') [523, 659, 784, 1047].forEach((f) => tone(ctx!, master!, t, f, f, 1.4, 'sine', 0.13));
  if (name === 'chirp') { tone(ctx, master, t, 70, 900, 1.3, 'sine', 0.3); tone(ctx, master, t, 140, 1800, 1.3, 'triangle', 0.1); }
  if (name === 'bell') [784, 988, 1175, 1568].forEach((f, i) => tone(ctx!, master!, t + i * 0.07, f, f, 0.6, 'sine', 0.14));
}

/** Two beam tones: they beat and buzz when out of step, and agree when aligned. */
export function playTune(offset: number): void {
  if (!ctx || !master || !level) return;
  const off = Math.min(4, Math.abs(offset)), t = ctx.currentTime;
  const wave: OscillatorType = off > 1 ? 'sawtooth' : 'sine';
  tone(ctx, master, t, 330, 330, 0.35, wave, 0.045);
  tone(ctx, master, t, 330 * (1 + off * 0.045), 330 * (1 + off * 0.045), 0.35, wave, 0.045);
}
