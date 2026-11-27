# CC FIGHTER — Clash of Champions

A 2D pixel-art fighting game that runs in the browser. Best of 3 rounds, 2 fighters, vs CPU or 2 players on one keyboard.

## Play
Open `index.html` in Chrome, Edge, Firefox or Safari. Nothing to install.
For fullscreen, use the browser's fullscreen mode (Mac: `Ctrl+Cmd+F`, Windows: `F11`).

## Controls
| Action | Solo (vs CPU / Training) | 2P — Player 1 | 2P — Player 2 |
|---|---|---|---|
| Move / jump / crouch | WASD or Arrows | WASD | Arrows |
| Light | J (or F) | F | K / Num1 |
| Heavy | K (or G) | G | L / Num2 |
| Special | L (or H) | H | ; / Num3 |
| Ultimate | I (or T) | T | O / Num0 |

Gamepads work too (X/□ light, Y/△ heavy, B/○ special, RB/R1 ultimate). Esc/P pauses and shows the move list. M mutes the sound.

## Combat basics
- **Block**: hold away from your opponent. Crouch-block low attacks; stand to block overheads and jump-ins.
- **Chains**: tap Light 3 times for a 3-hit string. On hit, cancel into a special or the ultimate.
- **Specials**: Special alone = projectile, forward+Special = rush, down+Special = anti-air.
  Classic motions (↓↘→, →↓↘, ↓↙← + Light/Heavy) also work.
- **Throw**: Light + Heavy together up close. Press the same when grabbed to break it (tech).
- **Dash**: double-tap forward or back.
- **Ultimate**: fill the ULTRA meter by fighting, then unleash a cinematic super.

## Fighters
- **Kira**, Storm Kickboxer: fast rushdown with long kicks.
- **Torvald**, Mountain Monk: slow powerhouse with an armored charge and huge damage.

## Developer notes
Plain JavaScript, no build step. Characters are drawn every frame from a skeleton by a small pixel rasterizer (`js/raster.js`, `js/pose.js`), so animations interpolate smoothly.
- `node tools/test.js`: mechanics tests (chains, cancels, specials, throws, blocking, ultimate, input fuzzing).
- `node tools/sim.js [matches] [cpuLevel]`: headless CPU-vs-CPU matches with stats.
