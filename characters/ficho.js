'use strict';
// ---------------------------------------------------------------------------
// FICHO — "The Tide". TEAM BLUE. Element: WATER.
// As tall as Sheva and a bit bulkier: the longest reach in the game and heavy
// hits, but slow feet and windups. A Muay Thai style built on long
// push kicks (teeps), long jabs and spinning heels that keep you at bay.
// Ultimate: TSUNAMI CANNON, a full-screen water beam that holds and crushes.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'ficho',
  name: 'FICHO',
  title: 'THE TIDE',
  team: { name: 'BLUE', color: '#2f7de1' },
  blurb: ['THE LONGEST REACH.', 'STEADY AND SOLID,', 'HOLDS YOU AWAY.'],
  stats: { power: 3, speed: 2, range: 5 },
  aura: '#4cb8ff',
  stage: 'harbor',
  photo: { id: 'ficho', crop: [44, 24, 172, 172] },
  physics: { hp: 990, walkF: 2.8, walkB: 2.4, run: 4.9, jumpV: -9.4, jumpX: 3.3, backdash: 3.9, pushW: 14, throwRange: 54 },
  rig: { k: 1.18, headR: 5.8, torso: 27.5, upper: 17.5, fore: 17, thigh: 22.5, shin: 22.5 },
  ai: { reach: 88, ultRange: 300, throwBias: 0.05, projBias: 0.4, confirm: 'f' },
  head3d: {
    sex: 'm', size: 19, hair: 'short', hairline: 0.24, hairVolume: 0.03, beard: 'stubble', smile: true,
    jaw: 1.0, chin: 1.0, cheek: 1.05, brow: 0.9, nose: 1.05, lips: 1.0, neck: 0.14,
  },
  look: {
    skin: '#e8b494',
    eyes: '#5a4a36',
    hair: { style: 'short', color: '#2e2018' },
    beard: { style: 'short', color: '#4a3628' },
    build: 'athleticM',
    // blue flannel shirt (stripes read as plaid), jeans
    top: { style: 'sweater', color: '#2f6fd0', trim: '#1b3f80', stripes: [0.4, 0.55, 0.7, 0.85] },
    legs: { pants: '#2a3346', style: 'fitted', feet: 'shoes', feetColor: '#e8ecf0' },
  },
  altLooks: [
    { top: { color: '#c9ccd0', trim: '#2f6fd0' }, legs: { pants: '#3a3f4a', feetColor: '#2f6fd0' } },
  ],

  // tall, upright Muay Thai stance with a long lead hand
  stance: { hip: [0, -42], lean: 4, head: -4, hN: [15, -4], hF: [22, -6], fN: [-15, 0], fF: [14, 0] },
  crouch: { hip: [1, -26], lean: 20, head: -14, fF: [14, 0], fN: [-14, 0] },

  moves: {
    L1: { name: 'LONG JAB', startup: 6, active: 3, recovery: 7, dmg: 27, stun: 15, bstun: 10, stop: 7, push: 1.8, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 7 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [10, -6], lean: 4 }, strike: { hip: [3, -42], lean: 12, head: -10, hF: [42, -6], hN: [10, -8], fF: [16, 0] } } },
    L2: { name: 'TEEP', startup: 7, active: 3, recovery: 10, dmg: 32, stun: 16, bstun: 11, stop: 8, push: 4, meter: 5,
      hit: { a: 'knN', b: 'toN', r: 7 }, chain: 'L3', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { hip: [-1, -42], lean: -4, fN: [8, -20], tN: 40, kN: 1 }, strike: { hip: [-2, -43], lean: -12, head: 4, fN: [48, -34], tN: 70, fF: [2, 0], hF: [12, -8], hN: [6, -6] } } },
    L3: { name: 'SPINNING BACK KICK', startup: 10, active: 3, recovery: 18, dmg: 54, stun: 22, bstun: 12, stop: 10, push: 7, meter: 7, spin: [2, 9],
      hit: { a: 'knF', b: 'toF', r: 7.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [-2, -42], lean: -6, fF: [-4, -6], hF: [8, -10] },
        strike: { hip: [-3, -44], lean: -26, head: 18, fF: [50, -44], tF: 10, fN: [-2, 0], hF: [4, -14], hN: [-10, -4] } } },
    '6L': { name: 'LONG STEP JAB', startup: 8, active: 3, recovery: 7, dmg: 29, stun: 15, bstun: 10, stop: 7, push: 1.8, meter: 4, vel: [[1, 8, 3.2]],
      hit: { a: 'elF', b: 'haF', r: 7 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hip: [2, -41], lean: 12, hF: [8, -4], fF: [17, 0] }, strike: { hip: [8, -41], lean: 18, head: -14, hF: [42, -4], hN: [8, -8], fF: [20, 0], fN: [-11, 0] } } },
    '4L': { name: 'BACKSTEP TEEP', startup: 7, active: 3, recovery: 9, dmg: 30, stun: 15, bstun: 10, stop: 7, push: 4.5, meter: 4, vel: [[1, 10, -2.6]],
      hit: { a: 'knF', b: 'toF', r: 7 }, cancel: ['S', 'U'], react: 'body',
      anim: { windup: { hip: [-4, -43], lean: -6, fF: [6, -18], tF: 40 }, strike: { hip: [-5, -43], lean: -16, head: 6, fF: [46, -26], tF: 60, fN: [-18, 0], hF: [10, -8] } } },
    '2L': { name: 'LOW TEEP', startup: 6, active: 2, recovery: 8, dmg: 24, stun: 14, bstun: 10, stop: 6, push: 2.4, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 5 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [10, -6], tF: 40 }, strike: { hip: [-3, -27], lean: 6, head: -10, fF: [50, -4], tF: 30, fN: [-14, 0], hF: [12, -8] } } },
    H: { name: 'HIGH ROUNDHOUSE', startup: 12, active: 4, recovery: 18, dmg: 79, stun: 22, bstun: 15, stop: 12, push: 6, meter: 8,
      hit: { a: 'knN', b: 'toN', r: 7.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'water',
      anim: { windup: { hip: [-1, -43], lean: -6, fN: [4, -30], tN: 40, hF: [12, -12] },
        strike: { hip: [0, -45], lean: -34, head: 26, fN: [54, -62], tN: 10, fF: [3, 0], hF: [2, -16], hN: [-12, -2] }, follow: { fN: [52, -58] } } },
    '6H': { name: 'SKY ELBOW', startup: 21, active: 3, recovery: 13, dmg: 70, stun: 20, bstun: 13, stop: 11, push: 4, meter: 8, level: 'high',
      hit: { a: 'elF', b: 'haF', r: 9 }, vel: [[6, 20, 2.4]], sfx: 'heavy', react: 'high',
      anim: { keys: [
        { t: 0, hip: [-2, -40], lean: -4, hF: [8, -20], hN: [4, -18], e: 'out' },
        { t: 12, hip: [0, -54], lean: -10, fN: [16, -34], kN: 1, fF: [-6, -14], hF: [6, -28], eF: 1, e: 'out' },
        { t: 20, hip: [2, -55], lean: -14, e: 'inOut' },
        { t: 21, hip: [8, -36], lean: 40, head: -14, hF: [26, 20], eF: -1, hN: [8, -2], fN: [14, -6], fF: [-10, 0], e: 'snap' },
        { t: 24, hip: [8, -35], e: 'out' },
        { t: 40, reset: true, e: 'inOut' }] } },
    '4H': { name: 'SPINNING HEEL', startup: 12, active: 4, recovery: 14, dmg: 72, stun: 21, bstun: 13, stop: 11, push: 7, meter: 8, vel: [[1, 10, -2.2]], spin: [3, 11],
      hit: { a: 'knF', b: 'toF', r: 7 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-4, -44], lean: -10, fF: [6, -20], tF: 30 },
        strike: { hip: [-4, -44], lean: -20, head: 12, fF: [48, -48], tF: 0, fN: [-18, -2], hF: [6, -14], hN: [-10, -6] } } },
    '2H': { name: 'SCISSOR SWEEP', startup: 12, active: 4, recovery: 20, dmg: 68, stun: 0, bstun: 14, stop: 10, push: 4, meter: 8, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 6 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [0, -20], lean: 26, fN: [-18, 0], hF: [14, 4] },
        strike: { hip: [-8, -14], lean: 46, head: -30, fN: [56, -1], tN: 0, fF: [-14, 0], hF: [12, 16], hN: [4, 14] } } },
    runL: { name: 'WAVE PALM', startup: 6, active: 4, recovery: 14, dmg: 56, stun: 20, bstun: 12, stop: 10, push: 6, meter: 6, vel: [[0, 9, 4.6], [9, 14, 2]],
      hit: { a: 'elN', b: 'haN', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'water',
      anim: { windup: { hip: [4, -40], lean: 22, hN: [-6, 0] }, strike: { hip: [9, -40], lean: 28, head: -20, hN: [42, -4], hF: [-6, 6], fF: [21, 0], fN: [-21, 0], openN: 1 } } },
    runH: { name: 'SLIDING TEEP', startup: 7, active: 12, recovery: 16, dmg: 63, stun: 0, bstun: 13, stop: 10, push: 4, meter: 7, level: 'low',
      vel: [[0, 7, 5.2], [7, 19, 4.4], [19, 25, 1.2]], hit: { a: 'knF', b: 'toF', r: 6.5 }, kd: 1, launch: [2.5, -4.5], sfx: 'heavy', react: 'body', dust: true,
      anim: { keys: [
        { t: 0, hip: [0, -32], lean: 0, fF: [16, -6], fN: [-11, 0], hF: [6, 0], hN: [-6, 2] },
        { t: 7, hip: [-6, -16], lean: -40, head: 30, fF: [50, -8], tF: 60, fN: [6, 0], kN: 1, hF: [-4, 14], hN: [-12, 14], e: 'snap' },
        { t: 19, hip: [-6, -16], e: 'linear' },
        { t: 36, reset: true, e: 'inOut' }] } },
    jL: { name: 'AIR JAB', startup: 5, active: 8, recovery: 6, dmg: 36, stun: 15, bstun: 11, stop: 8, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 6.5 }, react: 'high',
      anim: { windup: { hF: [4, -10] }, strike: { hip: [0, -46], lean: 18, head: -12, hF: [38, 8], hN: [6, -4], fF: [8, -18], fN: [-4, -24] } } },
    jH: { name: 'FLYING TEEP', startup: 7, active: 8, recovery: 6, dmg: 68, stun: 19, bstun: 14, stop: 11, push: 4, meter: 7, level: 'high', air: true,
      hit: { a: 'knF', b: 'toF', r: 7.5 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fF: [6, -28], tF: 40 }, strike: { hip: [0, -48], lean: -18, head: 6, fF: [50, -20], tF: 70, fN: [-4, -34], hF: [4, -12], hN: [-8, -4] } } },
    j2H: { name: 'DIVING HEEL', startup: 6, active: 30, recovery: 6, dmg: 56, stun: 18, bstun: 12, stop: 10, push: 4, meter: 6, level: 'high', air: true,
      dive: { frame: 6, vx: 2.2, vy: 8.6 }, hit: { a: 'knN', b: 'toN', r: 7 }, landRec: 11, sfx: 'heavy', react: 'high', fx: 'water',
      anim: { windup: { lean: -10, fN: [10, -34], fF: [-6, -26] }, strike: { hip: [0, -46], lean: 10, head: -8, fN: [22, 10], tN: 80, fF: [-6, -28], hF: [4, -14], hN: [-10, -8] } } },
    // ---- specials: water ----------------------------------------------------------------
    proj: { name: 'AQUA BLADE', type: 'special', startup: 14, active: 1, recovery: 24, meter: 6, sfx: 'proj',
      proj: { frame: 14, from: 'haF', speed: 5.0, dmg: 65, chip: 9, stun: 20, bstun: 15, stop: 8, push: 4, kind: 'crescent', color: '#4cb8ff', w: 20, h: 26 },
      anim: { keys: [
        { t: 0, hip: [-3, -40], lean: -12, head: 4, hF: [-8, 10], hN: [-10, 8], openF: 1, openN: 1, fF: [15, 0], fN: [-15, 0], e: 'out' },
        { t: 13, hip: [-4, -39], lean: -16, e: 'inOut' },
        { t: 14, hip: [7, -41], lean: 20, head: -14, hF: [38, -4], hN: [34, 0], openF: 1, openN: 1, fF: [18, 0], fN: [-15, 0], e: 'snap' },
        { t: 22, hip: [6, -41], e: 'out' },
        { t: 38, reset: true, e: 'inOut' }] } },
    rush: { name: 'RIPTIDE KNEE', type: 'special', startup: 9, active: 14, recovery: 22, dmg: 92, chip: 13, stun: 0, bstun: 14, stop: 13, push: 3, meter: 10,
      hit: { a: 'hipN', b: 'knN', r: 10 }, vel: [[3, 9, 5], [9, 23, 7.4], [23, 27, 2]], kd: 1, launch: [4.2, -5], after: true, fx: 'water',
      cancel: ['U'], react: 'body',
      anim: { keys: [
        { t: 0, hip: [-2, -36], lean: 26, head: -16, fN: [-18, 0], fF: [11, 0], hN: [-4, 2], hF: [14, -6], e: 'out' },
        { t: 8, hip: [-3, -35], e: 'inOut' },
        { t: 9, hip: [6, -44], lean: 10, head: -12, fN: [22, -40], kN: 1, fF: [-12, -4], hF: [16, -22], hN: [-4, -10], e: 'snap' },
        { t: 23, hip: [6, -44], e: 'linear' },
        { t: 45, reset: true, e: 'inOut' }] } },
    rise: { name: 'GEYSER KICK', type: 'special', startup: 4, active: 12, recovery: 40, dmg: 97, chip: 11, stun: 0, bstun: 17, stop: 12, push: 3, meter: 10,
      hit: { a: 'knN', b: 'toN', r: 9 }, invuln: [1, 7], jump: { frame: 4, vx: 0.8, vy: -9.0 }, landRec: 16, kd: 1, launch: [1.6, -9],
      cancel: ['U'], react: 'high', fx: 'water',
      anim: { keys: [
        { t: 0, hip: [0, -28], lean: 22, head: -14, fN: [-12, 0], fF: [12, 0], hF: [10, 6], hN: [4, 4], e: 'out' },
        { t: 3, hip: [0, -27], e: 'linear' },
        { t: 4, hip: [0, -48], lean: -16, head: 10, fN: [18, -82], tN: -30, fF: [-2, -10], hF: [6, -14], hN: [-8, -4], e: 'snap' },
        { t: 14, hip: [0, -48], lean: -18, fN: [16, -80], e: 'linear' },
        { t: 30, hip: [0, -46], lean: 4, fF: [8, -6], fN: [-8, -3], hF: [14, -10], hN: [8, -12], e: 'inOut' }] } },
    // ---- ultimate: water beam -------------------------------------------------------------
    ult: { name: 'TSUNAMI CANNON', type: 'super', behavior: 'beam',
      startup: 18, active: 58, recovery: 26, dmg: 0, meter: 0, invuln: [1, 26], react: 'body',
      beam: { frame: 18, from: 'haF', len: 360, h: 44, life: 58, interval: 5, hits: 10, dmg: 22, chip: 4, finalDmg: 126, launch: [5.5, -7.5], color: '#3aa0ff' },
      anim: { keys: [
        { t: 0, hip: [-2, -39], lean: -10, head: -8, hN: [-6, 8], hF: [-4, 10], openF: 1, openN: 1, fF: [18, 0], fN: [-18, 0], glow: 1, e: 'out' },
        { t: 17, hip: [-5, -37], lean: -18, head: -2, hN: [-10, 10], hF: [-8, 12], e: 'inOut' },
        { t: 18, hip: [8, -38], lean: 24, head: -20, hF: [34, -2], hN: [32, 2], openF: 1, openN: 1, e: 'snap' },
        { t: 76, hip: [7, -38], hF: [33, -1], hN: [31, 3], e: 'linear' },
        { t: 102, reset: true, e: 'inOut' }] } },
  },

  // throw: clinch, knee, then a teep that sends them away
  throw: {
    name: 'RIPTIDE TOSS', len: 46,
    def: [
      { t: 0, dx: 28, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 26, dy: -2, anim: 'hitBody' },
      { t: 20, dx: 30, dy: -4, anim: 'thrownHold' },
    ],
    hits: [{ t: 10, dmg: 36, spark: 'light' }, { t: 22, dmg: 72, spark: 'heavy', release: { vx: 7.2, vy: -5 } }],
  },

  anims: {
    ultPose: { keys: [
      { t: 0, hip: [0, -42], lean: 2, hF: [8, -10], hN: [8, -8], e: 'out' },
      { t: 14, hip: [0, -38], lean: 8, head: -10, hF: [20, -26], hN: [-8, 10], openF: 1, openN: 1, eF: 1, fF: [17, 0], fN: [-17, 0], glow: 1, e: 'out' },
      { t: 60, hip: [0, -38] }] },
    throw: { keys: [
      { t: 0, hip: [3, -41], lean: 16, hF: [28, -6], hN: [26, -2], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [2, -42], lean: 10, hF: [18, -12], hN: [18, -10], e: 'out' },
      { t: 10, hip: [2, -43], lean: 4, fN: [18, -30], tN: 30, kN: 1, e: 'snap' },
      { t: 16, fN: [-14, 0], tN: 0, e: 'inOut' },
      { t: 22, hip: [-2, -43], lean: -12, fF: [44, -30], tF: 70, hF: [10, -8], hN: [6, -6], e: 'snap' },
      { t: 46, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -41], lean: 16, hF: [30, -6], hN: [28, -2], openF: 1, openN: 1, e: 'out' },
      { t: 7, hip: [4, -41], e: 'linear' },
      { t: 26, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 10, hip: [0, -40], lean: 10, head: -10, hF: [12, -6], hN: [10, -4], e: 'out' },
      { t: 22, hip: [0, -44], lean: -4, head: -14, fF: [10, 0], fN: [-10, 0], hF: [6, 10], hN: [4, 12], e: 'outBack' },
      { t: 50, hip: [0, -44], fN: [6, -24], tN: 40, e: 'inOut' },
      { t: 80, hip: [0, -44], fN: [-10, 0], tN: 0, e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -44], lean: 0, head: 0, hF: [2, 22], hN: [-2, 22], fF: [6, 0], fN: [-6, 0] },
      { t: 18, hip: [0, -44], lean: 0, head: -8, hF: [6, -20], hN: [4, -22], eF: 1, eN: 1, e: 'inOut' },
      { t: 30, hip: [0, -42], lean: 4, hF: [22, -6], hN: [15, -4], fF: [14, 0], fN: [-15, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
