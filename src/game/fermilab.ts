/** Level 2 simulation: muon bridge, door relay, neutrino rock. No drawing and no audio. */
import { MAX_SPEED, stepBody, type Controls, type Solid } from '../engine/physics';
import { animate, makeActor, NEWTON_SIZE, NOOR_SIZE } from './buddy';
import type { Event, FermiRoom, Spot } from './events';

export const FLOOR = 590;
/** Speed tiers gained from boost rings: ground speed, and the fraction of light speed it stands for. */
export const TIERS = [
  { speed: MAX_SPEED, c: 0 },
  { speed: 420, c: 0.2 },
  { speed: 540, c: 0.5 },
  { speed: 680, c: 0.8 },
  { speed: 840, c: 0.94 },
];
/** How fast a clock carried at that tier ticks: 1 / gamma. */
export const clockRate = (tier: number) => Math.sqrt(1 - TIERS[tier].c ** 2);

export interface Ring { x: number; base: number } // base: the surface it is hopped from

export const MUON = {
  dispenser: 200,
  socket: 2500,
  life: 3,
  rings: [420, 640, 900, 1200, 1960].map((x) => ({ x, base: FLOOR })),
  puddles: [1500, 2180],
  pipes: [1740],
  pipeBottom: FLOOR - 162,
};
export const RELAY = {
  switch: 300,
  door1: 520,
  door2: 1950,
  exit: 2040,
  end: 2200,
  lock: 3.6,
  steps: [
    { x: 900, y: FLOOR - 70, w: 240, h: 20, oneWay: true },
    { x: 1190, y: FLOOR - 140, w: 220, h: 20, oneWay: true },
  ],
  rings: [{ x: 720, base: FLOOR }, { x: 1020, base: FLOOR - 70 }, { x: 1300, base: FLOOR - 140 }],
};
export const GHOST = {
  portal: 110,
  wall: 370,
  key: { x: 1160, y: 230 },
  speed: 290,
  radius: 30,
  lead: [
    { x: 520, y: 0, w: 70, h: 430 },
    { x: 740, y: 290, w: 70, h: 430 },
    { x: 960, y: 0, w: 70, h: 340 },
    { x: 960, y: 530, w: 270, h: 70 },
  ],
};

export function createFermi(room: FermiRoom = 'muon') {
  return {
    room,
    time: 0,
    newton: makeActor(room === 'neutrino' ? 250 : 80, FLOOR, NEWTON_SIZE),
    noor: makeActor({ muon: 2390, relay: 360, neutrino: 330 }[room], FLOOR, NOOR_SIZE, -1),
    tier: 0,
    used: [] as number[],   // rings, puddles and pipes already touched on this run
    holding: false,         // the muon orb
    clock: room === 'muon' ? MUON.life : RELAY.lock,
    running: false,         // relay lock counting down
    watch: 0,               // stopwatch hand, turns with the carried clock
    startled: 0,
    pointing: 0,
    hint: 0,
    opening: true,
    solved: 0,              // seconds since the room was beaten
    ghost: false,
    drift: { x: 0, y: 0 },  // ghost velocity
    bonked: 0,
  };
}
export type Fermi = ReturnType<typeof createFermi>;

export const roomEnd = (room: FermiRoom) => (room === 'muon' ? MUON.socket + 164 : RELAY.end);

function solids(l: Fermi): Solid[] {
  const base: Solid[] = [{ x: -100, y: -200, w: 100, h: 1000 }, { x: -100, y: FLOOR, w: 3200, h: 200 }];
  if (l.room === 'muon') return [...base, { x: MUON.socket + 10, y: 0, w: 100, h: FLOOR }];
  if (l.room === 'neutrino') return [...base, { x: GHOST.wall, y: -200, w: 1000, h: 1000 }];
  const doors: Solid[] = [];
  if (!l.running && !l.solved) doors.push({ x: RELAY.door1, y: 0, w: 24, h: FLOOR });
  if (l.clock <= 0) doors.push({ x: RELAY.door2, y: 0, w: 24, h: FLOOR });
  return [...base, ...RELAY.steps, ...doors, { x: RELAY.end, y: -200, w: 100, h: 1000 }];
}

const near = (l: Fermi, x: number, reach: number) => Math.abs(l.newton.x - x) < reach && l.newton.grounded;

export function fermiSpot(l: Fermi): Spot | null {
  if (l.room === 'muon' && !l.holding && !l.solved && near(l, MUON.dispenser, 70)) return { x: MUON.dispenser, y: FLOOR - 190, label: 'Take muon' };
  if (l.room === 'relay' && !l.running && !l.solved && near(l, RELAY.switch, 80)) return { x: l.newton.x, y: FLOOR - 190, label: 'Noor, hold it!' };
  return null;
}

