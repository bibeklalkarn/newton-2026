# NEWTON 2026 — Complete Master Game Plan & Claude Code Spec

> **One-line pitch:** Sir Isaac Newton is accidentally pulled from 1687 into 2026 by grad student **Noor**. To recover **5 shattered Anchor Keys** from real-world physics labs around the globe, players solve tactile, physics-bending 2D adventure puzzles—until Newton decides to stay in 2026 and help crack Dark Matter.

---

## 0. Why AI Game Builds Usually Fail (Anti-Slop Rules)

When Claude Code tries to build an entire game in one giant pass, it produces disconnected gray boxes, broken jumps, unreadable clutter, and zero charm. **Follow these 6 mandatory rules on every milestone:**

1. **Never build more than ONE milestone at a time.** Stop after each milestone and wait for visual browser verification before continuing.
2. **Design first in `1280×720` virtual coordinates** with crisp HiDPI (`devicePixelRatio`) scaling and letterboxing (`contain`)—so layouts, jump heights, and hitboxes never break on different laptop screens.
3. **Zero external asset dependencies for v1** (exception, 23 Dec 2026: Newton and Noor use sprite sheets cut from the concept art, see `tools/cut_sheets.mjs`; the London, Fermilab, LIGO, Atacama, CERN and Orbit backgrounds (and the title screen, which is the painted mockup `public/title/intro.jpg`, and the world map `public/title/worldmap.jpg`, generated with Codex) and props are cut from their concept frames, see `tools/make_london_plate.mjs` `tools/make_orbit_plate.mjs` `tools/make_fermilab_plate.mjs`, `tools/make_ligo_plate.mjs`, `tools/make_atacama_plate.mjs` and `tools/make_cern_plate.mjs`). Draw all characters, layered parallax backgrounds, props, particles, and UI purely in procedural **Canvas 2D vector art** with rounded strokes, warm dark-indigo outlines (`#1E1B2E`), and two-tone flat cel shading matching the concept frames below. Synthesize all sound effects and music via **Web Audio API**.
4. **Separate physics simulation from rendering.** Keep pure deterministic simulation inside `src/game/` with a fixed `1/60s` timestep (`dt` clamped to `<= 0.05s`).
5. **Every level MUST feel mechanically distinct**—never reskin the same jump-to-the-right platformer six times. Every room has a **Clear Problem → Normal Try Fails → Physics Toy Solution → Anchor Key Reward**.
6. **Show, don't lecture.** Max 1–2 short sentences per speech bubble (`<= 48` characters ideally). All deeper physics explanations live inside an optional **"Curious?"** magnifying-glass card unlocked after each level.

---

## 1. Visual Bible & Rendered Concept Frames

### 1.1 Character & UI Style Guide

![Newton 2026 Character & UI Style Sheet](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/newton_noor_style_1798055819509.jpg)

#### Shared Visual Rules
- **Outline color:** `#1E1B2E` (warm dark indigo, never pure `#000000`), `lineWidth: 3px–4px` on foreground characters/props, `2px` on mid-ground, `0px` (lineless silhouettes) on far background parallax.
- **Outline caps/joins:** `lineCap = 'round'`, `lineJoin = 'round'` everywhere for soft flat-cartoon vector warmth (*Pikuniku* × *Kurzgesagt*).
- **Shading rule:** Maximum **2 tones per shape** (base fill + 1 soft clipped shadow/highlight band).
- **UI Typography:** Load clean rounded Google Font (`Fredoka` or `Nunito` with system rounded fallback `ui-rounded, system-ui, sans-serif`).
- **HUD Placement (`1280×720` safe margins `24px`):**
  - **Top-Left Pill:** Anchor Key crystal icon + `X/5` counter + 5 circular colored dots (empty dark `#33304A`, filled glowing: London/Gold, Fermilab/Cyan, LIGO/Violet, Atacama/Coral, CERN/Rainbow).
  - **Top-Center Badge:** Cream rounded plaque displaying `LEVEL X: LOCATION` (and minimal progress/timer bar only when active, e.g., Fermilab Muon countdown).
  - **Top-Right Cluster:** `LENS [Q]` dual-state pill (left icon: warm parchment quill; right icon: glowing cyan grid) + square rounded **Noor Hint `[H]`** button showing Noor's smiling face with a small `?` badge.
- **Speech Bubbles:** Rounded rectangle (`radius: 18px`), fill `#FFF8EC`, border `3px #1E1B2E`, tiny pointer tail anchored above speaker's head, crisp drop shadow `(+3px, +4px, rgba(30,27,46,0.22))`.

#### Character Drawing Specs (Procedural Articulated Vector Rigs)
| Feature | **Sir Isaac Newton** (`~48×86px` hitbox) | **Noor** (`~44×82px` hitbox) |
| :--- | :--- | :--- |
| **Silhouette** | Fluffy wide curled wig, flared coat hem, rounded buckled shoes | Lively swaying ponytail, A-line research jacket, sporty sneakers |
| **Primary Colors** | Coat `#6E3557` (shadow `#4E233D`), Wig `#F6EFE4` (shadow `#D8CFC2`), Cravat `#FFF8EC`, Trousers `#4B3E3D`, Satchel `#9E6B43`, Brass Compass `#F2B84B` | Jacket `#2EC4B6` (shadow `#1E9B8F`), Scarf `#FF6B57`, Shirt `#FFE6A7`, Trousers `#23304C`, Skin `#B67B56`, Hair `#2E2228`, Sneakers `#F6F8FF`, Tablet `#B8F2FF` glow |
| **Animations** | Idle breath bob, bouncy walk cycle + coat sway, jump stretch / land squash, carry-orb pose, **Wide-Eyed Surprised** (wig puffs up + `!`), **Rainbow Wave Form** (CERN translucent cyan-magenta-gold sine silhouette) | Idle blink + tablet glow pulse, brisk run + trailing scarf wave, **Pointing/Cheering**, **Thinking** (finger to chin + mini lightbulb), **Shushing** (CERN stealth pose), **Switch Hold** |
| **Role** | Player-controlled hero | Physical buddy AI who walks beside Newton, reacts emotionally, points out clues, stands on switches, adjusts her twin mirror/launcher on click (`E`), and triggers visual hints (`H`) |

