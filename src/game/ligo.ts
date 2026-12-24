/** Level 3 simulation: squeeze-jump chasm, mirror tuning, chirp chase. No drawing and no audio. */
import { stepBody, type Controls, type Solid } from '../engine/physics';
import { animate, makeActor, NEWTON_SIZE, NOOR_SIZE } from './buddy';
import type { Event, LigoRoom, Spot } from './events';

export const FLOOR = 590;
export const CHASM = { centre: 630, wide: 360, narrow: 190, goal: 1150 };
export const MIRRORS = { min: 420, max: 560, grip: 125, noor: 930, needed: 1.2, tolerance: 0.4 };
export const CHIRP = {
  latch: 110,
  bell: { x: 1200, y: FLOOR - 345 },
  merge: 15,
  boost: 1.45,
  floors: [[-100, 170], [250, 390], [470, 610], [690, 830], [910, 1040], [1120, 1400]],
};
export const WAVELENGTH = 420;

export function createLigo(room: LigoRoom = 'chasm') {
  return {
    room,
    time: 0,
    phase: 0,          // gravitational wave, in cycles
    period: 4,         // seconds per wave
    newton: makeActor({ chasm: 150, mirrors: 200, chirp: 110 }[room], FLOOR, NEWTON_SIZE),
    noor: makeActor({ chasm: 1010, mirrors: 1000, chirp: 30 }[room], FLOOR, NOOR_SIZE, -1),
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    solved: 0,
    // mirrors
    cart: 440,
    pushing: false,
    notch: 0,          // Noor's mirror, 0..3
    offset: -3.5,      // phase difference between the two beams
    locking: 0,
    tuneIn: 0,
    // chirp
    chirping: 0,       // seconds since the latch was taken
  };
}
export type Ligo = ReturnType<typeof createLigo>;

/** Height of the travelling ripple at x, -1..1. */
export const lift = (l: Ligo, x: number) => Math.sin((x / WAVELENGTH - l.phase) * Math.PI * 2);
export const amplitude = (l: Ligo) => (l.room === 'chirp' ? (l.chirping ? 16 : 8) : 7);
export const onCrest = (l: Ligo, x: number) => lift(l, x) > 0.45;
/** 1 while space is squeezed, 0 while stretched. */
export const squeeze = (l: Ligo) => Math.max(0, Math.min(1, 0.5 + 1.2 * Math.cos(l.phase * Math.PI * 2)));
export const gapWidth = (l: Ligo) => CHASM.wide - (CHASM.wide - CHASM.narrow) * squeeze(l);
/** Underside of the ceiling strut that dips over the chasm while it is stretched. */
export const strutBottom = (l: Ligo) => 170 + (FLOOR - 190 - 170) * (1 - squeeze(l));

export function ligoFloors(l: Ligo): number[][] {
  if (l.room === 'chasm') {
    const half = gapWidth(l) / 2;
    return [[-100, CHASM.centre - half], [CHASM.centre + half, 1400]];
  }
  return l.room === 'chirp' ? CHIRP.floors : [[-100, 1400]];
}

const solids = (l: Ligo): Solid[] => [
  { x: -100, y: -200, w: 100, h: 1400 }, { x: 1280, y: -200, w: 100, h: 1400 },
  ...ligoFloors(l).map(([a, b]) => ({ x: a, y: FLOOR, w: b - a, h: 40 })),
];

const atCart = (l: Ligo) => l.newton.grounded && Math.abs(l.newton.x - (l.cart - MIRRORS.grip)) < 80;

export function ligoSpot(l: Ligo): Spot | null {
  if (l.room === 'mirrors' && !l.solved) {
    if (l.pushing) return { x: l.newton.x, y: FLOOR - 190, label: 'Let go' };
    if (atCart(l)) return { x: l.cart - 60, y: FLOOR - 190, label: 'Grab cart' };
  }
  if (l.room === 'chirp' && !l.chirping && !l.solved && Math.abs(l.newton.x - CHIRP.latch) < 70) {
    return { x: CHIRP.latch, y: FLOOR - 190, label: 'Take latch' };
  }
  return null;
}

const HINTS: Record<LigoRoom, string> = {
  chasm: 'Jump when space squeezes!',
  mirrors: 'Press R to move my mirror, then push yours.',
  chirp: 'Hold jump on a golden crest!',
};
const OPENING: Record<LigoRoom, string[]> = {
  chasm: ['N: The floor is waving!', 'Two black holes. Watch the ripples!'],
  mirrors: ['The vault opens when our beams match.', 'N: I shall push. You tilt!'],
  chirp: ['Take the latch. It will set them off!', 'Then race to the Chirp Bell.'],
};

export function ligoTarget(l: Ligo): { x: number; y: number } {
  if (l.room === 'chasm') return { x: CHASM.centre - gapWidth(l) / 2 - 20, y: FLOOR - 160 };
  if (l.room === 'mirrors') return l.notch === 0 ? { x: MIRRORS.noor, y: FLOOR - 170 } : { x: l.cart - 40, y: FLOOR - 160 };
  return l.chirping ? { x: CHIRP.bell.x, y: CHIRP.bell.y - 40 } : { x: CHIRP.latch, y: FLOOR - 140 };
}

export function askLigo(l: Ligo): Event[] {
  l.hint = 4;
  return [{ type: 'say', lines: [HINTS[l.room]] }, { type: 'sound', name: 'pop' }];
}

/** Start the room again: never a game over. */
function retry(l: Ligo, line: string, out: Event[]): void {
  const fresh = createLigo(l.room);
  Object.assign(l, { newton: fresh.newton, chirping: 0, period: 4, startled: 0.9 });
  out.push({ type: 'sound', name: 'pop' }, { type: 'say', lines: [line] });
}

