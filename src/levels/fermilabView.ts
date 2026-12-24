/** Draws a Level 2 room. The art is cut from the concept frame (see tools/make_fermilab_plate.mjs). */
import { walking } from '../game/buddy';
import { clockRate, fermiSpot, fermiTarget, FLOOR, GHOST, MUON, RELAY, roomEnd, TIERS, type Fermi, type Ring } from '../game/fermilab';
import { drawBubble } from '../engine/dialogue';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { drawNewton } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { box, cached, circle, flat, poly, type Ctx } from './art';
import { badge, drawKey } from './londonView';

const K = 1280 / 1344; // frame pixels to game units
const art = {} as Record<'view' | 'ceiling' | 'floor' | 'cave', HTMLImageElement>;

export async function loadFermilab(): Promise<void> {
  await Promise.all((['view', 'ceiling', 'floor', 'cave'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}fermilab/${name}.${name === 'cave' ? 'png' : 'jpg'}`;
    await img.decode();
    art[name] = img;
  }));
}

/** World x to screen x. Speed squeezes the distance ahead: length contraction you can see. */
type Camera = { x: (world: number) => number; squeeze: number };
let squeeze = 1;

function camera(l: Fermi): Camera {
  const fraction = TIERS[l.tier].c / TIERS[TIERS.length - 1].c;
  squeeze += (1 - 0.45 * fraction - squeeze) * 0.08;
  if (l.time < 0.05) squeeze = 1;
  if (l.room === 'neutrino') return { x: (w) => w, squeeze: 1 };
  const left = Math.max(0, Math.min(l.newton.x - 360 / squeeze, roomEnd(l.room) - 1280 / squeeze));
  return { x: (w) => (w - left) * squeeze, squeeze };
}

/** Repeat a strip across the screen, mirroring every other copy so the seams match. */
function strip(ctx: Ctx, img: HTMLImageElement, y: number, offset: number, scaleX: number): void {
  const w = img.width * K * scaleX, h = img.height * K;
  for (let i = Math.floor(offset / w); i * w - offset < 1280; i++) {
    ctx.save();
    ctx.translate(i * w - offset + (i & 1 ? w : 0), y);
    ctx.scale(i & 1 ? -1 : 1, 1);
    ctx.drawImage(img, 0, 0, w + 0.7, h);
    ctx.restore();
  }
}

function backdrop(ctx: Ctx, cam: Camera): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.view, 0, 0, 1280, 720);
  const offset = -cam.x(0);
  strip(ctx, art.floor, 500 * K, offset, cam.squeeze);
  strip(ctx, art.ceiling, 0, offset * 0.85, cam.squeeze);
}

/** The hologram grid on the far window: it bunches up as Newton speeds up. */
function warpGrid(ctx: Ctx, cam: Camera, modern: number): void {
  const strength = Math.min(1, (1 - cam.squeeze) * 2.4 + modern * 0.8);
  if (strength < 0.03) return;
  ctx.save();
  ctx.globalAlpha = strength * 0.75;
  ctx.strokeStyle = '#8CF3FF';
  ctx.shadowColor = '#3FE0FF';
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  const width = 420 * cam.squeeze, left = 1230 - width;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const x = left + (width * i) / 8;
    ctx.moveTo(x, 205);
    ctx.quadraticCurveTo(x + (i - 4) * 9, 335, x, 465);
  }
  for (let i = 0; i <= 5; i++) {
    const y = 205 + i * 52;
    ctx.moveTo(left, y);
    ctx.quadraticCurveTo(left + width / 2, y + (i - 2.5) * 16, 1230, y);
  }
  ctx.stroke();
  ctx.restore();
}

function ring(ctx: Ctx, cam: Camera, r: Ring, used: boolean, time: number): void {
  const x = cam.x(r.x), y = r.base - 195;
  if (x < -60 || x > 1340) return;
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3 + r.x) * 3);
  ctx.scale(Math.max(0.6, cam.squeeze), 1);
  ctx.globalAlpha = used ? 0.4 : 1;
  ctx.shadowColor = '#FFD43B';
  ctx.shadowBlur = 22;
  for (const [color, width] of [['#FFD43B', 11], ['#FFF6C2', 4]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 50, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#FFE066';
  ctx.lineWidth = 6;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const dx of [-12, 3]) {
    ctx.beginPath();
    ctx.moveTo(dx, -13);
    ctx.lineTo(dx + 11, 0);
    ctx.lineTo(dx, 13);
    ctx.stroke();
  }
  ctx.restore();
}

function puddle(ctx: Ctx, x: number, s: number): void {
  ctx.save();
  ctx.translate(x, FLOOR + 6);
  ctx.scale(s, 1);
  const p = new Path2D('M-58 2 Q-62 -10 -30 -9 Q-10 -18 8 -10 Q44 -14 56 -2 Q66 10 34 11 Q16 20 -8 11 Q-50 14 -58 2 Z');
  ctx.fillStyle = '#7B4B94';
  ctx.strokeStyle = '#3C2349';
  ctx.lineWidth = 3;
  ctx.fill(p);
  ctx.stroke(p);
  circle(ctx, -18, -3, 6, 'rgba(225,190,245,0.55)');
  circle(ctx, 72, 8, 6, '#7B4B94', 2.5);
  ctx.restore();
}

/** A striped pipe hanging from the ceiling: fine to walk under, painful to jump into. */
function hangingPipe(ctx: Ctx, x: number, bottom: number): void {
  box(ctx, x - 17, 150, 34, bottom - 150, '#6E7684');
  flat(ctx, x - 10, 152, 7, bottom - 156, '#AEB6C2');
  box(ctx, x - 24, bottom - 40, 48, 40, '#F2B84B', 3, 6);
  for (const dx of [-18, 2]) poly(ctx, [x + dx, bottom - 3, x + dx + 12, bottom - 37, x + dx + 22, bottom - 37, x + dx + 10, bottom - 3], '#2B2633');
}

/** A blast door; `shut` 0 is fully raised, 1 reaches the floor. */
function blastDoor(ctx: Ctx, x: number, shut: number, label: string): void {
  const bottom = 190 + (FLOOR - 190) * shut;
  for (const dx of [-42, 30]) box(ctx, x + dx, 170, 14, FLOOR - 170, '#3A4256', 3, 4);
  box(ctx, x - 30, 150, 60, bottom - 150, '#77839A', 4, 6);
  for (let y = bottom - 46; y > 190; y -= 62) box(ctx, x - 22, y, 44, 10, '#4A5568', 2);
  box(ctx, x - 30, bottom - 18, 60, 18, '#F2B84B', 3, 3);
  box(ctx, x - 48, 132, 96, 34, CREAM, 3, 8);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, 150);
}

function orb(ctx: Ctx, x: number, y: number, time: number): void {
  ctx.save();
  ctx.shadowColor = '#3FE0FF';
  ctx.shadowBlur = 26;
  circle(ctx, x, y, 19 + Math.sin(time * 9) * 1.5, '#5BE9FF', 3);
  circle(ctx, x - 6, y - 6, 6, '#F2FEFF');
  ctx.restore();
}

/** Life ring round the orb clock, and a stopwatch whose hand slows with speed. */
function stopwatch(ctx: Ctx, x: number, y: number, hand: number, left: number, rate: number): void {
  ctx.save();
  ctx.shadowColor = '#6BF0FF';
  ctx.shadowBlur = 16;
  ctx.lineCap = 'round';
  circle(ctx, x, y, 34, 'rgba(20,40,70,0.75)');
  box(ctx, x - 7, y - 48, 14, 12, '#BFFBFF', 2.5);
  ctx.strokeStyle = 'rgba(190,250,255,0.35)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = left > 0.3 ? '#6BF0FF' : '#FF6B57';
  ctx.beginPath();
  ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left));
  ctx.stroke();
  ctx.strokeStyle = '#FFF8EC';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(hand) * 23, y - Math.cos(hand) * 23);
  ctx.stroke();
  ctx.font = `700 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  box(ctx, x + 40, y - 13, 70, 26, CREAM, 2, 8);
  ctx.shadowBlur = 0;
  ctx.fillStyle = OUTLINE;
  ctx.fillText(`×${rate.toFixed(2)}`, x + 75, y + 1);
  ctx.restore();
}

/** The painted cave and door at the end of the track. */
function cave(ctx: Ctx, cam: Camera, socket: number): void {
  const s = Math.max(0.7, cam.squeeze);
  const x = cam.x(socket) - 192 * K * s;
  if (x < 1280) ctx.drawImage(art.cave, x, 0, art.cave.width * K * s, 720);
}

function muonRoom(ctx: Ctx, l: Fermi, cam: Camera): void {
  cave(ctx, cam, MUON.socket);
  for (const x of MUON.puddles) puddle(ctx, cam.x(x), cam.squeeze);
  for (const x of MUON.pipes) hangingPipe(ctx, cam.x(x), MUON.pipeBottom);
  // the dispenser
  const d = cam.x(MUON.dispenser);
  box(ctx, d - 26, FLOOR - 52, 52, 52, '#77839A', 3, 8);
  box(ctx, d - 36, FLOOR - 66, 72, 18, '#4A5568', 3, 8);
  if (!l.holding && !l.solved) orb(ctx, d, FLOOR - 92 + Math.sin(l.time * 3) * 4, l.time);
  if (l.solved) orb(ctx, cam.x(MUON.socket), FLOOR - 120, l.time);
}

function relayRoom(ctx: Ctx, l: Fermi, cam: Camera): void {
  for (const step of RELAY.steps) {
    const x = cam.x(step.x), w = step.w * cam.squeeze;
    for (const px of [x + 14, x + w - 26]) box(ctx, px, step.y + 10, 12, FLOOR - step.y - 10, '#3A4256', 3);
    box(ctx, x, step.y, w, step.h, '#8D99AE', 3, 6);
    flat(ctx, x + 6, step.y + 12, w - 12, 4, '#00E5FF');
  }
  // Noor's switch
  const s = cam.x(RELAY.switch);
  box(ctx, s - 18, FLOOR - 62, 36, 62, '#4A5568', 3, 6);
  circle(ctx, s, FLOOR - 68, l.running ? 11 : 14, l.running ? '#52FFA8' : '#E84A4A', 3);
  blastDoor(ctx, cam.x(RELAY.door1), l.running || l.solved ? 0.08 : 1, l.running ? 'HELD' : 'DOOR 1');
  // door 2 sinks as its lock runs out: the gap left is the time left
  blastDoor(ctx, cam.x(RELAY.door2), l.solved ? 0.2 : l.running ? Math.min(1, 1 - 0.8 * (l.clock / RELAY.lock)) : 0.2, 'DOOR 2');
}

/** Faceted rock in the painted cave's browns, inked like the rest of the art. Drawn once. */
const rockFace = cached((ctx) => {
  let seed = 11;
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const cols = 11, rows = 9, size = 100;
  const points = Array.from({ length: (cols + 1) * (rows + 1) }, (_, i) => [
    280 + (i % (cols + 1)) * size + (rand() - 0.5) * 70,
    -40 + Math.floor(i / (cols + 1)) * size * 0.92 + (rand() - 0.5) * 60,
  ]);
  const tones = ['#4A3128', '#573A2C', '#654330', '#725038', '#5E4031'];
  ctx.lineJoin = 'round';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * (cols + 1) + c;
      const quad = [points[i], points[i + 1], points[i + cols + 2], points[i + cols + 1]];
      const tone = tones[Math.floor(rand() * tones.length)];
      poly(ctx, quad.flat(), tone);
      // lit upper facet and an ink crack
      poly(ctx, [...quad[0], ...quad[1], (quad[0][0] + quad[2][0]) / 2, (quad[0][1] + quad[2][1]) / 2], 'rgba(255,214,170,0.09)');
      ctx.strokeStyle = 'rgba(30,18,22,0.55)';
      ctx.lineWidth = 1.5 + rand() * 3;
      ctx.beginPath();
      for (const [x, y] of quad.slice(0, 3 + Math.floor(rand() * 2))) ctx.lineTo(x, y);
      ctx.stroke();
      for (let k = 0; k < 3; k++) circle(ctx, quad[0][0] + rand() * size, quad[0][1] + rand() * size, 1.5 + rand() * 3, 'rgba(30,18,22,0.35)');
    }
  }
});

