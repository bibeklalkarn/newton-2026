// Turn the painted orbit concept frame into game art: the empty station plus the 1687 orchard inside the doorway.
// Run from the repo root: node tools/make_orbit_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { inpaint, rasterise } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level6_orbit_1798055885040.jpg'), { useTArray: true });
const { width: W, height: H } = frame;
const rect = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const oval = (x, y, rx, ry) => ({ oval: [x, y, rx, ry] });
const poly = (...p) => ({ poly: p });
const line = (width, ...p) => ({ line: p, width });

let art = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) art[i * 3 + c] = frame.data[i * 4 + c];

/** Fill a shape with pixels from elsewhere, fading the edge over `feather` pixels. */
function clone(shape, at, feather = 9) {
  const mask = rasterise([shape], W, H);
  const from = Float32Array.from(art);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!mask[i]) continue;
      let near = feather;
      for (let r = 1; r < feather; r++) {
        if ([[r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dy]) => {
          const u = x + dx, v = y + dy;
          return u >= 0 && u < W && v >= 0 && v < H && !mask[v * W + u];
        })) { near = r; break; }
      }
      const [sx, sy] = at(x, y);
      const j = Math.max(0, Math.min(H - 1, sy)) * W + Math.max(0, Math.min(W - 1, sx));
      const t = near / feather;
      for (let c = 0; c < 3; c++) art[i * 3 + c] += (from[j * 3 + c] - art[i * 3 + c]) * t;
    }
  }
}

// the doorway's view of 1687, before Noor's side of it is painted out
{
  const CX = 1062, CY = 415, RX = 80, RY = 138;
  const noor = poly([1090, 296], [1122, 292], [1150, 320], [1150, 560], [1112, 545], [1122, 470], [1126, 400], [1096, 345]);
  const x0 = CX - RX - 20, y0 = CY - RY - 20, w = RX * 2 + 40, h = RY * 2 + 40;
  const part = new Float32Array(w * h * 3), hole = new Uint8Array(w * h);
  const covered = rasterise([noor], W, H);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const j = (y + y0) * W + x + x0;
      hole[y * w + x] = covered[j];
      for (let c = 0; c < 3; c++) part[(y * w + x) * 3 + c] = art[j * 3 + c];
    }
  }
  const filled = inpaint(part, w, h, hole);
  const png = new PNG({ width: RX * 2, height: RY * 2 });
  for (let y = 0; y < RY * 2; y++) {
    for (let x = 0; x < RX * 2; x++) {
      const i = (y * RX * 2 + x) * 4, j = ((y + 20) * w + x + 20) * 3;
      for (let c = 0; c < 3; c++) png.data[i + c] = filled[j + c];
      const r = Math.hypot((x - RX) / RX, (y - RY) / RY);
      png.data[i + 3] = 255 * Math.max(0, Math.min(1, (1 - r) * 14));
    }
  }
  mkdirSync('public/orbit', { recursive: true });
  writeFileSync('public/orbit/orchard.png', PNG.sync.write(png));
}

// Everything painted over space and the planet goes: paths, pins, HUD, bubble, Newton, Noor and the doorway.
const newton = poly([600, 200], [660, 184], [716, 192], [752, 240], [760, 296], [820, 306], [834, 344], [806, 372], [758, 380],
  [756, 442], [732, 500], [718, 560], [646, 568], [592, 510], [584, 442], [542, 420], [542, 362], [582, 328], [580, 256]);
const noor = poly([956, 250], [1060, 228], [1160, 236], [1260, 248], [1282, 330], [1282, 480], [1270, 572], [1100, 590],
  [1008, 578], [954, 534], [952, 390]);
art = inpaint(art, W, H, rasterise([
  line(8, [181, 478], [200, 425], [232, 378], [272, 346], [297, 313], [332, 268]),
  line(8, [332, 615], [350, 550], [370, 505], [400, 455], [421, 418], [433, 378], [448, 352], [482, 293], [502, 268]),
  line(8, [445, 392], [480, 358], [520, 324], [570, 296], [620, 279], [660, 270]),
  oval(182, 503, 26, 40), oval(422, 414, 24, 38), oval(322, 620, 26, 40),
], W, H));
const big = rasterise([
  newton, noor,
  rect(0, 0, 296, 224), rect(516, 0, 828, 72), rect(1006, 56, 1196, 196), rect(1188, 34, 1330, 156), rect(378, 136, 632, 296),
], W, H);
const elements = Uint8Array.from(big);
for (let n = 0; n < 6; n++) {
  const from = Uint8Array.from(elements);
  for (let i = W; i < W * (H - 1); i++) if (from[i - 1] || from[i + 1] || from[i - W] || from[i + W]) elements[i] = 1;
}
// the beacon and the deck stay as painted
const station = rasterise([
  poly([874, 156], [889, 156], [894, 202], [920, 220], [948, 238], [962, 268], [952, 300], [950, 470], [960, 494], [950, 500],
    [812, 500], [800, 486], [812, 464], [812, 300], [800, 268], [814, 240], [842, 220], [868, 202]),
  poly([396, 616], [458, 578], [560, 576], [668, 540], [700, 528], [760, 524], [804, 496], [950, 498], [958, 538], [1080, 542], [1150, 562],
    [1200, 602], [1330, 574], [1330, 756], [396, 756]),
  poly([0, 572], [196, 572], [196, 700], [0, 700]),
], W, H);

