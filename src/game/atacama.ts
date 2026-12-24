/** Level 4 simulation: the photoelectric door, coloured sky steps, bending starlight. No drawing and no audio. */
import { JUMP_SPEED, stepBody, type Controls, type Solid } from '../engine/physics';
import { animate, makeActor, NEWTON_SIZE, NOOR_SIZE } from './buddy';
import type { AtacamaRoom, Event, Spot } from './events';

export const FLOOR = 622;

export const COLOURS = ['Red', 'Orange', 'Yellow', 'Green', 'Violet'] as const;
export const SWITCH = {
  wheel: { x: 333, y: 495, r: 92 },
  slider: { x: 56, y: 204, w: 210 },
  box: { x: 481, y: 500 },
};

/** Beam colours in the sky steps. */
export const MIST = 0, BOUNCE = 1, CRYSTAL = 2;
export const STEPS = {
  step: [{ x: 575, y: 590, w: 100 }, { x: 695, y: 405, w: 100 }],
  ledge: { x: 800, y: 372 },
  door: { x: 884, top: 196 },
  goal: 970,
  bounce: 1.12,
  mirrors: [{ x: 500, y: FLOOR }, { x: 833, y: FLOOR }],
};

export const LENS = {
  star: { x: 170, y: 205 },
  dish: { x: 1133, y: 326, r: 44 },
  rock: { x: 650, y: 262, r: 50 },
  dome: { x: 640, y: 290, rx: 520, ry: 215 },
  pull: 26,
  answer: [{ x: 203, y: 367 }, { x: 689, y: 187 }], // where the hint points
};
export interface Point { x: number; y: number }

/** March the starlight in 80 steps, turning it toward each orb by the inverse square of the distance. */
export function traceRay(orbs: readonly Point[]): { points: Point[]; hit: 'dish' | 'rock' | 'sky'; miss: number } {
  const { star, dish, rock } = LENS;
  let x = star.x, y = star.y;
  const aim = Math.hypot(dish.x - x, dish.y - y);
  let vx = (dish.x - x) / aim, vy = (dish.y - y) / aim, miss = Infinity;
  const points = [{ x, y }];
  for (let i = 0; i < 80; i++) {
    for (let s = 0; s < 4; s++) {
      const ds = 4;
      for (const o of orbs) {
        const dx = o.x - x, dy = o.y - y, r = Math.max(40, Math.hypot(dx, dy));
        vx += (LENS.pull * dx / r ** 3) * ds;
        vy += (LENS.pull * dy / r ** 3) * ds;
      }
      const speed = Math.hypot(vx, vy);
      vx /= speed; vy /= speed;
      x += vx * ds; y += vy * ds;
      miss = Math.min(miss, Math.hypot(x - dish.x, y - dish.y));
      const hit = Math.hypot(x - rock.x, y - rock.y) < rock.r ? 'rock' : Math.hypot(x - dish.x, y - dish.y) < dish.r ? 'dish' : null;
      if (hit) { points.push({ x, y }); return { points, hit, miss }; }
    }
    points.push({ x, y });
    if (x < -40 || x > 1320 || y < -40 || y > 640) break;
  }
  return { points, hit: 'sky', miss };
}

export function createAtacama(room: AtacamaRoom = 'switch') {
  return {
    room,
    time: 0,
    newton: makeActor({ switch: 185, steps: 200, lens: 260 }[room], FLOOR, NEWTON_SIZE),
    noor: makeActor({ switch: 920, steps: 929, lens: 929 }[room], FLOOR, NOOR_SIZE, -1),
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    solved: 0,
    // the stubborn door
    colour: 0,
    brightness: 0.1,
    latch: 0,          // seconds of violet light on the metal
    sliding: false,
    grumbled: false,
    // sky steps: the two steps, then the curtain on the ledge
    beams: [CRYSTAL, MIST, CRYSTAL],
    boosted: false,    // still rising from a bouncy beam
    devils: [{ x: 420, y: FLOOR, min: 330, max: 500, dir: 1 }, { x: 960, y: STEPS.ledge.y, min: 920, max: 1060, dir: -1 }],
    // starlight
    orbs: [{ x: 360, y: 440 }, { x: 930, y: 140 }],
    held: -1,
    focus: 0,
    humIn: 0,
  };
}
export type Atacama = ReturnType<typeof createAtacama>;

