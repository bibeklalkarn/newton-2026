/** Title screen, world map and pause panel. */
import { CREAM, FONT, OUTLINE, stroke } from '../engine/renderer';
import { box, circle, poly, type Ctx } from '../levels/art';
import type { Rect } from './hud';

export interface Button extends Rect { id: string; label: string; painted?: boolean } // painted: part of the art already

export function drawButton(ctx: Ctx, b: Button, hover: boolean): void {
  if (b.painted) return drawPainted(ctx, b, hover);
  box(ctx, b.x + 3, b.y + 5, b.w, b.h, 'rgba(30,27,46,0.25)', 0, 16);
  box(ctx, b.x, b.y, b.w, b.h, hover ? '#FFE6A7' : CREAM, 4, 16);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 ${b.h > 56 ? 30 : 22}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 2);
}

/** A button drawn into the art: only its hover glow and the muted speaker are added. */
function drawPainted(ctx: Ctx, b: Button, hover: boolean): void {
  if (b.id === 'sound' && b.label === 'off') {
    const x = b.x + b.w / 2, y = b.y + b.h / 2;
    circle(ctx, x, y, 26, '#3B3A63', 3);
    poly(ctx, [x - 13, y - 5, x - 7, y - 5, x + 1, y - 12, x + 1, y + 12, x - 7, y + 5, x - 13, y + 5], '#FFF8EC');
    stroke(ctx, new Path2D(`M${x + 6} ${y - 6} l10 12 M${x + 16} ${y - 6} l-10 12`), 3, '#FF8A75');
  }
  if (!hover) return;
  ctx.save();
  ctx.shadowColor = '#FFE9A8';
  ctx.shadowBlur = 22;
  ctx.strokeStyle = '#FFF8EC';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.restore();
}

// --- title screen ------------------------------------------------------------

const art = new Image();
const map = new Image();
export async function loadTitle(): Promise<void> {
  art.src = `${import.meta.env.BASE_URL}title/intro.jpg`;
  map.src = `${import.meta.env.BASE_URL}title/worldmap.jpg`;
  await Promise.all([art.decode(), map.decode()]);
}

const PORTAL = { x: 646, y: 396 };

/** The title is the painted mockup, brought to life with light: portal, fireflies, stars. */
export function drawTitle(ctx: Ctx, time: number): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, 0, 0, 1280, 720);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // the portal breathes, and streaks of light circle it
  const glow = ctx.createRadialGradient(PORTAL.x, PORTAL.y, 30, PORTAL.x, PORTAL.y, 180);
  glow.addColorStop(0, `rgba(80,240,230,${0.1 + 0.07 * Math.sin(time * 2.4)})`);
  glow.addColorStop(1, 'rgba(80,240,230,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(PORTAL.x - 180, PORTAL.y - 180, 360, 360);
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = -time * (1.3 + i * 0.12) + i * 0.9, r = 34 + i * 13;
    ctx.strokeStyle = i % 3 ? 'rgba(120,255,240,0.35)' : 'rgba(255,233,160,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(PORTAL.x, PORTAL.y, r * 0.66, r * 1.22, 0.18, a, a + 0.9);
    ctx.stroke();
  }
  // fireflies over the orchard, motes pouring from the portal
  for (let i = 0; i < 22; i++) {
    const x = 30 + ((i * 137) % 470) + Math.sin(time * 0.7 + i) * 18;
    const y = 660 - ((time * (9 + (i % 4) * 4) + i * 83) % 420);
    circle(ctx, x, y, 1.6 + (i % 3) * 0.6, `rgba(255,224,120,${0.35 + 0.35 * Math.sin(time * 3 + i * 1.7)})`);
  }
  for (let i = 0; i < 26; i++) {
    const u = (time * 0.22 + i / 26) % 1, a = i * 2.4 + time * 0.9;
    circle(ctx, PORTAL.x + Math.cos(a) * u * 130, PORTAL.y + Math.sin(a) * u * 190, 2.2, `rgba(170,255,245,${(1 - u) * 0.8})`);
  }
  // twinkling stars above the city, the golden apple's shine
  for (let i = 0; i < 24; i++) {
    const twinkle = Math.max(0, Math.sin(time * 1.7 + i * 2.3));
    circle(ctx, 800 + ((i * 113) % 470), 12 + ((i * 59) % 190), 1 + twinkle * 1.4, `rgba(255,255,255,${twinkle * 0.8})`);
  }
  circle(ctx, 462, 308, 34 + Math.sin(time * 3) * 4, 'rgba(255,210,90,0.12)');
  ctx.restore();
}

