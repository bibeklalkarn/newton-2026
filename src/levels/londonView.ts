/** Draws a Level 1 room from its simulation state. */
import { BUTTON, DROP, AWNING, awningEnd, trace } from '../game/ball';
import { walking, type Actor } from '../game/buddy';
import { BALCONY, FLOOR_A, FLOOR_B, GATE, hintTarget, LEDGE, LEVER_X, PLANK, ROOF, SEESAW_A, SPARK, spot, STEPS, type Level } from '../game/london';
import { drawBubble } from '../engine/dialogue';
import { drawNewton } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE, stroke } from '../engine/renderer';
import { box, circle, flat, poly, type Ctx } from './art';
import { drawAwning, drawBall, drawDeckBridge, drawOrchardSky, drawPlate, drawPortal, pipe, scaffold, timber } from './londonBackdrop';

export function badge(ctx: Ctx, x: number, y: number, label: string): void {
  ctx.font = `700 17px ${FONT}`;
  const w = ctx.measureText(label).width + 52;
  box(ctx, x - w / 2, y - 16, w, 32, CREAM, 3, 10);
  box(ctx, x - w / 2 + 6, y - 11, 22, 22, '#F2B84B', 2, 5);
  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E', x - w / 2 + 17, y + 1);
  ctx.fillText(label, x + 14, y + 1);
}

function apple(ctx: Ctx, x: number, y: number): void {
  circle(ctx, x, y - 17, 17, '#F2B84B', 3);
  circle(ctx, x - 6, y - 23, 5, '#FFF0B5');
  stroke(ctx, new Path2D(`M${x} ${y - 33} q2 -8 9 -11`), 3);
}

/** A plank tipping on a triangle pivot; tilt > 0 drops the right end. */
function seesaw(ctx: Ctx, pivot: number, half: number, floor: number, tilt: number): void {
  poly(ctx, [pivot - 24, floor, pivot + 24, floor, pivot, floor - 34], '#746B86', 3);
  ctx.save();
  ctx.translate(pivot, floor - 36);
  ctx.rotate(tilt);
  box(ctx, -half, -7, half * 2, 14, '#B98049', 3, 6);
  ctx.restore();
}

function crate(ctx: Ctx, x: number, y: number): void {
  box(ctx, x - 30, y - 56, 60, 56, '#C98F52');
  stroke(ctx, new Path2D(`M${x - 30} ${y - 56} L${x + 30} ${y} M${x + 30} ${y - 56} L${x - 30} ${y}`), 3);
}

export function drawKey(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  box(ctx, -3, 0, 7, 30, '#D7DEE8', 2);
  box(ctx, 3, 18, 9, 5, '#D7DEE8', 2);
  box(ctx, 3, 26, 9, 5, '#D7DEE8', 2);
  poly(ctx, [0, -24, 14, -14, 14, 2, 0, 10, -14, 2, -14, -14], color, 2.5);
  ctx.restore();
}

function orchardProps(ctx: Ctx, l: Level): void {
  box(ctx, LEDGE.x, LEDGE.y, LEDGE.w, LEDGE.h, '#A99C8B', 3, 10);
  for (const x of [LEDGE.x + 30, LEDGE.x + LEDGE.w - 56]) box(ctx, x, LEDGE.y + LEDGE.h, 26, FLOOR_A - LEDGE.y - LEDGE.h, '#8E8173');
  const tilt = l.apple.placed ? -0.15 : 0.15;
  seesaw(ctx, SEESAW_A.pivot, SEESAW_A.half, FLOOR_A, tilt);
  // rope from the free end of the seesaw, over a beam, to the gate
  const top = GATE.y - l.gate * 250;
  stroke(ctx, new Path2D(`M${SEESAW_A.pivot + 110} ${FLOOR_A - 36 + tilt * 110} L${SEESAW_A.pivot + 110} 96 L${GATE.x + 20} 96 L${GATE.x + 20} ${top}`), 3);
  box(ctx, SEESAW_A.pivot + 90, 86, GATE.x - SEESAW_A.pivot - 20, 14, '#7A5138');
  box(ctx, GATE.x, top, GATE.w, GATE.h, '#A99C8B', 3, 6);
  for (let y = top + 34; y < top + GATE.h; y += 34) stroke(ctx, new Path2D(`M${GATE.x} ${y} h${GATE.w}`), 2);
  if (l.gate > 0) {
    ctx.save();
    ctx.translate(SPARK.x - 1041, 0);
    drawPortal(ctx, l.time, l.gate);
    ctx.restore();
  }
  if (!l.apple.held) apple(ctx, l.apple.x, l.apple.placed ? l.apple.y - 46 : l.apple.y);
}

function seesawProps(ctx: Ctx, l: Level): void {
  const c = l.crate;
  drawDeckBridge(ctx);
  for (const step of STEPS) {
    scaffold(ctx, step.x, step.y, step.w, FLOOR_B);
    timber(ctx, step.x, step.y, step.w, step.h);
  }
  if (c.state !== 'ledge') {
    stroke(ctx, new Path2D(`M${PLANK.pivot + PLANK.half - 30} 0 V${c.state === 'hanging' ? c.y - 56 : 250}`), 3);
  }
  // Noor's release lever on the balcony
  stroke(ctx, new Path2D(`M330 ${BALCONY.y} l${c.state === 'ledge' || c.state === 'hanging' ? -14 : 14} -44`), 7);
  circle(ctx, c.state === 'ledge' || c.state === 'hanging' ? 316 : 344, BALCONY.y - 46, 9, '#E84A4A', 3);
  const thrown = !!l.launch || l.exit > 0;
  seesaw(ctx, PLANK.pivot, PLANK.half, FLOOR_B, c.state === 'down' || thrown ? 0.27 : -0.27);
  crate(ctx, c.x, c.state === 'down' ? FLOOR_B - 8 : c.y);
}