export function atacamaSolids(l: Atacama): Solid[] {
  const walls: Solid[] = [{ x: -100, y: -300, w: 100, h: 1500 }, { x: 1280, y: -300, w: 100, h: 1500 }];
  if (l.room === 'switch') return [...walls, { x: 0, y: FLOOR, w: 560, h: 60 }];
  if (l.room === 'lens') return [...walls, { x: 0, y: FLOOR, w: 1280, h: 60 }];
  const { step, ledge, door } = STEPS;
  return [
    ...walls,
    { x: 0, y: FLOOR, w: 560, h: 60 },
    { x: 790, y: FLOOR, w: 500, h: 60 },
    { x: ledge.x, y: ledge.y, w: 500, h: 20, oneWay: true },
    ...step.flatMap((s, i) => (l.beams[i] === MIST ? [] : [{ x: s.x, y: s.y, w: s.w, h: 16, oneWay: true }])),
    ...(l.beams[2] === CRYSTAL ? [{ x: door.x - 12, y: door.top, w: 24, h: ledge.y - door.top }] : []),
  ];
}

const near = (l: Atacama, x: number, reach: number) => l.newton.grounded && Math.abs(l.newton.x - x) < reach;
const onLedge = (l: Atacama) => l.newton.grounded && l.newton.y === STEPS.ledge.y;

export function atacamaSpot(l: Atacama): Spot | null {
  if (l.solved) return null;
  if (l.room === 'switch') {
    if (near(l, SWITCH.wheel.x, 110)) return { x: SWITCH.wheel.x, y: 368, label: 'Turn prism' };
    if (near(l, 110, 100)) return { x: 110, y: 262, label: 'Brighter' };
  }
  if (l.room === 'steps') {
    if (onLedge(l) && near(l, STEPS.door.x, 90)) return { x: STEPS.door.x, y: 166, label: 'Change curtain' };
    if (l.newton.y === FLOOR && near(l, STEPS.mirrors[0].x, 80)) return { x: STEPS.mirrors[0].x, y: FLOOR - 190, label: 'Tilt mirror' };
  }
  return null;
}

const HINTS: Record<AtacamaRoom, string> = {
  switch: 'Brighter won’t help. Try another colour!',
  steps: 'Bounce on green, stand on violet, walk through red.',
  lens: 'Drag the galaxies: gravity bends light!',
};
const OPENING: Record<AtacamaRoom, string[]> = {
  switch: ['The door runs on light.', 'Try the brightness, or the big prism wheel!'],
  steps: ['Three beams. I can turn mine: press R.', 'N: A staircase made of colour!'],
  lens: ['That rock is blocking the starlight.', 'Wait till you see what galaxies do to straight lines.'],
};

export function atacamaTarget(l: Atacama): Point {
  if (l.room === 'switch') return { x: SWITCH.wheel.x, y: 420 };
  if (l.room === 'lens') {
    const off = (i: number) => Math.hypot(l.orbs[i].x - LENS.answer[i].x, l.orbs[i].y - LENS.answer[i].y);
    return LENS.answer[off(0) > off(1) ? 0 : 1];
  }
  if (l.beams[0] !== BOUNCE) return { x: STEPS.mirrors[0].x, y: FLOOR - 130 };
  if (l.beams[1] === MIST) return { x: STEPS.mirrors[1].x, y: FLOOR - 160 };
  return l.beams[2] !== MIST ? { x: STEPS.door.x, y: STEPS.door.top + 40 } : { x: STEPS.goal, y: STEPS.ledge.y - 130 };
}

export function askAtacama(l: Atacama): Event[] {
  l.hint = 4;
  return [{ type: 'say', lines: [HINTS[l.room]] }, { type: 'sound', name: 'pop' }];
}

export interface AtacamaInput { interact: boolean; turn: boolean; pointer: Point & { down: boolean; clicked: boolean } }

