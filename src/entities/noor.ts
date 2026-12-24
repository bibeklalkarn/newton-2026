import type { RigPose } from '../types';
import { drawSprite, groundFrame } from './sprite';

export const NOOR_HEIGHT = 136;

/** Noor. */
export function drawNoor(ctx: CanvasRenderingContext2D, pose: RigPose): void {
  const { airborne, pointing } = pose;
  const name = airborne ? 'jump' : pointing ? 'point' : groundFrame('noor', pose);
  drawSprite(ctx, 'noor', name, NOOR_HEIGHT, pose);
}