const HINTS: Record<FermiRoom, string> = {
  muon: 'Hop through the rings. Jump the goo!',
  relay: 'Press the switch, then hop every ring!',
  neutrino: 'Neutrinos go through rock. Try the portal!',
};
const OPENING: Record<FermiRoom, string[]> = {
  muon: ['N: A muon! Why does it fade?', 'It only lives a moment. Hop the rings to slow its clock!'],
  relay: ['I can hold the first door.', 'The second one is on a timer. Be quick!'],
  neutrino: ['The key is sealed inside solid rock.', 'N: Surely no man can walk through that.'],
};

export function fermiTarget(l: Fermi): { x: number; y: number } {
  if (l.room === 'muon') {
    if (!l.holding) return { x: MUON.dispenser, y: FLOOR - 150 };
    const ring = MUON.rings.find((r) => r.x > l.newton.x);
    return ring ? { x: ring.x, y: ring.base - 250 } : { x: MUON.socket, y: FLOOR - 250 };
  }
  if (l.room === 'relay') return l.running ? { x: RELAY.door2, y: FLOOR - 250 } : { x: RELAY.switch, y: FLOOR - 160 };
  return l.ghost ? { x: GHOST.key.x, y: GHOST.key.y - 40 } : { x: GHOST.portal, y: FLOOR - 320 };
}

export function askFermi(l: Fermi): Event[] {
  l.hint = 4;
  return [{ type: 'say', lines: [HINTS[l.room]] }, { type: 'sound', name: 'pop' }];
}

/** Back to the start of the attempt: never a game over. */
function retry(l: Fermi, x: number, line: string, out: Event[]): void {
  Object.assign(l.newton, makeActor(x, FLOOR, NEWTON_SIZE));
  Object.assign(l, { tier: 0, used: [], holding: false, running: false, clock: l.room === 'muon' ? MUON.life : RELAY.lock, startled: 0.9 });
  out.push({ type: 'sound', name: 'pop' }, { type: 'say', lines: [line] });
}

function slow(l: Fermi, sound: 'squelch' | 'bonk', out: Event[]): void {
  l.tier = Math.max(0, l.tier - 2);
  l.newton.vx *= 0.4;
  l.startled = 0.5;
  out.push({ type: 'sound', name: sound });
}

function boost(l: Fermi, rings: Ring[], out: Event[]): void {
  const n = l.newton;
  rings.forEach((ring, i) => {
    // rings hang just above head height: walking passes underneath, a hop goes through
    if (l.used.includes(i) || Math.abs(n.x - ring.x) > 34 || n.y > ring.base - 12 || n.y < ring.base - 200 || n.vx <= 0) return;
    l.used.push(i);
    l.tier = Math.min(TIERS.length - 1, l.tier + 1);
    n.vx = TIERS[l.tier].speed;
    out.push({ type: 'sound', name: 'boost' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y - 60 });
    if (l.tier === 3) out.push({ type: 'say', lines: ['N: The clock slowed!', 'Welcome to Einstein’s speed limit!'] });
  });
}

function once(l: Fermi, id: number, touching: boolean): boolean {
  if (!touching || l.used.includes(id)) return false;
  l.used.push(id);
  return true;
}

function updateGhost(l: Fermi, controls: Controls, vertical: number, dt: number, out: Event[]): void {
  const n = l.newton, d = l.drift;
  const ease = Math.min(1, dt * 7);
  d.x += ((l.solved ? 0 : controls.direction) * GHOST.speed - d.x) * ease;
  d.y += ((l.solved ? 0 : vertical) * GHOST.speed - d.y) * ease;
  let x = n.x + d.x * dt, y = n.y - 70 + d.y * dt; // the ghost collides as a circle around its middle
  x = Math.max(40, Math.min(1240, x));
  y = Math.max(110, Math.min(650, y));
  l.bonked = Math.max(0, l.bonked - dt);
  for (const b of GHOST.lead) {
    const px = Math.max(b.x, Math.min(b.x + b.w, x)), py = Math.max(b.y, Math.min(b.y + b.h, y));
    const gap = Math.hypot(x - px, y - py);
    if (gap >= GHOST.radius) continue;
    const nx = gap ? (x - px) / gap : -Math.sign(d.x || 1), ny = gap ? (y - py) / gap : 0;
    x = px + nx * GHOST.radius;
    y = py + ny * GHOST.radius;
    d.x = nx * 260;
    d.y = ny * 260;
    if (!l.bonked) out.push({ type: 'sound', name: 'bonk' });
    l.bonked = 0.4;
    l.startled = 0.3;
  }
  n.x = x;
  n.y = y + 70;
  if (controls.direction) n.facing = controls.direction > 0 ? 1 : -1;
  n.grounded = false;
  n.vy = -1;
  if (!l.solved && Math.hypot(x - GHOST.key.x, y - GHOST.key.y) < 55) {
    l.solved = dt;
    out.push(
      { type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: GHOST.key.x, y: GHOST.key.y },
      { type: 'say', lines: ['N: I just walked through a boulder!', 'Fermilab Anchor Key recovered!'] },
    );
  }
}

