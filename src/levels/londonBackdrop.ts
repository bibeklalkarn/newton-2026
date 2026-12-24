/** London is the painted concept frame itself (see tools/make_london_plate.mjs), brought to life. Also the 1687 orchard. */
import { box, cached, circle, cloud, flat, gradient, poly, type Ctx } from './art';

const K = 1280 / 1344; // frame pixels to game units
const art = {} as Record<'plate' | 'portal' | 'awning' | 'ball', HTMLImageElement>;

export async function loadLondon(): Promise<void> {
  await Promise.all((['plate', 'portal', 'awning', 'ball'] as const).map(async (name) => {
    const img = new Image();
    img.src = `${import.meta.env.BASE_URL}london/${name}.${name === 'plate' ? 'jpg' : 'png'}`;
    await img.decode();
    art[name] = img;
  }));
}

/** The frame, with sunlight, drifting motes and a few birds moving over it. */
export function drawPlate(ctx: Ctx, time: number): void {
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art.plate, 0, 0, 1280, 720);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sun = ctx.createRadialGradient(630, 300, 0, 630, 300, 330);
  sun.addColorStop(0, `rgba(255,206,120,${0.2 + Math.sin(time * 0.7) * 0.04})`);
  sun.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 34; i++) {
    const x = (i * 197 + time * (6 + (i % 5) * 3)) % 1320 - 20;
    const y = 120 + ((i * 131) % 520) + Math.sin(time * 0.6 + i) * 18;
    circle(ctx, x, y, 1.2 + (i % 3) * 0.7, `rgba(255,226,160,${0.18 + 0.16 * Math.sin(time * 1.7 + i * 2)})`);
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,58,82,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const x = ((time * 26 + i * 34) % 1700) - 120, y = 150 + i * 13 + Math.sin(time + i) * 6;
    const flap = Math.sin(time * 7 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - flap);
    ctx.quadraticCurveTo(x - 3, y - 3, x, y);
    ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y - flap);
    ctx.stroke();
  }
  const shade = ctx.createRadialGradient(640, 330, 380, 640, 360, 820);
  shade.addColorStop(0, 'rgba(40,20,50,0)');
  shade.addColorStop(1, 'rgba(40,20,50,0.34)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);
}

/** Continue the painted deck across the gap, for the room where it is one floor. */
export function drawDeckBridge(ctx: Ctx): void {
  // stone ledge and brickwork borrowed from the left building
  for (let x = 420; x < 780; x += 180) {
    const w = Math.min(180, 780 - x);
    ctx.drawImage(art.plate, 40, 456, w / K, 82, x, 617, w + 1, 82 * K);
    ctx.drawImage(art.plate, 40, 510, w / K, 28, x, 694, w + 1, 28 * K);
  }
}

export function drawPortal(ctx: Ctx, time: number, size: number): void {
  if (size <= 0) return;
  ctx.save();
  ctx.translate(1041, 503);
  ctx.scale(size, size);
  const pulse = 1 + Math.sin(time * 3) * 0.012;
  ctx.drawImage(art.portal, -63 * pulse, -113.5 * pulse, 126 * pulse, 227 * pulse);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(110,235,255,${0.42 - i * 0.05})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-2, 0, 36 - i * 6, 68 - i * 11, 0, time * (2 + i * 0.5) + i * 1.3, time * (2 + i * 0.5) + i * 1.3 + 1.8);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 150);
  glow.addColorStop(0, `rgba(60,200,220,${0.18 + Math.sin(time * 4) * 0.05})`);
  glow.addColorStop(1, 'rgba(60,200,220,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-150, -150, 300, 300);
  ctx.restore();
}

/** The painted canopy, swung about its pivot. It was painted sloping at about 22 degrees. */
export function drawAwning(ctx: Ctx, pivotX: number, pivotY: number, angle: number): void {
  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(((angle - 22) * Math.PI) / 180);
  ctx.drawImage(art.awning, 292.4 - 300, 303.8 - 312, 168.6, 98);
  ctx.restore();
}

