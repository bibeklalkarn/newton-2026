import type { RigPose } from '../types';
import { celShape, circlePath, ellipsePath, limb, polyPath, roundedRectPath, shape, stroke, OUTLINE } from '../engine/renderer';

const COAT = '#6E3557';
const COAT_SHADE = '#4E233D';
const WIG = '#F6EFE4';
const WIG_SHADE = '#D8CFC2';
const CRAVAT = '#FFF8EC';
const TROUSERS = '#4B3E3D';
const SATCHEL = '#9E6B43';
const BRASS = '#F2B84B';
const SKIN = '#F1C3A0';
const SKIN_SHADE = '#D9A382';

/** Line width in rig units, about 4px on screen at scale 3.5. */
const LW = 1.2;

/** Sir Isaac Newton, ~48x86 units, (pose.x, pose.y) between the feet. */
export function drawNewton(ctx: CanvasRenderingContext2D, pose: RigPose): void {
  const { x, y, time, facing, scale = 1 } = pose;
  const breath = Math.sin(time * 2.2);
  const bob = breath * 0.7;
  const sway = Math.sin(time * 2.2 - 0.8) * 0.8;
  const blinking = time % 3.7 > 3.57;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(30,27,46,0.16)';
  ctx.fill(ellipsePath(0, 0.5, 22, 3.5));

  // Legs and buckled shoes stay planted while the body breathes
  for (const side of [-1, 1]) {
    limb(ctx, [[side * 6, -28], [side * 6.5, -6]], 6.5, TROUSERS, LW);
    limb(ctx, [[side * 6.5, -9], [side * 6.5, -6]], 4.6, CRAVAT, LW);
    const shoe = roundedRectPath(side * 6.5 - 5, -7, 13, 7, 3.5);
    shape(ctx, shoe, '#3A2E3F', LW);
    shape(ctx, roundedRectPath(side * 6.5 + 1, -6, 4.5, 3.5, 1), BRASS, 0.7);
  }

  ctx.translate(0, bob);

  // Back of wig
  const wigBack = new Path2D();
  for (const [cx, cy, r] of [[-13, -66, 8], [-15, -57, 7.5], [-12, -49, 6.5], [12, -66, 7], [13, -57, 6]] as const) {
    wigBack.addPath(circlePath(cx, cy, r));
  }
  stroke(ctx, wigBack, LW * 2);
  ctx.fillStyle = WIG_SHADE;
  ctx.fill(wigBack);

  // Rear arm
  limb(ctx, [[-9, -46], [-16, -35], [-15, -26]], 6.5, COAT_SHADE, LW);
  shape(ctx, circlePath(-15, -24, 3.2), SKIN_SHADE, LW);

  // Flared coat
  const coat = new Path2D();
  coat.moveTo(-10, -51);
  coat.quadraticCurveTo(0, -54, 10, -51);
  coat.quadraticCurveTo(12, -36, 19 + sway, -17);
  coat.quadraticCurveTo(10, -13, 3 + sway * 0.4, -18);
  coat.lineTo(0, -28);
  coat.lineTo(-3 + sway * 0.4, -18);
  coat.quadraticCurveTo(-10, -13, -19 + sway, -17);
  coat.quadraticCurveTo(-12, -36, -10, -51);
  coat.closePath();
  celShape(ctx, coat, COAT, COAT_SHADE, polyPath([[-30, -60], [-5, -60], [-9, -30], [-4, -5], [-30, -5]]), LW);

  // Gold trim and buttons
  stroke(ctx, polyPath([[0, -50], [0, -29]]), 0.9, BRASS);
  for (const by of [-42, -36, -30]) shape(ctx, circlePath(3.2, by, 1.5), BRASS, 0.7);

  // Satchel strap and bag
  limb(ctx, [[-9, -49], [12, -27]], 2.2, SATCHEL, 0.8);
  celShape(ctx, roundedRectPath(8, -29, 13, 12, 3), SATCHEL, '#7C5031', polyPath([[8, -21], [21, -23], [21, -17], [8, -17]]), LW);
  shape(ctx, roundedRectPath(8, -29, 13, 5.5, 2.5), '#B47D50', LW);
  shape(ctx, circlePath(14.5, -23.5, 1.3), BRASS, 0.7);

  // Cravat
  const cravat = new Path2D();
  cravat.moveTo(-6, -52);
  cravat.lineTo(6, -52);
  cravat.quadraticCurveTo(7, -46, 3, -46);
  cravat.quadraticCurveTo(4, -40, 0, -39);
  cravat.quadraticCurveTo(-4, -40, -3, -46);
  cravat.quadraticCurveTo(-7, -46, -6, -52);
  shape(ctx, cravat, CRAVAT, LW);

  // Head
  const head = ellipsePath(1, -64, 12.5, 13);
  celShape(ctx, head, SKIN, SKIN_SHADE, ellipsePath(-9, -59, 9, 13), LW);

  // Face
  for (const ex of [0, 8.5]) {
    if (blinking) {
      stroke(ctx, polyPath([[ex - 1.8, -64], [ex + 1.8, -64]]), 1);
    } else {
      ctx.fillStyle = OUTLINE;
      ctx.fill(ellipsePath(ex, -64, 1.5, 2.1));
      ctx.fillStyle = '#FFFFFF';
      ctx.fill(circlePath(ex + 0.5, -64.8, 0.55));
    }
    const brow = new Path2D();
    brow.moveTo(ex - 2.5, -68.2 - breath * 0.2);
    brow.quadraticCurveTo(ex, -70 - breath * 0.2, ex + 2.5, -68.2 - breath * 0.2);
    stroke(ctx, brow, 1);
  }
  const nose = new Path2D();
  nose.moveTo(5, -63);
  nose.quadraticCurveTo(10, -58, 4.5, -58);
  stroke(ctx, nose, 0.9);
  const smile = new Path2D();
  smile.moveTo(1, -55);
  smile.quadraticCurveTo(5, -52.5, 8.5, -55.5);
  stroke(ctx, smile, 1);
  ctx.fillStyle = 'rgba(232,110,100,0.3)';
  ctx.fill(ellipsePath(-3.5, -58, 2.6, 1.6));

  // Curled wig on top
  const curls = [[-11, -71, 6.5], [-5, -77, 7], [3, -78.5, 7], [10, -74.5, 6], [-13, -62, 5.5], [13, -68, 4]] as const;
  const wig = new Path2D();
  for (const [cx, cy, r] of curls) wig.addPath(circlePath(cx, cy, r));
  stroke(ctx, wig, LW * 2);
  ctx.fillStyle = WIG;
  ctx.fill(wig);
  for (const [cx, cy, r] of curls) {
    const curl = new Path2D();
    curl.arc(cx, cy, r * 0.5, 0.2, Math.PI * 1.25);
    stroke(ctx, curl, 1, WIG_SHADE);
  }

  // Front arm holding the brass compass
  limb(ctx, [[9, -46], [15, -36], [22, -39]], 6.5, COAT, LW);
  shape(ctx, roundedRectPath(18.5, -42.5, 4, 7, 1.5), CRAVAT, 0.8);
  shape(ctx, circlePath(25, -40, 3.3), SKIN, LW);
  shape(ctx, circlePath(27, -45, 6), BRASS, LW);
  shape(ctx, circlePath(27, -45, 4), CRAVAT, 0.7);
  const needle = Math.sin(time * 1.4) * 0.5 - 0.6;
  const nx = Math.cos(needle) * 3.4;
  const ny = Math.sin(needle) * 3.4;
  stroke(ctx, polyPath([[27, -45], [27 + nx, -45 + ny]]), 1.2, '#E84A4A');
  stroke(ctx, polyPath([[27, -45], [27 - nx, -45 - ny]]), 1.2, OUTLINE);

  ctx.restore();
}
