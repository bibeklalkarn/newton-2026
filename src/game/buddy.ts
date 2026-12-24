/** Noor's movement: walk toward a spot, and hop in a scripted arc when it is on another level. */
import { MAX_SPEED, stepBody, type Body, type Solid } from '../engine/physics';

export const NOOR_SIZE = { w: 44, h: 128 };
export const NEWTON_SIZE = { w: 48, h: 138 };

export interface Actor extends Body { facing: 1 | -1; squash: number }
export interface Leap { t: number; fromX: number; fromY: number; toX: number; toY: number; height: number }

export function makeActor(x: number, y: number, size: { w: number; h: number }, facing: 1 | -1 = 1): Actor {
  return { x, y, vx: 0, vy: 0, ...size, grounded: true, coyote: 0, buffer: 0, facing, squash: 0 };
}

export const walking = (a: Actor) => a.grounded && Math.abs(a.vx) > MAX_SPEED * 0.1;

export function animate(a: Actor, direction: number, jumped: boolean, landedAt: number, dt: number): void {
  if (direction) a.facing = direction > 0 ? 1 : -1;
  a.squash += (0 - a.squash) * Math.min(1, dt * 12);
  if (jumped) a.squash = 0.12;
  if (landedAt > 200) a.squash = -Math.min(0.16, landedAt / 6000);
}

export function leapTo(a: Actor, toX: number, toY: number, height = 120): Leap {
  a.vx = a.vy = 0;
  a.facing = toX >= a.x ? 1 : -1;
  return { t: 0, fromX: a.x, fromY: a.y, toX, toY, height };
}

/** Advance a scripted arc; true on the frame it lands. */
export function stepLeap(a: Actor, leap: Leap, seconds: number, dt: number): boolean {
  leap.t = Math.min(1, leap.t + dt / seconds);
  a.x = leap.fromX + (leap.toX - leap.fromX) * leap.t;
  a.y = leap.fromY + (leap.toY - leap.fromY) * leap.t - Math.sin(Math.PI * leap.t) * leap.height;
  a.vy = leap.t < 0.5 ? -1 : 1;
  a.grounded = leap.t === 1;
  if (leap.t < 1) return false;
  a.vy = 0;
  a.squash = -0.12;
  return true;
}

export function walkTo(a: Actor, goal: number, lookAt: number, solids: readonly Solid[], dt: number): void {
  const gap = goal - a.x;
  const moving = Math.abs(a.vx) > 1;
  const direction = Math.abs(gap) > (moving ? 12 : 50) ? Math.sign(gap) * Math.min(1, Math.abs(gap) / 90) : 0;
  const ahead = a.x + Math.sign(direction) * 24;
  const supported = solids.some((s) => Math.abs(s.y - a.y) < 1 && ahead >= s.x && ahead <= s.x + s.w);
  const move = supported ? direction : 0;
  const { landedAt } = stepBody(a, { direction: move, jumpPressed: false, jumpHeld: false }, solids, dt);
  animate(a, move, false, landedAt, dt);
  if (!move) a.facing = lookAt >= a.x ? 1 : -1;
}