// --- world map -------------------------------------------------------------

// pixel positions of the real places on the painted map (public/title/worldmap.jpg); Orbit floats above it
export const STOPS = [
  { name: 'London', at: [854, 171], color: '#F2B84B', label: [0, -36] },
  { name: 'Fermilab', at: [346, 240], color: '#2EC4B6', label: [0, -36] },
  { name: 'LIGO', at: [322, 297], color: '#9B7BEA', label: [0, 38] },
  { name: 'Atacama', at: [412, 606], color: '#FF6B57', label: [70, 0] },
  { name: 'CERN', at: [897, 229], color: '#6BF0FF', label: [50, 24] },
  { name: 'Orbit', at: [1176, 104], color: '#FFD166', label: [0, -40] },
] as const satisfies readonly { name: string; at: readonly [number, number]; color: string; label: readonly [number, number] }[];

export const stopButton = (i: number): Rect => ({ x: STOPS[i].at[0] - 24, y: STOPS[i].at[1] - 24, w: 48, h: 48 });

/** `unlocked` is the highest level open; levels below it are stamped. */
export function drawMap(ctx: Ctx, time: number, unlocked: number, sinceEntered: number): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(map, 0, 0, 1280, 720);
  // a patch of space for the station, which is not on any map
  const [ox, oy] = STOPS[5].at;
  circle(ctx, ox, oy, 62, '#171C42', 4);
  for (let i = 0; i < 16; i++) circle(ctx, ox + Math.cos(i * 2.4) * (24 + (i * 7) % 34), oy + Math.sin(i * 2.4) * (24 + (i * 7) % 34), i % 4 ? 1.2 : 2, '#FFF3C4');
  ctx.strokeStyle = 'rgba(191,251,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ox, oy, 46, 17, -0.4, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i + 1 < STOPS.length; i++) {
    const [ax, ay] = STOPS[i].at, [bx, by] = STOPS[i + 1].at;
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - 80;
    const current = i + 2 === unlocked;
    // a dark edge under a pale dash keeps the route readable over sea and land
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my, bx, by);
    ctx.lineCap = 'round';
    ctx.lineWidth = current ? 8 : 6;
    ctx.strokeStyle = 'rgba(30,27,46,0.65)';
    ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = current ? -time * 30 : 0;
    ctx.stroke();
    ctx.lineWidth = current ? 4 : 2.5;
    ctx.strokeStyle = i + 2 <= unlocked ? '#FFF3C4' : 'rgba(255,248,236,0.4)';
    ctx.stroke();
    ctx.setLineDash([]);
    if (current) {
      const t = (sinceEntered * 0.4) % 1;
      const x = (1 - t) ** 2 * ax + 2 * (1 - t) * t * mx + t * t * bx;
      const y = (1 - t) ** 2 * ay + 2 * (1 - t) * t * my + t * t * by;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(2 * (1 - t) * (my - ay) + 2 * t * (by - my), 2 * (1 - t) * (mx - ax) + 2 * t * (bx - mx)));
      box(ctx, -18, -6, 36, 12, '#FF6B57', 2.5, 6);
      box(ctx, -6, -20, 9, 40, '#FFF8EC', 2.5, 4);
      ctx.restore();
    }
  }
  STOPS.forEach((s, i) => {
    const [x, y] = s.at;
    const open = i + 1 <= unlocked;
    circle(ctx, x, y, 17, open ? s.color : '#A9A4B4', 4);
    if (i + 1 < unlocked) {
      ctx.save();
      ctx.translate(x + 22, y + 4);
      ctx.rotate(-0.25);
      ctx.strokeStyle = '#B5453A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.stroke();
      stroke(ctx, new Path2D('M-10 0 L-3 8 L12 -9'), 4);
      ctx.restore();
    }
    ctx.font = `700 20px ${FONT}`;
    const w = ctx.measureText(s.name).width + 22;
    box(ctx, x + s.label[0] - w / 2, y + s.label[1] - 15, w, 30, CREAM, 2.5, 10);
    ctx.fillStyle = OUTLINE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.name, x + s.label[0], y + s.label[1] + 1);
  });
  box(ctx, 440, 24, 400, 52, CREAM, 3, 14);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 26px ${FONT}`;
  ctx.fillText("NEWTON'S WORLD TOUR", 640, 51);
}