export function updateFermi(l: Fermi, controls: Controls, vertical: number, interact: boolean, dt: number): Event[] {
  const out: Event[] = [];
  if (l.opening) { l.opening = false; out.push({ type: 'say', lines: OPENING[l.room] }); }
  l.time += dt;
  l.startled = Math.max(0, l.startled - dt);
  l.pointing = Math.max(0, l.pointing - dt);
  l.hint = Math.max(0, l.hint - dt);
  const n = l.newton;
  const target = interact ? fermiSpot(l) : null;

  if (l.ghost) updateGhost(l, controls, vertical, dt, out);
  else {
    const frozen = l.solved > 0;
    const input: Controls = frozen ? { direction: 0, jumpPressed: false, jumpHeld: false }
      : { ...controls, maxSpeed: controls.direction > 0 ? TIERS[l.tier].speed : MAX_SPEED };
    const { jumped, landedAt } = stepBody(n, input, solids(l), dt);
    animate(n, input.direction, jumped, landedAt, dt);
    if (jumped) out.push({ type: 'sound', name: 'jump' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
    if (landedAt > 300) out.push({ type: 'sound', name: 'land' }, { type: 'burst', kind: 'dust', x: n.x, y: n.y });
    // stopping or turning back loses the built-up speed
    if (l.tier && n.grounded && n.vx < 100 && !frozen) { l.tier = 0; l.used = []; }
  }

  l.watch += dt * clockRate(l.tier) * 4;

  if (l.room === 'muon') {
    if (target) {
      l.holding = true;
      out.push({ type: 'sound', name: 'pop' });
    }
    boost(l, MUON.rings, out);
    MUON.puddles.forEach((x, i) => { if (once(l, 100 + i, n.grounded && Math.abs(n.x - x) < 52 && l.tier > 0)) slow(l, 'squelch', out); });
    MUON.pipes.forEach((x, i) => { if (once(l, 200 + i, Math.abs(n.x - x) < 36 && n.y - n.h < MUON.pipeBottom)) slow(l, 'bonk', out); });
    if (l.holding && !l.solved) {
      const before = Math.ceil(l.clock * 2);
      l.clock -= dt * clockRate(l.tier);
      if (Math.ceil(l.clock * 2) < before) out.push({ type: 'sound', name: 'tick' });
      if (n.x >= MUON.socket - 40) {
        l.solved = dt;
        l.holding = false;
        l.pointing = 3;
        out.push({ type: 'sound', name: 'bell' }, { type: 'burst', kind: 'confetti', x: MUON.socket, y: FLOOR - 120 }, { type: 'say', lines: ['Power restored! Door 1 is open.'] });
      } else if (l.clock <= 0) {
        out.push({ type: 'burst', kind: 'dust', x: n.x, y: n.y - 70 });
        retry(l, 80, 'N: Too slow — it vanished!', out);
      }
    }
  } else if (l.room === 'relay') {
    if (target) {
      l.running = true;
      l.pointing = 60;
      out.push({ type: 'sound', name: 'ratchet' }, { type: 'say', lines: ['Holding it! Go, go, go!'] });
    }
    boost(l, RELAY.rings, out);
    if (l.running && !l.solved) {
      l.clock -= dt * clockRate(l.tier);
      if (n.x > RELAY.exit) {
        l.solved = dt;
        l.running = false;
        out.push({ type: 'sound', name: 'bell' }, { type: 'say', lines: ['Through! Brilliant!'] });
      } else if (l.clock <= 0) {
        out.push({ type: 'sound', name: 'thud' });
        retry(l, RELAY.switch - 60, 'Clunk! Try again, with more speed.', out);
        l.pointing = 0;
      }
    }
  } else if (!l.ghost) {
    if (n.x <= GHOST.portal + 30 && n.grounded) {
      l.ghost = true;
      l.drift = { x: 0, y: -160 };
      out.push({ type: 'sound', name: 'phase' }, { type: 'say', lines: ['You’re a neutrino! Steer with arrows or WASD.', 'Only lead can stop you.'] });
    } else if (n.x >= GHOST.wall - n.w / 2 - 1 && controls.direction > 0 && !l.bonked) {
      l.bonked = 3;
      out.push({ type: 'sound', name: 'thud' }, { type: 'say', lines: ['Solid rock. Try the neutrino portal behind you!'] });
    }
    l.bonked = Math.max(0, l.bonked - dt);
  }

  if (l.solved) {
    l.solved += dt;
    if (l.room === 'muon' && l.solved > 2.4) out.push({ type: 'room', next: 'relay' });
    if (l.room === 'relay' && l.solved > 2.2) out.push({ type: 'room', next: 'neutrino' });
    if (l.room === 'neutrino' && l.solved > 5.5) out.push({ type: 'done' });
  }
  return out;
}