---

### 1.2 Concept Frames Carousel (All 6 Levels)

````carousel
![Level 1 — London Rooftop Lab](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level1_london_1798055838089.jpg)
<!-- slide -->
![Level 2 — Fermilab Accelerator Ring](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level2_fermilab_1798055849821.jpg)
<!-- slide -->
![Level 3 — LIGO Laser Hall](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level3_ligo_1798055849228.jpg)
<!-- slide -->
![Level 4 — Atacama Desert Observatory](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level4_atacama_1798055870401.jpg)
<!-- slide -->
![Level 5 — CERN LHC Quantum Vault](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level5_cern_1798055872477.jpg)
<!-- slide -->
![Level 6 — Orbital Finale](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level6_orbit_1798055885040.jpg)
````

---

## 2. Tech Stack & Project Structure

- **Runtime:** Desktop web browser (Chrome, Edge, Safari, Firefox, Chromebooks) — zero installs.
- **Stack:** `Vite` + `TypeScript` + `HTML5 Canvas 2D` + `Web Audio API`.
- **Save System:** `localStorage` (`newton2026_save_v1`) storing unlocked levels, collected Anchor Keys (`0–5`), settings (mute/volume), and unlocked "Curious?" cards.

```text
newton-2026/
├── index.html
├── package.json
├── docs/concept/              # Save the 7 rendered PNG/JPG frames here for visual reference!
├── src/
│   ├── main.ts                # Canvas boot, HiDPI resize, top-level loop
│   ├── types.ts               # Core types (Vec2, Entity, LevelSpec, SaveState, LensMode)
│   ├── audio/
│   │   ├── soundEngine.ts     # Web Audio procedural SFX (jump, chime, chirp, prism, wave, pop)
│   │   └── musicEngine.ts     # Per-level adaptive loop (acoustic pluck ↔ modern synth via Lens [Q])
│   ├── engine/
│   │   ├── input.ts           # Keyboard + Mouse/Pointer unified state with buffered presses
│   │   ├── physics.ts         # Fixed-timestep AABB collision, slopes, bounce rays, coyote time
│   │   ├── renderer.ts        # Flat-vector helpers (rounded shapes, outlines, cel clip, parallax)
│   │   ├── particles.ts       # Pooled confetti, dust puffs, photon sparks, speed lines, ripples
│   │   ├── dialogue.ts        # Non-blocking comic speech bubble system + queue
│   │   └── save.ts            # localStorage persistence
│   ├── entities/
│   │   ├── newton.ts          # Articulated Newton rig, physics states, wave-form transform
│   │   ├── noor.ts            # Articulated Noor rig, buddy AI, switch/mirror/hint behaviors
│   │   └── props.ts           # Reusable world toys (portal, Anchor Key, button, awning, mirror)
│   ├── ui/
│   │   ├── hud.ts             # Anchor counter, level plaque, Lens [Q] pill, Noor Hint [H], Mute
│   │   ├── titleScreen.ts     # Animated title screen (Newton & Noor under orchard/skyline)
│   │   ├── worldMap.ts        # Carto-style illustrated map connecting the 6 stops + stamps
│   │   └── curiousCard.ts     # Optional "Curious?" 3-sentence real-science modal + diagram
│   ├── levels/
│   │   ├── levelRegistry.ts
│   │   ├── l1_london.ts       # Classical bounce-shot & seesaw
│   │   ├── l2_fermilab.ts     # Time dilation boost run + neutrino wall dash
│   │   ├── l3_ligo.ts         # Rippling squeeze-floor + twin-mirror sync + chirp chase
│   │   ├── l4_atacama.ts      # Photoelectric prism + color bridges + galaxy lensing
│   │   ├── l5_cern.ts         # Magnet-flip coaster + double-slit wave stealth + Higgs smash
│   │   └── l6_orbit.ts        # Zero-G combined remix + 1687 portal ending + post-credits gag
│   └── game/
│       └── gameManager.ts     # Scene state machine: TITLE -> INTRO -> MAP -> LEVEL -> ENDING
```

---

## 3. Core Systems & Exact Gameplay Constants

### Controls (Universal Laptop & Chromebook Friendly)
| Action | Key / Input | Notes |
| :--- | :--- | :--- |
| Move Left / Right | `A / D` or `← / →` | Smooth accel/decel (`accel: 2200 px/s²`, `maxSpeed: 310 px/s`) |
| Jump | `Space`, `W`, or `↑` | **Coyote time:** `120ms`; **Jump buffer:** `120ms`; variable height |
| Interact / Pickup / Aim / Flip | `E` or Left Click | Context icon (`[E]` badge) floats cleanly above nearby toy |
| Modern Lens Toggle | `Q` or `Shift` | Cross-fades warm parchment arrows ↔ glowing cyan physics overlay |
| Noor Hint Ping | `H` or click Hint icon | Noor walks/points to the active target + shows a subtle pulsing arrow |
| Mute Audio | `M` or corner speaker icon | Persisted in `localStorage` |
| Pause / Chapter Map | `Esc` | Quick resume, restart room, or jump back to World Map |

