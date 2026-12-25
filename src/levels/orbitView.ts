/** Draws Level 6, the ending and the credits. The station is the concept frame with its figures removed (see tools/make_orbit_plate.mjs). */
import { walking } from '../game/buddy';
import {
  AIRLOCK, BEATS, COLOURS, CREDITS, DASH, FLOOR, GATE, orbitSpot, orbitTarget, PANEL, panelY, PORTAL, scanAt, type Orbit,
} from '../game/orbit';
import { drawBubble } from '../engine/dialogue';
import { drawParticles } from '../engine/particles';
import { CREAM, FONT, OUTLINE } from '../engine/renderer';
import { drawNewton, NEWTON_HEIGHT } from '../entities/newton';
import { drawNoor, NOOR_HEIGHT } from '../entities/noor';
import { drawMap } from '../ui/menus';
import { box, circle, flat, gradient, poly, type Ctx } from './art';
import { badge, drawKey } from './londonView';

const art = {} as Record<'station' | 'orchard', HTMLImageElement>;

export async function loadOrbit(): Promise<void> {
  await Promise.all((['station', 'orchard'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}orbit/${name}.${name === 'station' ? 'jpg' : 'png'}`;
    await img.decode();
    art[name] = img;
  }));
}

const TIP = { x: 850, y: 140 };
const PINS = [
  { name: 'London', x: 476, y: 474, color: '#F2B84B', label: -1 },
  { name: 'Illinois', x: 168, y: 506, color: '#2EC4B6', label: -1 },
  { name: 'LIGO', x: 222, y: 548, color: '#9B7BEA', label: 1 },
  { name: 'Chile', x: 284, y: 646, color: '#FF6B57', label: 1 },
  { name: 'Geneva', x: 548, y: 504, color: '#6BF0FF', label: 1 },
];
const KEY_SPOTS = [[826, 312], [877, 312], [813, 400], [851, 400], [890, 400]];
const HEX: Record<(typeof COLOURS)[number], string> = { red: '#E5484D', orange: '#FF9F43', green: '#4ADE80', blue: '#3B82F6', violet: '#A855F7' };

function text(ctx: Ctx, value: string, x: number, y: number, size: number, color: string = OUTLINE): void {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function glow(ctx: Ctx, color: string, blur: number, paint: () => void): void {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  paint();
  ctx.restore();
}

/** The five places on the planet, their flight paths to the beacon, and the keys standing in it. */
function station(ctx: Ctx, l: Orbit): void {
  ctx.drawImage(art.station, 0, 0, 1280, 720);
  const beams = l.plugged < 0 ? 0 : Math.min(1, (l.plugged - BEATS.beams) / 1.4);
  PINS.forEach((p, i) => {
    const mx = (p.x + TIP.x) / 2 - 90, my = Math.min(p.y, TIP.y) - 90 - i * 8;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,224,130,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([11, 11]);
    ctx.lineDashOffset = -l.time * 26;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 26);
    ctx.quadraticCurveTo(mx, my, TIP.x, TIP.y);
    ctx.stroke();
    ctx.restore();
    if (beams > 0) {
      // a beam of light runs down each path, then the place pulses
      glow(ctx, p.color, 24, () => {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 8 + Math.sin(l.time * 9 + i) * 2;
        ctx.beginPath();
        for (let u = 1; u >= 1 - beams - 0.001; u -= 0.02) {
          ctx.lineTo((1 - u) ** 2 * p.x + 2 * (1 - u) * u * mx + u * u * TIP.x, (1 - u) ** 2 * (p.y - 26) + 2 * (1 - u) * u * my + u * u * TIP.y);
        }
        ctx.stroke();
      });
      if (beams >= 1) {
        for (let k = 0; k < 2; k++) {
          const r = ((l.time * 0.7 + k / 2 + i * 0.13) % 1);
          ctx.strokeStyle = `rgba(255,236,170,${1 - r})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, 16 + r * 90, 6 + r * 34, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    circle(ctx, p.x, p.y - 26, 12, p.color, 3);
    poly(ctx, [p.x - 8, p.y - 17, p.x + 8, p.y - 17, p.x, p.y], p.color);
    circle(ctx, p.x, p.y - 26, 4, CREAM);
    const lx = p.x + p.label * 48;
    box(ctx, lx - 36, p.y - 38, 72, 22, CREAM, 2, 8);
    text(ctx, p.name, lx, p.y - 26, 13);
  });
  // the warm pulse of the whole planet once the beams land
  if (beams >= 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(600, 900, 200, 600, 900, 620);
    g.addColorStop(0, `rgba(255,190,90,${0.16 + 0.08 * Math.sin(l.time * 3)})`);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    flat(ctx, 0, 330, 1280, 390, g as unknown as string);
    ctx.restore();
  }
  box(ctx, 795, 355, 112, 9, 'rgba(235,245,255,0.75)', 1.5, 4);
  const count = l.room === 'ending' && l.plugged >= 0 ? 5 : 4;
  KEY_SPOTS.forEach(([x, y], i) => {
    if (i < count) glow(ctx, '#FFE29A', 14, () => drawKey(ctx, x, y + Math.sin(l.time * 2 + i) * 3, 1.15, PINS[i].color));
  });
  // twinkles
  for (let i = 0; i < 26; i++) {
    const a = 0.25 + 0.75 * Math.max(0, Math.sin(l.time * 1.6 + i * 2.1));
    circle(ctx, (i * 197) % 1280, (i * 71) % 250, i % 5 ? 1.4 : 2.4, `rgba(255,255,255,${a * 0.8})`);
  }
}

