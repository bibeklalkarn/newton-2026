/** Level 1 simulation: three rooms, no drawing and no audio. What happened is returned as events. */
import { stepBody, type Controls, type Solid } from '../engine/physics';
import { AWNING, awningEnd, BUTTON, DROP, FENCE, stepBall, type Ball } from './ball';
import type { Event, LondonRoom, Spot } from './events';
import { animate, leapTo, makeActor, NEWTON_SIZE, NOOR_SIZE, stepLeap, walkTo, type Leap } from './buddy';

export interface Pointer { x: number; y: number; down: boolean; clicked: boolean }

// orchard
export const LEDGE = { x: 290, y: 500, w: 170, h: 22 };
export const SEESAW_A = { pivot: 700, half: 110 };
export const GATE = { x: 940, y: 360, w: 40, h: 260 };
export const SPARK = { x: 1170, y: 540 };
export const FLOOR_A = 620;
// seesaw launch
export const FLOOR_B = 620;
export const BALCONY = { x: -100, y: 436, w: 545, h: 30, oneWay: true };
export const STEPS = [
  { x: 900, y: 520, w: 180, h: 20, oneWay: true },
  { x: 780, y: 420, w: 150, h: 20, oneWay: true },
];
export const PLANK = { pivot: 620, half: 130 };
export const CRATE_START = 868;
// ricochet
export const ROOF = { x: -100, y: 436, w: 545, h: 400 };
export const DECK = { x: 760, y: 620, w: 640, h: 200 };
export const LEVER_X = 130;

const walls: Solid[] = [{ x: -100, y: -200, w: 100, h: 1000 }, { x: 1280, y: -200, w: 100, h: 1000 }];
const HINTS: Record<LondonRoom, string> = {
  orchard: 'Weigh down the seesaw!',
  seesaw: 'Push the crate off the top!',
  ricochet: 'Aim the awning, then drop!',
};
const OPENING: Record<LondonRoom, string[]> = {
  orchard: ['Woolsthorpe, 1687.', 'Grab that golden apple!'],
  seesaw: ['Welcome to 2026, Sir Isaac!', 'I need you up here.'],
  ricochet: ['The portal is going wild!', 'Angle the awning!'],
};

export function createLevel(room: LondonRoom = 'orchard') {
  const start = {
    orchard: { newton: [110, FLOOR_A], noor: null },
    seesaw: { newton: [1060, FLOOR_B], noor: [200, BALCONY.y] },
    ricochet: { newton: [180, ROOF.y], noor: [900, DECK.y] },
  }[room];
  return {
    room,
    time: 0,
    newton: makeActor(start.newton[0], start.newton[1], NEWTON_SIZE),
    noor: start.noor ? makeActor(start.noor[0], start.noor[1], NOOR_SIZE) : null,
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    // orchard
    apple: { x: 350, y: LEDGE.y, held: false, placed: false },
    gate: 0,            // 0 shut, 1 raised
    // seesaw
    crate: { x: CRATE_START, y: STEPS[1].y, state: 'ledge' as 'ledge' | 'hanging' | 'falling' | 'down', timer: 0 },
    launch: null as Leap | null,
    exit: 0,
    // ricochet
    angle: 45,
    ball: null as Ball | null,
    ballAge: 0,
    dragging: false,
    won: 0,             // seconds since STOP was hit, 0 = not yet
  };
}
export type Level = ReturnType<typeof createLevel>;

export function solids(level: Level): Solid[] {
  if (level.room === 'orchard') {
    const gate = { ...GATE, y: GATE.y - level.gate * 250 };
    return [...walls, { x: -100, y: FLOOR_A, w: 1480, h: 200 }, LEDGE, gate];
  }
  if (level.room === 'seesaw') return [...walls, { x: -100, y: FLOOR_B, w: 1480, h: 200 }, BALCONY, ...STEPS, { x: FENCE.x - 6, y: FENCE.top, w: 12, h: FENCE.bottom - FENCE.top }];
  return [...walls, ROOF, DECK, { x: FENCE.x - 6, y: FENCE.top, w: 12, h: FENCE.bottom - FENCE.top }];
}

const onPlankEnd = (l: Level) => l.newton.grounded && l.newton.y === FLOOR_B && Math.abs(l.newton.x - (PLANK.pivot - PLANK.half + 30)) < 55;
const near = (l: Level, x: number, y: number, reach = 70) => Math.abs(l.newton.x - x) < reach && Math.abs(l.newton.y - y) < 20;