function updateSwitch(l: Atacama, input: AtacamaInput, dt: number, out: Event[]): void {
  if (l.solved) return;
  const { wheel, slider } = SWITCH;
  const p = input.pointer;
  if (p.clicked && Math.abs(p.y - slider.y) < 30 && p.x > slider.x - 20 && p.x < slider.x + slider.w + 20) l.sliding = true;
  if (!p.down) l.sliding = false;
  if (l.sliding) l.brightness = Math.max(0.1, Math.min(1, (p.x - slider.x) / slider.w));

  const spot = atacamaSpot(l);
  const onWheel = p.clicked && Math.hypot(p.x - wheel.x, p.y - wheel.y) < wheel.r;
  if (onWheel || (input.interact && !p.clicked && spot?.label === 'Turn prism')) {
    l.colour = (l.colour + 1) % COLOURS.length;
    l.latch = 0;
    out.push({ type: 'sound', name: 'ratchet' });
    const line = ['', 'A tiny rattle…', 'A little rattle. Not enough.', 'They hop! Nearly there.', ''][l.colour];
    if (line) out.push({ type: 'say', lines: [line] });
  } else if (input.interact && !p.clicked && spot?.label === 'Brighter') {
    l.brightness = l.brightness >= 1 ? 0.1 : Math.min(1, l.brightness + 0.3);
    out.push({ type: 'sound', name: 'tick' });
  }
  if (l.colour === 0 && l.brightness > 0.9 && !l.grumbled) {
    l.grumbled = true;
    l.startled = 0.8;
    out.push({ type: 'sound', name: 'mist' }, { type: 'say', lines: ['N: So very bright… and they sleep!'] });
  }
  if (l.colour !== 4) return;
  const before = l.latch;
  l.latch += dt;
  if (Math.floor(before / 0.12) !== Math.floor(l.latch / 0.12)) out.push({ type: 'sound', name: 'plink' });
  if (l.latch > 1.1) {
    l.solved = dt;
    l.pointing = 3;
    out.push(
      { type: 'sound', name: 'lock' }, { type: 'burst', kind: 'confetti', x: 40, y: 450 },
      { type: 'say', lines: ['N: Color beats brightness!', 'The door is open!'] },
    );
  }
}

function updateSteps(l: Atacama, input: AtacamaInput, dt: number, out: Event[]): void {
  if (l.solved) return;
  const n = l.newton;
  const p = input.pointer;
  const spot = atacamaSpot(l);
  const clickedBeam = (i: number) => {
    if (!p.clicked) return false;
    if (i === 2) return Math.abs(p.x - STEPS.door.x) < 30 && p.y > STEPS.door.top && p.y < STEPS.ledge.y;
    const s = STEPS.step[i], m = STEPS.mirrors[i];
    return (p.x > s.x && p.x < s.x + s.w && Math.abs(p.y - s.y - 24) < 40) || (Math.abs(p.x - m.x) < 45 && p.y > m.y - 150 && p.y < m.y)
      || (i === 1 && Math.abs(p.x - l.noor.x) < 45 && p.y > l.noor.y - 140 && p.y < l.noor.y);
  };
  const wanted = [
    input.interact && spot?.label === 'Tilt mirror',
    input.turn,
    input.interact && spot?.label === 'Change curtain',
  ];
  for (let i = 0; i < 3; i++) {
    if (!(wanted[i] && !p.clicked) && !clickedBeam(i) && !(i === 1 && input.turn)) continue;
    l.beams[i] = (l.beams[i] + 1) % 3;
    if (i === 1) l.pointing = 0.8;
    out.push({ type: 'sound', name: (['mist', 'boing', 'crystal'] as const)[l.beams[i]] });
  }

  // the dust devils shove him sideways
  for (const d of l.devils) {
    d.x += d.dir * 70 * dt;
    if (d.x > d.max || d.x < d.min) d.dir = -d.dir;
    if (Math.abs(n.x - d.x) < 34 && n.y > d.y - 90 && n.y <= d.y + 1) n.x += d.dir * 190 * dt;
  }

  const door = STEPS.door;
  if (l.beams[2] === BOUNCE && n.y > door.top && n.y <= STEPS.ledge.y && Math.abs(n.x - door.x) < 12 + n.w / 2) {
    const side = n.x < door.x ? -1 : 1;
    n.x = door.x + side * (13 + n.w / 2);
    n.vx = side * 420;
    out.push({ type: 'sound', name: 'boing' });
  }

  for (let i = 0; i < 2; i++) {
    const s = STEPS.step[i];
    if (l.beams[i] === BOUNCE && n.grounded && n.y === s.y && n.x + n.w / 2 > s.x && n.x - n.w / 2 < s.x + s.w) {
      n.vy = -JUMP_SPEED * STEPS.bounce;
      n.grounded = false;
      n.coyote = 0;
      l.boosted = true;
      out.push({ type: 'sound', name: 'boing' });
    }
  }

  if (onLedge(l) && n.x > STEPS.goal) {
    l.solved = dt;
    l.pointing = 3;
    out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['Up you go! Now, the telescope.'] });
  }
}

