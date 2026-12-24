// Turn the painted LIGO concept frame into game art: the empty hall plus the two mirrors as props.
// Run from the repo root: node tools/make_ligo_plate.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';
import { inpaint, rasterise } from './inpaint.mjs';

const frame = jpeg.decode(readFileSync('docs/concept/level3_ligo_1798055849228.jpg'), { useTArray: true });
const { width: W, height: H } = frame;
const rect = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
// outlines measured on zooms: A is 2x from (150, 240), B is 2.5x from (640, 340)
const A = (...p) => ({ poly: p.map(([x, y]) => [150 + x / 2, 240 + y / 2]) });
const B = (...p) => ({ poly: p.map(([x, y]) => [640 + x / 2.5, 340 + y / 2.5]) });
const beam = (...pts) => ({ line: pts, width: 9 });

// Newton's hands are left out: the game draws the handle
const cart = A([688, 522], [745, 512], [770, 525], [815, 500], [880, 700], [1045, 722], [1045, 750], [985, 775],
  [975, 815], [930, 835], [900, 815], [790, 815], [745, 830], [705, 812], [695, 750], [712, 735], [692, 562]);
const mirror = B([690, 225], [835, 248], [838, 300], [808, 378], [832, 400], [828, 445], [798, 455], [795, 520], [748, 565],
  [748, 608], [792, 630], [788, 662], [700, 668], [648, 632], [695, 605], [695, 545], [572, 472], [578, 455]);
const actors = [
  A([80, 28], [470, 28], [470, 232], [420, 290], [375, 240], [80, 240]), // speech bubble
  A([440, 205], [610, 205], [650, 300], [665, 440], [760, 465], [780, 520], [720, 530], [660, 560], [650, 690], [690, 705], [640, 740],
    [560, 690], [520, 640], [420, 640], [390, 705], [320, 670], [360, 540], [365, 480], [440, 430], [435, 280]), // Newton
  cart, mirror,
  B([870, 50], [1010, 50], [1115, 130], [1140, 290], [1110, 420], [1115, 600], [1140, 680], [890, 675], [915, 480], [835, 320], [800, 245], [880, 190]), // Noor
  beam([545, 552], [915, 488]), beam([778, 386], [915, 488]),
  { oval: [735, 610, 110, 75] }, // the glowing wave on the floor
];
const hud = [rect(34, 34, 218, 134), rect(536, 30, 806, 82), rect(452, 106, 892, 186), rect(1026, 36, 1192, 148), rect(1208, 10, 1344, 134)];

const rgb = new Float32Array(W * H * 3);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = frame.data[i * 4 + c];
const grow = (m, times) => {
  for (let n = 0; n < times; n++) {
    const from = Uint8Array.from(m);
    for (let i = W; i < W * (H - 1); i++) if (from[i - 1] || from[i + 1] || from[i - W] || from[i + W]) m[i] = 1;
  }
  return m;
};

// the laser beams are thin: blend their surroundings over them
const beams = rasterise([beam([545, 552], [915, 488]), beam([778, 386], [915, 488])], W, H);
for (let pass = 0; pass < 200; pass++) {
  for (let i = 0; i < W * H; i++) if (beams[i]) for (let c = 0; c < 3; c++) {
    rgb[i * 3 + c] = (rgb[(i - 1) * 3 + c] + rgb[(i + 1) * 3 + c] + rgb[(i - W) * 3 + c] + rgb[(i + W) * 3 + c]) / 4;
  }
}

// Where the figures stood, rebuild the hall from its own clean parts.
const mask = grow(rasterise([...hud, ...actors.filter((a) => !a.line)], W, H), 4);
const plate = Float32Array.from(rgb);
const put = (x, y, sx, sy, t = 1) => {
  for (let c = 0; c < 3; c++) plate[(y * W + x) * 3 + c] += (rgb[(sy * W + sx) * 3 + c] - plate[(y * W + x) * 3 + c]) * t;
};
const pingpong = (v, n) => (v % (2 * n) < n ? v % (2 * n) : 2 * n - 1 - (v % (2 * n)));
const ramp = (v) => Math.max(0, Math.min(1, v));

// the speech bubble is high enough that the other side of the hall shows what it hid
for (let y = 230; y < 392; y++) for (let x = 180; x < 400; x++) if (mask[y * W + x]) put(x, y, 1343 - x, y);

for (let y = 340; y < 610; y++) {
  for (let x = 250; x < 1094; x++) {
    const window_ = ((x - 672) / 234) ** 2 + ((y - 354) / 142) ** 2 < 1;
    if (window_ && y < 478) {
      // the lower half of the oval window is its upper half turned about the centre
      if (mask[y * W + x]) put(x, y, 1344 - x, 708 - y);
    } else if (x < 462 || x >= 882) {
      // the side walls run vertically: carry down the clean row above Noor, mirrored for Newton's side
      const fade = mask[y * W + x] ? 1 : Math.min(ramp((y - 396) / 30), ramp((x - 250) / 24), ramp((1093 - x) / 24));
      put(x, y, Math.max(x, 1343 - x), 354, fade);
    } else if (y >= 478) put(x, y, 700 + pingpong(x - 462, 150), Math.min(y, 518)); // inner walkway and its supports
    else if (mask[y * W + x]) put(x, y, Math.max(x, 1343 - x), 354);
  }
}
// the side railings, borrowing posts from the clean stretch on the left
for (let y = 506; y < 610; y++) {
  for (let x = 250; x < 462; x++) {
    const sx = 176 + ((x - 250) % 122), fade = Math.min(ramp((y - 506) / 6), ramp((x - 250) / 20));
    put(x, y, sx, y, fade);
    put(1343 - x, y, sx, y, fade);
  }
}
// title, wave strip and corner buttons are patched (the game draws its own over them)
plate.set(inpaint(plate, W, H, rasterise(hud, W, H)));

mkdirSync('public/ligo', { recursive: true });
const data = Buffer.alloc(W * H * 4, 255);
for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.round(plate[i * 3 + c]);
writeFileSync('public/ligo/hall.jpg', jpeg.encode({ data, width: W, height: H }, 92).data);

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
  writeFileSync(`public/ligo/${name}.png`, PNG.sync.write(png));
  console.log(name, 'at', x0, y0, png.width, png.height);
}
cut('cart', cart);
cut('mirror', mirror);