export interface LigoInput { interact: boolean; turn: boolean }

function updateMirrors(l: Ligo, controls: Controls, input: LigoInput, dt: number, out: Event[]): void {
  if (l.solved) return;
  if (input.turn) {
    l.notch = (l.notch + 1) % 4;
    l.pointing = 0.8;
    out.push({ type: 'sound', name: 'ratchet' });
  }
  const n = l.newton;
  if (l.pushing) {
    const before = l.cart;
    l.cart = Math.max(MIRRORS.min, Math.min(MIRRORS.max, l.cart + controls.direction * 70 * dt));
    Object.assign(n, { x: l.cart - MIRRORS.grip, y: FLOOR, vx: (l.cart - before) / dt, vy: 0, grounded: true, facing: 1, squash: 0 });
    if (before !== l.cart && Math.floor(before / 14) !== Math.floor(l.cart / 14)) out.push({ type: 'sound', name: 'squeak' });
  }
  l.noor.x += (MIRRORS.noor + 70 + l.notch * 24 - l.noor.x) * Math.min(1, dt * 6);
  l.offset = (l.cart - 480) / 45 + (l.notch - 2) * 1.3 + 0.2 * Math.sin(l.phase * Math.PI * 2);
  l.tuneIn -= dt;
  if (l.tuneIn <= 0) { l.tuneIn = 0.8; out.push({ type: 'tune', offset: l.offset }); }
  l.locking = Math.abs(l.offset) < MIRRORS.tolerance ? l.locking + dt : Math.max(0, l.locking - dt * 2);
  if (l.locking >= MIRRORS.needed) {
    l.solved = dt;
    l.pushing = false;
    l.offset = 0;
    l.pointing = 3;
    out.push({ type: 'sound', name: 'lock' }, { type: 'burst', kind: 'confetti', x: 1180, y: 460 }, { type: 'say', lines: ['In phase! The vault is open!'] });
  }
}

function updateChirp(l: Ligo, interact: boolean, dt: number, out: Event[]): void {
  if (l.solved) return;
  const n = l.newton;
  if (interact && !l.chirping && ligoSpot(l)) {
    l.chirping = dt;
    l.startled = 0.8;
    out.push({ type: 'sound', name: 'thud' }, { type: 'say', lines: ['N: Even the sky is in a hurry!'] });
  }
  if (!l.chirping) return;
  l.chirping += dt;
  l.period = l.chirping < 3 ? 4 : l.chirping < 7 ? 2 : 0.9; // the chirp: faster and faster
  if (Math.abs(n.x - CHIRP.bell.x) < 55 && n.y - n.h < CHIRP.bell.y + 15) {
    l.solved = dt;
    out.push(
      { type: 'sound', name: 'chirp' }, { type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: CHIRP.bell.x, y: CHIRP.bell.y },
      { type: 'say', lines: ['N: Even empty space sings!', 'LIGO Anchor Key recovered!'] },
    );
  } else if (l.chirping > CHIRP.merge) {
    out.push({ type: 'sound', name: 'chirp' });
    retry(l, 'They merged! Again, faster.', out);
  }
}

export function updateLigo(l: Ligo, controls: Controls, input: LigoInput, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; out.push({ type: 'say', lines: OPENING[l.room] }); }
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);
  const wave = Math.floor(l.phase);
  l.phase += dt / l.period;
  if (Math.floor(l.phase) > wave) out.push({ type: 'sound', name: 'thump' }); // the beat you see is the beat you hear
  const n = l.newton;

  // let go before grabbing, so one press never does both
  let grabbed = false;
  if (l.room === 'mirrors' && !l.solved && input.interact) {
    if (l.pushing) l.pushing = false;
    else if (atCart(l)) { l.pushing = grabbed = true; out.push({ type: 'sound', name: 'pop' }); }
  }

  if (!l.pushing) {
    const frozen = l.solved > 0;
    const boosted = l.room === 'chirp' && onCrest(l, n.x);
    const move: Controls = frozen ? { direction: 0, jumpPressed: false, jumpHeld: false }
      : { ...controls, jumpScale: boosted ? CHIRP.boost : 1 };
    const { jumped, landedAt } = stepBody(n, move, solids(l), dt);
    animate(n, move.direction, jumped, landedAt, dt);
    if (jumped) out.push({ type: 'sound', name: boosted ? 'boing' : 'jump' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
    if (landedAt > 300) out.push({ type: 'sound', name: 'land' });
  }

  if (l.room === 'chasm') {
    // the dipping strut stops a jump short
    const bottom = strutBottom(l);
    if (Math.abs(n.x - CHASM.centre) < 40 && n.y - n.h < bottom && n.vy < 0) {
      n.y = bottom + n.h;
      n.vy = 0;
      out.push({ type: 'sound', name: 'bonk' });
    }
    if (!l.solved && n.grounded && n.x > CHASM.goal) {
      l.solved = dt;
      l.pointing = 2;
      out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['Across! Now, the mirrors.'] });
    }
  } else if (l.room === 'mirrors') updateMirrors(l, controls, { ...input, interact: input.interact && !grabbed }, dt, out);
  else updateChirp(l, input.interact, dt, out);

  if (n.y > 800) retry(l, l.room === 'chasm' ? 'Time it on the squeeze!' : 'Mind the gaps!', out);

  if (l.solved) {
    l.solved += dt;
    if (l.room === 'chasm' && l.solved > 2) out.push({ type: 'room', next: 'mirrors' });
    if (l.room === 'mirrors' && l.solved > 3) out.push({ type: 'room', next: 'chirp' });
    if (l.room === 'chirp' && l.solved > 5.5) out.push({ type: 'done' });
  }
  return out;
}
