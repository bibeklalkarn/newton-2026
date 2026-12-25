/** Level 6 simulation: four remixed challenges, the ending, then the credits. No drawing and no audio. */
import { stepBody, type Controls, type Solid } from '../engine/physics';
import { animate, makeActor, NEWTON_SIZE, NOOR_SIZE } from './buddy';
import type { Event, OrbitRoom, Spot } from './events';

export const FLOOR = 585;
const FLOAT = { gravity: 800, jumpScale: 0.72, maxSpeed: 220 }; // low gravity on the station

/** The rippling panel dips on the squeeze beat and lifts whoever is riding it. */
export const PANEL = { x: 390, w: 150, period: 4, mid: 220, swing: 80, ledge: 165, cell: { x: 465, y: FLOOR - 415 } };
export const panelY = (t: number) => FLOOR - PANEL.mid + PANEL.swing * Math.sin((t / PANEL.period) * Math.PI * 2);

export const COLOURS = ['red', 'orange', 'green', 'blue', 'violet'] as const;
export const AIRLOCK = { wheel: 420, sw: 640 };
export const DASH = { orb: 250, socket: 1120, life: 3.2, bonus: 0.7, rings: [450, 720], ringY: FLOOR - 215, reach: 48, boost: 370, boostFor: 0.9 };
export const GATE = {
  cover: 230, lattice: 420, centre: 850, locks: [705, 995], hold: 0.5,
  scanner: { x: 640, y: 80, centre: 780, swing: 330, period: 6 }, spread: 56,
};
/** Seconds into the ending at which each beat starts. */
export const BEATS = { beams: 0.6, door: 4, ask: 5.5, book: 9, walk: 10.5, close: 13, reply: 14.5, stamp: 19.5, end: 25 };
export const PORTAL = { x: 1020, y: 398 };
export const CREDITS = { lab: 8, end: 26 };

export function createOrbit(room: OrbitRoom = 'panel') {
  const x = { panel: 250, airlock: 260, dash: 130, gate: 150, ending: 640, credits: 0 }[room];
  return {
    room,
    time: 0,
    newton: makeActor(x, FLOOR, NEWTON_SIZE),
    noor: makeActor({ panel: 1150, airlock: 120, dash: 1210, gate: 70, ending: 1180, credits: 0 }[room], FLOOR, NOOR_SIZE, room === 'panel' || room === 'dash' || room === 'ending' ? -1 : 1),
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    solved: 0,
    colour: 0,
    orb: -1,            // seconds the carried orb has left, -1 if on its stand
    boost: 0,
    ringsUsed: [false, false],
    wave: false,
    flash: 0,
    held: 0,            // seconds the wave has touched both locks
    plugged: -1,        // seconds since the fifth key went in, -1 before
  };
}
export type Orbit = ReturnType<typeof createOrbit>;

export function scanAt(l: Orbit, y: number): { x: number; half: number } {
  const s = GATE.scanner;
  const foot = s.centre + s.swing * Math.sin((l.time / s.period) * Math.PI * 2);
  const f = Math.max(0, (y - s.y) / (FLOOR - s.y));
  return { x: s.x + (foot - s.x) * f, half: 6 + GATE.spread * f };
}

export const scanned = (l: Orbit) => {
  const c = scanAt(l, l.newton.y - 70);
  return l.newton.x > GATE.cover && Math.abs(l.newton.x - c.x) < c.half;
};

export function orbitSpot(l: Orbit): Spot | null {
  const n = l.newton;
  if (l.solved) return null;
  if (l.room === 'airlock' && Math.abs(n.x - AIRLOCK.wheel) < 70) return { x: AIRLOCK.wheel, y: FLOOR - 210, label: 'Turn prism' };
  if (l.room === 'dash' && l.orb < 0 && Math.abs(n.x - DASH.orb) < 60) return { x: DASH.orb, y: FLOOR - 190, label: 'Take orb' };
  if (l.room === 'gate' && !l.wave && n.x < GATE.cover) return { x: n.x, y: FLOOR - 190, label: 'Be a wave' };
  if (l.room === 'ending' && l.plugged < 0) return { x: n.x, y: FLOOR - 195, label: 'Plug in the last key' };
  return null;
}

const HINTS: Partial<Record<OrbitRoom, string>> = {
  panel: 'Hop on when the panel dips!',
  airlock: 'You know this one: violet.',
  dash: 'Jump through both rings!',
  gate: 'Go between sweeps, then wait in the middle.',
  ending: 'Press E to plug it in.',
};
const OPENING: Record<OrbitRoom, string[]> = {
  panel: ['Orbit! One last lap.', 'Ride the panel up to the power cell.'],
  airlock: ['The thruster switch is frozen.', 'Which light wakes it?'],
  dash: ['Carry the orb to the far socket.', 'It fades fast. Use the boost rings!'],
  gate: ['The scanner must not see you.', 'One wave can touch both locks!'],
  ending: ['Four keys are in. One to go.'],
  credits: [],
};

