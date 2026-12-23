/** Web Audio only, no asset files. The context is created on the first click or key press. */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let level = 0.7;
const waiting: ((ctx: AudioContext, out: AudioNode) => void)[] = [];

export function setVolume(volume: number): void {
  level = volume;
  if (ctx && master) master.gain.setTargetAtTime(level, ctx.currentTime, 0.02);
}

export function onAudioReady(start: (ctx: AudioContext, out: AudioNode) => void): void {
  waiting.push(start);
}

function unlock(): void {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = level;
    master.connect(ctx.destination);
    for (const start of waiting) start(ctx, master);
  }
  void ctx.resume();
}
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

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

export type Sfx = 'jump' | 'land' | 'pop' | 'bell';

export function play(name: Sfx): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  if (name === 'jump') tone(ctx, master, t, 260, 620, 0.14, 'triangle', 0.18);
  if (name === 'land') tone(ctx, master, t, 150, 60, 0.12, 'sine', 0.3);
  if (name === 'pop') tone(ctx, master, t, 500, 900, 0.08, 'sine', 0.15);
  if (name === 'bell') [784, 988, 1175, 1568].forEach((f, i) => tone(ctx!, master!, t + i * 0.07, f, f, 0.6, 'sine', 0.14));
}
