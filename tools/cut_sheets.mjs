// Rebuild the four transparent sprite sheets from the concept JPGs, laid out as sprites.json says.
// Run from the repo root: node tools/cut_sheets.mjs
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const meta = JSON.parse(readFileSync('docs/concept/sprites.json', 'utf8'));
const files = readdirSync('docs/concept');

// points on the source JPGs
const POCKETS = {
  newton_walk: [[1087, 372], [1145, 574]],
  newton_states: [[249, 431], [425, 397], [565, 426], [630, 292], [890, 392], [958, 270], [1066, 347]],
  noor_walk: [[162, 376], [785, 374]],
  noor_states: [[141, 383], [449, 382]],
};

for (const [name, sheet] of Object.entries(meta.sheets)) {
  const source = files.find((f) => f.startsWith(`${name}_sheet_`));
  const { width: W, height: H, data } = jpeg.decode(readFileSync(`docs/concept/${source}`), { useTArray: true });
  const min = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const near = (i) => [i % W && i - 1, i % W < W - 1 && i + 1, i >= W && i - W, i < W * (H - 1) && i + W]
    .filter((j) => j !== false && j !== 0);
  const flood = (start, seen, test) => {
    const part = [start];
    seen[start] = 1;
    for (let n = 0; n < part.length; n++) {
      for (const j of near(part[n])) if (!seen[j] && test(j)) { seen[j] = 1; part.push(j); }
    }
    return part;
  };

  // background: near-white reachable from the corner
  const bg = new Uint8Array(W * H);
  flood(1, bg, (i) => min(i) > 236);

  // the four figures are the four largest foreground blobs, left to right
  const seen = bg.slice();
  const blobs = [];
  for (let i = 0; i < W * H; i++) if (!seen[i]) blobs.push(flood(i, seen, () => true));
  const figures = blobs.sort((a, b) => b.length - a.length).slice(0, 4)
    .map((part) => {
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (const i of part) {
        const x = i % W, y = (i / W) | 0;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      return { part, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    })
    .sort((a, b) => a.x0 - b.x0);

  // background sealed inside a figure (between arm and body, chain loops), seeded by hand
  // because eyes and shoes are just as white as the backdrop
  const clear = bg.slice();
  for (const [x, y] of POCKETS[name]) {
    const core = flood(y * W + x, new Uint8Array(W * H), (i) => min(i) > 250);
    for (const i of flood(core[0], new Uint8Array(W * H), (i) => min(i) > 236)) clear[i] = 1;
  }

  const out = new PNG({ width: sheet.sheetW, height: sheet.sheetH });
  figures.forEach((f, n) => {
    const frame = sheet.frames[n];
    const left = frame.x + ((frame.w - f.w) >> 1);
    const top = frame.y + frame.baselineY - f.h;
    for (const i of f.part) {
      if (clear[i]) continue;
      // soften the rim so the white backdrop leaves no halo
      const rim = near(i).some((j) => clear[j]);
      const alpha = rim ? Math.min(255, Math.max(0, (245 - min(i)) * 2)) : 255;
      const x = left + (i % W) - f.x0, y = top + ((i / W) | 0) - f.y0;
      out.data.set([data[i * 4], data[i * 4 + 1], data[i * 4 + 2], alpha], (y * sheet.sheetW + x) * 4);
    }
    console.log(`${frame.name}: cut ${f.w}x${f.h}, json ${frame.spriteW}x${frame.spriteH}`);
  });
  writeFileSync(`public/sprites/${sheet.file}`, PNG.sync.write(out));
}
copyFileSync('docs/concept/sprites.json', 'public/sprites/sprites.json');
