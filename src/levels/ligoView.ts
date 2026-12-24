/** Draws a Level 3 room. The hall is the concept frame with its figures removed (see tools/make_ligo_plate.mjs). */
import { walking } from '../game/buddy';
import {
  amplitude, CHASM, CHIRP, FLOOR, gapWidth, lift, ligoFloors, ligoSpot, ligoTarget, MIRRORS, onCrest,
  squeeze, strutBottom, type Ligo,
} from '../game/ligo';
import { drawBubble } from '../engine/dialogue';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { drawNewton } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { box, circle, flat, poly, type Ctx } from './art';
import { badge, drawKey } from './londonView';

const K = 1280 / 1344; // frame pixels to game units
const art = {} as Record<'hall' | 'cart' | 'mirror', HTMLImageElement>;

export async function loadLigo(): Promise<void> {
  await Promise.all((['hall', 'cart', 'mirror'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}ligo/${name}.${name === 'hall' ? 'jpg' : 'png'}`;
    await img.decode();
    art[name] = img;
  }));
}

/** Ripples spreading from the pair in the window, and light circling each hole: faster as they close. */
function window_(ctx: Ctx, l: Ligo): void {
  const urgency = l.chirping ? Math.min(1, l.chirping / CHIRP.merge) : 0;
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(640, 337, 198, 118, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const t = (l.phase + i / 4) % 1;
    ctx.strokeStyle = `rgba(${i % 2 ? '255,112,166' : '255,209,102'},${(1 - t) * (0.4 + urgency * 0.4)})`;
    ctx.lineWidth = 3 + urgency * 4;
    ctx.beginPath();
    ctx.ellipse(642, 337, 40 + t * 210, 22 + t * 122, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [x, y, dir] of [[590, 320, 1], [686, 351, -1]]) {
    for (let i = 0; i < 3; i++) {
      const a = l.phase * 7 * dir + i * 2.1;
      ctx.strokeStyle = 'rgba(255,230,190,0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, 32 + i * 9, 17 + i * 5, -0.2, a, a + 1.5);
      ctx.stroke();
    }
  }
  if (urgency > 0.6) flat(ctx, 400, 200, 480, 280, `rgba(255,190,220,${(urgency - 0.6) * 0.7 * (0.5 + 0.5 * Math.sin(l.phase * Math.PI * 2))})`);
  ctx.restore();
}

/** The structure under the far walkway, which the figures hid in the painting. */
function farWall(ctx: Ctx): void {
  box(ctx, 436, 486, 408, 110, '#343B5C', 3, 2);
  for (let x = 452; x < 830; x += 78) {
    box(ctx, x, 496, 62, 100, '#414A6E', 3, 6);
    flat(ctx, x + 8, 504, 6, 84, '#566190');
    for (const y of [506, 578]) circle(ctx, x + 50, y, 3, '#8A95BD', 1.5);
  }
  box(ctx, 428, 480, 424, 14, '#7C89AC', 3, 3);
  // railing in front of it
  for (const [color, width] of [[OUTLINE, 8], ['#A9B5D0', 3.5]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const y of [538, 560]) { ctx.moveTo(440, y); ctx.lineTo(840, y); }
    for (let x = 440; x <= 840; x += 80) { ctx.moveTo(x, 538); ctx.lineTo(x, FLOOR); }
    ctx.stroke();
  }
}

/** Height of the deck surface as drawn, at x. */
const surface = (l: Ligo, x: number) => FLOOR - lift(l, x) * amplitude(l);

/** One stretch of the segmented steel deck, bending with the ripple. */
function deck(ctx: Ctx, l: Ligo, from: number, to: number): void {
  const a = Math.max(-10, from), b = Math.min(1290, to);
  if (b <= a) return;
  const xs: number[] = [];
  for (let x = a; x < b; x += 16) xs.push(x);
  xs.push(b);
  const band = (top: number, bottom: number) => [
    ...xs.flatMap((x) => [x, surface(l, x) + top]),
    ...[...xs].reverse().flatMap((x) => [x, surface(l, x) + bottom]),
  ];
  for (let x = Math.ceil(a / 200) * 200 + 40; x < b - 20; x += 200) box(ctx, x, surface(l, x) + 40, 22, 200, '#39415C', 3);
  poly(ctx, band(-4, 30), '#8392AF', 3.5);
  poly(ctx, band(-4, 3), '#B9C5D9');
  poly(ctx, band(30, 54), '#4C5877', 3.5);
  // the glowing mesh, which shows the space itself bending
  ctx.lineWidth = 2;
  for (let x = Math.ceil(a / 62) * 62; x < b; x += 62) {
    ctx.strokeStyle = `rgba(255,209,102,${0.3 + 0.5 * Math.max(0, lift(l, x))})`;
    ctx.beginPath();
    ctx.moveTo(x + 12, surface(l, x) - 1);
    ctx.lineTo(x - 12, surface(l, x) + 28);
    ctx.stroke();
    circle(ctx, x, surface(l, x) + 42, 3.5, '#9AA6C2', 1.5);
  }
  ctx.strokeStyle = 'rgba(120,240,255,0.45)';
  ctx.beginPath();
  for (const x of xs) ctx.lineTo(x, surface(l, x) + 13);
  ctx.stroke();
  // golden foam on the crests
  ctx.save();
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#FFE29A';
  ctx.lineWidth = l.room === 'chirp' ? 7 : 3;
  ctx.beginPath();
  let drawing = false;
  for (const x of xs) {
    if (!onCrest(l, x)) drawing = false;
    else if (drawing) ctx.lineTo(x, surface(l, x) - 5);
    else { ctx.moveTo(x, surface(l, x) - 5); drawing = true; }
  }
  ctx.stroke();
  ctx.restore();
}

/** The ceiling strip that shows the wave coming, like the painted one. */
function waveStrip(ctx: Ctx, l: Ligo): void {
  ctx.save();
  ctx.shadowColor = '#FFD166';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#FFF0C2';
  ctx.lineCap = 'round';
  for (const [scale, width] of [[1, 3.5], [-0.6, 2]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = 445; x <= 835; x += 5) {
      const envelope = Math.sin(((x - 445) / 390) * Math.PI);
      ctx.lineTo(x, 138 + Math.sin(((x - 640) / 60 - l.phase) * Math.PI * 2) * 22 * envelope * scale);
    }
    ctx.stroke();
  }
  for (const x of [445, 835]) circle(ctx, x, 138, 6, '#FFF0C2');
  ctx.restore();
  if (l.room === 'chasm') {
    const s = squeeze(l);
    const label = s > 0.95 ? 'SQUEEZE: JUMP!' : s < 0.05 ? 'STRETCH' : '';
    if (label) {
      box(ctx, 566, 166, 148, 28, s > 0.5 ? '#BFF5C8' : CREAM, 2.5, 9);
      text(ctx, label, 640, 181, 16);
    }
  }
}

function text(ctx: Ctx, value: string, x: number, y: number, size: number): void {
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function beam(ctx: Ctx, points: number[], time: number): void {
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.shadowColor = '#C77DFF';
  ctx.shadowBlur = 18;
  for (const [color, width] of [['#C77DFF', 8], ['#F6E6FF', 3]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width + Math.sin(time * 12) * 0.6;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** The dual sine meter over the vault: two waves that become one golden line. */
function meter(ctx: Ctx, l: Ligo): void {
  const matched = l.solved > 0 || Math.abs(l.offset) < MIRRORS.tolerance;
  box(ctx, 1066, 216, 208, 108, '#241F3D', 4, 14);
  for (const [color, shift] of [['#C77DFF', 0], [matched ? '#FFD166' : '#FF70A6', l.offset]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = matched ? 5 : 3;
    ctx.beginPath();
    for (let x = 0; x <= 184; x += 4) ctx.lineTo(1078 + x, 262 + Math.sin(x / 17 - l.time * 5 + shift) * 26);
    ctx.stroke();
  }
  box(ctx, 1082, 298, 176, 14, '#443C66', 0, 7);
  const filled = l.solved ? 1 : Math.min(1, l.locking / MIRRORS.needed);
  if (filled > 0.02) box(ctx, 1082, 298, 176 * filled, 14, '#FFD166', 0, 7);
  if (l.solved) {
    ctx.save();
    ctx.shadowColor = '#FFD166';
    ctx.shadowBlur = 40;
    ctx.strokeStyle = '#FFE29A';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(1180, 468, 30 + Math.sin(l.time * 6) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function mirrorRoom(ctx: Ctx, l: Ligo, newtonY: number): void {
  // cart, its handle, and Noor's mirror on its stand
  const left = l.cart - 85, top = FLOOR - 150;
  const glass: [number, number] = [left + 50, top + 56];
  const mx = MIRRORS.noor + l.notch * 4, my = surface(l, MIRRORS.noor) - 130;
  ctx.drawImage(art.mirror, mx - 44, my - 6, art.mirror.width * K, art.mirror.height * K);
  const lands: [number, number] = [mx, my + 48];
  beam(ctx, [741, 368, ...lands, ...glass], l.time);
  ctx.drawImage(art.cart, left, top - (FLOOR - surface(l, l.cart)) * 0.4, art.cart.width * K, art.cart.height * K);
  ctx.lineCap = 'round';
  for (const [color, width] of [[OUTLINE, 11], ['#C3CCDC', 5]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(left + 14, top + 42);
    ctx.quadraticCurveTo(left - 6, top + 26, l.cart - MIRRORS.grip + 26, newtonY - 78);
    ctx.stroke();
  }
  circle(ctx, ...glass, 7 + Math.sin(l.time * 9) * 1.5, '#F6E6FF');
  meter(ctx, l);
  box(ctx, mx - 46, FLOOR - 190, 92, 28, CREAM, 2.5, 9);
  text(ctx, 'R: mirror', mx, FLOOR - 175, 15);
}

function chirpRoom(ctx: Ctx, l: Ligo): void {
  // the latch on its post
  const y = surface(l, CHIRP.latch);
  box(ctx, CHIRP.latch - 9, y - 56, 18, 56, '#5B6787', 3, 4);
  if (!l.chirping && !l.solved) box(ctx, CHIRP.latch - 20, y - 82, 40, 28, '#F2B84B', 3, 7);
  // the Chirp Bell, high above the last segment
  const { x, y: by } = CHIRP.bell;
  flat(ctx, x - 3, 0, 6, by - 56, '#2B2633');
  ctx.save();
  ctx.translate(x, by - 52);
  if (l.solved) ctx.rotate(Math.sin(l.time * 16) * 0.3 * Math.max(0, 1 - l.solved / 4));
  poly(ctx, [-10, 0, 10, 0, 24, 14, 28, 40, 40, 52, -40, 52, -28, 40, -24, 14], '#F2B84B', 4);
  flat(ctx, -16, 12, 7, 28, 'rgba(255,240,200,0.8)');
  circle(ctx, 0, 58, 9, '#B97A2F', 3);
  ctx.restore();
  if (l.solved) drawKey(ctx, x - 120, by + 20 + Math.sin(l.time * 4) * 8, 1.6, '#C77DFF');
  if (l.chirping && !l.solved) {
    const left = Math.max(0, 1 - l.chirping / CHIRP.merge);
    box(ctx, 540, 166, 200, 22, '#241F3D', 3, 8);
    if (left > 0.03) box(ctx, 544, 170, 192 * left, 14, left > 0.3 ? '#C77DFF' : '#FF6B57', 0, 6);
    box(ctx, 592, 192, 96, 22, CREAM, 2, 7);
    text(ctx, 'MERGER IN', 640, 204, 13);
  }
}

export function drawLigo(ctx: Ctx, l: Ligo, speech: string, modern: number): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.hall, 0, 0, 1280, 720);
  window_(ctx, l);
  farWall(ctx);
  // the space under the deck
  const under = ctx.createLinearGradient(0, FLOOR - 4, 0, 720);
  under.addColorStop(0, '#2C3150');
  under.addColorStop(1, '#141225');
  ctx.fillStyle = under;
  ctx.fillRect(0, FLOOR - 4, 1280, 724 - FLOOR);
  if (l.room === 'chasm') {
    // the pulsing laser chasm
    const w = gapWidth(l);
    for (let i = 0; i < 3; i++) beam(ctx, [CHASM.centre - w / 2, 668 + i * 16, CHASM.centre + w / 2, 668 + i * 16], l.time + i);
  }
  for (const [a, b] of ligoFloors(l)) deck(ctx, l, a, b);
  if (modern > 0.01) {
    // the modern lens draws the whole spacetime mesh
    ctx.save();
    ctx.globalAlpha = modern;
    flat(ctx, 0, 0, 1280, 720, 'rgba(0,229,255,0.07)');
    ctx.strokeStyle = 'rgba(120,240,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let y = 160; y <= 560; y += 50) {
      for (let x = 0; x <= 1280; x += 32) ctx[x ? 'lineTo' : 'moveTo'](x, y + lift(l, x + y) * 9);
    }
    for (let x = 0; x <= 1280; x += 64) {
      for (let y = 160; y <= 570; y += 32) ctx[y > 160 ? 'lineTo' : 'moveTo'](x + lift(l, x + y) * 9, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  const n = l.newton;
  const ride = n.grounded ? surface(l, n.x) - FLOOR : 0;
  const noorY = surface(l, l.noor.x);
  if (l.room === 'chirp') chirpRoom(ctx, l);
  drawNoor(ctx, {
    x: l.noor.x, y: noorY, facing: l.room === 'chirp' ? 1 : -1, time: l.time, airborne: false, walking: false,
    pointing: l.pointing > 0 || l.hint > 0 || l.solved > 0,
  });
  drawNewton(ctx, {
    x: n.x, y: n.y + ride, vy: n.vy, facing: n.facing, squash: n.squash, time: l.time,
    airborne: !n.grounded, walking: walking(n), startled: l.startled > 0,
  });
  if (l.room === 'mirrors') mirrorRoom(ctx, l, n.y + ride);
  if (l.room === 'chasm') {
    // the strut that dips while space is stretched
    const bottom = strutBottom(l);
    box(ctx, CHASM.centre - 16, -10, 32, bottom - 10, '#4A556E', 4);
    box(ctx, CHASM.centre - 40, bottom - 26, 80, 26, '#F2B84B', 3.5, 6);
    for (const dx of [-30, -2, 26]) poly(ctx, [CHASM.centre + dx - 6, bottom - 3, CHASM.centre + dx + 4, bottom - 23, CHASM.centre + dx + 14, bottom - 23, CHASM.centre + dx + 4, bottom - 3], '#2B2633');
  }
  waveStrip(ctx, l);
  drawParticles(ctx);

  if (l.hint > 0) {
    const t = ligoTarget(l);
    const ty = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [t.x - 16, ty - 24, t.x + 16, ty - 24, t.x, ty + 2], '#FF6B57', 3);
  }
  const s = ligoSpot(l);
  if (s) badge(ctx, s.x, s.y, s.label);
  if (speech.startsWith('N: ')) drawBubble(ctx, n.x, n.y - 160, speech.slice(3));
  else drawBubble(ctx, Math.max(120, Math.min(1160, l.noor.x)), noorY - NOOR_HEIGHT - 4, speech);
}