### Forgiving All-Ages Safety Rules
- **NO Lives / NO Game Over screens.** Falling into a gap, getting caught by a detector, or letting a Muon expire triggers a crisp `0.35s` rewind/fade right back to the **current room checkpoint** with a funny 1-line pop!
- **Generous hitboxes:** Player hurtbox is `18%` smaller than sprite; collectibles/buttons are `20%` larger than drawn.
- **Pause/Restart Room:** Always 1 click away so players never feel trapped.

### Dual-Lens Overlay System (`[Q]`)
- **Classical Lens (Parchment Mode):** Subtle warm sepia tint vignette (`rgba(255,235,195,0.08)`), hand-drawn dashed cream arrows predicting straight Newtonian arcs, brass ticks, quill icon active.
- **Modern Lens (2026 Mode):** Cool cyan diagnostic shimmer (`rgba(0,229,255,0.07)`), reveals hidden physics fields—dilation warp grid (Fermilab), live spacetime ripple grid (LIGO), photon energy bars (Atacama), camera cones & interference contours (CERN).
- **Audio morph:** Toggling `[Q]` smoothly crossfades `musicEngine` low-pass/instrument layers (classical plucked harpsichord/marimba ↔ glassy bright modern synth pads).

---

## 4. Detailed Level-by-Level Specs

> **Global Story Frame:** In Level 1, Noor accidentally activates her rooftop portal experiment, flinging **5 glowing Anchor Keys** to major real-world labs and breaking each lab's systems. Fixing each lab wins its Anchor Key and places a passport stamp on Newton's *Principia*.

---

### Level 1 — Woolsthorpe → London, UK *(Classical Physics: Gravity & Bounce)*

![Level 1 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level1_london_1798055838089.jpg)

- **Color Palette:** Sky gradient `#5FA3B2` → `#F4B886` → `#FFE6B5`; Big Ben & skyline `#C7937E` / `#7C8EA6`; Brick rooftops `#9E5947` (mortar `#733F32`); Striped Awning `#F7C948` & `#FFF3DC`; Portal `#2EC4B6` & `#6BF0FF`; Red Ball / Button `#E84A4A`.
- **Parallax Layers (back → front):** (0) Sunset gradient + glowing sun disc; (1) Fluffy peach clouds drifting slowly; (2) Distant glowing apple-tree hill (right) & glass London skyline silhouettes (Shard/Gherkin/London Eye); (3) Big Ben & Georgian brick mid-ground rooftops; (4) Playable rooftop deck, scaffolding, potted plants, security cage.
- **Music:** Warm plucked acoustic pizzicato + soft chimes (`100 BPM`, C major).
- **3 Playable Rooms:**
  - **Room 1A — "The Fallen Apple" (Orchard Intro, 10s–45s):** Cozy mini-orchard transitioning into the rooftop portal flash. Push/drop a glowing golden apple onto a wooden seesaw to raise a low stone gate and teach `Move`, `Jump`, `Pickup/Drop [E]`. *Beat:* Newton grabs a falling apple → steps into a crackling teal spark → pops out on Noor's 2026 London rooftop!
  - **Room 1B — "The Seesaw Launch" (Upper Balcony):** Climb scaffolding and drop a weighted crate onto a rooftop seesaw to tip Newton up to Noor's high balcony where the bowling/test sphere sits ready.
  - **Room 1C — "The Ricochet Stop Button" (Signature Puzzle):**
    - *Problem:* The runaway portal spins wildly on the lower deck; the red **STOP** button is trapped behind a tall transparent glass fence Newton cannot jump over.
    - *Normal Try Fails:* Running right stops at the glass fence. Dropping the red ball without aiming makes it thud harmlessly off the lower ledge.
    - *Exact Mechanics:* Interact (`E` or drag with mouse) with the **striped golden metal awning** to rotate its angle (`15°` to `75°` in smooth snaps). While aiming, draw a crisp dotted **cream parabola + bounce prediction ray** simulating gravity + wall restitution (`0.88`). When aimed correctly, release the red ball: rolls off roof → bounces off awning → vaults *over* the glass fence → *BONK* hits the red **STOP** button!
    - *Dialogue:*
      - Noor: `"Angle the awning!"`
      - Newton (after hit): `"Huzzah! Angles still obey me!"`
      - Portal pop cutscene: Portal sneezes out **5 glowing Anchor Keys** shooting across the sky! Noor gasps: `"Uh-oh… my advisor is going to kill me."` → Opens **World Map**!
- **SFX:** Soft thuds, awning ratchet clicks, elastic boing bounce, big button slam, portal whoosh + sparkle pop.
- **"Curious?" Card:** *"Classical Mechanics (1687): Newton's laws describe apples, bridges, and bounce angles brilliantly—until speeds get extreme, gravity gets huge, or things get tiny."*

---

### Level 2 — Fermilab, Illinois, USA *(Special Relativity: Time Dilation & Neutrinos)*

![Level 2 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level2_fermilab_1798055849821.jpg)

