/** Level 5 simulation: the magnet-flip sled, the double-slit vault, the Higgs smash. No drawing and no audio. */
import { stepBody, type Controls, type Solid } from '../engine/physics';
import { animate, makeActor, NEWTON_SIZE, NOOR_SIZE } from './buddy';
import type { CernRoom, Event, Spot } from './events';

export const FLOOR = 616;

export type Pole = 'N' | 'S';
export const TRACK = {
  y: 560,            // height of the sled on the rail
  ride: 360,         // height under a ceiling magnet
  speed: 260,
  gravity: 1500,
  launch: 660,
  end: 4700,
  vents: [[750, 870], [1260, 1450], [2410, 2530], [3040, 3300], [3750, 3870], [4200, 4420]],
  pads: [{ x: 700, pole: 'N' }, { x: 2360, pole: 'S' }, { x: 3700, pole: 'N' }],
  magnets: [{ from: 1190, to: 1490, pole: 'S' }, { from: 2970, to: 3340, pole: 'N' }, { from: 4130, to: 4460, pole: 'S' }],
  // a pad that would throw the sled into a low pipe: be the other colour as you cross it
  decoy: { x: 1800, pole: 'N', pipe: { x: 1868, y: 372, w: 40, h: 70 } },
} as const;
export const PAD_REACH = 40;

export const VAULT = {
  wall: 640,         // the slits
  from: 560, to: 740, // drifting across this span writes the stripes
  hide: 250,         // left of this is behind the pillar
  cameras: [
    { x: 221, y: 194, centre: 390, swing: 150, period: 6, offset: 0 },
    { x: 1086, y: 194, centre: 900, swing: 170, period: 7, offset: 2 },
  ],
  spread: 72,
  trap: [870, 970],
  switch: 815,
  door: 1085,
};

export const SMASH = { beat: 0.8, window: 0.18, at: 2.4 };

export function createCern(room: CernRoom = 'coaster') {
  return {
    room,
    time: 0,
    newton: makeActor({ coaster: 420, slit: 200, smash: 330 }[room], room === 'coaster' ? TRACK.y : FLOOR, NEWTON_SIZE),
    noor: makeActor({ coaster: 0, slit: 105, smash: 950 }[room], FLOOR, NOOR_SIZE, room === 'smash' ? -1 : 1),
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    solved: 0,
    // sled
    distance: 0,
    pole: 'S' as Pole,
    sledY: TRACK.y as number,
    sledV: 0,
    pause: 1.6,        // a breath before the sled moves off
    // vault
    wave: false,
    flash: 0,          // seconds left of MEASURED!
    drift: -1,         // where the wave began crossing, -1 if it has not
    stripes: 0,        // 0..1 written on the lock
    calm: false,       // the floor trap is cancelled
    squeezed: false,
    // smash
    count: 0,          // seconds into the countdown
    pressed: -1,       // when the button went down, -1 if not yet
    missed: 0,
  };
}
export type Cern = ReturnType<typeof createCern>;

/** Where a camera's light falls at height y: centre and half width. */
export function coneAt(l: Cern, i: number, y: number): { x: number; half: number } {
  const c = VAULT.cameras[i];
  const floor = c.centre + c.swing * Math.sin((l.time / c.period) * Math.PI * 2 + c.offset);
  const f = Math.max(0, (y - c.y) / (FLOOR - c.y));
  return { x: c.x + (floor - c.x) * f, half: 6 + VAULT.spread * f };
}

export const seen = (l: Cern) => l.newton.x > VAULT.hide
  && VAULT.cameras.some((_, i) => { const c = coneAt(l, i, l.newton.y - 70); return Math.abs(l.newton.x - c.x) < c.half; });

export function cernSpot(l: Cern): Spot | null {
  if (l.room !== 'slit' || l.solved) return null;
  const n = l.newton;
  if (!l.calm && n.grounded && Math.abs(n.x - VAULT.switch) < 45) return { x: VAULT.switch, y: FLOOR - 190, label: 'Anti-wave' };
  if (!l.stripes && !l.wave && n.x < VAULT.hide) return { x: n.x, y: FLOOR - 190, label: 'Be a wave' };
  return null;
}

const HINTS: Record<CernRoom, string> = {
  coaster: 'Match the magnet’s colour. Press Space!',
  slit: 'Walk close, then press E between sweeps.',
  smash: 'Press right on SMASH!',
};
const OPENING: Record<CernRoom, string[]> = {
  coaster: ['Space flips your sled’s magnet.', 'Red pulls red, blue pulls blue!'],
  slit: ['Don’t let it see you!', 'One Newton fits one slit. A wave fits both.'],
  smash: ['Two protons, one ring.', 'Press on SMASH!'],
};

