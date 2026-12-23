/** One C-major loop with two voices; the lens crossfades between plucked (classical) and synth (modern). */
import { onAudioReady, tone } from './soundEngine';

const BEAT = 60 / 100 / 2; // eighth notes at 100 BPM
const MELODY = [60, 64, 67, 72, 67, 64, 57, 60, 64, 69, 64, 60, 53, 57, 60, 65, 55, 59, 62, 67];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

let mix: ((modern: boolean) => void) | null = null;
let modern = false;

export function setMusicLens(isModern: boolean): void {
  modern = isModern;
  mix?.(modern);
}

onAudioReady((ac, out) => {
  const classical = ac.createGain();
  const synth = ac.createGain();
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1800;
  classical.connect(out);
  synth.connect(filter).connect(out);
  classical.gain.value = modern ? 0 : 1;
  synth.gain.value = modern ? 1 : 0;
  mix = (isModern) => {
    classical.gain.setTargetAtTime(isModern ? 0 : 1, ac.currentTime, 0.2);
    synth.gain.setTargetAtTime(isModern ? 1 : 0, ac.currentTime, 0.2);
  };

  let step = 0;
  let next = ac.currentTime + 0.1;
  setInterval(() => {
    // after a background tab stalls the timer, skip ahead instead of playing a pile-up
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.3) {
      const f = hz(MELODY[step % MELODY.length]);
      tone(ac, classical, next, f, f, 0.22, 'triangle', 0.09);
      tone(ac, synth, next, f * 2, f * 2, 0.3, 'square', 0.022);
      if (step % 4 === 0) tone(ac, synth, next, f / 2, f / 2, BEAT * 4, 'sawtooth', 0.04);
      step++;
      next += BEAT;
    }
  }, 80);
});