export function orbitTarget(l: Orbit): { x: number; y: number } {
  if (l.room === 'panel') return { x: PANEL.x + PANEL.w / 2, y: panelY(l.time) - 30 };
  if (l.room === 'airlock') return { x: AIRLOCK.wheel, y: FLOOR - 150 };
  if (l.room === 'dash') return l.orb < 0 ? { x: DASH.orb, y: FLOOR - 120 } : { x: DASH.socket, y: FLOOR - 120 };
  if (l.room === 'gate') return { x: GATE.centre, y: FLOOR - 190 };
  return { x: 850, y: 250 };
}

export function askOrbit(l: Orbit): Event[] {
  const hint = HINTS[l.room];
  if (!hint) return [];
  l.hint = 4;
  return [{ type: 'say', lines: [hint] }, { type: 'sound', name: 'pop' }];
}

const STILL: Controls = { direction: 0, jumpPressed: false, jumpHeld: false, gravity: FLOAT.gravity };

function move(l: Orbit, controls: Controls, solids: Solid[], dt: number, out: Event[], speed: number = FLOAT.maxSpeed): void {
  const n = l.newton;
  const c = l.solved ? STILL : { ...controls, ...FLOAT, maxSpeed: speed };
  const { jumped, landedAt } = stepBody(n, c, solids, dt);
  animate(n, c.direction, jumped, landedAt, dt);
  if (jumped) out.push({ type: 'sound', name: 'jump' });
}

const walls: Solid[] = [{ x: -100, y: -300, w: 120, h: 1500 }, { x: 1262, y: -300, w: 100, h: 1500 }];
const deck: Solid = { x: -100, y: FLOOR, w: 1500, h: 60 };

function updatePanel(l: Orbit, controls: Controls, dt: number, out: Event[]): void {
  const n = l.newton;
  const before = panelY(l.time - dt), now = panelY(l.time);
  // carry a rider with the panel
  if (n.grounded && Math.abs(n.y - before) < 3 && n.x > PANEL.x - n.w / 2 && n.x < PANEL.x + PANEL.w + n.w / 2) n.y = now;
  move(l, controls, [...walls, deck, { x: PANEL.x, y: now, w: PANEL.w, h: 14, oneWay: true }], dt, out);
  const { cell } = PANEL;
  if (!l.solved && Math.abs(n.x - cell.x) < 45 && n.y - n.h < cell.y + 20 && n.y > cell.y) {
    l.solved = dt;
    out.push({ type: 'sound', name: 'chirp' }, { type: 'burst', kind: 'confetti', x: cell.x, y: cell.y }, { type: 'say', lines: ['Power cell! The wing is awake.'] });
  }
}

function updateAirlock(l: Orbit, controls: Controls, interact: boolean, dt: number, out: Event[]): void {
  if (interact && orbitSpot(l)) {
    l.colour = (l.colour + 1) % COLOURS.length;
    out.push({ type: 'sound', name: 'crystal' });
    if (COLOURS[l.colour] === 'violet') {
      l.solved = dt;
      l.pointing = 2;
      out.push({ type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: AIRLOCK.sw, y: FLOOR - 120 }, { type: 'say', lines: ['Violet! The thrusters wake.'] });
    }
  }
  move(l, controls, [...walls, deck], dt, out);
}

function updateDash(l: Orbit, controls: Controls, interact: boolean, dt: number, out: Event[]): void {
  const n = l.newton;
  l.boost = Math.max(0, l.boost - dt);
  if (interact && orbitSpot(l)) {
    l.orb = DASH.life;
    l.ringsUsed = [false, false];
    out.push({ type: 'sound', name: 'pop' });
  }
  move(l, controls, [...walls, deck], dt, out, l.boost ? DASH.boost : FLOAT.maxSpeed);
  if (l.boost && n.vx) n.vx = Math.sign(n.vx) * DASH.boost;
  if (l.solved || l.orb < 0) return;
  l.orb -= dt;
  DASH.rings.forEach((x, i) => {
    if (l.ringsUsed[i] || Math.abs(n.x - x) > DASH.reach || Math.abs(n.y - n.h / 2 - DASH.ringY) > DASH.reach) return;
    l.ringsUsed[i] = true;
    l.orb += DASH.bonus;
    l.boost = DASH.boostFor;
    out.push({ type: 'sound', name: 'boost' }, { type: 'burst', kind: 'confetti', x, y: DASH.ringY });
  });
  if (n.x >= DASH.socket) {
    l.solved = dt;
    l.boost = 0;
    out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['Delivered, still glowing!'] });
  } else if (l.orb <= 0) {
    l.orb = -1;
    l.boost = 0;
    l.startled = 1;
    Object.assign(n, { x: 130, y: FLOOR, vx: 0, vy: 0 });
    out.push({ type: 'sound', name: 'bonk' }, { type: 'say', lines: ['It faded! Take it again.'] });
  }
}