/** What pressing E would do right now, and where to float the badge. */
export function spot(l: Level): Spot | null {
  const n = l.newton;
  if (l.room === 'orchard') {
    if (l.apple.held) return { x: n.x, y: n.y - 175, label: Math.abs(n.x - (SEESAW_A.pivot - 80)) < 80 ? 'Place' : 'Drop' };
    if (!l.apple.placed && near(l, l.apple.x, l.apple.y)) return { x: l.apple.x, y: l.apple.y - 70, label: 'Take' };
  } else if (l.room === 'seesaw') {
    if (l.crate.state === 'ledge' && near(l, l.crate.x, STEPS[1].y)) return { x: l.crate.x, y: l.crate.y - 80, label: 'Push' };
    if (l.crate.state === 'hanging' && n.grounded && n.y === FLOOR_B && n.x > 420 && n.x < 850) {
      return { x: n.x, y: n.y - 175, label: 'Noor, now!' };
    }
  } else if (!l.won) {
    if (near(l, LEVER_X, ROOF.y, 60)) return { x: LEVER_X, y: ROOF.y - 185, label: 'Drop ball' };
    if (near(l, 300, ROOF.y, 90)) return { x: 300, y: ROOF.y - 185, label: 'Tilt' };
  }
  return null;
}

/** Where Noor's hint arrow points. */
export function hintTarget(l: Level): { x: number; y: number } {
  if (l.room === 'orchard') {
    if (l.apple.placed) return { x: SPARK.x, y: SPARK.y - 90 };
    return l.apple.held ? { x: SEESAW_A.pivot - 80, y: FLOOR_A - 60 } : { x: l.apple.x, y: l.apple.y - 80 };
  }
  if (l.room === 'seesaw') {
    return l.crate.state === 'ledge' ? { x: l.crate.x, y: l.crate.y - 90 } : { x: PLANK.pivot - PLANK.half + 30, y: FLOOR_B - 170 };
  }
  return Math.abs(l.angle - 20) < 3 ? { x: LEVER_X, y: ROOF.y - 190 } : { x: AWNING.x + 70, y: AWNING.y - 60 };
}

export function askHint(l: Level): Event[] {
  l.hint = 4;
  return [{ type: 'say', lines: [HINTS[l.room]] }, { type: 'sound', name: 'pop' }];
}

function dropBall(l: Level, out: Event[]): void {
  if (l.ball || l.won) return;
  l.ball = { ...DROP, vx: 0 };
  l.ballAge = 0;
  out.push({ type: 'sound', name: 'pop' });
}

function setAngle(l: Level, angle: number, out: Event[]): void {
  const snapped = Math.round(Math.max(AWNING.min, Math.min(AWNING.max, angle)) / AWNING.snap) * AWNING.snap;
  if (snapped !== l.angle) out.push({ type: 'sound', name: 'ratchet' });
  l.angle = snapped;
}

function useSpot(l: Level, label: string, out: Event[]): void {
  if (label === 'Take') { l.apple.held = true; out.push({ type: 'sound', name: 'pop' }); }
  else if (label === 'Drop' || label === 'Place') {
    l.apple.held = false;
    l.apple.placed = label === 'Place';
    l.apple.x = l.apple.placed ? SEESAW_A.pivot - 80 : l.newton.x + l.newton.facing * 30;
    l.apple.y = l.newton.y;
    out.push({ type: 'sound', name: 'thud' });
    if (l.apple.placed) out.push({ type: 'sound', name: 'ratchet' }, { type: 'say', lines: ['The gate is rising!'] });
  } else if (label === 'Push') {
    l.crate.state = 'hanging';
    l.crate.x = PLANK.pivot + PLANK.half - 30;
    out.push({ type: 'sound', name: 'ratchet' }, { type: 'say', lines: ['Now stand on the left end!'] });
  } else if (label === 'Noor, now!') {
    l.crate.state = 'falling';
    l.crate.timer = 0;
  } else if (label === 'Tilt') setAngle(l, l.angle - AWNING.snap < AWNING.min ? AWNING.max : l.angle - AWNING.snap, out);
  else if (label === 'Drop ball') dropBall(l, out);
}

function updateSeesaw(l: Level, dt: number, out: Event[]): void {
  const c = l.crate;
  if (c.state === 'falling') {
    c.timer += dt;
    c.y += 900 * c.timer * dt * 3;
    if (c.y < FLOOR_B - 6) return;
    c.y = FLOOR_B - 6;
    c.state = 'down';
    c.timer = 0;
    out.push({ type: 'sound', name: 'thud' }, { type: 'burst', kind: 'dust', x: c.x, y: FLOOR_B });
    if (onPlankEnd(l)) {
      l.launch = leapTo(l.newton, 330, BALCONY.y, 250);
      l.startled = 0.9;
      out.push({ type: 'sound', name: 'boing' }, { type: 'say', lines: ['Wheee!'] });
    } else out.push({ type: 'say', lines: ['Stand on the left end first!'] });
  } else if (c.state === 'down' && !l.launch && !l.exit) {
    c.timer += dt;
    if (c.timer > 1.5) Object.assign(c, { state: 'hanging', y: STEPS[1].y });
  }
  if (!l.launch && !l.exit && l.newton.grounded && l.newton.y === BALCONY.y) l.exit = dt;
  if (l.exit) {
    l.exit += dt;
    if (l.exit > 2.6) out.push({ type: 'room', next: 'ricochet' });
  }
}