function newton(ctx: Ctx, l: Orbit): void {
  const n = l.newton;
  drawNewton(ctx, {
    x: n.x, y: n.y, vy: n.vy, facing: n.facing, squash: n.squash, time: l.time,
    airborne: !n.grounded, walking: walking(n), startled: l.startled > 0,
  });
}

const noor = (ctx: Ctx, l: Orbit) => drawNoor(ctx, {
  x: l.noor.x, y: FLOOR, facing: l.noor.facing, time: l.time, airborne: false, walking: false,
  pointing: l.pointing > 0 || l.hint > 0,
});

function panelRoom(ctx: Ctx, l: Orbit): void {
  const y = panelY(l.time), { x, w, cell } = PANEL;
  // the ripple that carries it
  ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) {
    ctx.strokeStyle = `rgba(255,224,102,${0.7 - k * 0.15})`;
    ctx.beginPath();
    for (let u = x - 30; u <= x + w + 30; u += 8) ctx.lineTo(u, y + 30 + k * 16 + Math.sin(u / 18 - l.time * 6 + k) * 5);
    ctx.stroke();
  }
  box(ctx, x, y, w, 16, '#C9D6E8', 3, 4);
  box(ctx, x + 6, y + 3, w - 12, 8, '#23497E', 1.5, 2);
  for (let u = x + 24; u < x + w - 10; u += 20) flat(ctx, u, y + 3, 2, 8, '#8FD8FF');
  if (!l.solved) {
    glow(ctx, '#6BF0FF', 28, () => {
      const cy = cell.y + Math.sin(l.time * 3) * 5;
      box(ctx, cell.x - 16, cy - 24, 32, 46, '#CFFBFF', 3, 9);
      box(ctx, cell.x - 7, cy - 31, 14, 8, '#8E9AB3', 2.5, 2);
      poly(ctx, [cell.x + 3, cy - 14, cell.x - 9, cy + 3, cell.x, cy + 3, cell.x - 4, cy + 16, cell.x + 10, cy - 3, cell.x + 1, cy - 3], '#FFB703', 2);
    });
  }
}

