/** One C-major loop with two voices; the lens crossfades between plucked (classical) and synth (modern). */
import { onAudioReady, tone } from './soundEngine';

const BEAT = 60 / 100 / 2; // eighth notes at 100 BPM
const MELODY = [60, 64, 67, 72, 67, 64, 57, 60, 64, 69, 64, 60, 53, 57, 60, 65, 55, 59, 62, 67];
// Fermilab: brighter, in D major, and it hurries as Newton does
const FERMI = [62, 66, 69, 74, 69, 66, 67, 71, 74, 79, 74, 71, 69, 73, 76, 81, 76, 73, 74, 69];
// LIGO: slow and hypnotic, A minor at 96 BPM
const LIGO = [57, 64, 69, 72, 69, 64, 53, 60, 65, 69, 65, 60, 55, 62, 67, 71, 67, 62, 64, 60];
// Atacama: airy G lydian at 108 BPM
const ATACAMA = [67, 71, 74, 78, 74, 73, 69, 73, 76, 81, 76, 73, 66, 71, 74, 78, 74, 71, 73, 69];
// CERN: sneaky E minor at 116 BPM
const CERN = [52, 64, 55, 67, 59, 71, 55, 64, 52, 62, 55, 64, 50, 62, 54, 66, 57, 69, 59, 71];
// Orbit: a phrase from each country in turn, at 112 BPM
const ORBIT = [60, 64, 67, 72, 62, 66, 69, 74, 57, 64, 69, 72, 67, 71, 74, 78, 60, 67, 72, 76];
let orbit = false;
let fermi = false;
let cern = false;
let atacama = false;
let ligo = false;
let pace = 1;

export function setMusicTheme(level: 'london' | 'fermilab' | 'ligo' | 'atacama' | 'cern' | 'orbit', speed = 1): void {
  fermi = level === 'fermilab';
  ligo = level === 'ligo';
  atacama = level === 'atacama';
  cern = level === 'cern';
  orbit = level === 'orbit';
  pace = speed;
}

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
      const f = hz((orbit ? ORBIT : fermi ? FERMI : ligo ? LIGO : atacama ? ATACAMA : cern ? CERN : MELODY)[step % MELODY.length]);
      tone(ac, classical, next, f, f, 0.22, 'triangle', 0.09);
      tone(ac, synth, next, f * 2, f * 2, 0.3, 'square', 0.022);
      if (step % 4 === 0) tone(ac, synth, next, f / 2, f / 2, BEAT * 4, 'sawtooth', 0.04);
      step++;
      next += orbit ? BEAT * 0.893 : fermi ? (BEAT * 0.82) / pace : ligo ? BEAT * 1.04 : atacama ? BEAT * 0.926 : cern ? BEAT * 0.862 : BEAT;
    }
  }, 80);
});
