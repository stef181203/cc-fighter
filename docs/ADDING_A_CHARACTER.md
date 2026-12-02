# Adding a character

A finished fighter has a definition in `characters/`, full-body drawings in an embedded bank under `sprites/`, and a portrait. Register the definition and the bank with script tags in `index.html`, following the existing roster order.

```js
defineCharacter({
  id: 'mila',                       // unique, lowercase
  name: 'MILA', title: 'STREET BOXER',
  blurb: ['THREE SHORT', 'LINES FOR THE', 'SELECT SCREEN.'],
  stats: { power: 4, speed: 4, range: 2 },   // 1..5, display only
  team: { name: 'BLUE', color: '#3a8fe0' },   // color team (select screen, HUD, VS screen)
  aura: '#5cc8ff',                  // super / afterimage / particle color (defaults to the team color)
  stage: 'harbor',                  // optional home stage
  photo: { id: 'mila', crop: [x, y, w, h] },  // real photo portrait (see "Photo faces")
  ai: { reach: 66, ultRange: 120, throwBias: 0.08, projBias: 0.3, confirm: 'mix' },  // CPU personality

  physics: { hp: 1000, walkF: 3.4, walkB: 2.8, run: 5.8, jumpV: -9.6, jumpX: 3.8, backdash: 4.6, pushW: 12, throwRange: 46 },
  rig: { k: 1.0, headR: 8.2, upper: 15, fore: 14.5, thigh: 22, shin: 22 },  // k = body scale, limb lengths = reach

  look: { ... },                    // appearance (see below)
  altLooks: [ { ...overrides } ],   // 2nd palette, used in mirror matches
  stance: { ...pose },              // fighting stance (optional)
  crouch: { ...pose },

  moves: { L1: {...}, L2: {...}, ... ult: {...} },   // see "Moves"
  throw: { ... },                   // scripted throw (copy from sheva.js)
  cine: { ... },                    // ultimate cinematics (if the ult uses one)
  anims: { ultPose, victory, intro, throw, throwWhiff, ... },  // extra keyframed animations
});
```

## Elements (keep them unique)
Every fighter owns one element and nobody else uses it: `lightning` (Sheva), `flame` (Bato Bole), `void` (Dule),
`water` (Ficho), `wind` (Nikolaj), `sun` (Boshko), `stars` (Costa), `moon` (Dare). A new fighter needs a new element:
add it to `ELEMENTS` (particles) in `js/game/behaviors.js`, a projectile `kind` in `js/engine/effects.js` and a sound in
`Sfx.element` / `KIND_ELEMENT` in `js/engine/audio.js`. Use it as the move `fx` of specials and in the ultimate.

