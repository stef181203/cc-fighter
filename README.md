# CC FIGHTER — Clash of Champions

![CC Fighter logo](assets/logo_full.png)

A 2D pixel-art fighting game that runs in the browser. Best of 3 rounds, 8 fighters (2 locked), vs CPU or 2 players on one keyboard.

## Play
Open `index.html` in Chrome, Edge, Firefox or Safari. Nothing to install.
For fullscreen, use the browser's fullscreen mode (Mac: `Ctrl+Cmd+F`, Windows: `F11`).

## Controls
Everything fits on a laptop keyboard (MacBook included); no numpad needed.

| Action | Solo (vs CPU / Training) | 2P: Player 1 (left half) | 2P: Player 2 (right half) |
|---|---|---|---|
| Move / jump / crouch | WASD or Arrows | W A S D | Arrow keys |
| Light | J (or F) | F | K |
| Heavy | K (or G) | G | L |
| Special | L (or H) | H | ; |
| Ultimate | I (or T) | T | O |
| Block | Space (or U) | R or Left Shift | P or Right Shift |

Character select in 2P: each player confirms with their Light key and goes back with their Heavy key.
Esc pauses and shows the move list. M mutes the sound. Gamepads: X light, Y heavy, B special, RB ultimate, LB block.

## Combat basics
- **Every movement has its own attacks**: forward, back, crouch, run (double-tap forward and hold), jump, and air down + Heavy (dive).
- **Block** with the Block button (guards both sides) or by holding back. Crouch to block lows; stand for overheads and jump-ins.
- **Guard Push**: press Special while blocking (costs 1/4 meter) to shove the attacker away.
- **Wake-up**: press any button while knocked down to rise fast, or hold back to roll away. You are briefly invulnerable after standing up.
- **Chains**: tap Light 3 times. Specials and ultimates can only be cancelled into on **hit**, so blocked strings are punishable.
- **Specials**: Special = projectile, forward + Special = rush, down + Special = anti-air (classic motions also work).
- **Throw**: Light + Heavy up close. Press the same when grabbed to break it.
- **Ultimate**: fill the ULTRA meter, then press Ultimate.

## Fighters
Every fighter belongs to a color team and owns one **element**: its special-move effects, projectile, ultimate and sounds are not shared with anyone.
Stats are on a 1-5 scale; every regular fighter has the same 10 points in total.

| Fighter | Team | Element | Power / Speed / Range | Style | Projectile | Ultimate |
|---|---|---|---|---|---|---|
| **Sheva**, The Lightning | Yellow | Lightning | 1 / 5 / 4 | Kickboxer: fastest, long legs, light hits | Volt Arrow | **Thunder God**: lightning dash, a blur of strikes under lightning bolts, thunder dive |
| **Bato Bole**, The Volcano | Red | Fire | 5 / 1 / 4 | Brawler: strongest hits, armor, long heavy arms, slowest | Magma Quake | **Volcano Driver**: unblockable armored grab, spinning sky piledriver into an eruption |
| **Dule**, The Void | Violet | Void | 3 / 4 / 3 | Boxer: quick hands, solid damage | Void Orb | **Black Hole**: a slow void orb that drags the opponent in, grinds 8 hits and implodes |
| **Ficho**, The Tide | Blue | Water | 3 / 2 / 5 | Muay Thai: longest reach (teeps, spinning heels), slow | Aqua Blade | **Tsunami Cannon**: full-screen water beam |
| **Nikolaj**, The Cyclone | Green | Wind | 4 / 2 / 4 | Spinning striker: backfists, spinning hooks and kicks | Leaf Gale | **Emerald Cyclone**: tornado kick into a green whirlwind |
| **Boshko**, The Sun | Orange | Sun | 4 / 3 / 3 | Sumo / judo: open palms, dropkick, suplex | Sun Disc | **Solar Flare**: a pillar of sunlight tracks the opponent anywhere, locks on and burns down |
| **Costa**, The Cosmos (locked) | Indigo | Cosmos | 5 / 5 / 5 | Pro-wrestler: chops, lariats, flying elbow, powerbomb | Comet Star | **Big Bang**: comet rush, gravity lift, meteor shower, supernova. The strongest ultimate. |
| **Dare**, The Moon (locked) | Indigo | Moon | 5 / 5 / 5 | Karate knife-hand: shuto strikes, flip kick | Moon Blade | **Lunar Eclipse**: the sky goes dark; dash-slashes back and forth through the opponent, full-moon drop |

**Locked fighters:** Costa and Dare are locked on the select screen. Select one and type the password (ask the organizer):
it unlocks only that fighter, and only until you leave the select screen. After a fight they are locked again.
Only a hash of the password is stored in the game files.

## Sound & music
All audio is synthesized live: layered hit sounds, one sound family per element, a menu theme and a battle theme per stage
(Bamboo: A minor, Temple: D minor, Harbor: E minor), with a shared reverb. Volumes are in Options; M mutes.

## Faces
The select screen, the VS screen, the HUD and the ultimate cut-in show the players' real photos (Options > Portraits: PHOTO / PIXEL ART).
In the fight, each head is a sculpted pixel-art likeness (hair, beard, glasses).
Photos live in `character-pictures/` and are embedded with `node tools/add_face.js photo.jpg <id>`; a character uses one with `photo: { id, crop }`.
Characters are pure data files in `characters/`. See `docs/ADDING_A_CHARACTER.md`.

## Developer notes
Plain JavaScript, no build step. `js/engine` holds generic pieces (pixel rasterizer, skeleton/IK, input, audio, effects); `js/game` holds the fighting-game systems (generic body renderer, move system, ultimate behaviours, match, AI, scenes). Characters are drawn every frame from a skeleton, so animations interpolate smoothly.
- `node tools/test.js`: mechanics tests (chains, cancels, specials, throws, blocking, ultimate, input fuzzing).
- `node tools/sim.js [matches] [cpuLevel]`: headless CPU-vs-CPU matches with stats.
