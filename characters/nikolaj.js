'use strict';
// ---------------------------------------------------------------------------
// NIKOLAJ — "The Cyclone". TEAM GREEN. Element: WIND.
// Built like Dule but with longer arms: heavy hands and good reach, slower on
// his feet. Fights like a whirlwind: spinning backfists, spinning elbows and
// hook kicks, and gusts of wind carrying leaves.
// Ultimate: EMERALD CYCLONE, a tornado kick that carries the opponent up into
// a green whirlwind and drills them back into the ground.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'nikolaj',
  name: 'NIKOLAJ',
  title: 'THE CYCLONE',
  team: { name: 'GREEN', color: '#3fbf4a' },
  blurb: ['HEAVY HANDS,', 'GOOD REACH.', 'A SPINNING WHIRLWIND.'],
  stats: { power: 4, speed: 2, range: 4 },
  aura: '#6fe07a',
  stage: 'bamboo',
  photo: { id: 'nikolaj', crop: [36, 22, 186, 186] },
  physics: { hp: 1040, walkF: 2.8, walkB: 2.4, run: 4.9, jumpV: -9.6, jumpX: 3.3, backdash: 3.9, pushW: 14, throwRange: 50 },
  rig: { k: 1.18, headR: 5.8, torso: 27, upper: 16, fore: 15.5, thigh: 21, shin: 21 },
  ai: { reach: 72, ultRange: 210, throwBias: 0.1, projBias: 0.3, confirm: 'mix' },
  head3d: {
    sex: 'm', size: 19, hair: 'none', beard: 'full', beardLen: 0.95, stache: 1.1,
    jaw: 1.08, chin: 1.0, cheek: 1.05, brow: 1.35, nose: 1.15, lips: 1.0, neck: 0.15,
  },
  look: {
    skin: '#d6a07c',
    eyes: '#4a3a24',
    hair: { style: 'bald', color: '#1a1412' },
    beard: { style: 'full', color: '#1c1614' },
    build: 'stockyM',
    // green gi, dark green lapels, black belt, white hand wraps
    gi: { color: '#37a845', trim: '#164a20', sleeves: 'mid' },
    belt: { color: '#141814' },
    wraps: '#ece8dc',
  },
  // mirror-match palette: navy gi with green trim, belt and wraps
  altLooks: [
    { gi: { color: '#22304c', trim: '#3fbf4a' }, belt: { color: '#3fbf4a' }, wraps: '#3fbf4a' },
  ],

  // low, side-on stance, coiled to spin
  stance: { hip: [0, -38], lean: 14, head: -10, hN: [12, 4], hF: [17, 2], fN: [-15, 0], fF: [13, 0] },
  crouch: { hip: [1, -24], lean: 22, head: -18, fF: [13, 0], fN: [-13, 0] },

  moves: {
    L1: { name: 'PALM JAB', startup: 5, active: 2, recovery: 9, dmg: 31, stun: 15, bstun: 10, stop: 7, push: 1.8, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 7 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [8, -4], lean: 10 }, strike: { hip: [3, -38], lean: 16, head: -12, hF: [32, -4], openF: 1, hN: [8, -8], fF: [14, 0] } } },
    L2: { name: 'SPINNING BACKFIST', startup: 7, active: 3, recovery: 12, dmg: 37, stun: 16, bstun: 11, stop: 8, push: 2.4, meter: 5, spin: [1, 6], vel: [[1, 6, 1.6]],
      hit: { a: 'elF', b: 'haF', r: 7.5 }, chain: 'L3', cancel: ['S', 'U'], react: 'high',
      anim: { windup: { lean: 2, hF: [0, -6], eF: 1 }, strike: { hip: [4, -38], lean: 10, head: -12, hF: [32, -10], eF: -1, hN: [6, -4], fF: [15, 0] } } },
    L3: { name: 'WHIRLWIND KICK', startup: 9, active: 4, recovery: 20, dmg: 62, stun: 22, bstun: 12, stop: 10, push: 6.5, meter: 7, spin: [2, 8],
      hit: { a: 'knN', b: 'toN', r: 7 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'wind',
      anim: { windup: { hip: [-1, -39], lean: -4, fN: [2, -22], tN: 30 }, strike: { hip: [-2, -41], lean: -28, head: 18, fN: [44, -56], tN: 10, fF: [2, 0], hF: [4, -14], hN: [-10, -4] } } },
    '6L': { name: 'STEP ELBOW', startup: 7, active: 3, recovery: 10, dmg: 33, stun: 15, bstun: 10, stop: 7, push: 2, meter: 4, vel: [[1, 8, 3]],
      hit: { a: 'shN', b: 'elN', r: 8 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hip: [2, -38], lean: 18, hN: [2, -6] }, strike: { hip: [8, -37], lean: 26, head: -18, hN: [14, -12], eN: 1, hF: [6, 2], fF: [18, 0], fN: [-12, 0] } } },
    '4L': { name: 'GUST PALM', startup: 6, active: 3, recovery: 10, dmg: 34, stun: 15, bstun: 10, stop: 7, push: 4, meter: 4, vel: [[1, 9, -2]],
      hit: { a: 'elF', b: 'haF', r: 7.5 }, cancel: ['S', 'U'], react: 'body', fx: 'wind',
      anim: { windup: { hip: [-4, -38], lean: -8, hF: [-4, 4] }, strike: { hip: [-4, -38], lean: -2, head: -8, hF: [32, -2], openF: 1, hN: [6, -4], fF: [11, 0], fN: [-17, 0] } } },
    '2L': { name: 'CALF KICK', startup: 5, active: 2, recovery: 10, dmg: 28, stun: 14, bstun: 10, stop: 6, push: 1.6, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 5 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [8, -8] }, strike: { hip: [-2, -24], lean: 10, head: -12, fF: [40, -8], tF: 10, fN: [-13, 0], hF: [12, -6] } } },
    H: { name: 'SPIRAL HOOK', startup: 11, active: 4, recovery: 19, dmg: 90, stun: 22, bstun: 15, stop: 12, push: 6, meter: 8, spin: [2, 10], vel: [[1, 9, 2]],
      hit: { a: 'elN', b: 'haN', r: 9.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'wind',
      anim: { windup: { hip: [-3, -39], lean: -4, hN: [-6, -4] }, strike: { hip: [8, -37], lean: 24, head: -16, hN: [32, -10], hF: [4, 4], fF: [18, 0], fN: [-14, 0] } } },
    '6H': { name: 'HAMMER SPIN', startup: 19, active: 3, recovery: 15, dmg: 78, stun: 20, bstun: 13, stop: 11, push: 4, meter: 8, level: 'high', spin: [8, 19],
      hit: { a: 'elF', b: 'haF', r: 9 }, vel: [[5, 19, 2]], sfx: 'heavy', react: 'high',
      anim: { keys: [
        { t: 0, hip: [-2, -38], lean: -6, hF: [4, -14], e: 'out' },
        { t: 10, hip: [0, -50], lean: -10, hF: [4, -28], eF: 1, fF: [6, -10], fN: [-10, -8], e: 'out' },
        { t: 18, hip: [0, -51], e: 'inOut' },
        { t: 19, hip: [8, -34], lean: 36, head: -18, hF: [24, 16], eF: -1, hN: [6, 2], fF: [17, 0], fN: [-14, 0], e: 'snap' },
        { t: 22, hip: [8, -33], e: 'out' },
        { t: 37, reset: true, e: 'inOut' }] } },
    '4H': { name: 'WINDMILL KICK', startup: 11, active: 4, recovery: 17, dmg: 82, stun: 21, bstun: 13, stop: 11, push: 7, meter: 8, vel: [[1, 10, -2.4]], spin: [2, 9],
      hit: { a: 'knF', b: 'toF', r: 7 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-4, -40], lean: -8, fF: [4, -16] }, strike: { hip: [-4, -41], lean: -24, head: 14, fF: [44, -34], tF: 0, fN: [-17, -2], hF: [6, -12], hN: [-10, -6] } } },
    '2H': { name: 'CYCLONE SWEEP', startup: 11, active: 5, recovery: 22, dmg: 78, stun: 0, bstun: 14, stop: 10, push: 4, meter: 8, level: 'low', crouch: true, spin: [2, 12],
      hit: { a: 'knN', b: 'toN', r: 6 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'wind',
      anim: { windup: { hip: [0, -18], lean: 30, fN: [-16, 0], hF: [14, 6] }, strike: { hip: [-6, -15], lean: 42, head: -26, fN: [46, -1], tN: 0, fF: [-12, 0], hF: [10, 14], hN: [2, 12] } } },
    runL: { name: 'GALE SHOULDER', startup: 6, active: 5, recovery: 16, dmg: 64, stun: 20, bstun: 12, stop: 11, push: 6.5, meter: 6, vel: [[0, 10, 4.8], [10, 15, 1.5]],
      hit: { a: 'chest', b: 'shF', r: 11 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'wind',
      anim: { windup: { hip: [4, -36], lean: 30, hF: [6, -6] }, strike: { hip: [8, -35], lean: 38, head: -26, hF: [10, -10], hN: [2, 4], fF: [20, 0], fN: [-20, 0] } } },
    runH: { name: 'TUMBLE KICK', startup: 7, active: 11, recovery: 18, dmg: 72, stun: 0, bstun: 13, stop: 10, push: 4, meter: 7, level: 'low',
      vel: [[0, 7, 5.2], [7, 18, 4.2], [18, 24, 1.2]], hit: { a: 'knF', b: 'toF', r: 6.5 }, kd: 1, launch: [2.5, -4.5], sfx: 'heavy', react: 'body', dust: true,
      anim: { keys: [
        { t: 0, hip: [0, -30], lean: 10, fF: [14, -6], fN: [-10, 0], hF: [8, 0], hN: [-4, 2] },
        { t: 7, hip: [-4, -18], lean: -46, head: 30, fF: [42, -6], tF: 20, fN: [36, -16], tN: 30, hF: [-10, 16], hN: [-16, 14], e: 'snap' },
        { t: 18, hip: [-4, -18], e: 'linear' },
        { t: 36, reset: true, e: 'inOut' }] } },
    jL: { name: 'AIR BACKFIST', startup: 5, active: 8, recovery: 6, dmg: 41, stun: 15, bstun: 11, stop: 8, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7 }, react: 'high',
      anim: { windup: { hF: [0, -8], eF: 1 }, strike: { hip: [0, -44], lean: 20, head: -12, hF: [30, 0], eF: -1, hN: [6, -4], fF: [8, -16], fN: [-4, -22] } } },
    jH: { name: 'AIR SPIN KICK', startup: 7, active: 8, recovery: 8, dmg: 78, stun: 19, bstun: 14, stop: 11, push: 3.5, meter: 7, level: 'high', air: true, spin: [1, 7],
      hit: { a: 'knN', b: 'toN', r: 7.5 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fN: [6, -26] }, strike: { hip: [0, -46], lean: -20, head: 12, fN: [42, -30], tN: 0, fF: [-4, -30], hF: [4, -14], hN: [-8, -6] } } },
    j2H: { name: 'TWISTER DROP', startup: 6, active: 30, recovery: 4, dmg: 64, stun: 18, bstun: 12, stop: 10, push: 4, meter: 6, level: 'high', air: true, spin: [6, 40],
      dive: { frame: 6, vx: 1.2, vy: 9.2 }, hit: { a: 'hip', b: 'knF', r: 10 }, landRec: 11, sfx: 'heavy', react: 'high', fx: 'wind',
      anim: { windup: { lean: -6, fF: [8, -28], fN: [-6, -26] }, strike: { hip: [0, -40], lean: 0, head: -8, fF: [10, -10], fN: [-6, -14], kF: 1, hF: [12, -20], hN: [-12, -18] } } },
    // ---- specials: wind -------------------------------------------------------------------
    proj: { name: 'LEAF GALE', type: 'special', startup: 13, active: 1, recovery: 24, meter: 6, sfx: 'proj', spin: [4, 12],
      proj: { frame: 13, from: 'haF', speed: 5.2, dmg: 74, chip: 10, stun: 20, bstun: 15, stop: 8, push: 4, kind: 'leaf', color: '#6fe07a', w: 18, h: 20 },
      anim: { keys: [
        { t: 0, hip: [-3, -37], lean: -12, head: 4, hF: [-12, 4], hN: [-14, 0], fF: [14, 0], fN: [-15, 0], e: 'out' },
        { t: 12, hip: [-4, -36], lean: -14, e: 'inOut' },
        { t: 13, hip: [6, -37], lean: 18, head: -14, hF: [30, -8], hN: [24, -2], openF: 1, openN: 1, fF: [17, 0], fN: [-15, 0], e: 'snap' },
        { t: 22, hip: [6, -37], e: 'out' },
        { t: 38, reset: true, e: 'inOut' }] } },
    rush: { name: 'GALE DASH', type: 'special', startup: 8, active: 14, recovery: 22, dmg: 104, chip: 14, stun: 0, bstun: 14, stop: 13, push: 3, meter: 10, spin: [8, 22],
      hit: { a: 'shN', b: 'elN', r: 10 }, vel: [[3, 8, 4], [8, 22, 7.6], [22, 26, 2]], kd: 1, launch: [4.2, -5], after: true, fx: 'wind',
      cancel: ['U'], react: 'body',
      anim: { keys: [
        { t: 0, hip: [-2, -34], lean: 26, head: -18, fN: [-17, 0], fF: [10, 0], hN: [-6, 2], hF: [12, -6], e: 'out' },
        { t: 7, hip: [-3, -33], e: 'inOut' },
        { t: 8, hip: [6, -36], lean: 30, head: -22, hN: [14, -12], eN: 1, hF: [4, 4], fF: [18, 0], fN: [-19, 0], e: 'snap' },
        { t: 22, hip: [6, -36], e: 'linear' },
        { t: 44, reset: true, e: 'inOut' }] } },
    rise: { name: 'UPDRAFT KICK', type: 'special', startup: 4, active: 12, recovery: 40, dmg: 106, chip: 12, stun: 0, bstun: 17, stop: 12, push: 3, meter: 10, spin: [4, 16],
      hit: { a: 'knN', b: 'toN', r: 8.5 }, multi: { count: 2, gap: 6 }, invuln: [1, 8], jump: { frame: 4, vx: 1.4, vy: -8.8 }, landRec: 14, kd: 1, launch: [2, -8.4],
      cancel: ['U'], react: 'high', fx: 'wind',
      anim: { keys: [
        { t: 0, hip: [0, -28], lean: 20, head: -12, fN: [-11, 0], fF: [11, 0], hF: [10, 4], hN: [4, 2], e: 'out' },
        { t: 3, hip: [0, -27], e: 'linear' },
        { t: 4, hip: [0, -46], lean: -18, head: 10, fN: [24, -60], tN: -20, fF: [-2, -14], hF: [6, -18], hN: [-10, -4], e: 'snap' },
        { t: 16, hip: [0, -46], lean: -14, fN: [22, -56], e: 'linear' },
        { t: 30, hip: [0, -44], lean: 4, fF: [8, -6], fN: [-8, -3], hF: [12, -10], hN: [6, -12], e: 'inOut' }] } },
    // ---- ultimate: tornado kick -> cyclone cinematic ----------------------------------
    ult: { name: 'EMERALD CYCLONE', type: 'super', behavior: 'rushCinematic', cine: 'tornado',
      startup: 5, active: 26, recovery: 26, dmg: 0, chip: 40, bstun: 22, stop: 4, push: 5, meter: 0,
      hit: { a: 'hip', b: 'toN', r: 15 }, invuln: [1, 18], vel: [[3, 31, 8.0], [31, 35, 2.5]], spin: [4, 31], fx: 'tornado', after: true, react: 'body',
      anim: { keys: [
        { t: 0, hip: [0, -28], lean: 20, head: -14, fN: [-14, 0], fF: [12, 0], hF: [-10, 4], hN: [-12, 6], glow: 1, e: 'out' },
        { t: 4, hip: [0, -45], lean: -16, head: 8, fN: [38, -42], tN: 0, fF: [-4, -14], kF: 1, hF: [6, -18], hN: [-12, -6], e: 'snap' },
        { t: 31, hip: [0, -45], e: 'linear' },
        { t: 57, reset: true, e: 'inOut' }] } },
  },

  // throw: whirl them around and fling them behind
  throw: {
    name: 'WHIRLWIND THROW', len: 48,
    def: [
      { t: 0, dx: 28, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 6, dy: -34, anim: 'liftHold' },
      { t: 18, dx: -20, dy: -30, anim: 'liftHold' },
      { t: 24, dx: -34, dy: -8, anim: 'thrownHold' },
    ],
    hits: [{ t: 24, dmg: 124, spark: 'heavy', release: { vx: -6.6, vy: -5, behind: true } }],
  },

  cine: {
    tornado: {
      anim: 'tornadoCine', len: 100,
      self: [{ t: 0, dy: 0 }, { t: 42, dy: -72 }, { t: 52, dy: -86 }, { t: 61, dy: -26 }, { t: 64, dy: 0 }],
      spin: [0, 50], oppSpin: [6, 50],
      fx: { kind: 'tornado', from: 0, to: 56 },
      hold: [{ t: 0, dx: 24, dy: 0, anim: 'airHit' }, { t: 50, dx: 22, dy: -4 }],
      hits: [
        { t: 4, dmg: 20, react: 'airHit' }, { t: 9, dmg: 20 }, { t: 14, dmg: 20, react: 'hitHigh' }, { t: 19, dmg: 20 },
        { t: 24, dmg: 20, react: 'airHit' }, { t: 29, dmg: 20 }, { t: 34, dmg: 22, react: 'hitHigh' }, { t: 39, dmg: 22 },
        { t: 44, dmg: 22, react: 'airHit' },
        { t: 60, dmg: 160, final: true, launch: [2.2, 9], spark: 'super', quake: true, react: 'airHit' },
      ],
    },
  },
  anims: {
    tornadoCine: { keys: [
      { t: 0, hip: [0, -45], lean: -16, head: 8, fN: [38, -42], tN: 0, fF: [-4, -14], kF: 1, hF: [6, -18], hN: [-12, -6], glow: 1 },
      { t: 6, fN: [36, -52], lean: -22, e: 'inOut' },
      { t: 12, fN: [38, -38], lean: -14, e: 'inOut' },
      { t: 18, fN: [36, -52], lean: -22, e: 'inOut' },
      { t: 24, fN: [38, -38], lean: -14, e: 'inOut' },
      { t: 30, fN: [36, -52], lean: -22, e: 'inOut' },
      { t: 36, fN: [38, -38], lean: -14, e: 'inOut' },
      { t: 44, fN: [36, -52], lean: -22, e: 'inOut' },
      { t: 52, hip: [0, -43], lean: 10, fN: [6, -28], fF: [8, -22], tN: 30, hF: [12, -12], hN: [6, -14], rot: -200, e: 'linear' },
      { t: 57, rot: -360, fN: [16, -80], tN: -40, kN: 1, hF: [6, -12], hN: [-6, -8], e: 'out' },
      { t: 60, hip: [6, -41], lean: 18, head: -12, fN: [36, -20], tN: 40, fF: [8, -10], hF: [12, -4], hN: [2, -2], rot: -360, glow: 0, e: 'snap' },
      { t: 64, hip: [2, -26], lean: 24, fN: [19, 0], fF: [-12, 0], tN: 0, rot: -360, e: 'out' },
      { t: 80, hip: [2, -28], rot: -360, e: 'inOut' },
      { t: 100, reset: true, rot: -360, e: 'inOut' }] },
    ultPose: { keys: [
      { t: 0, hip: [0, -38], lean: 6, hF: [8, -6], hN: [8, -4], e: 'out' },
      { t: 12, hip: [0, -34], lean: 14, head: -14, hF: [22, -20], hN: [-14, 8], openF: 1, openN: 1, eF: 1, fF: [16, 0], fN: [-16, 0], glow: 1, e: 'out' },
      { t: 60, hip: [0, -34] }] },
    throw: { keys: [
      { t: 0, hip: [3, -37], lean: 16, hF: [24, -8], hN: [22, -4], openF: 1, openN: 1, e: 'out' },
      { t: 10, hip: [0, -38], lean: -4, head: -10, hF: [8, -26], hN: [6, -28], eF: 1, eN: 1, e: 'out' },
      { t: 18, hip: [-2, -36], lean: -16, head: 10, hF: [-10, -22], hN: [-12, -24], e: 'inOut' },
      { t: 24, hip: [-4, -34], lean: -24, head: 16, hF: [-24, -6], hN: [-26, -4], e: 'snap' },
      { t: 48, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -37], lean: 16, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'out' },
      { t: 7, hip: [4, -37], e: 'linear' },
      { t: 26, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 12, hip: [0, -38], lean: 4, head: -10, fF: [12, 0], fN: [-12, 0], hF: [8, -30], hN: [6, -28], eF: 1, eN: 1, e: 'out' },
      { t: 30, hip: [0, -39], lean: -2, head: -14, rot: 0, e: 'outBack' },
      { t: 80, hip: [0, -39], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -40], lean: 0, head: 0, hF: [2, 20], hN: [-2, 20], fF: [6, 0], fN: [-6, 0] },
      { t: 18, hip: [0, -40], lean: 4, head: -6, hF: [12, -10], hN: [-6, 10], e: 'inOut' },
      { t: 30, hip: [0, -38], lean: 14, hF: [17, 2], hN: [12, 4], fF: [13, 0], fN: [-15, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
