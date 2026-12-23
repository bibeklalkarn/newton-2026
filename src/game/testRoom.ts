/** Milestone 1 flat test room: simulation only. Reports what happened; main.ts turns that into sound and sparks. */
import { makeBody, MAX_SPEED, stepBody, type Controls, type Solid } from '../engine/physics';

export const FLOOR_Y = 620;
export const PLATFORMS: Solid[] = [
  { x: 330, y: 520, w: 190, h: 24 },
  { x: 610, y: 420, w: 190, h: 24 },
  { x: 900, y: 330, w: 250, h: 24 },
];
export const SOLIDS: Solid[] = [
  { x: -100, y: FLOOR_Y, w: 1480, h: 100 },
  { x: -100, y: 0, w: 100, h: FLOOR_Y },
  { x: 1280, y: 0, w: 100, h: FLOOR_Y },
  ...PLATFORMS,
];
export const BELL = { x: 1080, y: 330 };

const HARD_LANDING = 800;
const LEAP_TIME = 0.55;

export type Event =
  | { type: 'jump' | 'land' | 'poof'; x: number; y: number }
  | { type: 'bell'; x: number; y: number };

function actor(x: number) {
  return { ...makeBody(x, FLOOR_Y, 40, 86), facing: 1 as 1 | -1, squash: 0 };
}
export type Actor = ReturnType<typeof actor>;

export function createRoom() {
  return {
    time: 0,
    newton: actor(150),
    noor: actor(80),
    startled: 0,
    pointing: 0,
    hint: 0,
    apart: 0,       // seconds Noor has been on a different level from Newton
    leap: null as null | { t: number; fromX: number; fromY: number; toX: number; toY: number },
  };
}
export type Room = ReturnType<typeof createRoom>;

export const nearBell = (room: Room) =>
  Math.abs(room.newton.x - BELL.x) < 60 && Math.abs(room.newton.y - BELL.y) < 10;

export function askHint(room: Room): void {
  room.hint = 4;
}

function animate(a: Actor, direction: number, jumped: boolean, landedAt: number, dt: number): void {
  if (direction) a.facing = direction > 0 ? 1 : -1;
  a.squash += (0 - a.squash) * Math.min(1, dt * 12);
  if (jumped) a.squash = 0.14;
  if (landedAt > 200) a.squash = -Math.min(0.2, landedAt / 5000);
}

function moveNoor(room: Room, dt: number, events: Event[]): void {
  const { noor, newton, leap } = room;
  if (leap) {
    // scripted hop between levels, so the buddy can never get stuck
    leap.t = Math.min(1, leap.t + dt / LEAP_TIME);
    noor.x = leap.fromX + (leap.toX - leap.fromX) * leap.t;
    noor.y = leap.fromY + (leap.toY - leap.fromY) * leap.t - Math.sin(Math.PI * leap.t) * 110;
    noor.grounded = false;
    if (leap.t === 1) {
      noor.grounded = true;
      noor.squash = -0.14;
      room.leap = null;
      events.push({ type: 'land', x: noor.x, y: noor.y });
    }
    return;
  }

  room.apart = newton.grounded && Math.abs(newton.y - noor.y) > 20 ? room.apart + dt : 0;
  if (room.apart > 0.5) {
    const under = SOLIDS.find((s) => s.y === newton.y && newton.x >= s.x && newton.x <= s.x + s.w) ?? SOLIDS[0];
    const toX = Math.max(under.x + 24, Math.min(under.x + under.w - 24, newton.x - newton.facing * 80));
    room.leap = { t: 0, fromX: noor.x, fromY: noor.y, toX, toY: newton.y };
    room.apart = 0;
    noor.vx = noor.vy = 0;
    noor.facing = toX >= noor.x ? 1 : -1;
    events.push({ type: 'jump', x: noor.x, y: noor.y });
    return;
  }

  // on a hint she heads for the bell, otherwise she trails Newton
  const hinting = room.hint > 0 && Math.abs(noor.y - BELL.y) < 10;
  const goal = hinting ? BELL.x - 80 : newton.x - newton.facing * 90;
  const gap = goal - noor.x;
  const moving = Math.abs(noor.vx) > 1;
  const direction = Math.abs(gap) > (moving ? 12 : 70) ? Math.sign(gap) * Math.min(1, Math.abs(gap) / 90) : 0;
  // stay on the current ledge rather than walking off it
  const ahead = noor.x + Math.sign(direction) * 24;
  const supported = SOLIDS.some((s) => s.y === noor.y && ahead >= s.x && ahead <= s.x + s.w);
  const controls = { direction: supported || newton.y > noor.y ? direction : 0, jumpPressed: false, jumpHeld: false };
  const { landedAt } = stepBody(noor, controls, SOLIDS, dt);
  animate(noor, controls.direction, false, landedAt, dt);
  if (!controls.direction) noor.facing = (hinting ? BELL.x : newton.x) >= noor.x ? 1 : -1;
}

export function updateRoom(room: Room, controls: Controls, interact: boolean, dt: number): Event[] {
  const events: Event[] = [];
  room.time += dt;
  room.startled = Math.max(0, room.startled - dt);
  room.pointing = Math.max(0, room.pointing - dt);
  room.hint = Math.max(0, room.hint - dt);

  const n = room.newton;
  const { jumped, landedAt } = stepBody(n, controls, SOLIDS, dt);
  animate(n, controls.direction, jumped, landedAt, dt);
  if (jumped) events.push({ type: 'jump', x: n.x, y: n.y });
  if (landedAt > 300) events.push({ type: 'land', x: n.x, y: n.y });
  if (landedAt > HARD_LANDING) room.startled = 0.7;

  if (interact && nearBell(room)) {
    room.startled = 0.9;
    room.pointing = 2.5;
    room.hint = 0;
    events.push({ type: 'bell', x: BELL.x, y: BELL.y - 70 });
  }
  moveNoor(room, dt, events);
  return events;
}

export const walking = (a: Actor) => a.grounded && Math.abs(a.vx) > MAX_SPEED * 0.1;