## Building on another fighter (prototyping only)
For a quick prototype a fighter can reuse another one's move set and tune it (`extends: 'sheva', tune: { power, startup,
recovery, reach }`). Shipped fighters each have their own move set and animations, so give a finished fighter its own.

## Locked fighters
`locked: true` hides a fighter behind the unlock password on the select screen (see `Unlock` in `js/game/characters.js`;
only the password's hash is stored). The password unlocks only the selected fighter, only until the select screen is left.

## Look (appearance)
Every fighter is drawn as an arcade karate fighter in a gi. The look is pure data; a new fighter needs no engine changes.

| key | values |
|---|---|
| `skin`, `eyes` | hex colors |
| `hair` | `{ style, color }`, styles: `none bald topknot short ponytail long bun spiky mohawk afro` (drawn only without a sculpted/painted head; the color also tints the sculpted head) |
| `beard` | `null` or `{ style: 'full' \| 'short' \| 'goatee', color }` |
| `headband` | `null` or `{ color, tails: true }` |
| `build` | anatomy preset: `leanM`, `athleticM`, `stockyM`, `heavyM`, `bigM`, `athleticF` (see "Body & proportions") |
| `gi` | `{ color, pants, trim, sleeves, length }`: `color` is the jacket (use the team color as the basis), `pants` the trousers (default: `color`), `trim` the lapels, cuffs and jacket edge, `sleeves` one of `'long'`, `'mid'` (to mid-forearm, default), `'short'`, `'none'` (torn off), `length` scales the jacket skirt (default 1) |
| `belt` | `{ color, tails: true }` (a hex string also works): the knotted belt with two hanging ends |
| `wraps` | `null` or a color: tape on the fists and wrists |
| `face` | photo face, see below |

`altLooks` override any of these for the mirror-match palette, e.g.
`altLooks: [{ gi: { color: '#ece4d2', trim: '#d22f27' }, belt: { color: '#c8261f' } }]`. Make the second palette clearly
different in value (a light gi against a dark one), not just a shade off. Fighters on the same team (Dare and Costa,
INDIGO) are told apart by shade, trim, belt and sleeves.

## Draw the animation set

1. Finish the stance, rig, moves and cinematics. Export the actual poses with `node tools/sprite-sheets.js mila out/mila/full 4 3`. The last two arguments set the columns and rows on each drawing sheet.
2. Draw a model sheet first. Match the cast’s scale, dark outline and upper-left lighting. Use the fighter’s costume, skin, hair and accessory data. Include the head in each full-body drawing. Keep the original photo for portrait mode.
3. Paint every pose using the model and its matching guide. Match the hands, feet, hip, facing and cloth details. Give each cel clear margins on transparency. Preserve the guide order and save each sheet as `art-N.png` next to `guide-N.png`.
4. Pack with `node tools/pack-sprites.js mila out/mila/full sprites/mila.js`. Add the bank’s script tag after `js/game/sprites.js`. The game uses the same joint positions and move timing for both costumes. Palette entries 2–5 are the gi and 6–9 the trim. New banks also reserve 16–19 for the belt and 20–23 for optional wrist wraps.
5. Build the gallery with `node tools/sprite-review.js mila out/mila/review`. Open its index and inspect the guides, active strikes, walking loops, floor contact and rotating poses. Check both facings against another sprite fighter. Capture a throw, ultimate, flash and mirror match, then verify the select screen, VS screen, intro, victory and original HUD portrait. Run `node tools/test.js` and `node tools/sim.js`.

Commit the packed bank and its registration. Keep the raw sheets and review output in the ignored `out/` directory.

## How the pose guides are drawn
`js/game/body.js` draws the solved skeleton as a few smooth-skinned layers, back to front: far arm, far sleeve, far leg,
far trouser leg, near leg, near trouser leg, neck, jacket (torso, shoulders and skirt), belt, belt tails, head, near arm,
near sleeve. Each layer is one continuous distance field (its limbs merged with a smooth minimum, see "Skinned layers"
in `js/engine/raster.js`), so elbows, knees and shoulders flow into each other without seams. The cloth layers sit over
the anatomy: wider than the limb inside, sagging toward the ground, and the jacket hem and belt tails swing on
secondary-motion chains. Outlines are drawn once for the whole figure: the outer silhouette, plus interior lines only
where a part overlaps another one (and not where it is attached, e.g. a shoulder into the jacket). Shading uses one light
from the upper front and 4-5 tones per material; folds, lapels and creases are painted onto the finished layers.
The gi cut (how far cloth stands off the body, belt height, skirt length) is set by `GI` in `body.js`.

## Body & proportions
- `rig.k` is the overall scale (Sheva and Dule 1.18, Bato Bole 1.24); height also comes from `torso`, `thigh` and `shin`. `rig.headR` sets the head-to-neck spacing.
  Limb lengths (`upper fore thigh shin`) set the reach: Sheva has long limbs, Bato Bole short ones.
- `look.build` picks the anatomy: `leanM`, `athleticF`, `athleticM`, `stockyM`, `heavyM` or `bigM` (see `BUILDS` in `js/game/body.js`).
  Builds scale one heroic base (`HERO`: broad chest, thick neck, heavy forearms, big fists and feet) with front/back
  muscle profiles for torso, upper arm, forearm, thigh and shin; `bigM` adds a belly. Add new builds there.
- Hitboxes are defined against the skeleton's joints, so the body can be drawn heavier without changing gameplay.

## Sculpted head for rig previews
Add `head3d` to the character: a 3D head sculpt that is ray-marched into pixel art (`js/game/head3d.js`).
Use these features as references for the face on the model sheet.
```js
head3d: { sex: 'f', size: 20, hair: 'ponytail', headband: true,
          jaw: 0.86, chin: 0.85, cheek: 1.05, brow: 0.5, nose: 0.82, lips: 1.15,
          anchors: { hair: [0, 0.08, -0.43], band: [0, 0.24, -0.42] } }