- **Color Palette:** Sunset sky `#4C4C8A` → `#E87A5D` → `#FFD166`; Prairie grass `#8E9B4B` / `#C4B454`; Wilson Hall `#9E8D7B`; Tunnel steel `#4A5568` / `#2E3748`; Superconducting rail `#00E5FF`; Boost Rings `#FFD43B`; Sticky Puddles `#7B4B94`; Neutrino Beam `#52FFA8`.
- **Parallax Layers:** (0) Illinois sunset sky; (1) Iconic twin-tower **Wilson Hall** silhouette + prairie trees & bison/meadow hints; (2) Curved panoramic glass ribs of the underground tunnel; (3) Playable superconducting track, cyan bottom tubes, overhead caution pipes.
- **Music:** Upbeat driving bass pulse + bright glockenspiel arpeggios (`122 BPM`, D major) — tempo-feels faster as Newton's speed rises!
- **3 Playable Rooms:**
  - **Room 2A — "The Dying Muon Bridge" (Signature Relativity Puzzle):**
    - *Problem:* The tunnel's power socket needs a live **Cyan Muon Orb**. Picking it up starts a strict **`3.0s` glowing circular life-ring** over Newton.
    - *Normal Try Fails:* Walking/jogging at normal speed (`310 px/s`) across the `2600px` track always drains the timer to `0.0s` halfway there (*poof!* soft respawn at Orb dispenser with Newton saying `"Too slow—it vanished!"`).
    - *Exact Mechanics:* Implement real game-scaled Lorentz factor **$\gamma = 1 / \sqrt{1 - (v/v_{max})^2}$** capped smoothly so:
      - Passing through **Yellow Boost Rings (`>>`)** increases Newton's speed tier (`v = 0.2c → 0.5c → 0.8c → 0.94c`).
      - **Visible Time Dilation:** The Muon's countdown clock ticks at `rate = 1 / γ` (so at `0.94c`, `1` real second drains only `~0.34s` of orb life!). Draw the floating stopwatch spinning *dramatically slower*.
      - **Visible Length Contraction:** As speed rises, draw the curved holographic warp-grid on the right window compressing AND dynamically scale the remaining tunnel camera distance slightly inward (`xScale = lerp(1, 0.55, speedNorm)`) so players literally *see* the exit coming closer!
      - **Challenges:** Jump over **purple sticky brake puddles** (touching cuts speed by 60%) and duck/skip under **hanging hazard pipes** (hitting knocks speed down). Slam into the cyan socket to unlock Door 1!
  - **Room 2B — "Noor's Split-Second Relay":**
    - *Problem:* Two rhythmic blast doors close rapidly behind a switch. Walking misses Door 2 every time.
    - *Exact Mechanics:* Click Noor's button (`E` when standing near switch) so she stays holding Door 1 open, hit 3 boost rings across a stepped jump ramp, and slide through Door 2 while Newton's *slowed clock* stays ahead of the lock!
  - **Room 2C — "The Ghost Rock Dash" (Neutrino Tunnel):**
    - *Problem:* The **Fermilab Anchor Key** sits inside a sealed solid limestone cavern behind a rock wall with no path above or below.
    - *Exact Mechanics:* Step into the sparkling **mint-green Neutrino Portal** → Newton shifts to glowing mint-green ghost state and flies smoothly straight through solid rock! Steer (`W/A/S/D` or Arrows) through rock layers toward the glowing Key while dodging dense **dark-slate Lead Shield blocks** (the only material that bounces you back). Touch the Anchor Key to finish!
- **Dialogue:**
  - Newton (boosting): `"The clock slowed!"`
  - Noor (cheering): `"Welcome to Einstein's speed limit!"`
  - Newton (neutrino rock): `"I just walked through a boulder!"`
- **SFX:** Rising pitch boost-ring whoosh, slowing tick-tock click, rubbery puddle *squelch*, metallic pipe bonk, airy crystalline phase hum, triumphant Anchor Key chord.
- **"Curious?" Card:** *"Special Relativity & Fermilab: Muons are real cosmic particles that should decay before reaching the ground—their speed literally slows their clock. And Fermilab shoots neutrinos straight through hundreds of miles of solid Earth!"*

---

### Level 3 — LIGO, USA *(General Relativity & Gravitational Waves)*

![Level 3 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level3_ligo_1798055849228.jpg)

- **Color Palette:** Hall indigo `#2A324B` / `#4A556E`; Sky twilight `#5D5E8D` → `#A87CA0`; Pine forests `#3D6B5E`; Laser beam `#C77DFF`; Gravitational ripple gold `#FFD166` → `#FF70A6`; Steel mirror carts `#E2ECF5`.
- **Parallax Layers:** (0) Twilight pine sky; (1) Arched glass observatory skylights + pine trees; (2) Giant central circular viewing window displaying **two continuously spiraling flat-vector black holes** radiating concentric glowing violet/magenta/gold wave rings; (3) Steel 4-km tunnel walls, sine-wave vault door, top ceiling **wave-beat indicator strip**, deforming segmented steel floor.
- **Music:** Hypnotic atmospheric pulse (`96 BPM`, A minor) featuring a subtle rhythmic harmonic thump synced to the gravitational wave cycle!
- **3 Playable Rooms:**
  - **Room 3A — "The Jelly Chasm":**
    - *Problem:* A pulsing laser chasm separates Newton from the mirror chamber—it is wider than a normal jump!
    - *Exact Mechanics:* Every `4.0s`, a visible golden gravitational ripple sweeps across the floor mesh (`sin(x * k - t * w)`), visibly bending the floor tiles & grid lines. During the **Squeeze phase**, gap width shrinks from `300px` → `145px` (easy jump!). During the **Stretch phase**, floor widens and low ceiling struts dip. Time your leap on the squeeze beat indicated by the ceiling wave strip!
  - **Room 3B — "Twin-Mirror Harmony" (Signature Puzzle):**
    - *Problem:* The golden **Interference Vault Door** only unlocks when two split purple laser beams return with **zero phase offset** (two wiggly wave lines matching into one flat glowing golden ring!).
    - *Normal Try Fails:* Pushing the mirror cart randomly leaves the beams mismatched (rough buzzing discord sound + jagged double-wave lock graphic).
    - *Exact Mechanics:* Push Newton's wheeled **white Mirror Cart** left/right (`A/D` when grabbing with `[E]`) while nudging **Noor's upper-rail angled mirror** (`Click` or press `R` to step Noor left/right). Each move shifts one beam's path length while the gravitational ripple subtly nudges phase—syncing them snaps into a gorgeous golden lock chord! Show a crisp live **Dual Sine-Wave Meter** right on the door so kids immediately see two waves merging into one.
  - **Room 3C — "Chirp Surfing" (Set-Piece Finale):**
    - *Problem:* Collecting the Vault latch triggers a massive **binary black-hole merger**—ripples speed up from `4s` → `2s` → `0.9s` (**the real LIGO chirp curve!**).
    - *Exact Mechanics:* Race across 6 flexible floor segments surfing rising golden wave crests like bouncy ocean ramps (`+45%` jump boost when jumping off a crest!) to slap the glowing **Chirp Bell** before the black holes merge and win the **LIGO Anchor Key**!