export function cernTarget(l: Cern): { x: number; y: number } {
  if (l.room === 'coaster') return { x: 420, y: l.sledY - 130 };
  if (l.room === 'smash') return { x: 639, y: 300 };
  if (l.stripes < 1) return { x: l.newton.x < VAULT.hide ? VAULT.wall : 150, y: FLOOR - 210 };
  return l.calm ? { x: VAULT.door + 40, y: FLOOR - 150 } : { x: VAULT.switch, y: FLOOR - 120 };
}

export function askCern(l: Cern): Event[] {
  l.hint = 4;
  return [{ type: 'say', lines: [HINTS[l.room]] }, { type: 'sound', name: 'pop' }];
}

export interface CernInput { interact: boolean; flip: boolean }

function updateCoaster(l: Cern, input: CernInput, dt: number, out: Event[]): void {
  if (input.flip) {
    l.pole = l.pole === 'N' ? 'S' : 'N';
    out.push({ type: 'sound', name: 'clunk' });
  }
  if (l.solved) return;
  if (l.pause > 0) { l.pause -= dt; return; }
  const before = l.distance;
  l.distance += TRACK.speed * dt;
  const d = l.distance;
  const onRail = l.sledY >= TRACK.y - 1;

  const pad = [...TRACK.pads, TRACK.decoy].find((p) => d >= p.x - PAD_REACH && before <= p.x + PAD_REACH);
  if (pad && onRail && l.sledV >= 0 && pad.pole === l.pole) {
    l.sledV = -TRACK.launch;
    out.push({ type: 'sound', name: 'boing' }, { type: 'burst', kind: 'dust', x: 420, y: TRACK.y + 20 });
  }
  const magnet = TRACK.magnets.find((m) => d > m.from && d < m.to);
  if (magnet && magnet.pole === l.pole) l.sledV = Math.max(-620, Math.min(620, (TRACK.ride - l.sledY) * 9));
  else l.sledV += TRACK.gravity * dt;
  l.sledY += l.sledV * dt;

  const open = TRACK.vents.some(([a, b]) => d > a && d < b);
  if (!open && l.sledY > TRACK.y) { l.sledY = TRACK.y; l.sledV = 0; }

  const { pipe } = TRACK.decoy;
  const clipped = Math.abs(d - (pipe.x + pipe.w / 2)) < pipe.w / 2 + 38 && l.sledY > pipe.y - 10 && l.sledY - 90 < pipe.y + pipe.h;
  if (clipped || l.sledY > TRACK.y + 46) {
    Object.assign(l, { distance: 0, pole: 'S', sledY: TRACK.y, sledV: 0, pause: 1.2, startled: 1.5 });
    out.push({ type: 'sound', name: clipped ? 'bonk' : 'squelch' }, { type: 'say', lines: [clipped ? 'Mind the pipe!' : 'Hot vent! From the top.'] });
  } else if (d >= TRACK.end) {
    l.solved = dt;
    out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['We are in the detector cavern!'] });
  }
}