function updateLens(l: Atacama, input: AtacamaInput, dt: number, out: Event[]): void {
  if (l.solved) return;
  const p = input.pointer;
  if (p.clicked) l.held = l.orbs.findIndex((o) => Math.hypot(p.x - o.x, p.y - o.y) < 44);
  if (!p.down) l.held = -1;
  const orb = l.orbs[l.held];
  if (orb) {
    // keep it in the sky dome and off the rock
    const { dome, rock } = LENS;
    const far = Math.max(1, Math.hypot((p.x - dome.x) / dome.rx, (p.y - dome.y) / dome.ry));
    orb.x = dome.x + (p.x - dome.x) / far;
    orb.y = dome.y + (p.y - dome.y) / far;
    const d = Math.hypot(orb.x - rock.x, orb.y - rock.y), min = rock.r + 26;
    if (d < min) {
      orb.x = rock.x + ((orb.x - rock.x) / (d || 1)) * min;
      orb.y = rock.y + (d ? ((orb.y - rock.y) / d) * min : -min);
    }
  }
  const ray = traceRay(l.orbs);
  l.humIn -= dt;
  if (l.held >= 0 && l.humIn <= 0) { l.humIn = 0.5; out.push({ type: 'tune', offset: ray.miss / 70 }); }
  l.focus = ray.hit === 'dish' ? l.focus + dt : 0;
  if (l.focus > 0.7) {
    l.solved = dt;
    l.held = -1;
    l.pointing = 4;
    out.push(
      { type: 'sound', name: 'lock' }, { type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: LENS.dish.x, y: LENS.dish.y },
      { type: 'say', lines: ['N: My prism never bent light with a rock!', 'Atacama Anchor Key recovered!'] },
    );
  }
}

export function updateAtacama(l: Atacama, controls: Controls, input: AtacamaInput, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; out.push({ type: 'say', lines: OPENING[l.room] }); }
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);

  const n = l.newton;
  const move: Controls = l.solved ? { direction: 0, jumpPressed: false, jumpHeld: false }
    : { ...controls, jumpHeld: controls.jumpHeld || l.boosted }; // a bounce is never cut short
  const { jumped, landedAt } = stepBody(n, move, atacamaSolids(l), dt);
  animate(n, move.direction, jumped, landedAt, dt);
  if (n.vy >= 0) l.boosted = false;
  if (jumped) out.push({ type: 'sound', name: 'jump' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
  if (landedAt > 300) out.push({ type: 'sound', name: l.room === 'steps' && n.y !== FLOOR ? 'crystal' : 'land' });

  if (l.room === 'switch') updateSwitch(l, input, dt, out);
  else if (l.room === 'steps') updateSteps(l, input, dt, out);
  else updateLens(l, input, dt, out);

  // a fall only puts him back; the mirrors stay as they were
  if (n.y > 800) {
    Object.assign(n, createAtacama(l.room).newton);
    l.startled = 0.9;
    out.push({ type: 'sound', name: 'pop' }, { type: 'say', lines: ['Down we go. Check the colours!'] });
  }

  if (l.solved) {
    l.solved += dt;
    if (l.room === 'switch' && l.solved > 3.5) out.push({ type: 'room', next: 'steps' });
    if (l.room === 'steps' && l.solved > 2.2) out.push({ type: 'room', next: 'lens' });
    if (l.room === 'lens' && l.solved > 5.5) out.push({ type: 'done' });
  }
  return out;
}