- **Dialogue:**
  - Newton: `"The floor is waving!"`
  - Noor: `"Two black holes—over a billion light-years away."`
  - Newton (after chirp): `"Even empty space sings!"`
- **SFX:** Low resonant ripple hum, glass mirror slide squeak, dual-tone tuning synth that locks into a pure major chime on sync, authentic stylized rising **LIGO chirp** (*bwooo-WOOOP!*) on finale!
- **"Curious?" Card:** *"Gravitational Waves & LIGO: Two 4-km laser tunnels detect ripples in spacetime smaller than a proton—first heard in 2015 from two colliding black holes 1.3 billion light-years away."*

---

### Level 4 — Atacama Desert, Chile *(Photons & Gravitational Lensing)*

![Level 4 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level4_atacama_1798055870401.jpg)

- **Color Palette:** Sky `#1B1F4B` → `#7C4384` → `#FF8A65` Milky Way diagonal glow; Copper cliffs `#C86D44` / `#8C462A`; White domes & radio dishes `#EEF4F8`; Red light (soft mist) `#FF595E`; Green light (bouncy) `#4ADE80`; Violet light (solid crystal) `#C084FC` / `#7E22CE`; Starlight gold `#FFE066`; Galaxy Orbs `#6D28D9` / `#C4B5FD`.
- **Parallax Layers:** (0) Deep starry indigo twilight + sweeping Milky Way band + twinkling flat star diamonds; (1) Distant terracotta Andean mesas & white geometric ALMA radio dish silhouettes; (2) Stepped sandstone cliffs + open cliffside telescope dome; (3) Foreground Prism Wheel, red/violet emitter beams, faceted floating crystal stepping-stones, dark asteroid boulder.
- **Music:** Airy desert marimba + sparkling glassy synth bells (`108 BPM`, G Lydian—dreamy wonder!).
- **3 Playable Rooms:**
  - **Room 4A — "The Stubborn Red Door" (Photoelectric Puzzle):**
    - *Problem:* A bright red floodlight beams at a solar switch box holding the observatory door shut.
    - *Normal Try Fails:* Dragging the nearby **Brightness Slider** from `10% → 100%` makes the room blindingly bright red—yet the little blue electron marbles inside the box stay asleep and never move!
    - *Exact Mechanics:* Interact with Newton's giant brass **Prism Wheel** (`[E]` or click-spin) to step the light wavelength: `Red` (no electrons) → `Orange/Yellow` (tiny rattle) → `Green` (slow hops) → **`Violet` (even at 20% dim!)**. Suddenly electron marbles burst upward like cheerful pinballs, strike the latch, and fling open the door!
  - **Room 4B — "Color-Coded Sky Steps":**
    - *Problem:* A deep desert canyon separates you from the main dome. A bright red bridge spans the bottom, *but walking onto red makes Newton drop straight through like wispy smoke!*
    - *Exact Mechanics:* Three color emitter mirrors sit along the cliff ledges (one controlled by clicking Noor). Set emitter wavelengths strategically:
      - **Red:** Intangible mist (walk through vertical doors!)
      - **Green:** Elastic bouncy beam (trampoline jump boost!)
      - **Violet:** Solid faceted **crystal stepping-stones**!
      Build a safe alternating bridge to cross the canyon while hopping over gentle swirling terracotta **dust devils** that nudge you sideways.
  - **Room 4C — "Bend the Starlight" (Gravitational Lensing Finale):**
    - *Problem:* Inside the open telescope dome, a **dark floating asteroid boulder** sits directly between a distant bright star beam and the collector dish that unlocks the Anchor Key.
    - *Exact Mechanics:* Use the mouse to drag **2 cute glowing purple Galaxy Orbs** anywhere inside the circular sky dome! Run a lightweight real-time ray-step simulation (`80` micro-steps) bending the golden starlight ray around both Galaxy Orbs via inverse-square gravity deflection ($\vec{a} \propto -m\hat{r}/r^2$) while warping nearby background stars! Bend the golden ray cleanly *around* the boulder straight into the dish → dish erupts with light → **Atacama Anchor Key** drops!
- **Dialogue:**
  - Newton: `"Color beats brightness!"`
  - Noor: `"Wait till you see what galaxies do to straight lines."`
  - Newton (after lensing): `"My prism never bent light with a rock before!"`
