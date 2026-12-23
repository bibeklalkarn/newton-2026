import { celShape, circlePath, ellipsePath, limb, OUTLINE, roundedRectPath, shape, stroke } from '../engine/renderer';
import type { RigPose } from '../types';

const jacket = '#2EC4B6';
const seam = '#1E9B8F';
const skin = '#B67B56';
const hair = '#2E2228';
const coral = '#FF6B57';
const cyan = '#B8F2FF';

const coat = new Path2D('M-5 -51 Q-10 -50 -11 -42 Q-11 -32 -15 -23 Q-9 -19 1 -21 L3 -24 L4 -21 Q11 -21 14 -24 Q10 -37 10 -44 Q9 -50 4 -51 Z');
const face = new Path2D('M-9 -73 Q-7 -80 3 -79 Q13 -79 13 -68 Q13 -65 15 -63 Q16 -61 13 -61 Q12 -54 6 -53 Q-1 -52 -6 -59 Q-11 -58 -12 -63 Q-13 -67 -9 -67 Z');
const fringe = new Path2D('M-9 -64 Q-16 -69 -11 -77 Q-8 -83 0 -82 Q10 -84 14 -76 Q16 -71 12 -70 Q8 -70 5 -76 Q4 -71 -1 -69 L0 -72 Q-2 -68 -6 -67 L-7 -63 Z');
const tail = new Path2D('M1 0 C-3 -7 -12 -6 -12 4 C-12 10 -10 16 -15 19 C-10 21 -6 18 -5 14 Q-4 16 -5 18 C2 14 -3 5 2 4 Z');
const sneaker = new Path2D('M-4 -7 Q-2 -8 0 -6 L2 -7 Q3 -5 6 -4 Q10 -4 10 -1.7 Q9 0 4 0 L-4 0 Q-6 -1 -4 -7 Z');
const sole = new Path2D('M-6 -3 Q0 -1 11 -3 L11 1 H-6 Z');
const laces = new Path2D('M1 -5.5 l-1.4 1.3 M3 -4.8 l-1.2 1.1');
const screen = roundedRectPath(-7, -5.5, 14, 11, 1.4);
const trace = new Path2D('M-5 1 H-3 Q-2.2 1 -1.5 -2.4 Q-1 -4 0 0 T2 2 Q2.6 0 3.5 0 H5');

export function drawNoor(ctx: CanvasRenderingContext2D, pose: RigPose): void {
  const { time, facing, scale = 1 } = pose;
  const breath = Math.sin(time * 2.15);
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.scale(facing * scale, scale);

  limb(ctx, [[5, -24], [8, -15], [7, -6]], 5.6, '#23304C', 1);
  limb(ctx, [[-5, -24], [-5, -15], [-9, -6]], 6.4, '#23304C', 1);
  for (const heel of [7, -9]) {
    ctx.save();
    ctx.translate(heel, 0);
    celShape(ctx, sneaker, '#F6F8FF', '#C0DDE1', sole, 1.2);
    stroke(ctx, laces, 0.85, seam);
    ctx.restore();
  }

  ctx.translate(0, breath * 0.65);
  ctx.save();
  ctx.translate(-4, -51);
  ctx.rotate(0.12 * Math.sin(time * 2.7 - 0.7));
  shape(ctx, new Path2D('M1 -2 C-5 -4 -10 5 -16 3 Q-16 6 -12 7 L-14 9 Q-8 10 -4 5 Q-1 1 2 1 Z'), coral, 1.1);
  ctx.restore();

  limb(ctx, [[7, -46], [13, -37], [16, -36]], 5.2, seam, 1);
  celShape(ctx, coat, jacket, seam, new Path2D('M-9 -51 Q-4 -43 -8 -36 Q-10 -28 -11 -25 Q2 -22 15 -27 L16 -18 H-17 V-52 Z'), 1.35);
  shape(ctx, new Path2D('M-2 -50 L7 -50 L4 -35 Z'), '#FFE6A7', 1);
  stroke(ctx, new Path2D('M-4 -48 l-2 5 3 1 -1.5 2 L4 -34 L2 -25 M-11 -30 l5 1 q-1 5 -6 3'), 1);
  shape(ctx, new Path2D('M-4 -58 L5 -57 L6 -50 Q1 -46 -4 -51 Z'), skin, 1);
  shape(ctx, new Path2D('M-6 -53 Q1 -50 7 -54 L9 -50 Q4 -46 -2 -48 Q-6 -49 -6 -53 Z'), coral, 1.2);

  ctx.save();
  ctx.translate(0, -53);
  ctx.rotate(0.022 * Math.sin(time * 1.7));
  ctx.translate(0, 53);
  ctx.save();
  ctx.translate(-10, -74);
  ctx.rotate(0.13 * Math.sin(time * 2.45));
  celShape(ctx, tail, hair, '#593D45', new Path2D('M-13 -3 Q-4 -3 -7 7 Q-9 13 -8 15 Q-11 13 -10 7 Z'), 1.25);
  shape(ctx, ellipsePath(0, 1, 2.3, 4, -0.35), coral, 1);
  ctx.restore();

  celShape(ctx, face, skin, '#955E49', new Path2D('M-12 -77 L-7 -72 Q-9 -62 -3 -58 Q2 -53 11 -56 L10 -50 H-14 Z'), 1.3);
  shape(ctx, fringe, hair, 1.35);
  stroke(ctx, new Path2D('M-9 -74 Q-7 -79 0 -79'), 1.3, '#593D45');
  shape(ctx, circlePath(-8.4, -61.4, 1.15), '#FFE6A7', 0.8);
  stroke(ctx, new Path2D('M-2 -69 Q0 -70.6 2 -69.6 M7 -69.6 Q9 -70.5 10.5 -69.3'), 1.1);
  const eyeHeight = Math.min(1, Math.abs(time % 4.7 - 3.2) / 0.105);
  for (const x of [1, 9]) {
    shape(ctx, ellipsePath(x, -66.5, 1.3, 0.4 + eyeHeight * 1.55), OUTLINE, 0);
    if (eyeHeight > 0.65) shape(ctx, circlePath(x + 0.35, -67.2, 0.38), '#FFF8EC', 0);
  }
  stroke(ctx, new Path2D('M3 -59 Q6.2 -56.5 9 -59.8'), 1.15);
  ctx.restore();

  ctx.save();
  ctx.translate(12, -37);
  ctx.rotate(-0.19 + breath * 0.025);
  const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 13);
  halo.addColorStop(0, `rgba(104,231,255,${0.45 + 0.2 * Math.sin(time * 3)})`);
  halo.addColorStop(1, 'rgba(104,231,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(-13, -13, 26, 26);
  shape(ctx, roundedRectPath(-8.5, -7, 17, 14, 2.4), '#36546A', 1.3);
  shape(ctx, screen, cyan, 0);
  stroke(ctx, trace, 1, '#269CAE');
  ctx.restore();

  // The near cuff overlaps the bezel and the thumb hooks around its edge.
  shape(ctx, new Path2D('M0 -35 Q2 -37 4 -38 Q6 -38 5 -36 L7 -36 Q9 -35 7 -33 Q4 -30 1 -31 Z'), skin, 1.1);
  shape(ctx, new Path2D('M-9 -47 Q-13 -46 -12 -40 L-10 -34 Q-9 -31 -6 -31 L2 -31 Q4 -34 1 -37 L-5 -37 L-5 -43'), jacket, 1.25);
  stroke(ctx, new Path2D('M-1 -36.8 Q1 -34.5 0 -31.5'), 1, seam);
  ctx.restore();
}
