/** Flat-vector drawing helpers. All coordinates are 1280x720 virtual units. */
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const OUTLINE = '#1E1B2E';
export const CREAM = '#FFF8EC';
export const FONT = "'Fredoka', ui-rounded, system-ui, sans-serif";

type Ctx = CanvasRenderingContext2D;

export function roundedRectPath(x: number, y: number, w: number, h: number, r: number): Path2D {
  const p = new Path2D();
  p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  return p;
}

export function circlePath(x: number, y: number, r: number): Path2D {
  const p = new Path2D();
  p.arc(x, y, r, 0, Math.PI * 2);
  return p;
}

export function ellipsePath(x: number, y: number, rx: number, ry: number, rot = 0): Path2D {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  return p;
}

/** Closed polygon through the given [x, y] points. */
export function polyPath(points: ReadonlyArray<readonly [number, number]>): Path2D {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}

export function stroke(ctx: Ctx, path: Path2D, width = 3, color = OUTLINE): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke(path);
}

/** Fill then outline. Pass lineWidth 0 for lineless shapes. */
export function shape(ctx: Ctx, path: Path2D, fill: string, lineWidth = 3): void {
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (lineWidth > 0) stroke(ctx, path, lineWidth);
}

/** Two-tone cel shape: base fill, a shade path clipped to it, then the outline. */
export function celShape(ctx: Ctx, path: Path2D, base: string, shade: string, shadePath: Path2D, lineWidth = 3): void {
  ctx.fillStyle = base;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = shade;
  ctx.fill(shadePath);
  ctx.restore();
  if (lineWidth > 0) stroke(ctx, path, lineWidth);
}

/** A thick rounded limb (arm/leg) with an outline around it. */
export function limb(ctx: Ctx, points: ReadonlyArray<readonly [number, number]>, width: number, color: string, outline = 3): void {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  stroke(ctx, p, width + outline * 2, OUTLINE);
  stroke(ctx, p, width, color);
}

/** Draw a repeating lineless silhouette layer offset by camera * depth. */
export function parallaxLayer(ctx: Ctx, cameraX: number, depth: number, tileW: number, drawTile: (ctx: Ctx) => void): void {
  const offset = -(((cameraX * depth) % tileW) + tileW) % tileW;
  for (let x = offset; x < VIEW_W; x += tileW) {
    ctx.save();
    ctx.translate(x, 0);
    drawTile(ctx);
    ctx.restore();
  }
}

/** Resize the backing store for HiDPI and set a letterboxed ('contain') virtual transform. */
export function fitCanvas(canvas: HTMLCanvasElement, ctx: Ctx): { scale: number; offsetX: number; offsetY: number } {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth;
  const cssH = canvas.clientHeight;
  const w = Math.round(cssW * dpr);
  const h = Math.round(cssH * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const scale = Math.min(cssW / VIEW_W, cssH / VIEW_H);
  const offsetX = (cssW - VIEW_W * scale) / 2;
  const offsetY = (cssH - VIEW_H * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr);
  return { scale, offsetX, offsetY };
}
