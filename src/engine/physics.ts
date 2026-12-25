/** Deterministic platformer physics. (x, y) is the point between the feet; no DOM, no randomness. */
export interface Solid { x: number; y: number; w: number; h: number; oneWay?: boolean } // oneWay: land on top only

export interface Body {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number;
  grounded: boolean;
  coyote: number;      // seconds left to still jump after leaving a ledge
  buffer: number;      // seconds left that an early jump press is remembered
}

export interface Controls { direction: number; jumpPressed: boolean; jumpHeld: boolean; maxSpeed?: number; jumpScale?: number; gravity?: number }

export const ACCEL = 2200;
export const MAX_SPEED = 310;
export const GRAVITY = 1900;
export const JUMP_SPEED = 800;
export const MAX_FALL = 1100;
export const COYOTE = 0.12;
export const BUFFER = 0.12;

export interface StepResult { jumped: boolean; landedAt: number } // impact speed, 0 if no landing

export function makeBody(x: number, y: number, w: number, h: number): Body {
  return { x, y, vx: 0, vy: 0, w, h, grounded: true, coyote: 0, buffer: 0 };
}

const overlaps = (b: Body, s: Solid) =>
  b.x + b.w / 2 > s.x && b.x - b.w / 2 < s.x + s.w && b.y > s.y && b.y - b.h < s.y + s.h;

export function stepBody(b: Body, c: Controls, solids: readonly Solid[], dt: number): StepResult {
  const target = c.direction * (c.maxSpeed ?? MAX_SPEED);
  const change = ACCEL * dt;
  b.vx += Math.max(-change, Math.min(change, target - b.vx));

  b.coyote = b.grounded ? COYOTE : Math.max(0, b.coyote - dt);
  b.buffer = c.jumpPressed ? BUFFER : Math.max(0, b.buffer - dt);
  let jumped = false;
  if (b.buffer > 0 && b.coyote > 0) {
    b.vy = -JUMP_SPEED * (c.jumpScale ?? 1);
    b.buffer = b.coyote = 0;
    jumped = true;
  }
  // releasing early cuts the rise short
  if (!c.jumpHeld && b.vy < -JUMP_SPEED * 0.45) b.vy = -JUMP_SPEED * 0.45;
  b.vy = Math.min(MAX_FALL, b.vy + (c.gravity ?? GRAVITY) * dt);

  b.x += b.vx * dt;
  for (const s of solids) {
    if (s.oneWay || !overlaps(b, s)) continue;
    b.x = b.vx > 0 ? s.x - b.w / 2 : s.x + s.w + b.w / 2;
    b.vx = 0;
  }

  const impact = b.vy;
  const oldY = b.y;
  const wasGrounded = b.grounded;
  b.y += b.vy * dt;
  b.grounded = false;
  for (const s of solids) {
    if (!overlaps(b, s) || (s.oneWay && (b.vy <= 0 || oldY > s.y + 1))) continue;
    if (b.vy > 0) { b.y = s.y; b.grounded = true; } else b.y = s.y + s.h + b.h;
    b.vy = 0;
  }
  return { jumped, landedAt: !wasGrounded && b.grounded ? impact : 0 };
}
