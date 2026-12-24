import type { RigPose } from '../types';
import { drawSprite, groundFrame } from './sprite';

export const NEWTON_HEIGHT = 148;
const FAST_FALL = 750; // virtual px/s; faster than landing an ordinary jump

/** Sir Isaac Newton. */
export function drawNewton(ctx: CanvasRenderingContext2D, pose: RigPose): void {
  const { airborne, vy = 0, startled } = pose;
  const name = startled || vy > FAST_FALL ? 'surprised'
    : airborne ? 'jump'
    : groundFrame('newton', pose);
  drawSprite(ctx, 'newton', name, NEWTON_HEIGHT, pose);
}
