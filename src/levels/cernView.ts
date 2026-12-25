/** Draws a Level 5 room. The cavern is the concept frame with its figures removed (see tools/make_cern_plate.mjs). */
import { walking } from '../game/buddy';
import {
  cernSpot, cernTarget, coneAt, FLOOR, PAD_REACH, SMASH, sparkAt, TRACK, VAULT, type Cern, type Pole,
} from '../game/cern';
import { drawBubble } from '../engine/dialogue';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { drawNewton } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { box, circle, flat, poly, type Ctx } from './art';
import { badge, drawKey } from './londonView';

const K = 1280 / 1344; // frame pixels to game units
const art = {} as Record<'cavern' | 'wall', HTMLImageElement>;

export async function loadCern(): Promise<void> {
  await Promise.all((['cavern', 'wall'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}cern/${name}.${name === 'cavern' ? 'jpg' : 'png'}`;
    await img.decode();
    art[name] = img;
  }));
}

const POLE: Record<Pole, string> = { N: '#E5484D', S: '#3B82F6' };
const RAINBOW = ['#00E5FF', '#FF5CA8', '#FFD166'];
const HUB = { x: 639, y: 386 };

function text(ctx: Ctx, value: string, x: number, y: number, size: number, color: string = OUTLINE): void {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** The sled ride down the tunnel. */
function coaster(ctx: Ctx, l: Cern): void {
  const d = l.distance, at = (x: number) => x - d + 420;
  flat(ctx, 0, 0, 1280, 720, 'rgba(14,18,34,0.55)');
  // tunnel ribs sweeping past
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(42,51,66,0.85)';
  for (let x = 1400 - ((d * 0.6) % 260); x > -200; x -= 260) {
    ctx.beginPath();
    ctx.ellipse(x, 360, 90, 420, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
  }
  flat(ctx, 0, TRACK.y + 30, 1280, 180, '#1B2233');
  // vents
  for (const [a, b] of TRACK.vents) {
    const x = at(a), w = b - a;
    if (x > 1300 || x + w < -20) continue;
    flat(ctx, x, TRACK.y + 22, w, 160, '#2A0E0E');
    for (let i = 0; i < w / 22; i++) {
      const h = 34 + Math.sin(l.time * 9 + i * 1.7) * 18;
      poly(ctx, [x + i * 22, 720, x + i * 22 + 11, 720 - h - 60, x + i * 22 + 22, 720], i % 2 ? '#FF6B35' : '#FFB703');
    }
  }
  // rail between the vents
  let start = -100;
  for (const [a, b] of [...TRACK.vents, [TRACK.end + 2000, 0]]) {
    const x = Math.max(-20, at(start)), end = Math.min(1300, at(a));
    if (end > x) {
      box(ctx, x, TRACK.y + 22, end - x, 16, '#8E9AB3', 3, 4);
      for (let p = x + 20; p < end - 10; p += 60) flat(ctx, p, TRACK.y + 38, 10, 34, '#5B6787');
    }
    start = b;
  }
  const chevrons = (x: number, y: number, pole: Pole) => {
    for (const dx of [-22, 0, 22]) poly(ctx, [x + dx - 9, y + 9, x + dx, y - 5, x + dx + 9, y + 9, x + dx, y + 3], POLE[pole], 2);
  };
  for (const p of [...TRACK.pads, TRACK.decoy]) {
    const x = at(p.x);
    if (x < -80 || x > 1360) continue;
    box(ctx, x - PAD_REACH, TRACK.y + 14, PAD_REACH * 2, 16, '#E08E45', 3, 5);
    chevrons(x, TRACK.y - 2, p.pole);
    box(ctx, x - 16, TRACK.y + 36, 32, 26, POLE[p.pole], 2.5, 6);
    text(ctx, p.pole, x, TRACK.y + 49, 17, '#FFFFFF');
  }
  for (const m of TRACK.magnets) {
    const x = at(m.from), w = m.to - m.from;
    if (x > 1300 || x + w < -20) continue;
    box(ctx, x, 196, w, 46, POLE[m.pole], 4, 10);
    for (let k = x + 30; k < x + w - 20; k += 70) {
      flat(ctx, k, 184, 14, 12, '#69B578');
      text(ctx, m.pole, k + 7, 219, 24, '#FFFFFF');
    }
    if (l.pole === m.pole && d > m.from && d < m.to) {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const y = l.sledY - 100 - ((l.time * 90 + k * 30) % 80);
        ctx.beginPath();
        ctx.ellipse(420, Math.max(250, y), 40 - k * 6, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  const { pipe } = TRACK.decoy;
  const px = at(pipe.x);
  if (px > -60 && px < 1300) {
    flat(ctx, px + 12, 0, 16, pipe.y, '#6E4A34');
    box(ctx, px, pipe.y, pipe.w, pipe.h, '#D6453A', 4, 8);
    for (const y of [pipe.y + 10, pipe.y + pipe.h - 18]) flat(ctx, px + 2, y, pipe.w - 4, 8, '#FFD166');
  }
  if (at(TRACK.end) < 1400) {
    ctx.save();
    ctx.shadowColor = '#FFE29A';
    ctx.shadowBlur = 60;
    circle(ctx, at(TRACK.end) + 80, TRACK.y - 60, 90, 'rgba(255,238,190,0.85)');
    ctx.restore();
  }

  // Newton and his sled
  const y = l.sledY;
  drawNewton(ctx, { x: 420, y: y + 4, vy: l.sledV, facing: 1, squash: 0, time: l.time, airborne: false, walking: false, startled: l.startled > 0 });
  poly(ctx, [350, y - 30, 372, y - 26, 392, y - 46, 464, y - 46, 500, y - 14, 486, y + 14, 366, y + 14], POLE[l.pole], 4);
  flat(ctx, 372, y - 18, 106, 8, 'rgba(255,255,255,0.45)');
  box(ctx, 404, y - 8, 36, 26, CREAM, 3, 8);
  text(ctx, l.pole, 422, y + 6, 20, POLE[l.pole]);

  // how far is left
  box(ctx, 440, 96, 400, 14, '#2A3342', 3, 7);
  box(ctx, 440, 96, Math.max(10, 400 * Math.min(1, d / TRACK.end)), 14, '#FFD166', 0, 7);
  box(ctx, 540, 120, 200, 30, CREAM, 2.5, 9);
  text(ctx, 'SPACE: flip magnet', 640, 136, 16);
}

function cameraLight(ctx: Ctx, l: Cern): void {
  VAULT.cameras.forEach((c, i) => {
    const foot = coneAt(l, i, FLOOR);
    const g = ctx.createLinearGradient(c.x, c.y, foot.x, FLOOR);
    g.addColorStop(0, 'rgba(255,224,102,0.6)');
    g.addColorStop(1, 'rgba(255,224,102,0.28)');
    ctx.fillStyle = g;
    ctx.strokeStyle = 'rgba(255,224,102,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c.x - 5, c.y);
    ctx.lineTo(foot.x - foot.half, FLOOR);
    ctx.lineTo(foot.x + foot.half, FLOOR);
    ctx.lineTo(c.x + 5, c.y);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(foot.x, FLOOR, foot.half, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** The wave: rippling rainbow threads through the slits, and rings spreading from them. */
function ripples(ctx: Ctx, l: Cern): void {
  const n = l.newton, y = n.y - 75;
  ctx.save();
  ctx.lineWidth = 2.5;
  RAINBOW.forEach((color, i) => {
    ctx.strokeStyle = color;
    ctx.beginPath();
    for (let x = n.x - 120; x <= n.x + 190; x += 6) {
      const fade = Math.sin(((x - n.x + 120) / 310) * Math.PI);
      ctx.lineTo(x, y + i * 9 - 9 + Math.sin(x / 22 - l.time * 7 + i) * 18 * fade);
    }
    ctx.stroke();
  });
  if (Math.abs(n.x - VAULT.wall) < 150) {
    ctx.beginPath();
    ctx.rect(VAULT.wall, 120, 500, FLOOR - 120);
    ctx.clip();
    for (const slit of [VAULT.wall - 19, VAULT.wall + 15]) {
      for (let k = 0; k < 7; k++) {
        const r = 30 + ((l.time * 90 + k * 44) % 308);
        ctx.strokeStyle = `rgba(0,229,255,${0.6 * (1 - r / 340)})`;
        ctx.beginPath();
        ctx.arc(slit, 500, r, -1.1, 1.1);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function vault(ctx: Ctx, l: Cern): void {
  // the lock: two target strips that the interference stripes must reach
  const lit = l.stripes;
  for (const y of [452, 544]) {
    box(ctx, 1096, y - 8, 30, 16, lit >= 1 ? '#FFD166' : '#443C66', 3, 5);
  }
  if (lit > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = `${RAINBOW[Math.abs(i) % 3]}AA`;
      ctx.lineWidth = i % 2 ? 3 : 6;
      ctx.beginPath();
      ctx.moveTo(VAULT.wall + 30, 498);
      ctx.lineTo(VAULT.wall + 30 + (1100 - VAULT.wall) * lit, 498 + i * 16 * lit);
      ctx.stroke();
    }
    ctx.restore();
  } else if (l.squeezed && l.newton.x > VAULT.wall) circle(ctx, 1111, 498, 5, '#FFF3B0');
  if (l.stripes >= 1) {
    ctx.save();
    ctx.shadowColor = '#FFD166';
    ctx.shadowBlur = 45;
    circle(ctx, 1150, 498, 20 + Math.sin(l.time * 7) * 4, 'rgba(255,230,150,0.9)');
    ctx.restore();
  }
  // the floor trap and the anti-wave switch that quiets it
  const [a, b] = VAULT.trap;
  box(ctx, a, FLOOR - 8, b - a, 14, l.calm ? '#5B6787' : '#FFD166', 3, 4);
  box(ctx, a, 300, b - a, 16, '#5B6787', 3, 4);
  if (!l.calm) {
    ctx.save();
    ctx.shadowColor = '#7CE7FF';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#D8FAFF';
    ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      const x = a + 14 + k * 24;
      for (let y = 316; y <= FLOOR - 8; y += 22) ctx.lineTo(x + Math.sin(y * 13.7 + Math.floor(l.time * 14) * 7 + k * 3) * 10, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  box(ctx, VAULT.switch - 26, FLOOR - 10, 52, 14, l.calm ? '#4ADE80' : '#C084FC', 3, 6);
}

function smashRoom(ctx: Ctx, l: Cern): void {
  // the two lanes into the ring
  ctx.lineWidth = 6;
  const lane = (side: 1 | -1, t: number) => {
    // from the floor, once round the ring, into the hub
    const start = { x: HUB.x - side * 300, y: FLOOR - 70 };
    if (t < 0.3) {
      const u = t / 0.3;
      return { x: start.x + (HUB.x - side * 200 - start.x) * u, y: start.y + (HUB.y - start.y) * u };
    }
    const u = (t - 0.3) / 0.7;
    const a = (side > 0 ? Math.PI : 0) + side * u * Math.PI * 1.5, r = 200 * (1 - u ** 3);
    return { x: HUB.x + Math.cos(a) * r, y: HUB.y + Math.sin(a) * r };
  };
  const t = l.solved ? 1 : sparkAt(l.count);
  // a late or early press leaves Newton's spark out of step
  const mine = l.missed > 0 ? Math.max(0, t - 0.12) : t;
  for (const [side, color, at] of [[1, '#FFBE0B', mine], [-1, '#00E5FF', t]] as const) {
    ctx.strokeStyle = `${color}55`;
    ctx.beginPath();
    for (let u = 0; u <= 1.001; u += 0.02) { const p = lane(side, u); ctx.lineTo(p.x, p.y); }
    ctx.stroke();
    if (l.solved) continue;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 25;
    for (let k = 6; k >= 0; k--) {
      const p = lane(side, Math.max(0, at - k * 0.014));
      circle(ctx, p.x, p.y, 13 - k * 1.6, color);
    }
    ctx.restore();
  }
  if (!l.solved && l.count >= 0) {
    const beat = Math.floor(l.count / SMASH.beat);
    const label = l.missed > 0 ? '…' : beat < 3 ? String(3 - beat) : 'SMASH!';
    const pop = 1 + 0.35 * Math.max(0, 1 - (l.count - beat * SMASH.beat) * 6);
    box(ctx, 639 - 90 * pop, 116 - 34 * pop, 180 * pop, 68 * pop, label === 'SMASH!' ? '#FFD166' : CREAM, 4, 18);
    text(ctx, label, 639, 118, 40 * pop);
    // a ring that closes on the hub as the beat arrives
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(HUB.x, HUB.y, 52 + Math.max(0, SMASH.at - l.count) * 90, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (l.solved) {
    // the burst: photons, leptons and jets flying out
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39, r = Math.min(520, l.solved * (140 + (i % 7) * 70)), fade = Math.max(0, 1 - l.solved / 3.5);
      ctx.strokeStyle = ctx.fillStyle = ['#FFBE0B', '#00E5FF', '#FF5CA8', '#FFFFFF'][i % 4];
      ctx.globalAlpha = fade;
      ctx.lineWidth = 2 + (i % 3) * 2;
      ctx.beginPath();
      ctx.moveTo(HUB.x + Math.cos(a) * r * 0.6, HUB.y + Math.sin(a) * r * 0.6);
      ctx.lineTo(HUB.x + Math.cos(a) * r, HUB.y + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.shadowColor = '#FFBE0B';
    ctx.shadowBlur = 60;
    circle(ctx, HUB.x, HUB.y, 70, 'rgba(255,240,190,0.55)');
    ctx.restore();
    drawKey(ctx, HUB.x - 30, HUB.y + Math.sin(l.time * 3) * 8, 2.6, '#FFBE0B');
  }
}

export function drawCern(ctx: Ctx, l: Cern, speech: string, modern: number): void {
  ctx.save();
  if (l.room === 'smash' && l.solved && l.solved < 0.7) {
    const shake = (0.7 - l.solved) * 18;
    ctx.translate(Math.sin(l.time * 90) * shake, Math.cos(l.time * 77) * shake);
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.cavern, -8, -8, 1296, 736);
  if (modern > 0.01) {
    // the modern lens draws the field lines of the great magnet
    ctx.save();
    ctx.globalAlpha = modern;
    flat(ctx, 0, 0, 1280, 720, 'rgba(0,229,255,0.07)');
    ctx.strokeStyle = 'rgba(120,240,255,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 14]);
    ctx.lineDashOffset = -l.time * 40;
    for (let r = 80; r <= 440; r += 72) {
      ctx.beginPath();
      ctx.ellipse(HUB.x, HUB.y, r, r * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  const n = l.newton;
  if (l.room === 'coaster') coaster(ctx, l);
  else {
    if (l.room === 'slit') {
      vault(ctx, l);
      cameraLight(ctx, l);
    }
    if (l.room === 'smash') smashRoom(ctx, l);
    drawNoor(ctx, {
      x: l.noor.x, y: FLOOR, facing: l.room === 'smash' ? -1 : 1, time: l.time, airborne: false, walking: false,
      pointing: l.pointing > 0 || l.hint > 0,
    });
    const newton = () => drawNewton(ctx, {
      x: n.x, y: n.y, vy: n.vy, facing: n.facing, squash: n.squash, time: l.time,
      airborne: !n.grounded, walking: walking(n), startled: l.startled > 0,
    });
    if (l.wave) {
      // translucent, with rainbow ghosts trailing him
      ctx.save();
      for (const [dx, hue] of [[-16, 120], [14, 260], [0, 160]]) {
        ctx.globalAlpha = dx ? 0.3 : 0.75;
        ctx.filter = `hue-rotate(${hue}deg) brightness(1.5)`;
        ctx.translate(dx, 0);
        newton();
        ctx.translate(-dx, 0);
      }
      ctx.restore();
    } else newton();
    if (l.room === 'slit') {
      ctx.drawImage(art.wall, 586 * K, 314 * K, art.wall.width * K, art.wall.height * K);
      if (l.wave) ripples(ctx, l);
    }
  }
  drawParticles(ctx);
  ctx.restore();

  if (l.flash > 0) {
    flat(ctx, 0, 0, 1280, 720, `rgba(255,255,255,${Math.max(0, l.flash - 0.8) * 2})`);
    box(ctx, n.x - 90, n.y - 200, 180, 42, '#FFD166', 4, 12);
    text(ctx, 'MEASURED!', n.x, n.y - 178, 26);
  }
  if (l.hint > 0) {
    const t = cernTarget(l);
    const ty = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [t.x - 16, ty - 24, t.x + 16, ty - 24, t.x, ty + 2], '#FF6B57', 3);
  }
  const s = cernSpot(l);
  if (s) badge(ctx, s.x, s.y, s.label);
  if (l.room === 'coaster') drawBubble(ctx, 930, 200 + NOOR_HEIGHT / 2, speech);
  else if (speech.startsWith('N: ')) drawBubble(ctx, n.x, n.y - 160, speech.slice(3));
  else drawBubble(ctx, Math.max(120, Math.min(1160, l.noor.x)), FLOOR - NOOR_HEIGHT - 4, speech);
}
