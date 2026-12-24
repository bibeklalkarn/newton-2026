/** Title screen, world map and pause panel. */
import { CREAM, FONT, OUTLINE, shape, stroke } from '../engine/renderer';
import { drawNewton } from '../entities/newton';
import { drawNoor } from '../entities/noor';
import { box, cached, circle, cloud, flat, gradient, poly, type Ctx } from '../levels/art';
import type { Rect } from './hud';

export interface Button extends Rect { id: string; label: string }

export function drawButton(ctx: Ctx, b: Button, hover: boolean): void {
  box(ctx, b.x + 3, b.y + 5, b.w, b.h, 'rgba(30,27,46,0.25)', 0, 16);
  box(ctx, b.x, b.y, b.w, b.h, hover ? '#FFE6A7' : CREAM, 4, 16);
  ctx.fillStyle = OUTLINE;
  ctx.font = `700 ${b.h > 56 ? 30 : 22}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 2);
}

const titleBack = cached((ctx) => {
  gradient(ctx, ['#3E4E7E', '#8A7BA8', '#F4B886', '#FFE6B5'], 0, 640);
  // twilight city on Noor's side
  for (let x = 700; x < 1290; x += 62) {
    const h = 130 + ((x * 13) % 190);
    flat(ctx, x, 600 - h, 54, h, '#4F5480');
    for (let y = 616 - h; y < 580; y += 26) for (const dx of [10, 32]) if ((x + y + dx) % 5) flat(ctx, x + dx, y, 10, 12, '#FFE066');
  }
  // orchard hill and tree on Newton's side
  ctx.fillStyle = '#7FA357';
  ctx.beginPath();
  ctx.ellipse(230, 660, 470, 150, 0, Math.PI, 0);
  ctx.fill();
  box(ctx, 108, 330, 34, 240, '#7A5138');
  for (const [x, y, r] of [[55, 330, 75], [195, 315, 80], [125, 245, 98], [125, 345, 80]]) circle(ctx, x, y, r, '#5E8C45', 3);
  for (const [x, y] of [[50, 300], [110, 225], [180, 270], [215, 345], [95, 355]]) circle(ctx, x, y, 11, '#E84A4A', 2);
  box(ctx, -10, 620, 1300, 110, '#5B7A46');
  box(ctx, 700, 620, 600, 110, '#6B6F82');
});

export function drawTitle(ctx: Ctx, time: number): void {
  titleBack(ctx);
  cloud(ctx, ((time * 8) % 1500) - 140, 130, 1.1, 'rgba(255,235,225,0.55)');
  // portal bridging the two times
  const pulse = 1 + Math.sin(time * 3) * 0.04;
  ctx.save();
  ctx.translate(640, 500);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = '#6BF0FF';
  ctx.shadowBlur = 40;
  const ring = new Path2D();
  ring.ellipse(0, 0, 70, 120, 0, 0, Math.PI * 2);
  shape(ctx, ring, '#1E8E9E', 4);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = i % 2 ? '#2EC4B6' : '#BFFBFF';
    ctx.beginPath();
    ctx.ellipse(0, 0, 58 - i * 9, 102 - i * 16, 0, time * 3 + i, time * 3 + i + 4);
    ctx.stroke();
  }
  ctx.restore();

  drawNewton(ctx, { x: 340, y: 622, time, facing: 1, scale: 1.55 });
  circle(ctx, 424, 512, 17, '#F2B84B', 3);
  drawNoor(ctx, { x: 940, y: 622, time: time + 1.7, facing: -1, scale: 1.55 });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 104px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 16;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText('NEWTON 2026', 640, 140);
  ctx.fillStyle = '#FFF8EC';
  ctx.fillText('NEWTON 2026', 640, 140);
}

// --- world map -------------------------------------------------------------

const project = (lon: number, lat: number): [number, number] => [(lon + 135) * 7.1, 140 + (72 - lat) * 4.4];

// coastlines are deliberately simplified: longitude, latitude pairs
const LAND = [
  [-135, 70, -95, 72, -80, 62, -64, 60, -55, 50, -70, 43, -76, 35, -81, 25, -90, 30, -97, 26, -97, 18, -83, 9, -87, 15, -105, 20, -115, 32, -124, 40, -125, 50, -135, 58],
  [-77, 9, -60, 10, -50, 0, -35, -6, -40, -22, -58, -38, -68, -52, -75, -48, -71, -30, -70, -18, -81, -5],
  [-10, 36, -9, 43, -1, 46, -5, 48, 4, 52, 9, 57, 5, 61, 15, 69, 40, 68, 40, 45, 28, 41, 23, 37, 18, 40, 15, 38, 8, 44, 0, 39],
  [-5, 50, 1, 51, 0, 55, -3, 58, -6, 56, -4, 53],
  [-17, 15, -10, 30, -6, 36, 10, 37, 20, 31, 33, 31, 43, 12, 51, 12, 40, -4, 40, -15, 33, -29, 19, -35, 12, -17, 9, 4, -8, 5],
  [-52, 60, -44, 60, -20, 70, -24, 82, -60, 80],
];

export const STOPS = [
  { name: 'London', at: project(-1, 51.5), color: '#F2B84B', label: [0, -34] },
  { name: 'Fermilab', at: project(-88, 42), color: '#2EC4B6', label: [0, -34] },
  { name: 'LIGO', at: project(-91, 30), color: '#9B7BEA', label: [0, 36] },
  { name: 'Atacama', at: project(-68, -23), color: '#FF6B57', label: [0, 36] },
  { name: 'CERN', at: project(6, 46), color: '#6BF0FF', label: [34, 30] },
  { name: 'Orbit', at: [1130, 170] as [number, number], color: '#FFD166', label: [0, -34] },
] as const;

export const stopButton = (i: number): Rect => ({ x: STOPS[i].at[0] - 24, y: STOPS[i].at[1] - 24, w: 48, h: 48 });

const mapBack = cached((ctx) => {
  flat(ctx, 0, 0, 1280, 720, '#7DC8C8');
  ctx.strokeStyle = 'rgba(255,248,236,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x < 1280; x += 107) { ctx.moveTo(x, 0); ctx.lineTo(x, 720); }
  for (let y = 0; y < 720; y += 88) { ctx.moveTo(0, y); ctx.lineTo(1280, y); }
  ctx.stroke();
  for (const coast of LAND) {
    const points: number[] = [];
    for (let i = 0; i < coast.length; i += 2) points.push(...project(coast[i], coast[i + 1]));
    poly(ctx, points, '#F5E6C8', 3);
  }
});

/** `unlocked` is the highest level open; levels below it are stamped. */
export function drawMap(ctx: Ctx, time: number, unlocked: number, sinceEntered: number): void {
  mapBack(ctx);
  for (let i = 0; i + 1 < STOPS.length; i++) {
    const [ax, ay] = STOPS[i].at, [bx, by] = STOPS[i + 1].at;
    const mx = (ax + bx) / 2, my = Math.min(ay, by) - 80;
    const current = i + 2 === unlocked;
    ctx.setLineDash([10, 10]);
    ctx.lineDashOffset = current ? -time * 30 : 0;
    ctx.lineWidth = current ? 5 : 3;
    ctx.strokeStyle = i + 2 <= unlocked ? OUTLINE : 'rgba(30,27,46,0.25)';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my, bx, by);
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
