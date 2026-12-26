# Newton 2026

**Sir Isaac Newton is pulled from 1687 into 2026. Help him, and a grad student called Noor, recover five shattered Anchor Keys from physics labs around the world.**

A 2D physics-puzzle adventure that runs in the browser, built with TypeScript and Canvas 2D.

## ▶ [Play it now](https://bibeklalkarn.github.io/newton-2026/)

No install and no sign-up. Made for a desktop browser with a keyboard and mouse.

![Title screen](docs/screenshots/title.jpg)

## The journey

Each stop turns a real piece of physics into something you play with.

| Stop | The idea | What you do |
|---|---|---|
| **Woolsthorpe and London** | Newton's laws | Seesaws, counterweights and a bounce shot off an awning |
| **Fermilab** | Special relativity and neutrinos | Move fast to slow a muon's clock, then fly through solid rock |
| **LIGO** | Gravitational waves | Jump as space squeezes and line up two laser mirrors |
| **Atacama** | Photons and gravitational lensing | Use the right colour of light and bend starlight around a rock |
| **CERN** | Magnets, the double slit and the Higgs boson | Ride a magnet sled, become a wave and smash two protons |
| **Earth orbit** | Everything so far | Four quick challenges, then the ending |

Finish a stop to unlock its **Curious?** card: a short, plain-language explanation of the science with an animated diagram.

| | |
|---|---|
| ![World map](docs/screenshots/map.jpg) | ![London](docs/screenshots/london.jpg) |
| ![Fermilab](docs/screenshots/fermilab.jpg) | ![LIGO](docs/screenshots/ligo.jpg) |
| ![Atacama](docs/screenshots/atacama.jpg) | ![CERN](docs/screenshots/cern.jpg) |

![Orbit finale](docs/screenshots/orbit.jpg)

## Controls

| Key | Action |
|---|---|
| **A / D** or **← / →** | Move |
| **Space**, **W** or **↑** | Jump (hold to go higher) |
| **E** or click | Use what's in front of you |
| **R** | Turn a mirror (LIGO and Atacama) |
| **Q** or **Shift** | Switch between the 1687 and 2026 lens |
| **H** | Ask Noor for a hint |
| **M** | Mute |
| **Esc** | Pause, restart the room or change the volume |

The **QUIT** button in the bottom-left corner takes you back to the world map. Progress is saved in your browser.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/bibeklalkarn/newton-2026.git
cd newton-2026
npm install
npm run dev     # local development server
npm run build   # type-check and production build
```

In development, add `?room=` to the address to jump straight to a screen: `orchard`, `seesaw`, `ricochet`, `muon`, `relay`, `neutrino`, `chasm`, `mirrors`, `chirp`, `switch`, `steps`, `lens`, `coaster`, `slit`, `smash`, `panel`, `airlock`, `dash`, `gate`, `ending`, `credits` or `map`.

## How it's put together

| Folder | Contents |
|---|---|
| `src/game/` | Level rules and physics, with no drawing or audio |
| `src/levels/` | Drawing for each level |
| `src/engine/`, `src/ui/` | Input, saving, particles, HUD, menus and cards |
| `src/audio/` | Music and sound effects, generated in code with Web Audio |
| `public/` | Artwork and character sprite sheets |
| `tools/` | Scripts that cut the game art from the concept frames |
| `docs/concept/` | The design spec and concept art |

The hosted version is the production build on the `gh-pages` branch, made with `vite build --base=/newton-2026/`.

## Credits

- Concept art was generated with AI tools (Google Antigravity), and the level backgrounds and characters are cut from it.
- The world map was generated with OpenAI Codex.
- The code was written with [Claude Code](https://claude.com/claude-code).
- Font: [Fredoka](https://fonts.google.com/specimen/Fredoka), under the SIL Open Font License.

## License

The code is under the [MIT License](LICENSE). The license does not cover the artwork: the images in `public/`, `docs/concept/` and `docs/screenshots/`. The Fredoka font keeps its own license.
