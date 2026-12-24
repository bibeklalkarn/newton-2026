// Turn the painted Atacama concept frame into game art: the empty valley plus a crystal step and a galaxy orb.
// Run from the repo root: node tools/make_atacama_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { inpaint, rasterise } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level4_atacama_1798055870401.jpg'), { useTArray: true });
const { width: W, height: H } = frame;
const rect = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
// outlines measured on 2x zooms: A from (60, 290), B from (620, 240)
const zoom = (ox, oy) => (pts) => pts.map(([x, y]) => [ox + x / 2, oy + y / 2]);
const a = zoom(60, 290), b = zoom(620, 240);
const A = (...p) => ({ poly: a(p) });
const B = (...p) => ({ poly: b(p) });

const newton = A([250, 240], [350, 245], [400, 300], [380, 390], [440, 410], [455, 470], [440, 540], [395, 555], [370, 600],
  [370, 640], [345, 700], [360, 740], [270, 745], [260, 710], [245, 710], [250, 740], [180, 740], [190, 660], [215, 610],
  [155, 615], [150, 545], [215, 490], [200, 420], [165, 400], [170, 300]);
const noor = B([590, 455], [625, 460], [680, 505], [690, 440], [730, 400], [790, 405], [815, 395], [850, 440], [855, 545],
  [815, 550], [850, 580], [825, 640], [800, 700], [800, 800], [835, 845], [750, 850], [745, 810], [735, 845], [670, 840],
  [700, 790], [695, 660], [670, 660], [625, 640], [625, 575], [680, 570], [635, 510]);
const bubble = A([355, 30], [750, 30], [750, 215], [470, 220], [400, 265], [410, 220], [355, 210]);
const crystals = [
  B([68, 385], [130, 348], [225, 350], [282, 388], [265, 425], [180, 490], [120, 455], [80, 425]),
  B([275, 338], [320, 312], [420, 312], [462, 345], [440, 375], [370, 425], [300, 385]),
  B([452, 305], [500, 282], [585, 282], [622, 312], [595, 345], [545, 382], [480, 345]),
];
const orbs = [B([505, 180], [540, 135], [580, 140], [628, 175], [615, 230], [570, 248], [530, 248], [520, 215]),
  B([990, 40], [1025, 0], [1080, 0], [1105, 50], [1085, 90], [1060, 105], [1000, 75])];
const boulder = B([805, 150], [840, 112], [895, 118], [935, 150], [932, 215], [885, 218], [820, 195]);
const hud = [rect(20, 8, 392, 130), rect(530, 30, 814, 90), rect(1040, 36, 1205, 116), rect(1210, 16, 1330, 124)];

const rgb = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = frame.data[i * 4 + c];
const plate = Float32Array.from(rgb);

/** Cover a shape with clean art copied from (dx, dy) away, feathered at the rim. */
function clone(shape, dx, dy, feather = 11) {
  const m = rasterise([shape], W, H);
  const depth = Float32Array.from(m), source = Float32Array.from(plate); // so later patches can borrow from earlier ones
  for (let n = 1; n < feather; n++) {
    for (let i = W; i < W * (H - 1); i++) {
      if (depth[i] === n && [i - 1, i + 1, i - W, i + W].every((j) => depth[j] >= n)) depth[i] = n + 1;
    }
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!m[i]) continue;
      const j = Math.min(H - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx)), t = depth[i] / feather;
      for (let c = 0; c < 3; c++) plate[i * 3 + c] += (source[j * 3 + c] - plate[i * 3 + c]) * t;
    }
  }
}

/** Fill a shape row by row from its two sides: right for the dome, whose stonework runs level. */
function blendRows(shape) {
  const m = rasterise([shape], W, H);
  const from = Float32Array.from(plate);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!m[y * W + x]) continue;
      let end = x;
      while (m[y * W + end]) end++;
      for (let k = x; k < end; k++) {
        const t = (k - x + 1) / (end - x + 1);
        for (let c = 0; c < 3; c++) plate[(y * W + k) * 3 + c] = from[(y * W + x - 2) * 3 + c] * (1 - t) + from[(y * W + end + 1) * 3 + c] * t;
      }
      x = end;
    }
  }
}

// the speech bubble over the mesas, first, so later patches borrow clean rock
clone(rect(222, 294, 448, 414), 216, -4);
// the crystal steps and the beam reaching them
clone({ poly: [[596, 436], [662, 412], [762, 390], [766, 490], [662, 494], [596, 496]] }, -12, 82);
clone({ poly: [[752, 390], [852, 370], [856, 452], [755, 468]] }, -118, -52);
// Newton: rock wall behind, floor under the feet (the wheel stays whole)
clone({ poly: [[140, 395], [262, 395], [292, 470], [292, 500], [132, 500]] }, 270, -108);
clone({ poly: [[132, 493], [292, 493], [292, 525], [262, 540], [262, 590], [132, 590]] }, 272, -198);
clone({ poly: [[132, 586], [252, 586], [252, 672], [132, 672]] }, -128, 16);
// Noor: cliff wall, then floor
clone({ poly: [[915, 440], [1052, 434], [1054, 600], [915, 600]] }, -232, 4);
clone({ poly: [[915, 594], [1050, 594], [1042, 672], [915, 672]] }, 118, 22);
// the last crystal, once Noor is gone from where it borrows
clone({ poly: [[842, 370], [934, 368], [934, 436], [844, 446]] }, 170, 24);
// a stray wisp by the dome cliff
clone(rect(836, 408, 884, 452), 6, 44);
// the laser bridge, filled with the canyon just above it
clone(rect(570, 644, 804, 696), 0, -54);
// starlight, orbs and boulder on the observatory
blendRows({ poly: [[955, 256], [1000, 228], [1110, 224], [1180, 244], [1180, 312], [1150, 318], [1150, 352], [1012, 352], [1012, 305], [955, 300]] });

clone({ oval: [904, 334, 40, 38] }, -74, 0);

// title, key counter and corner buttons are small patches of sky (the game draws its own)
plate.set(inpaint(plate, W, H, rasterise(hud, W, H)));

mkdirSync('public/atacama', { recursive: true });
const data = Buffer.alloc(W * H * 4, 255);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(plate[i * 3 + c]);
writeFileSync('public/atacama/valley.jpg', jpeg.encode({ data, width: W, height: H }, 92).data);

function cut(name, shape) {
  const m = rasterise([shape], W, H);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < W * H; i++) if (m[i]) {
    x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); y0 = Math.min(y0, i / W | 0); y1 = Math.max(y1, i / W | 0);
  }
  const png = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * W + x, o = ((y - y0) * png.width + x - x0) * 4;
      for (let c = 0; c < 3; c++) png.data[o + c] = frame.data[i * 4 + c];
      png.data[o + 3] = m[i] ? ([i - 1, i + 1, i - W, i + W].every((j) => m[j]) ? 255 : 140) : 0;
    }
  }
  writeFileSync(`public/atacama/${name}.png`, PNG.sync.write(png));
  console.log(name, png.width, png.height);
}
cut('crystal', crystals[0]);
cut('orb', orbs[0]);
cut('boulder', boulder);
