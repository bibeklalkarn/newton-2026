/** The red ball of Room 1C. The aiming dots and the real shot run this same step, so they always agree. */
export interface Ball { x: number; y: number; vx: number; vy: number }

export const BALL_R = 18;
export const BALL_GRAVITY = 500;
const RESTITUTION = 0.88;

export const AWNING = { x: 300, y: 312, length: 165, min: 15, max: 55, snap: 5 };
export const DROP = { x: 392, y: 110, vy: 480 }; // spat out of a drainpipe
export const FENCE = { x: 1096, top: 372, bottom: 620 };
export const BUTTON = { x: 1171, y: 493, r: 44 };

export const awningEnd = (angle: number) => ({
  x: AWNING.x + Math.cos((angle * Math.PI) / 180) * AWNING.length,
  y: AWNING.y + Math.sin((angle * Math.PI) / 180) * AWNING.length,
});

function bounceSegment(b: Ball, ax: number, ay: number, bx: number, by: number, keep: number): boolean {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
  const nx = b.x - (ax + dx * t), ny = b.y - (ay + dy * t);
  const d = Math.hypot(nx, ny);
  if (d >= BALL_R || d === 0) return false;
  const ux = nx / d, uy = ny / d;
  b.x += ux * (BALL_R - d);
  b.y += uy * (BALL_R - d);
  const into = b.vx * ux + b.vy * uy;
  if (into >= 0) return false;
  b.vx -= (1 + keep) * into * ux;
  b.vy -= (1 + keep) * into * uy;
  return into < -60;
}

export type BallHit = 'none' | 'awning' | 'bounce' | 'button';

export function stepBall(b: Ball, angle: number, dt: number): BallHit {
  let hit: BallHit = 'none';
  for (let i = 0; i < 4; i++) {
    const h = dt / 4;
    b.vy += BALL_GRAVITY * h;
    b.x += b.vx * h;
    b.y += b.vy * h;
    const end = awningEnd(angle);
    if (bounceSegment(b, AWNING.x, AWNING.y, end.x, end.y, RESTITUTION)) hit = 'awning';
    if (bounceSegment(b, FENCE.x, FENCE.top, FENCE.x, FENCE.bottom, 0.5)) hit = 'bounce';
    if (bounceSegment(b, 0, 436, 445, 436, 0.35)) hit = 'bounce';
    if (bounceSegment(b, 760, 620, 1280, 620, 0.35)) hit = 'bounce';
    if (Math.hypot(b.x - BUTTON.x, b.y - BUTTON.y) < BUTTON.r + BALL_R) return 'button';
  }
  return hit;
}

/** Run a shot to its end and report whether it presses the button. */
export function trace(angle: number, onPoint?: (x: number, y: number, t: number) => void): boolean {
  const b = { ...DROP, vx: 0 };
  for (let t = 0; t < 4; t += 1 / 60) {
    if (stepBall(b, angle, 1 / 60) === 'button') return true;
    if (b.y > 760 || b.x > 1280) return false;
    onPoint?.(b.x, b.y, t);
  }
  return false;
}