function ricochetProps(ctx: Ctx, l: Level, modern: number): void {
  drawPortal(ctx, l.time * (l.won ? 3 : 1), l.won > 3 ? Math.max(0, 1 - (l.won - 3)) : 1);
  if (l.won) {
    ctx.save();
    ctx.shadowColor = '#8CFF9E';
    ctx.shadowBlur = 24;
    ctx.strokeStyle = '#8CFF9E';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(BUTTON.x, BUTTON.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // drainpipe spout and the rope that releases the ball
  pipe(ctx, [DROP.x - 70, -20, DROP.x - 70, 70, DROP.x, 70, DROP.x, DROP.y - 26]);
  stroke(ctx, new Path2D(`M${DROP.x - 70} 94 H${LEVER_X} V${ROOF.y - 120}`), 3);
  circle(ctx, LEVER_X, ROOF.y - 110, 12, '#F2B84B', 3);

  // the painted awning on its pole and brace
  const end = awningEnd(l.angle);
  pipe(ctx, [AWNING.x + 18, AWNING.y + 8, AWNING.x + 18, ROOF.y], 6);
  pipe(ctx, [AWNING.x + 18, ROOF.y - 34, (end.x + AWNING.x) / 2 + 20, (end.y + AWNING.y) / 2 + 14], 4);
  drawAwning(ctx, AWNING.x, AWNING.y, l.angle);

  if (!l.won) {
    // predicted path as dashes, like the concept frame: cream, or cyan in the modern lens
    ctx.save();
    ctx.lineCap = 'round';
    for (const [color, width] of [['rgba(60,35,45,0.45)', 8], [modern > 0.5 ? '#5BF0FF' : '#FFF4D6', 4.5]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash([14, 13]);
      ctx.lineDashOffset = -l.time * 30;
      ctx.beginPath();
      ctx.moveTo(DROP.x, DROP.y);
      trace(l.angle, (x, y) => ctx.lineTo(x, y));
      ctx.stroke();
    }
    ctx.restore();
    ctx.font = `700 16px ${FONT}`;
    box(ctx, AWNING.x - 62, AWNING.y - 16, 46, 26, CREAM, 2, 8);
    ctx.fillStyle = OUTLINE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${l.angle}°`, AWNING.x - 39, AWNING.y - 2);
  }
  const ball = l.ball ?? (l.won ? null : { x: DROP.x, y: DROP.y - 8 });
  if (ball) drawBall(ctx, ball.x, ball.y);
  // the portal sneezes out five keys
  if (l.won > 1.2 && l.won < 5) {
    const t = l.won - 1.2;
    ['#F2B84B', '#2EC4B6', '#9B7BEA', '#FF6B57', '#6BF0FF'].forEach((color, i) => {
      const a = -Math.PI * (0.2 + i * 0.15);
      drawKey(ctx, 1041 + Math.cos(a) * 260 * t, 503 + Math.sin(a) * 260 * t, 1.1, color);
    });
  }
}

const pose = (a: Actor, time: number) => ({
  x: a.x, y: a.y, vy: a.vy, facing: a.facing, squash: a.squash, airborne: !a.grounded, walking: walking(a), time,
});

export function drawLondon(ctx: Ctx, l: Level, bubble: string, modern: number): void {
  if (l.room === 'orchard') {
    drawOrchardSky(ctx, l.time);
    orchardProps(ctx, l);
  } else {
    drawPlate(ctx, l.time);
    if (l.room === 'seesaw') seesawProps(ctx, l);
    else ricochetProps(ctx, l, modern);
  }
  if (modern > 0.01) {
    ctx.save();
    ctx.globalAlpha = modern;
    flat(ctx, 0, 0, 1280, 720, 'rgba(0,229,255,0.07)');
    ctx.strokeStyle = 'rgba(0,200,230,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, 720); }
    for (let y = 0; y <= 720; y += 64) { ctx.moveTo(0, y); ctx.lineTo(1280, y); }
    ctx.stroke();
    ctx.restore();
  }

  const n = l.newton;
  if (l.noor) drawNoor(ctx, { ...pose(l.noor, l.time), pointing: l.pointing > 0 || (l.hint > 0 && !walking(l.noor)) });
  drawNewton(ctx, { ...pose(n, l.time), startled: l.startled > 0 });
  if (l.apple.held) apple(ctx, n.x + n.facing * 34, n.y - 56);
  drawParticles(ctx);

  if (l.hint > 0) {
    const t = hintTarget(l);
    const y = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [t.x - 16, y - 24, t.x + 16, y - 24, t.x, y + 2], '#FF6B57', 3);
  }
  const s = spot(l);
  if (s) badge(ctx, s.x, s.y, s.label);
  if (l.noor) drawBubble(ctx, l.noor.x, l.noor.y - NOOR_HEIGHT - 4, bubble);
  else drawBubble(ctx, n.x, n.y - 160, bubble);
}