// the planet's limb, as a circle through points read off the painting
const LIMB = [[40, 495], [100, 470], [220, 432], [290, 414], [370, 396], [500, 380], [660, 373], [1300, 495]];
const circleFit = (() => {
  const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (const [x, y] of LIMB) {
    const row = [x, y, 1, -(x * x + y * y)];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) m[i][j] += row[i] * row[j];
  }
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    if (k === i) continue;
    const f = m[k][i] / m[i][i];
    for (let j = 0; j < 4; j++) m[k][j] -= f * m[i][j];
  }
  const [D, E, F] = [0, 1, 2].map((i) => m[i][3] / m[i][i]);
  return { x: -D / 2, y: -E / 2, r: Math.sqrt((D * D + E * E) / 4 - F) };
})();
const radius = (x, y) => Math.hypot(x - circleFit.x, y - circleFit.y) - circleFit.r;

// the sky: one smooth field fitted to the dark pixels, so no patch edges can show
const terms = (x, y) => { const u = x / W - 0.5, v = y / H - 0.3; return [1, u, v, u * u, u * v, v * v, u ** 3, u * u * v, u * v * v, v ** 3, u ** 4, v ** 4]; };
const N = terms(0, 0).length;
const solve = [0, 1, 2].map(() => Array.from({ length: N }, () => new Float64Array(N + 1)));
for (let y = 20; y < H; y += 3) {
  for (let x = 20; x < W - 20; x += 3) {
    const i = y * W + x;
    if (elements[i] || station[i] || radius(x, y) < 45) continue;
    if (art[i * 3] + art[i * 3 + 1] + art[i * 3 + 2] > 300) continue; // stars
    const t = terms(x, y);
    for (let c = 0; c < 3; c++) for (let a = 0; a < N; a++) { for (let b = 0; b < N; b++) solve[c][a][b] += t[a] * t[b]; solve[c][a][N] += t[a] * art[i * 3 + c]; }
  }
}
const coeff = solve.map((m) => {
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    if (k === i) continue;
    const f = m[k][i] / m[i][i];
    for (let j = i; j <= N; j++) m[k][j] -= f * m[i][j];
  }
  return m.map((row, i) => row[N] / row[i]);
});
const sky = (x, y, c) => terms(x, y).reduce((a, t, i) => a + t * coeff[c][i], 0);

const source = Float32Array.from(art);
/** Where to borrow planet from: Newton's patch turns round from the left, Noor's mirrors across the limb. */
function borrow(x, y) {
  if (x < 900) {
    const dx = x - circleFit.x, dy = y - circleFit.y, a = -270 / circleFit.r;
    return [circleFit.x + dx * Math.cos(a) - dy * Math.sin(a), circleFit.y + dx * Math.sin(a) + dy * Math.cos(a) - 14]; // set the borrowed limb down level
  }
  return [2 * circleFit.x - x, y];
}
// soften the edges of what gets replaced on the planet
const soft = Float32Array.from(elements);
for (let n = 0; n < 10; n++) {
  const from = Float32Array.from(soft);
  for (let i = W; i < W * (H - 1); i++) soft[i] = Math.max(from[i], (from[i - 1] + from[i + 1] + from[i - W] + from[i + W]) / 4);
}
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (station[i]) continue;
    const r = radius(x, y);
    if (soft[i] > 0.01) {
      const [u, v] = borrow(x, y).map(Math.round);
      const j = (Math.max(0, Math.min(H - 1, v)) * W + Math.max(30, Math.min(W - 30, u))) * 3;
      for (let c = 0; c < 3; c++) art[i * 3 + c] += (source[j + c] - art[i * 3 + c]) * Math.min(1, soft[i] * 1.6);
    }
    if (r <= 10) continue;
    const mix = Math.max(Math.min(1, (r - 30) / 40), Math.min(1, soft[i] * 1.6) * Math.min(1, (r - 10) / 20)); // patched sky takes the field sooner
    // keep the painted stars that were never covered
    const [sr, sg, sb] = [0, 1, 2].map((c) => source[i * 3 + c]);
    const paths = x > 150 && x < 900 && y < 340; // dash residue is warm, real stars there are not
    const star = !elements[i] && sb >= sr + (paths ? 25 : -12) && sr + sg + sb - sky(x, y, 0) - sky(x, y, 1) - sky(x, y, 2) > 45;
    for (let c = 0; c < 3; c++) {
      const clear = star ? source[i * 3 + c] : sky(x, y, c);
      art[i * 3 + c] += (clear - art[i * 3 + c]) * mix;
    }
  }
}

// the beacon: empty the glass so the game can stand its own five keys in it
{
  const from = Float32Array.from(art);
  for (let y = 286; y < 464; y++) {
    for (let x = 820; x < 944; x++) {
      const t = (x - 820) / 124;
      for (let c = 0; c < 3; c++) art[(y * W + x) * 3 + c] = from[(y * W + 819) * 3 + c] * (1 - t) + from[(y * W + 945) * 3 + c] * t;
    }
  }
}
clone(poly([786, 312], [822, 306], [830, 345], [812, 372], [786, 372]), (x, y) => [1763 - x, y], 4);

// crop away the painted cream border
const CW = 1272, CH = 716, LEFT = 36, TOP = 20;
const out = Buffer.alloc(CW * CH * 4, 255);
for (let y = 0; y < CH; y++) {
  for (let x = 0; x < CW; x++) {
    for (let c = 0; c < 3; c++) out[(y * CW + x) * 4 + c] = Math.max(0, Math.min(255, art[((y + TOP) * W + x + LEFT) * 3 + c]));
  }
}
writeFileSync('public/orbit/station.jpg', jpeg.encode({ data: out, width: CW, height: CH }, 92).data);