```
Options: `hair` none/ponytail/short/long/curly/slick, `hairline` (higher = receding), `topknot`, `bun`,
`beard` full/short/stubble with `beardLen` and `stache`, `glasses: { color, thick }`, `smile`, `headband`,
shape multipliers `jaw chin cheek brow nose lips neck` (~0.8 to 1.4), `size` = pixels per head unit in-game.
Colors come from the look (skin, hair, beard, eyes, headband). Preview quickly with `node tools/preview.js heads out.png 6`.

## Painted head for rig previews
Add `head: { pivot, anchors, rows, patches }` to the character. `rows` is pixel art, one letter per pixel,
facing right in 3/4 view (see the legend at the top of `js/game/heads.js`).
Colors come from the look's palette, so alternate costumes recolor automatically. `patches` repaint small
areas for expressions (`angry`, `pain`, `ko`, `happy`). `pivot` is the skull center; `anchors` place the
ponytail / headband tails / topknot. Preview with:
`node tools/preview.js heads out.png 8` and `node tools/preview.js poses out.png <id> idle:0,H:8 4`.
In pixel-art portrait mode, the game crops the face from the idle sprite.

## Photo faces
1. `node tools/add_face.js path/to/photo.jpg mila` (resized to 256px and embedded in `faces/faces.js`)
2. Set the photo and crop with `photo: { id: 'mila', crop: [x, y, w, h] }` on the character.
   `crop` is a square in pixels of the resized image (max 256px). Players can switch to pixel-art portraits in Options.
3. For a legacy rig preview, the look can map a photo onto the head with `face: { id: 'mila', hideHair: true }`.

## Moves
Slots the input system understands:

| slot | input |
|---|---|
| `L1 L2 L3` | Light, tapped (chain) |
| `6L 4L 2L` | forward / back / down + Light |
| `H 6H 4H 2H` | Heavy variants (`6H` is usually an overhead, `2H` a sweep) |
| `runL runH` | Light / Heavy while running |
| `jL jH j2H` | air Light / Heavy / down+Heavy (dive) |
| `proj rush rise` | specials: Special / forward+Special / down+Special (or motions) |
| `ult` | ultimate (full meter) |

Missing slots fall back (e.g. no `4L` means back+Light uses `L1`).

Common move fields (frames at 60 fps):
```js
{ name, startup, active, recovery, dmg, stun, bstun, stop /*hitstop*/, push, meter,
  level: 'mid' | 'low' | 'high' /*overhead*/, react: 'high' | 'body',
  hit: { a: 'elF', b: 'haF', r: 6 },   // hitbox = capsule between two skeleton joints
  chain: 'L2', cancel: ['H', 'S', 'U'],
  vel: [[fromFrame, toFrame, speed]],    // forward(+)/back(-) movement
  kd: 1, launch: [vx, vy],               // knockdown / launch
  invuln: [a, b], armor: [a, b], multi: { count, gap },
  jump: { frame, vx, vy }, dive: { frame, vx, vy }, landRec,
  proj: { frame, speed, dmg, chip, kind: 'crescent' | 'quake', color, w, h, hits, interval },
  anim: { windup: {...pose}, strike: {...pose}, follow: {...pose} }  // or { keys: [...] }
}
```
Joints: `head neck chest hip pelvis shN/shF elN/elF haN/haF hipN/hipF knN/knF anN/anF toN/toF`
(`N` = near / camera-side limb, `F` = far limb).

## Ultimates
`ult.behavior` picks the behaviour (`js/game/behaviors.js`):
- `rushCinematic`: a rushing strike. On hit it plays `cine[ult.cine]`: scripted hits, the held opponent's path, the attacker's
  height, spin, and an effect (`fx.kind`: `tornado`, `lightning` (bolts on hits marked `bolt: true`), `eruption`).
  Add `unblockable: true` (and `armor`) for a command-grab ultimate. Examples: Sheva (`thunder`), Bato Bole (`volcano`).
- `beam`: a long multi-hit beam, `ult.beam = { frame, len, h, life, interval, hits, dmg, finalDmg, launch, color }`.
- `superProjectile`: a big multi-hit projectile, `ult.superProj = { ...proj fields, hits, interval, finalDmg, grind, pull, super: true }`
  (`grind` slows it down on contact so every hit lands, `pull` drags the opponent toward it). Example: Dule's black hole.
- `skyPillar`: a pillar from the sky that tracks the opponent, then locks on: `ult.pillar = { frame, warn, life, w, interval, hits, dmg, finalDmg, launch, color }`. Example: Boshko.
- Cinematic extras: `moveX` (the attacker moves sideways with `self[].dx`), `holdFixed` (the opponent stays in place),
  fx kinds `starfall` (hits with `meteor: true`), `supernova`, `moon` (eclipse backdrop, hits with `slash: true`).

Projectile kinds: `crescent`, `quake` (ground wave), `bolt` (lightning), `flame` (fireball). `range` limits how far a projectile flies.
Move `fx`: `lightning` (trail while dashing), `flame` (burning fists), `tornado` (with `spin`).

Add new behaviours by adding an entry with `tick()` and/or `onHit()`.

## Poses
Facing right, y negative = up. `hip [x,y]`, `lean` (deg, + = forward), `head` (deg),
`hF/hN` = fist position relative to its shoulder, `fF/fN` = foot position relative to the ground,
`tF/tN` = toe angle, `rot` = whole-body rotation, `kF/kN` and `eF/eN` = knee/elbow bend side (±1).
Use `node tools/test.js` after changes, and the pause-menu move list to check names.