- **SFX:** Brass wheel clicks, soft misty red whoosh, popping marble *plink-plink-plink* cascade, crystalline chime on violet stepping stones, ethereal hum warping higher as starlight bends into the dish!
- **"Curious?" Card:** *"Photons & Gravitational Lensing: Einstein won the Nobel Prize for showing light energy depends on color (frequency), not brightness. High in Chile's Atacama Desert, giant telescopes spot distant galaxies whose light bends around dark matter and massive clusters."*

---

### Level 5 — CERN: Large Hadron Collider, Geneva *(Quantum Mechanics & Higgs)*

![Level 5 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level5_cern_1798055872477.jpg)

- **Color Palette:** Steel cavern `#4B586E` / `#2A3342`; Detector rings: crimson `#D6453A`, cobalt `#2B5B9E`, copper `#E08E45`, mint coil `#69B578`; Alpine skylight `#DFF2FF`; Camera cones `#FFE066` (`alpha: 0.28`); Wave Form rainbow `#00E5FF` → `#FF5CA8` → `#FFD166`; Higgs gold `#FFBE0B`.
- **Parallax Layers:** (0) Tiny skylight slice of snowy Swiss Alps; (1) Colossal concentric flat-vector CMS/ATLAS-inspired circular detector rings with colorful cable bundles & depth shading; (2) Catwalk railings, cooling pipes, detector pillars; (3) Double-slit barrier wall with glowing vertical slots, sweeping security cameras, `HIGGS LOCK` vault door.
- **Music:** Playful stealthy plucked bass + quirky xylophone (`116 BPM`, E minor) shifting into shimmering ethereal chord waves when Newton enters Wave Form!
- **3 Playable Rooms:**
  - **Room 5A — "The Magnet-Flip Coaster":**
    - *Problem:* Ride down a swooping superconducting proton sled into the underground detector cavern across fiery quench-vent gaps.
    - *Exact Mechanics:* One-button joy! Press **`Space` / `E`** mid-ride to flip your sled's polarity between **Red (`N`)** and **Blue (`S`)**. Matching ceiling magnets *pull you smoothly up*; matching floor magnets *launch you off copper pads* over hazard vents! Instant soft restart at track head if you clip a pipe.
  - **Room 5B — "The Double-Slit Vault" (Signature Stealth Puzzle):**
    - *Problem:* The heavy **`HIGGS LOCK`** door only unlocks when glowing interference stripes hit **both target strips on the far wall simultaneously**—guarded by sweeping overhead yellow **DETECTOR** camera cones!
    - *Normal Try Fails:* Solid Newton can only squeeze through *one* slit—so only a single weak dot lights up and the vault stays shut. And transforming into a wave inside a yellow camera cone instantly triggers a bright *FLASH!* **("MEASURED!")** snapping Newton back into solid single form!
    - *Exact Mechanics:*
      1. Press **`Q` or `E`** (or hold `Shift`) while hidden behind a pillar out of sight → Newton morphs into his **translucent Rainbow Wave silhouette**!
      2. Drift cleanly forward so your animated sine wave flows through **BOTH glowing slits at once**—emitting overlapping circular ripple fronts that draw vivid rainbow **constructive interference stripes** straight onto the `HIGGS LOCK` door!
      3. Dodge the 2 sweeping detector cones! Also tap an **Opposite-Phase Floor Switch** near the exit to spawn an inverted wave that *cancels out* a buzzing electric floor trap (**destructive interference!**).
  - **Room 5C — "The Higgs Smash Finale":**
    - *Problem:* Inside the roaring circular detector center, two proton lanes (Left = Newton, Right = Noor) feed the central ring.
    - *Exact Mechanics:* Hit `Space` / Click on a crisp 3-beat visual countdown pulse (`3 → 2 → 1 → SMASH!`) so both glowing sparks race around the ring and **collide dead center** within a forgiving `±180ms` window! *BOOM!* Joyous screen-shake burst of colorful flat-vector particle confetti (leptons, photons, jets) erupts, revealing the shimmering **Golden Higgs Anchor Key**!
- **Dialogue:**
  - Noor (whisper pose): `"Don't let it see you!"`
  - Newton (amazed as a wave): `"I am… EVERYWHERE at once?!"`
  - Noor (after Higgs smash): `"Boom! Five down—wait, hold on!"`
- **SFX:** Magnet polarity *clunk-hum*, stealth radar soft tick, ethereal watery wave shimmer, snappy camera *shutter-FLASH!* on collapse, buzzing gate fading into quiet silence when cancelled, exhilarating multi-chord confetti burst!
- **"Curious?" Card:** *"CERN & Quantum Mechanics: In the famous double-slit experiment, a single particle behaves like a wave passing through BOTH slits—until a detector measures it. And the 27-km Large Hadron Collider smashes protons to reveal hidden particles like the Higgs boson!"*

---

### Level 6 — Earth Orbit Station *(Finale Remix + Newton's Choice)*

![Level 6 Reference](/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/be5910d4-566c-4b53-9316-8175e8c91335/level6_orbit_1798055885040.jpg)

