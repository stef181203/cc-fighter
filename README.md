<p align="center">
  <img src="assets/logo_full.png" alt="CC Fighter" width="480">
</p>

<h1 align="center">CC Fighter</h1>

<p align="center">
  A 2D pixel-art fighting game that runs entirely in the browser.<br>
  Plain JavaScript · no build step · no dependencies
</p>

---

## Overview

CC Fighter is a best-of-three versus fighting game with single-player matches against a CPU opponent, a training mode, and local two-player matches on a single keyboard. Each fighter has a skeletal rig that drives movement and hit detection. Sheva has a complete set of arcade-style sprite drawings, from his opening stance through his ultimate and victory. The other fighters use the cloth-gi rig renderer. All sound effects and music are synthesized at runtime.

## Getting started

No installation is required.

1. Clone the repository:
   ```bash
   git clone https://github.com/stef181203/cc-fighter.git
   ```
2. Open `index.html` in a current version of Chrome, Edge, Firefox or Safari.

For fullscreen, use the browser's fullscreen mode (`Ctrl+Cmd+F` on macOS, `F11` on Windows and Linux).

## Controls

All controls fit on a standard laptop keyboard; no numeric keypad is required.

| Action | Single player | Player 1 (2P) | Player 2 (2P) |
|---|---|---|---|
| Move / jump / crouch | WASD or arrow keys | W A S D | Arrow keys |
| Light attack | J or F | F | K |
| Heavy attack | K or G | G | L |
| Special | L or H | H | ; |
| Ultimate | I or T | T | O |
| Block | Space or U | R or Left Shift | P or Right Shift |

| Key | Function |
|---|---|
| Esc | Pause and show the move list |
| M | Mute audio |

In two-player character select, each player confirms with their Light key and goes back with their Heavy key.

**Gamepad:** X light · Y heavy · B special · RB ultimate · LB block.

## Gameplay

| Mechanic | Description |
|---|---|
| Directional attacks | Standing, forward, back, crouching, running (double-tap and hold forward) and jumping attacks, plus an air dive (down + Heavy). |
| Blocking | Hold Block (guards both sides) or hold back. Crouch to block low attacks; stand to block overheads and jump-ins. |
| Guard Push | Press Special while blocking to push the attacker away. Costs a quarter of the meter. |
| Wake-up | Press any button while knocked down to recover quickly, or hold back to roll away. Briefly invulnerable on recovery. |
| Chains | Press Light three times. Specials and ultimates can only be cancelled into on hit, so blocked strings are punishable. |
| Specials | Special for a projectile, forward + Special for a rush, down + Special for an anti-air. Classic motion inputs also work. |
| Throws | Light + Heavy at close range. Press the same input when grabbed to break the throw. |
| Ultimate | Press Ultimate when the ULTRA meter is full. |

## Audio

All audio is synthesized in real time with the Web Audio API: layered hit sounds, a distinct sound family per element, a menu theme and a battle theme for each stage, routed through a shared reverb. Volume levels are adjustable under **Options**.

## Project structure

```
cc-fighter/
├── index.html          Entry point
├── assets/             Logos and static images
├── characters/         Character definitions (one data file per character)
├── faces/              Embedded portrait data
├── js/
│   ├── engine/         Generic systems: rasterizer, skeleton/IK, input, audio, effects
│   └── game/           Fighting-game systems: body renderer, moves, match, AI, HUD, scenes
├── tools/              Node.js scripts for testing, simulation and previews
└── docs/               Developer documentation
```

## Development

The game uses plain JavaScript loaded through `<script>` tags. There is no build step and nothing to install; Node.js is only needed to run the developer tools.

| Command | Purpose |
|---|---|
| `node tools/test.js` | Mechanics test suite: chains, cancels, specials, throws, blocking, ultimates and input fuzzing |
| `node tools/sim.js [matches] [cpuLevel]` | Headless CPU-vs-CPU matches with aggregated statistics |
| `node tools/preview.js` | Render heads, poses, headless guides, or guide/sprite pairs |
| `node tools/sprite-sheets.js <fighter-id> <directory>` | Export pose guides and the animation timing manifest |
| `node tools/pack-sprites.js <fighter-id> <directory> <out.js>` | Register, palette-map and pack full-figure animation sheets |
| `node tools/sprite-review.js <fighter-id> <directory>` | Export a gallery of all animated clips and guide comparisons |
| `node tools/shot.js` | Drive headless Chrome and capture screenshots |
| `node tools/add_face.js <photo> <id>` | Embed a portrait photo into `faces/faces.js` |

Characters are pure data files; adding one requires no engine changes. See [`docs/ADDING_A_CHARACTER.md`](docs/ADDING_A_CHARACTER.md).

### Sheva artwork

Sheva uses full-figure cels with a drawn face during fights. The HUD and character select show his original photo in Photo portrait mode. His gameplay joints still drive hit detection and position the art. Both costumes use the same indexed drawings. Whole-body turns rotate around the hip so throws, rolls and aerial flips track the collision pose.

To review all animations, run `node tools/sprite-review.js sheva out/sheva/review` and open `out/sheva/review/index.html`. Each clip plays on the game clock and links to a guide comparison. Pause and advance one tick to inspect a strike. The gallery reads the same embedded data as the game.

To revise the drawings, run `node tools/sprite-sheets.js sheva out/sheva/full`. This samples the game's animation definitions, creates six-pose guides and writes the mapping from game ticks to drawings. Paint six separate full-body cels per sheet against those poses, save each sheet as `art-N.png` beside `guide-N.png`, then run `node tools/pack-sprites.js sheva out/sheva/full sprites/sheva.js`. Keep the guides and raw sheets in the ignored `out/` directory. The checked-in sprite data loads directly from disk.

## Contributing

Contribution rules (branch naming, commit format, required checks and pull request process) are defined in [`AGENTS.md`](AGENTS.md). All changes reach `main` through a reviewed pull request.