function updateGate(l: Orbit, controls: Controls, interact: boolean, dt: number, out: Event[]): void {
  const n = l.newton;
  l.flash = Math.max(0, l.flash - dt);
  if (interact && !l.solved) {
    l.wave = !l.wave;
    l.held = 0;
    out.push({ type: 'sound', name: l.wave ? 'shimmer' : 'pop' });
  }
  const solids = [...walls, deck];
  // the energy lattice only lets a wave through
  if (!l.wave) solids.push({ x: GATE.lattice - 6, y: -300, w: 12, h: 1500 });
  move(l, l.wave ? { ...controls, jumpPressed: false, jumpHeld: false } : controls, solids, dt, out, l.wave ? 190 : FLOAT.maxSpeed);
  if (l.solved) return;
  if (l.wave && scanned(l)) {
    Object.assign(n, { x: 150, y: FLOOR, vx: 0, vy: 0 });
    l.wave = false;
    l.held = 0;
    l.flash = 1.2;
    l.startled = 1.2;
    out.push({ type: 'sound', name: 'shutter' }, { type: 'say', lines: ['MEASURED! Back behind the strut.'] });
    return;
  }
  l.held = l.wave && Math.abs(n.x - GATE.centre) < 40 ? l.held + dt : 0;
  if (l.held >= GATE.hold) {
    l.solved = dt;
    l.pointing = 2;
    out.push({ type: 'sound', name: 'lock' }, { type: 'sound', name: 'bell' },
      ...GATE.locks.map((x): Event => ({ type: 'burst', kind: 'confetti', x, y: FLOOR - 60 })),
      { type: 'say', lines: ['Both locks at once! Brilliant!'] });
  }
}

function updateEnding(l: Orbit, controls: Controls, interact: boolean, dt: number, out: Event[]): void {
  const n = l.newton;
  if (l.plugged < 0) {
    move(l, controls, [{ x: 320, y: -300, w: 100, h: 1500 }, { x: 800, y: -300, w: 100, h: 1500 }, deck], dt, out);
    if (interact) {
      l.plugged = 0;
      out.push({ type: 'sound', name: 'lock' }, { type: 'sound', name: 'chirp' }, { type: 'burst', kind: 'confetti', x: 850, y: 350 });
    }
    return;
  }
  const before = l.plugged;
  l.plugged += dt;
  const t = l.plugged;
  const at = (s: number) => before < s && t >= s;
  // Newton floats over to the doorway, then closes it
  const direction = t > BEATS.walk && n.x < PORTAL.x - 95 ? 1 : 0;
  move(l, { direction, jumpPressed: false, jumpHeld: false }, [deck], dt, out);
  if (at(BEATS.walk)) n.facing = 1;
  if (at(BEATS.close + 1.3)) n.facing = -1;
  if (at(BEATS.beams)) out.push({ type: 'sound', name: 'smash' }, { type: 'say', lines: ['London, Illinois, LIGO, Chile, Geneva…', 'The whole world is whole again!'] });
  if (at(BEATS.door)) out.push({ type: 'sound', name: 'shimmer' }, { type: 'say', lines: [] });
  if (at(BEATS.ask)) out.push({ type: 'say', lines: ['Ready to go home, Isaac?'] });
  if (at(BEATS.book)) out.push({ type: 'say', lines: ['N: My Principia… it has stickers now.'] });
  if (at(BEATS.close)) out.push({ type: 'sound', name: 'thud' }, { type: 'say', lines: [] });
  if (at(BEATS.reply)) out.push({ type: 'say', lines: ['N: Go back? When humanity still has Dark Matter to solve? Not a chance!'] });
  if (at(BEATS.stamp)) { l.pointing = 6; out.push({ type: 'sound', name: 'thud' }, { type: 'sound', name: 'bell' }); }
  if (at(BEATS.end)) out.push({ type: 'room', next: 'credits' });
}

export function updateOrbit(l: Orbit, controls: Controls, interact: boolean, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; if (OPENING[l.room].length) out.push({ type: 'say', lines: OPENING[l.room] }); }
  const before = l.time;
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);

  if (l.room === 'panel') updatePanel(l, controls, dt, out);
  else if (l.room === 'airlock') updateAirlock(l, controls, interact, dt, out);
  else if (l.room === 'dash') updateDash(l, controls, interact, dt, out);
  else if (l.room === 'gate') updateGate(l, controls, interact, dt, out);
  else if (l.room === 'ending') updateEnding(l, controls, interact, dt, out);
  else {
    // the lab gag can't be skipped past by accident; after it, E or a click ends the credits
    if (before < 1.2 && l.time >= 1.2) out.push({ type: 'say', lines: ['N: Explain this magic box immediately.'] });
    if (before < 5 && l.time >= 5) out.push({ type: 'say', lines: ['It… warms up soup.'] });
    if (before < CREDITS.lab && l.time >= CREDITS.lab) out.push({ type: 'say', lines: [] });
    if (!l.solved && (l.time >= CREDITS.end || (interact && l.time > CREDITS.lab + 1))) {
      l.solved = dt;
      out.push({ type: 'done' });
    }
    return out;
  }

  if (l.solved && l.room !== 'ending') {
    l.solved += dt;
    if (l.solved > 2) out.push({ type: 'room', next: ({ panel: 'airlock', airlock: 'dash', dash: 'gate', gate: 'ending' } as const)[l.room] });
  }
  return out;
}