function updateSlit(l: Cern, controls: Controls, input: CernInput, dt: number, out: Event[]): void {
  const n = l.newton;
  l.flash = Math.max(0, l.flash - dt);
  const spot = cernSpot(l);
  if (input.interact && !l.solved) {
    if (spot?.label === 'Anti-wave') {
      l.calm = true;
      l.pointing = 1.5;
      out.push({ type: 'sound', name: 'shimmer' }, { type: 'say', lines: ['Crest meets trough: silence!'] });
    } else {
      l.wave = !l.wave;
      l.drift = -1;
      out.push({ type: 'sound', name: l.wave ? 'shimmer' : 'pop' });
      if (l.wave && !l.stripes && !l.squeezed) out.push({ type: 'say', lines: ['N: I am… EVERYWHERE at once?!'] });
    }
  }

  const floor: Solid[] = [{ x: -100, y: FLOOR, w: 1500, h: 60 }, { x: -100, y: -300, w: 130, h: 1500 }, { x: 1180, y: -300, w: 100, h: 1500 }];
  if (l.stripes < 1 || !l.calm) floor.push({ x: VAULT.door + 45, y: -300, w: 60, h: 1500 });
  const move: Controls = l.solved ? { direction: 0, jumpPressed: false, jumpHeld: false }
    : l.wave ? { direction: controls.direction, jumpPressed: false, jumpHeld: false, maxSpeed: 170 } : controls;
  const beforeX = n.x;
  const { jumped, landedAt } = stepBody(n, move, floor, dt);
  animate(n, move.direction, jumped, landedAt, dt);
  if (jumped) out.push({ type: 'sound', name: 'jump' });
  if (l.solved) return;

  if (l.wave && seen(l)) {
    // measured: back to one solid Newton, on the side he came from
    l.wave = false;
    l.flash = 1.2;
    l.startled = 1.2;
    if (n.x > VAULT.from && n.x < VAULT.to) { n.x = VAULT.from - 20; n.vx = 0; }
    l.drift = -1;
    if (l.stripes < 1) l.stripes = 0;
    out.push({ type: 'sound', name: 'shutter' }, { type: 'say', lines: ['MEASURED! One Newton again.'] });
  }
  if (l.stripes < 1) {
    if (l.wave) {
      // the stripes grow as the wave flows through, left to right
      if (beforeX <= VAULT.from && n.x > VAULT.from) l.drift = 0;
      if (l.drift >= 0) l.stripes = Math.max(0, Math.min(1, (n.x - VAULT.from) / (VAULT.to - VAULT.from)));
      if (l.stripes >= 1) {
        l.pointing = 2;
        out.push({ type: 'sound', name: 'lock' }, { type: 'burst', kind: 'confetti', x: 1150, y: 500 }, { type: 'say', lines: ['Stripes on both strips! The lock is open.'] });
      }
    } else if (!l.squeezed && beforeX < VAULT.wall && n.x >= VAULT.wall) {
      l.squeezed = true;
      out.push({ type: 'say', lines: ['One slit, one dot. Not enough!'] });
    }
  }

  const [a, b] = VAULT.trap;
  if (!l.calm && n.x + n.w / 2 > a && n.x - n.w / 2 < b) {
    n.x = VAULT.switch - 30;
    n.y = FLOOR;
    n.vx = n.vy = 0;
    l.startled = 1;
    out.push({ type: 'sound', name: 'zap' }, { type: 'say', lines: ['Zzzap! Quiet that trap first.'] });
  }
  if (l.stripes >= 1 && l.calm && n.x > VAULT.door) {
    l.solved = dt;
    l.wave = false;
    out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['Into the heart of the detector!'] });
  }
}

/** How far through its run each spark is at count t. */
export const sparkAt = (t: number) => Math.max(0, Math.min(1, t / SMASH.at));

function updateSmash(l: Cern, input: CernInput, dt: number, out: Event[]): void {
  if (l.solved) return;
  if (l.missed > 0) { l.missed -= dt; if (l.missed <= 0) { l.count = -0.6; l.pressed = -1; } return; }
  const before = l.count;
  l.count += dt;
  for (let i = 0; i <= 3; i++) {
    const at = i * SMASH.beat;
    if (before < at && l.count >= at) out.push({ type: 'sound', name: i === 3 ? 'boost' : 'beat' });
  }
  if (input.flip && l.pressed < 0 && l.count > 0) {
    l.pressed = l.count;
    out.push({ type: 'sound', name: 'clunk' });
  }
  const early = l.pressed >= 0 && l.pressed < SMASH.at - SMASH.window;
  const good = l.pressed >= 0 && Math.abs(l.pressed - SMASH.at) <= SMASH.window;
  if (good && l.count >= SMASH.at) {
    l.solved = dt;
    l.pointing = 6;
    out.push(
      { type: 'sound', name: 'smash' }, { type: 'sound', name: 'bell' },
      ...[0, 1, 2, 3].map((i): Event => ({ type: 'burst', kind: 'confetti', x: 639 + (i - 1.5) * 60, y: 386 })),
      { type: 'say', lines: ['Boom! Five down. Wait, hold on!', 'The Higgs Anchor Key!'] },
    );
  } else if (l.count > SMASH.at + SMASH.window || (early && l.count > l.pressed + 0.25)) {
    l.missed = 1.4;
    out.push({ type: 'sound', name: 'bonk' }, { type: 'say', lines: [early ? 'Too soon! Again.' : l.pressed < 0 ? 'Press on SMASH!' : 'Too late! Again.'] });
  }
}

export function updateCern(l: Cern, controls: Controls, input: CernInput, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; out.push({ type: 'say', lines: OPENING[l.room] }); }
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);

  if (l.room === 'coaster') updateCoaster(l, input, dt, out);
  else if (l.room === 'slit') updateSlit(l, controls, input, dt, out);
  else updateSmash(l, input, dt, out);

  if (l.solved) {
    l.solved += dt;
    if (l.room === 'coaster' && l.solved > 2) out.push({ type: 'room', next: 'slit' });
    if (l.room === 'slit' && l.solved > 2) out.push({ type: 'room', next: 'smash' });
    if (l.room === 'smash' && l.solved > 6) out.push({ type: 'done' });
  }
  return out;
}