function airlockRoom(ctx: Ctx, l: Orbit): void {
  const { wheel, sw } = AIRLOCK, y = FLOOR - 110;
  const colour = HEX[COLOURS[l.colour]];
  box(ctx, wheel - 190, y - 16, 40, 32, '#5B6787', 3, 6);
  box(ctx, wheel - 172, y + 16, 8, FLOOR - y - 16, '#5B6787', 2);
  glow(ctx, colour, 18, () => {
    flat(ctx, wheel - 150, y - 4, 150, 8, HEX.red);
    flat(ctx, wheel, y - 5, sw - wheel - 36, 10, colour);
  });
  box(ctx, wheel - 6, y + 20, 12, FLOOR - y - 20, '#8E9AB3', 3);
  ctx.save();
  ctx.translate(wheel, y);
  ctx.rotate((-l.colour / COLOURS.length) * Math.PI * 2);
  COLOURS.forEach((c, i) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 40, (i / 5) * Math.PI * 2 - Math.PI / 5, ((i + 1) / 5) * Math.PI * 2 - Math.PI / 5);
    ctx.closePath();
    ctx.fillStyle = HEX[c];
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  });
  ctx.restore();
  circle(ctx, wheel, y, 10, CREAM, 3);
  // the thruster switch, iced over until violet reaches it
  box(ctx, sw - 36, y - 40, 72, 80, '#8E9AB3', 4, 10);
  box(ctx, sw - 8, y + 20, 16, FLOOR - y - 20, '#5B6787', 3);
  circle(ctx, sw, y, 18, l.solved ? '#4ADE80' : '#2A3342', 3);
  if (!l.solved) {
    ctx.fillStyle = 'rgba(190,235,255,0.55)';
    ctx.fillRect(sw - 36, y - 40, 72, 80);
    for (let i = 0; i < 6; i++) poly(ctx, [sw - 36 + i * 12, y + 40, sw - 30 + i * 12, y + 54 + (i % 3) * 7, sw - 24 + i * 12, y + 40], '#D8F6FF', 1.5);
  } else {
    // thrusters fire under the deck
    for (const x of [560, 740, 920, 1100]) {
      const h = 50 + Math.sin(l.time * 30 + x) * 12;
      glow(ctx, '#6BF0FF', 30, () => poly(ctx, [x - 16, 672, x + 16, 672, x, 672 + h], '#BFFBFF'));
    }
  }
}