function updateRicochet(l: Level, pointer: Pointer, dt: number, out: Event[]): void {
  if (l.won) {
    const before = l.won;
    l.won += dt;
    if (before < 1.2 && l.won >= 1.2) out.push({ type: 'sound', name: 'whoosh' }, { type: 'say', lines: ['Huzzah! Angles still obey me!'] });
    if (before < 4 && l.won >= 4) out.push({ type: 'say', lines: ['Uh-oh… the Anchor Keys!', 'My advisor is going to kill me.'] });
    if (before < 8.5 && l.won >= 8.5) out.push({ type: 'done' });
    return;
  }
  // mouse: drag the awning to aim, click the drainpipe to drop
  const end = awningEnd(l.angle);
  const onAwning = pointer.x > AWNING.x - 20 && pointer.x < end.x + 40 && pointer.y > AWNING.y - 40 && pointer.y < end.y + 40;
  if (pointer.clicked && onAwning) l.dragging = true;
  if (!pointer.down) l.dragging = false;
  if (l.dragging && pointer.x > AWNING.x + 20) {
    setAngle(l, (Math.atan2(pointer.y - AWNING.y, pointer.x - AWNING.x) * 180) / Math.PI, out);
  }
  if (pointer.clicked && Math.hypot(pointer.x - DROP.x, pointer.y - DROP.y) < 45) dropBall(l, out);

  if (!l.ball) return;
  l.ballAge += dt;
  const hit = stepBall(l.ball, l.angle, dt);
  if (hit === 'awning') out.push({ type: 'sound', name: 'boing' });
  if (hit === 'bounce') out.push({ type: 'sound', name: 'thud' });
  if (hit === 'button') {
    l.won = dt;
    l.ball = null;
    out.push({ type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: BUTTON.x, y: BUTTON.y });
  } else if (l.ball.y > 760 || l.ball.x > 1300 || l.ballAge > 4) {
    l.ball = null;
    out.push({ type: 'say', lines: ['Not quite. Try another angle!'] });
  }
}

export function updateLevel(l: Level, controls: Controls, interact: boolean, pointer: Pointer, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; out.push({ type: 'say', lines: OPENING[l.room] }); }
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);
  const n = l.newton;

  if (l.launch) {
    if (stepLeap(n, l.launch, 1.1, dt)) {
      l.launch = null;
      l.exit = dt;
      l.pointing = 2.5;
      out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['You made it!'] });
    }
  } else {
    const frozen = l.exit > 0 || l.won > 0;
    const { jumped, landedAt } = stepBody(n, frozen ? { direction: 0, jumpPressed: false, jumpHeld: false } : controls, solids(l), dt);
    animate(n, frozen ? 0 : controls.direction, jumped, landedAt, dt);
    if (jumped) out.push({ type: 'sound', name: 'jump' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
    if (landedAt > 300) out.push({ type: 'sound', name: 'land' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
    const target = interact ? spot(l) : null;
    if (target) useSpot(l, target.label, out);
  }

  // gap between the two rooftops: rewind, never game over
  if (n.y > 800) {
    Object.assign(n, makeActor(180, ROOF.y, NEWTON_SIZE));
    l.startled = 0.8;
    out.push({ type: 'sound', name: 'pop' }, { type: 'say', lines: ['Gravity: still working!'] });
  }

  if (l.room === 'orchard') {
    if (l.apple.placed && l.gate < 1) l.gate = Math.min(1, l.gate + dt);
    if (l.apple.placed && Math.abs(n.x - SPARK.x) < 45 && n.y > 500) {
      out.push({ type: 'sound', name: 'whoosh' }, { type: 'room', next: 'seesaw' });
    }
  } else if (l.room === 'seesaw') updateSeesaw(l, dt, out);
  else updateRicochet(l, pointer, dt, out);

  if (l.noor) {
    const goal = l.room === 'ricochet' ? 900 : l.launch || l.exit ? 220 : 250;
    walkTo(l.noor, goal, l.room === 'ricochet' && l.hint ? hintTarget(l).x : n.x, solids(l), dt);
  }
  return out;
}
