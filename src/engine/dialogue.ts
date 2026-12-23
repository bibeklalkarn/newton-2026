import { CREAM, FONT, OUTLINE, VIEW_W, shape } from './renderer';

function wrapLines(ctx: CanvasRenderingContext2D, text: string): string[] {
  const lines: string[] = [];
  const fits = (s: string) => ctx.measureText(s).width <= 300;
  for (const paragraph of text.split(/\r?\n/)) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (fits(candidate)) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      for (const char of word) {
        if (line && !fits(line + char)) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function drawBubble(ctx: CanvasRenderingContext2D, anchorX: number, anchorY: number, text: string): void {
  if (!text.trim()) return;
  ctx.save();
  ctx.font = `600 18px ${FONT}`;
  const lines = wrapLines(ctx, text.trim());
  const w = lines.reduce((max, line) => Math.max(max, ctx.measureText(line).width), 24) + 36;
  const h = 20 + lines.length * 24;
  const left = Math.max(6, Math.min(anchorX - w / 2, VIEW_W - w - 6));
  const right = left + w;
  const bottom = anchorY - 12;
  const top = bottom - h;
  const tail = Math.max(left + 26, Math.min(anchorX, right - 26));

  // One outline around the body and tail keeps the tail open at its base.
  const p = new Path2D();
  p.moveTo(left + 18, top);
  p.arcTo(right, top, right, bottom, 18);
  p.arcTo(right, bottom, left, bottom, 18);
  p.lineTo(tail + 8, bottom);
  p.lineTo(anchorX, anchorY);
  p.lineTo(tail - 8, bottom);
  p.arcTo(left, bottom, left, top, 18);
  p.arcTo(left, top, right, top, 18);
  p.closePath();

  ctx.save();
  ctx.translate(3, 4);
  ctx.fillStyle = 'rgba(30,27,46,0.22)';
  ctx.fill(p);
  ctx.restore();
  shape(ctx, p, CREAM, 3);
  ctx.fillStyle = OUTLINE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, left + w / 2, top + 22 + i * 24));
  ctx.restore();
}

/** Non-blocking bubble queue: one line at a time, the game keeps running underneath. */
export class Speech {
  private queue: string[] = [];
  private left = 0;
  text = '';

  say(...lines: string[]): void {
    this.queue = lines;
    this.left = 0;
    this.update(0);
  }

  update(dt: number): void {
    this.left -= dt;
    if (this.left > 0) return;
    this.text = this.queue.shift() ?? '';
    this.left = this.text ? 1.4 + this.text.length * 0.04 : 0;
  }
}
