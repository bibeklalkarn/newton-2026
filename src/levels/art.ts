/** Shared painting helpers for the level backdrops. */
import { roundedRectPath, shape, VIEW_H, VIEW_W } from '../engine/renderer';

export type Ctx = CanvasRenderingContext2D;

export const box = (ctx: Ctx, x: number, y: number, w: number, h: number, fill: string, line = 3, r = 3) =>
  shape(ctx, roundedRectPath(x, y, w, h, r), fill, line);

export const flat = (ctx: Ctx, x: number, y: number, w: number, h: number, fill: string) => {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
};

export function circle(ctx: Ctx, x: number, y: number, r: number, fill: string, line = 0): void {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  if (line) return shape(ctx, p, fill, line);
  ctx.fillStyle = fill;
  ctx.fill(p);
}

export function poly(ctx: Ctx, points: number[], fill: string, line = 0): void {
  const p = new Path2D();
  for (let i = 0; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
  p.closePath();
  if (line) return shape(ctx, p, fill, line);
  ctx.fillStyle = fill;
  ctx.fill(p);
}

export function gradient(ctx: Ctx, stops: string[], top = 0, bottom = VIEW_H): void {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function cloud(ctx: Ctx, x: number, y: number, s: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (const [dx, dy, r] of [[0, 0, 22], [28, -12, 28], [62, -4, 24], [90, 4, 16], [30, 6, 24]]) {
    ctx.moveTo(x + (dx + r) * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  ctx.fill();
}

export function bush(ctx: Ctx, x: number, y: number, s: number): void {
  for (const [dx, dy, r] of [[-14, -12, 14], [12, -14, 16], [0, -28, 17]]) {
    circle(ctx, x + dx * s, y + dy * s, r * s, '#7C9A55', 2);
  }
}

/** A painting that never changes is drawn once at 2x and then blitted each frame. */
export function cached(paint: (ctx: Ctx) => void): (ctx: Ctx) => void {
  let layer: HTMLCanvasElement | null = null;
  return (ctx) => {
    if (!layer) {
      layer = document.createElement('canvas');
      layer.width = VIEW_W * 2;
      layer.height = VIEW_H * 2;
      const g = layer.getContext('2d')!;
      g.scale(2, 2);
      paint(g);
    }
    ctx.drawImage(layer, 0, 0, VIEW_W, VIEW_H);
  };
}