function neutrinoRoom(ctx: Ctx, l: Fermi): void {
  const rock = new Path2D(`M${GHOST.wall} -10 L1290 -10 L1290 730 L${GHOST.wall} 730 L${GHOST.wall - 22} 610 L${GHOST.wall + 6} 500 L${GHOST.wall - 18} 380 L${GHOST.wall + 10} 250 L${GHOST.wall - 24} 140 Z`);
  ctx.save();
  ctx.clip(rock);
  rockFace(ctx);
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.stroke(rock);
  // the key's cavern
  const glow = ctx.createRadialGradient(GHOST.key.x, GHOST.key.y, 10, GHOST.key.x, GHOST.key.y, 110);
  glow.addColorStop(0, 'rgba(120,255,200,0.75)');
  glow.addColorStop(0.55, 'rgba(30,25,40,0.7)');
  glow.addColorStop(1, 'rgba(30,25,40,0)');
  circle(ctx, GHOST.key.x, GHOST.key.y, 110, 'rgba(20,16,28,0.35)');
  ctx.fillStyle = glow;
  ctx.fillRect(GHOST.key.x - 110, GHOST.key.y - 110, 220, 220);
  if (!l.solved) drawKey(ctx, GHOST.key.x, GHOST.key.y + Math.sin(l.time * 3) * 6, 1.6, '#6BF0FF');
  for (const b of GHOST.lead) {
    box(ctx, b.x, b.y - (b.y ? 0 : 10), b.w, b.h + (b.y ? 0 : 10), '#3C4254', 4, 8);
    flat(ctx, b.x + 8, b.y + 4, 9, b.h - 12, '#59617A');
    for (let y = b.y + 18; y < b.y + b.h - 8; y += 56) for (const dx of [14, b.w - 14]) circle(ctx, b.x + dx, y, 4, '#8E97B0', 1.5);
  }
  // the neutrino portal: the painted door, moved to this end of the room
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(GHOST.portal - 56, FLOOR - 292, 112, 296, [42, 42, 8, 8]);
  ctx.save();
  ctx.clip();
  ctx.drawImage(art.cave, 152, 326, 116, 308, GHOST.portal - 56, FLOOR - 292, 112, 296);
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = ctx.createRadialGradient(GHOST.portal, FLOOR - 150, 10, GHOST.portal, FLOOR - 150, 130);
  pulse.addColorStop(0, `rgba(82,255,168,${0.3 + Math.sin(l.time * 4) * 0.08})`);
  pulse.addColorStop(1, 'rgba(82,255,168,0)');
  ctx.fillStyle = pulse;
  ctx.fillRect(GHOST.portal - 130, FLOOR - 280, 260, 260);
  ctx.restore();
}