function dashRoom(ctx: Ctx, l: Orbit): void {
  DASH.rings.forEach((x, i) => {
    glow(ctx, '#2EC4B6', 18, () => {
      ctx.lineWidth = 9;
      ctx.strokeStyle = l.ringsUsed[i] ? 'rgba(142,154,179,0.7)' : '#4FF0DC';
      ctx.beginPath();
      ctx.ellipse(x, DASH.ringY, 24, 46, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  });
  for (const x of [DASH.orb, DASH.socket]) {
    box(ctx, x - 22, FLOOR - 36, 44, 36, '#8E9AB3', 3, 8);
    flat(ctx, x - 14, FLOOR - 24, 28, 7, '#4FF0DC');
  }
  text(ctx, 'SOCKET', DASH.socket, FLOOR - 56, 14, CREAM);
}

function orb(ctx: Ctx, l: Orbit): void {
  const n = l.newton;
  const at = l.solved ? { x: DASH.socket, y: FLOOR - 56 } : l.orb < 0 ? { x: DASH.orb, y: FLOOR - 56 } : { x: n.x + n.facing * 34, y: n.y - 80 };
  glow(ctx, '#FFD166', 30, () => circle(ctx, at.x, at.y, 15, '#FFE9A8', 3));
  if (l.orb < 0 || l.solved) return;
  ctx.lineWidth = 6;
  ctx.strokeStyle = l.orb < 1 ? '#FF6B57' : '#4FF0DC';
  ctx.beginPath();
  ctx.arc(at.x, at.y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, l.orb / DASH.life));
  ctx.stroke();
}

function gateRoom(ctx: Ctx, l: Orbit): void {
  const { scanner, lattice, locks, centre } = GATE;
  const foot = scanAt(l, FLOOR);
  const g = ctx.createLinearGradient(scanner.x, scanner.y, foot.x, FLOOR);
  g.addColorStop(0, 'rgba(255,120,110,0.6)');
  g.addColorStop(1, 'rgba(255,120,110,0.24)');
  poly(ctx, [scanner.x - 6, scanner.y, foot.x - foot.half, FLOOR, foot.x + foot.half, FLOOR, scanner.x + 6, scanner.y], g as unknown as string);
  box(ctx, scanner.x - 30, scanner.y - 34, 60, 34, '#8E9AB3', 4, 10);
  circle(ctx, scanner.x, scanner.y - 4, 10, '#FF5C52', 3);
  // the lattice
  box(ctx, lattice - 14, 250, 28, 14, '#5B6787', 3, 4);
  glow(ctx, '#7CE7FF', 12, () => {
    for (let k = -1; k <= 1; k++) flat(ctx, lattice + k * 6 - 1, 264, 2, FLOOR - 264, '#D8FAFF');
  });
  for (let y = 290 + ((l.time * 40) % 40); y < FLOOR; y += 40) flat(ctx, lattice - 10, y, 20, 2, 'rgba(216,250,255,0.8)');
  for (const x of locks) {
    box(ctx, x - 26, FLOOR - 12, 52, 16, l.solved ? '#FFD166' : '#C084FC', 3, 6);
    if (l.solved) glow(ctx, '#FFD166', 30, () => flat(ctx, x - 5, FLOOR - 200, 10, 188, 'rgba(255,230,150,0.8)'));
  }
  if (l.held > 0 && !l.solved) box(ctx, centre - 60, FLOOR - 205, Math.max(10, 120 * (l.held / GATE.hold)), 10, '#FFD166', 2, 5);
}

/** The wave: translucent ghosts in rainbow colours, spread wide. */
function wave(ctx: Ctx, l: Orbit): void {
  ctx.save();
  for (const [dx, hue] of [[-40, 60], [40, 290], [-18, 130], [18, 220], [0, 170]]) {
    ctx.globalAlpha = dx ? 0.28 : 0.7;
    ctx.filter = `hue-rotate(${hue}deg) brightness(1.5)`;
    ctx.translate(dx, 0);
    newton(ctx, l);
    ctx.translate(-dx, 0);
  }
  ctx.restore();
}

function doorway(ctx: Ctx, l: Orbit): void {
  const open = Math.min(1, Math.max(0, (l.plugged - BEATS.door) / 1.2)) * Math.min(1, Math.max(0, (BEATS.close + 1.3 - l.plugged) / 1.3));
  if (open <= 0) return;
  ctx.save();
  ctx.translate(PORTAL.x, PORTAL.y);
  ctx.scale(open, 0.4 + 0.6 * open);
  ctx.drawImage(art.orchard, -80, -138, 160, 276);
  glow(ctx, '#FFC94D', 26, () => {
    for (let k = 0; k < 4; k++) {
      ctx.lineWidth = k ? 2.5 : 7;
      ctx.strokeStyle = k ? 'rgba(255,240,190,0.75)' : '#FFD98A';
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.1) {
        const wobble = 1 + Math.sin(a * 5 + l.time * (3 + k) + k * 2) * 0.012 * k;
        ctx.lineTo(Math.cos(a) * (78 + k * 4) * wobble, Math.sin(a) * (136 + k * 4) * wobble);
      }
      ctx.stroke();
    }
  });
  ctx.restore();
}

/** The Principia, passport stickers and all. */
function book(ctx: Ctx, l: Orbit): void {
  if (l.plugged < BEATS.book || l.plugged > BEATS.walk) return;
  const x = l.newton.x + 24, y = l.newton.y - 74;
  box(ctx, x - 24, y - 17, 48, 34, '#7A5138', 3, 5);
  flat(ctx, x - 1, y - 16, 2, 32, OUTLINE);
  PINS.forEach((p, i) => box(ctx, x - 19 + (i % 3) * 14 + (i > 2 ? 6 : 0), y - 11 + Math.floor(i / 3) * 13, 9, 9, p.color, 1.5, 3));
}

function stampPage(ctx: Ctx, l: Orbit): void {
  const t = l.plugged - BEATS.stamp;
  if (t < 0) return;
  flat(ctx, 0, 0, 1280, 720, `rgba(15,18,40,${Math.min(0.72, t * 2)})`);
  const rise = Math.min(1, t / 0.5);
  box(ctx, 420, 120 + (1 - rise) * 700, 440, 500, CREAM, 5, 18);
  if (t < 0.9) return;
  const s = 1 + Math.max(0, 1.25 - t) * 4;
  ctx.save();
  ctx.translate(640, 370);
  ctx.rotate(-0.14);
  ctx.scale(s, s);
  glow(ctx, '#2EC4B6', 24, () => {
    ctx.strokeStyle = '#13877C';
    ctx.lineWidth = 10;
    ctx.strokeRect(-170, -80, 340, 160);
  });
  ctx.lineWidth = 3;
  ctx.strokeRect(-156, -66, 312, 132);
  text(ctx, 'BOOK 2:', 0, -26, 46, '#13877C');
  text(ctx, '2027', 0, 30, 58, '#13877C');
  ctx.restore();
}

const CREDIT_LINES = [
  'NEWTON 2026', '', 'Sir Isaac Newton  ·  Noor', '', 'Woolsthorpe 1687', 'London', 'Fermilab, Illinois', 'LIGO',
  'Atacama, Chile', 'CERN, Geneva', 'Earth Orbit', '', 'Five Anchor Keys, home again.', '', 'Thanks for playing!', '', 'Book 2: 2027',
];

function lab(ctx: Ctx, l: Orbit): void {
  gradient(ctx, ['#2E2A4A', '#5A4668', '#8A5C62']);
  box(ctx, 110, 90, 300, 220, '#1B2147', 8, 10);
  for (let i = 0; i < 24; i++) circle(ctx, 125 + ((i * 89) % 270), 105 + ((i * 47) % 190), 1.8, '#FFF3C4');
  circle(ctx, 340, 150, 26, '#FFF3C4');
  flat(ctx, 256, 90, 8, 220, OUTLINE);
  box(ctx, 860, 150, 320, 18, '#8A5A3C', 3, 4);
  for (const [x, h, c] of [[880, 70, '#2EC4B6'], [912, 90, '#FF6B57'], [944, 60, '#F2B84B'], [990, 80, '#9B7BEA']] as const) box(ctx, x, 150 - h, 26, h, c, 3, 3);
  flat(ctx, 0, 600, 1280, 120, '#4A3040');
  box(ctx, 440, 470, 420, 34, '#B9825A', 4, 8);
  for (const x of [470, 806]) box(ctx, x, 504, 24, 100, '#8A5A3C', 3, 4);
  // the magic box
  box(ctx, 520, 310, 270, 160, '#E6EBF2', 5, 16);
  glow(ctx, '#FFD166', 40, () => box(ctx, 540, 330, 170, 120, '#FFE7A6', 4, 10));
  ctx.save();
  ctx.translate(625, 425);
  ctx.scale(1, 0.3);
  circle(ctx, 0, 0, 62, '#C9D6E8', 5);
  ctx.restore();
  const a = l.time * 2.4, mx = 625 + Math.cos(a) * 34, my = 408 + Math.sin(a) * 9;
  box(ctx, mx - 15, my - 24, 30, 34, '#FF6B57', 3, 5);
  box(ctx, 724, 332, 52, 26, '#1E3A34', 3, 5);
  text(ctx, l.time % 1 < 0.6 ? '0:42' : '0 42', 750, 346, 17, '#6BFFB0');
  for (let i = 0; i < 6; i++) circle(ctx, 737 + (i % 2) * 26, 378 + Math.floor(i / 2) * 24, 7, '#8E9AB3', 2);
  drawNewton(ctx, { x: 340, y: 620, time: l.time, facing: 1, scale: 1.7, startled: l.time < 1.2 });
  circle(ctx, 432, 498, 17, '#F2B84B', 3);
  drawNoor(ctx, { x: 990, y: 620, time: l.time + 1.3, facing: -1, scale: 1.7, pointing: l.time > 5 });
  if (l.newton && l.time > 1.2) {
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = 'rgba(255,230,150,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(452, 490);
    ctx.lineTo(532, 420);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function credits(ctx: Ctx, l: Orbit, speech: string): void {
  if (l.time < CREDITS.lab) {
    lab(ctx, l);
    if (speech.startsWith('N: ')) drawBubble(ctx, 370, 620 - NEWTON_HEIGHT * 1.7, speech.slice(3));
    else drawBubble(ctx, 960, 620 - NOOR_HEIGHT * 1.7, speech);
    return;
  }
  const t = l.time - CREDITS.lab;
  drawMap(ctx, l.time, 7, t);
  flat(ctx, 0, 0, 1280, 720, `rgba(20,18,38,${Math.min(0.55, t)})`);
  CREDIT_LINES.forEach((line, i) => {
    const y = 700 + i * 46 - t * 68;
    if (y > -40 && y < 760) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = 6;
      ctx.strokeStyle = OUTLINE;
      ctx.font = `700 ${i ? 28 : 52}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(line, 640, y);
      text(ctx, line, 640, y, i ? 28 : 52, CREAM);
    }
  });
  if (t > 1) text(ctx, 'Press E or click to finish', 1120, 696, 17, CREAM);
}

export function drawOrbit(ctx: Ctx, l: Orbit, speech: string, modern: number): void {
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  if (l.room === 'credits') {
    credits(ctx, l, speech);
    ctx.restore();
    return;
  }
  station(ctx, l);
  if (modern > 0.01) {
    // the modern lens shows the orbits around the planet
    ctx.save();
    ctx.globalAlpha = modern;
    ctx.strokeStyle = 'rgba(120,240,255,0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 14]);
    ctx.lineDashOffset = -l.time * 40;
    for (let r = 1700; r <= 2000; r += 75) {
      ctx.beginPath();
      ctx.arc(634, 2020, r, -Math.PI * 0.72, -Math.PI * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  const n = l.newton;
  if (l.room === 'panel') panelRoom(ctx, l);
  else if (l.room === 'airlock') airlockRoom(ctx, l);
  else if (l.room === 'dash') dashRoom(ctx, l);
  else if (l.room === 'gate') gateRoom(ctx, l);
  if (l.room === 'ending') doorway(ctx, l);
  noor(ctx, l);
  if (l.wave) wave(ctx, l);
  else newton(ctx, l);
  if (l.room === 'dash') orb(ctx, l);
  if (l.room === 'gate') {
    // the solar strut Newton hides behind
    box(ctx, GATE.cover - 40, 330, 34, FLOOR - 330, '#8E9AB3', 4, 6);
    box(ctx, GATE.cover - 92, 300, 138, 40, '#23497E', 4, 6);
    for (let x = GATE.cover - 70; x < GATE.cover + 30; x += 24) flat(ctx, x, 303, 2, 34, '#8FD8FF');
  }
  if (l.room === 'ending') book(ctx, l);
  drawParticles(ctx);

  if (l.flash > 0) {
    flat(ctx, 0, 0, 1280, 720, `rgba(255,255,255,${Math.max(0, l.flash - 0.8) * 2})`);
    box(ctx, n.x - 90, n.y - 200, 180, 42, '#FFD166', 4, 12);
    text(ctx, 'MEASURED!', n.x, n.y - 178, 26);
  }
  if (l.hint > 0) {
    const t = orbitTarget(l);
    const ty = t.y - 26 + Math.sin(l.time * 8) * 7;
    poly(ctx, [t.x - 16, ty - 24, t.x + 16, ty - 24, t.x, ty + 2], '#FF6B57', 3);
  }
  const s = orbitSpot(l);
  if (s) badge(ctx, s.x, s.y, s.label);
  if (l.room === 'ending') stampPage(ctx, l);
  if (speech.startsWith('N: ')) drawBubble(ctx, n.x, n.y - 160, speech.slice(3));
  else drawBubble(ctx, Math.max(120, Math.min(1160, l.noor.x)), FLOOR - NOOR_HEIGHT - 4, speech);
  ctx.restore();
}