- **Color Palette:** Deep starry navy `#0F1633` → `#202F59`; Curved Earth turquoise `#2AB7CA`, ocean `#1D6FA5`, lush green `#57B874`, city gold glow `#FFE066`; Station deck white `#EEF4F8` / teal `#2EC4B6`; 1687 Portal warm gold `#FFD166` + cozy apple-orchard greens `#6DA34D`.
- **Parallax Layers:** (0) Deep starry space + subtle nebula blush; (1) Huge glowing curved flat-vector Earth showing glowing map pins in **London, Illinois, LIGO, Chile, and Geneva** with golden parabolic arcs connecting upward toward the beacon; (2) Floating satellite wings & solar panels; (3) Sleek zero-G orbital deck, central **Orbital Beacon cylinder holding 5 glowing Anchor Keys**, shimmering golden **1687 Orchard Doorway**.
- **Music:** Soaring orchestral-synth medley combining motifs from all 5 previous countries (`112 BPM`, C major → uplifting triumph!).
- **4 Quick Combined Micro-Challenges (Victory Lap!):**
  1. **LIGO Wing:** Time a floaty zero-G jump across a wobbling rippling solar panel on the squeeze beat.
  2. **Atacama Airlock:** Spin a mini prism wheel to shift a red beam → **Violet** to wake the frozen thruster switch.
  3. **Fermilab Dash:** Chain 2 zero-G boost rings carrying a glowing final power orb before its slow-ticking ring fades.
  4. **CERN Core Gate:** Hide briefly behind a solar strut, slip past a sweeping orbital scanner as a **Rainbow Wave**, and trigger both beacon locks simultaneously!
- **The Ending Cutscene (Locked In!):**
  - Plugging the 5th Anchor Key into the **Orbital Beacon** fires 5 sweeping beams down to London, Illinois, LIGO, Chile, and Geneva—the entire Earth pulses warmly!
  - Beside the beacon, a shimmering **golden doorway opens back to 1687 Woolsthorpe** (cozy candlelit orchard with a glowing apple tree).
  - **Noor** (softly): *"Ready to go home, Isaac?"*
  - **Newton** flips through his *Principia*—now covered in colorful passport stickers from all 5 labs—looks at the sparkling galaxy, smiles warmly, and **reaches out to gently close the 1687 doorway himself!**
  - **Newton:** `"Go back? When humanity still has Dark Matter to solve? Not a chance!"`
  - **Stamp animation:** Slams a big glowing teal stamp across a blank page: **`BOOK 2: 2027`**.
  - **Post-Credits Comedy Beat (5 seconds):** Back in Noor's cozy campus lab beside a blinking microwave—Newton points his compass dramatically at the spinning turntable: `"Explain this magic box immediately."` → Credits roll over the colorful illustrated World Map with every stamp glittering!

---

## 5. Additional Screens to Build

1. **Title Screen:** Live animated flat-vector canvas showing Newton (under an orchard tree, holding an apple) on the left and Noor (under the 2026 twilight city skyline, holding her glowing tablet) on the right, bridged by a softly pulsing teal portal. Clean bold title **`NEWTON 2026`**, rounded **`PLAY`** button, **`CHAPTERS`** button (if save exists), and sound toggle.
2. **Illustrated World Map (`Carto`-style):** Stylized flat-vector globe/continent map in warm parchment & teal ocean (`#7DC8C8` water, `#F5E6C8` land with crisp `#1E1B2E` borders). Glowing dashed flight curve animates a tiny biplane/spark from London → Illinois → LIGO → Chile → Geneva → Orbit! Completed stops earn a bold colored circular **Passport Stamp** and unlock their **Curious?** card.
3. **Optional "Curious?" Science Card:** Clickable magnifying-glass modal accessible on the World Map or level-complete banner. Shows a crisp flat-vector mini-diagram, 3 plain-language sentences suitable for ages 10–99, and a single `"Cool!"` close button.

---

## 6. Strict Sequential Build Timeline for Claude Code

> **How to use this timeline:** Save this document as `SPEC.md` and copy the 7 rendered frames into `docs/concept/`. Tell Claude Code to execute **ONLY one milestone per turn**, run `npm run build` + launch dev server, and **stop for your visual inspection** before starting the next milestone!

### Milestone 0 — Scaffold & Art Primitives *(~1 turn)*
- **Build:** `Vite + TypeScript` app, `1280×720` HiDPI letterboxed Canvas, `src/engine/renderer.ts` (flat-vector rounded rect, cel-clipped fill, outline helpers, parallax background helper), `src/engine/input.ts`, `src/engine/save.ts`.
- **Gate:** Browser shows a crisp cream canvas with **Newton** and **Noor** rendered side-by-side matching `newton_noor_style`, doing idle bob/blink animations, plus the HUD pills (`0/5`, `LENS [Q]`, Hint icon). **No gameplay yet**—just verify the art looks joyful and faithful, not ugly boxes!

### Milestone 1 — Core Movement, Noor AI, Speech Bubbles & Audio Core *(~1 turn)*
- **Build:** `newton.ts` (run, jump, coyote time `120ms`, jump buffer, squash/stretch, walk cycle), `noor.ts` (follow AI, point, cheer, idle, hint ping), `dialogue.ts` (rounded comic bubbles), `particles.ts`, `soundEngine.ts` + `musicEngine.ts` (Web Audio procedural unlock on first click), Lens `[Q]` visual crossfade.
- **Gate:** Flat test room where Newton runs/jumps buttery smoothly, Noor follows cheerfully and points when pressing `[H]`, pressing `[Q]` toggles parchment/cyan overlay + smoothly morphs audio, speech bubble pops crisply!

### Milestone 2 — Title Screen, World Map & Level 1 (London) *(~1–2 turns)*
- **Build:** `titleScreen.ts`, `worldMap.ts` (all 6 pins, flight arc animation, passport stamps), and full playable `l1_london.ts` (Rooms 1A, 1B, 1C: seesaw apple, rooftop awning tilt + dotted bounce parabola, red ball hits glass-caged `STOP` button, portal explodes 5 Anchor Keys onto World Map).
- **Gate:** Complete loop from Title → Level 1 → solve awning bounce puzzle → Anchor Keys scatter → World Map unlocks Fermilab! Verify visually against `level1_london`.

