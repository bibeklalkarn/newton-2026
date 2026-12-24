# Newton 2026

2D flat-vector physics puzzle adventure. Full design: `docs/concept/SPEC.md`.

```sh
npm install
npm run dev     # local dev server
npm run build   # type-check and production build
```

Newton and Noor are sprite sheets cut from the concept art: `node tools/cut_sheets.mjs`.

Status: Milestone 4 (title, world map, Levels 1 London, 2 Fermilab and 3 LIGO). In `npm run dev`, `?room=orchard|seesaw|ricochet|muon|relay|neutrino|chasm|mirrors|chirp|map` jumps straight to a screen. Level art is cut from the concept frames with `node tools/make_london_plate.mjs`, `node tools/make_fermilab_plate.mjs` and `node tools/make_ligo_plate.mjs`.