export const drawBall = (ctx: Ctx, x: number, y: number): void => ctx.drawImage(art.ball, x - 21, y - 21, 42, 43);

/** A pipe or pole with a lit side, to sit with the painted ones. */
export function pipe(ctx: Ctx, points: number[], width = 20): void {
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [color, w, shift] of [['#2B2633', width + 5, 0], ['#6E7684', width, 0], ['#939CA8', width * 0.55, -2], ['#C9CFD4', width * 0.18, -4]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i] + shift, points[i + 1] + shift / 2);
    ctx.stroke();
  }
}

/** Timber with a lit top edge, grain and iron-dark joints. */
export function timber(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#E2B073');
  g.addColorStop(0.3, '#BC8450');
  g.addColorStop(1, '#7C5134');
  box(ctx, x, y, w, h, '#BC8450', 3, 4);
  ctx.fillStyle = g;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  for (let gx = x + 14; gx < x + w - 14; gx += 37) flat(ctx, gx, y + h * 0.55, 18, 1.5, 'rgba(80,45,25,0.45)');
}

export function scaffold(ctx: Ctx, x: number, y: number, w: number, bottom: number): void {
  ctx.lineCap = 'round';
  for (const [color, width] of [['#3A2A2A', 9], ['#A06C43', 5]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const px of [x + 10, x + w - 10]) { ctx.moveTo(px, y); ctx.lineTo(px, bottom); }
    for (let py = y; py + 80 <= bottom; py += 80) {
      ctx.moveTo(x + 10, py); ctx.lineTo(x + w - 10, py + 80);
      ctx.moveTo(x + w - 10, py); ctx.lineTo(x + 10, py + 80);
    }
    ctx.stroke();
  }
}

const orchard = cached((ctx) => {
  gradient(ctx, ['#7FB0B5', '#F4C892', '#FFE9BD'], 0, 560);
  circle(ctx, 960, 210, 54, '#FFF3D0');
  for (const [x, y, rx, ry, c] of [[250, 620, 480, 220, '#A9BC73'], [950, 640, 560, 200, '#93AD62']] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI, 0);
    ctx.fill();
  }
  // Woolsthorpe manor in the distance
  box(ctx, 700, 380, 190, 100, '#D9C29A', 2);
  poly(ctx, [690, 380, 735, 330, 855, 330, 900, 380], '#8B7A72', 2);
  for (const x of [720, 770, 820, 860]) flat(ctx, x, 405, 18, 28, '#6B5A62');
  for (const [x, y, s] of [[560, 500, 0.55], [1120, 480, 0.7], [1040, 520, 0.45]]) tree(ctx, x, y, s);
  tree(ctx, 250, 620, 1.55);
  box(ctx, -10, 620, 1300, 110, '#6DA34D');
  flat(ctx, 0, 650, 1280, 70, '#8C6A45');
  for (let x = 20; x < 1280; x += 46) poly(ctx, [x, 622, x + 5, 608, x + 10, 622], '#57873D');
});

function tree(ctx: Ctx, x: number, y: number, s: number): void {
  box(ctx, x - 16 * s, y - 130 * s, 32 * s, 130 * s, '#7A5138');
  for (const [dx, dy, r] of [[-70, -170, 60], [70, -175, 62], [0, -230, 76], [0, -160, 66]]) circle(ctx, x + dx * s, y + dy * s, r * s, '#5E8C45', 2);
  for (const [dx, dy] of [[-80, -185], [-30, -240], [40, -215], [85, -160], [-10, -150]]) circle(ctx, x + dx * s, y + dy * s, 8 * s, '#E84A4A', 1.5);
}

export function drawOrchardSky(ctx: Ctx, time: number): void {
  orchard(ctx);
  cloud(ctx, ((time * 7) % 1500) - 120, 150, 1, 'rgba(255,243,230,0.9)');
}