### Milestone 3 — Level 2 (Fermilab) *(~1–2 turns)*
- **Build:** `l2_fermilab.ts` (Wilson Hall sunset parallax, Room 2A Muon orb + boost rings + sticky brake puddles + visible clock-slow & length-contraction warp grid, Room 2B Noor relay doors, Room 2C mint-green Neutrino tunnel through solid rock avoiding lead blocks).
- **Gate:** Walking fails to deliver the orb; chaining boost rings visibly slows the stopwatch and compresses the tunnel to beat the timer; neutrino rock phase feels smooth and joyful! Verify visually against `level2_fermilab`.

### Milestone 4 — Level 3 (LIGO) *(~1–2 turns)*
- **Build:** `l3_ligo.ts` (spiraling black holes observation window, segmented deforming jelly floor synced to top wave-beat strip, Room 3A squeeze-jump gap, Room 3B push mirror cart + click Noor mirror until live dual-sine meter merges into golden flat chord, Room 3C speeding chirp-wave chase to the Chirp Bell).
- **Gate:** Floor ripples visibly in sync with sound; mirrors tune cleanly with unmistakable audio lock chime; chirp chase feels exciting & fair! Verify visually against `level3_ligo`.

### Milestone 5 — Level 4 (Atacama Desert) *(~1–2 turns)*
- **Build:** `l4_atacama.ts` (Milky Way + mesas + radio dishes, Room 4A Brightness Slider trap vs. brass Prism Wheel releasing electron marbles on Violet, Room 4B 3-color emitter puzzle: Red=mist, Green=bouncy, Violet=solid crystal + gentle dust devils, Room 4C real-time curved starlight ray-march around 2 draggable purple Galaxy Orbs!).
- **Gate:** Red at `100%` does nothing; Violet at `20%` pops electrons; dragging Galaxy Orbs bends golden starlight around the dark boulder right into the dish! Verify visually against `level4_atacama`.

### Milestone 6 — Level 5 (CERN: LHC) *(~1–2 turns)*
- **Build:** `l5_cern.ts` (colossal crimson/cobalt/copper detector rings, Room 5A magnet-flip polarity coaster sled, Room 5B **Double-Slit Wave Stealth**—Rainbow Wave Newton flowing through BOTH slits, interference stripes lighting `HIGGS LOCK`, sweeping yellow detector cameras collapsing wave back to solid Newton, opposite-phase trap canceller, Room 5C head-on Higgs smash timing game + particle confetti burst!).
- **Gate:** Wave form visibly traverses both slits and lights interference stripes only when hidden from yellow detector cones; camera snap-back feels fair & funny; Higgs smash erupts beautifully! Verify visually against `level5_cern`.

### Milestone 7 — Level 6 (Orbit Finale), Ending & Post-Credits *(~1–2 turns)*
- **Build:** `l6_orbit.ts` (curved glowing Earth with 5 city pin arcs, zero-G float feel, 4 quick combined remix challenges, Orbital Beacon plugging all 5 Keys, golden 1687 doorway cutscene, Newton's `"Still have Dark Matter!"` + `BOOK 2: 2027` stamp + microwave post-credits gag).
- **Gate:** Full playthrough from 0/5 → 5/5 → Ending cutscene → Post-credits gag → return to Title / World Map with full chapter replay! Verify visually against `level6_orbit`.

### Milestone 8 — Polish, "Curious?" Cards & QA Pass *(~1 turn)*
- **Build:** All 6 optional **Curious?** science cards with tiny flat-vector diagrams, extra particle polish/screen-shake micro-juice, full keyboard/click edge-case audit, `1280×720` scaling check on narrow & ultrawide screens, clean volume/mute balance, verify `npm run build` produces zero TS/console errors.

---

## 7. Ready-to-Paste Kickoff Prompt for Claude Code

Save this plan as `SPEC.md` and place all 7 rendered concept images inside `docs/concept/`, then paste this into Claude Code:

```text
You are building "Newton 2026", a bold, bright flat-cartoon vector 2D adventure-puzzle game for desktop web browsers.

FIRST: Read `SPEC.md` completely and inspect the concept art images in `docs/concept/` so you understand the exact art direction, character designs (Isaac Newton & Noor), HUD layout, color palettes, and room-by-room mechanics.

STRICT RULES:
1. Follow the "Anti-Slop Rules" in SPEC.md: Vite + TypeScript + HTML5 Canvas 2D + Web Audio API, zero external image/audio asset dependencies, fixed 60 Hz physics timestep, 1280x720 virtual coordinates scaled cleanly with HiDPI support, and bold rounded dark-indigo (#1E1B2E) flat-vector art with two-tone cel shading matching docs/concept/.
2. DO NOT build the whole game at once. Execute ONLY **Milestone 0 (Scaffold & Art Primitives)** right now.
3. Build Milestone 0 so the browser renders a crisp cream style-test screen showing:
   - Procedural articulated Sir Isaac Newton (plum coat, curled white wig, cravat, satchel, brass compass) idling with gentle breath & blink
   - Procedural articulated Noor (teal jacket, coral scarf, ponytail, glowing cyan tablet) idling beside him
   - Matching rounded HUD pills: top-left "0/5" Anchor Key crystal + 5 empty dots, top-right "Lens [Q]" toggle pill and Noor Hint icon
   - Clean rounded cream speech bubble above Noor reading "Look, Sir Isaac!"
4. Run `npm run build` to verify zero TypeScript errors, start the dev server, and report back so I can visually inspect Milestone 0 before approving Milestone 1.
```