export function drawFermilab(ctx: Ctx, l: Fermi, speech: string, modern: number): void {
  const cam = camera(l);
  const n = l.newton;
  const x = cam.x(n.x);
  backdrop(ctx, cam);
  if (l.room !== 'neutrino') warpGrid(ctx, cam, modern);
  if (l.room === 'muon') muonRoom(ctx, l, cam);
  else if (l.room === 'relay') relayRoom(ctx, l, cam);
  else neutrinoRoom(ctx, l);
  if (modern > 0.01) flat(ctx, 0, 0, 1280, 720, `rgba(0,229,255,${0.07 * modern})`);

  const rings = l.room === 'muon' ? MUON.rings : l.room === 'relay' ? RELAY.rings : [];
  rings.forEach((r, i) => ring(ctx, cam, r, l.used.includes(i), l.time));

  const noorX = cam.x(l.noor.x);
  drawNoor(ctx, {
    x: noorX, y: l.noor.y, facing: l.noor.facing, time: l.time, airborne: false, walking: false,
    pointing: l.pointing > 0 || l.hint > 0 || l.solved > 0,
  });

  // speed streaks
  if (l.tier > 0 && !l.ghost) {
    ctx.strokeStyle = 'rgba(190,250,255,0.6)';
    ctx.lineCap = 'round';
    for (let i = 0; i < l.tier * 4; i++) {
      const len = 30 + ((i * 47) % 70);
      const sx = x - 40 - ((l.time * 700 + i * 83) % 220), sy = n.y - 12 - ((i * 37) % 130);
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - len, sy);
      ctx.stroke();
    }
  }

  ctx.save();
  if (l.ghost) {
    ctx.globalAlpha = 0.72;
    ctx.shadowColor = '#52FFA8';
    ctx.shadowBlur = 28;
  }
  drawNewton(ctx, {
    x, y: n.y, vy: n.vy, facing: n.facing, squash: n.squash, time: l.time,
    airborne: !n.grounded, walking: walking(n), startled: l.startled > 0,
  });
  ctx.restore();

  if (l.holding) orb(ctx, x + n.facing * 34, n.y - 66, l.time);
  if (l.holding || l.running) {
    const full = l.room === 'muon' ? MUON.life : RELAY.lock;
    stopwatch(ctx, x - 130, Math.max(225, n.y - 150), l.watch, l.clock / full, clockRate(l.tier));
  }
  drawParticles(ctx);

  if (l.hint > 0) {
    const t = fermiTarget(l);
    const tx = Math.max(40, Math.min(1240, cam.x(t.x))), ty = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [tx - 16, ty - 24, tx + 16, ty - 24, tx, ty + 2], '#FF6B57', 3);
  }
  const s = fermiSpot(l);
  if (s) badge(ctx, cam.x(s.x), s.y, s.label);
  // lines starting "N: " are Newton's; otherwise Noor's, pinned to the screen edge when she is off it
  if (speech.startsWith('N: ')) drawBubble(ctx, x, n.y - 160, speech.slice(3));
  else drawBubble(ctx, Math.max(120, Math.min(1160, noorX)), l.noor.y - NOOR_HEIGHT - 4, speech);
}
