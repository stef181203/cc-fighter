'use strict';
// ---------------------------------------------------------------------------
// SHEVA — "The Lightning". TEAM YELLOW.
// Skinny and long-limbed: the fastest fighter with long reach, but light hits.
// Ultimate: THUNDER GOD, a lightning dash across the screen; on hit, a blur of
// strikes with lightning bolts, then a skyward kick and a thunder-dive finish.
// Pose cheat-sheet (facing right, y negative = up): hip [x,y], lean (deg, + forward),
// head (deg), hF/hN = far/near fist relative to its shoulder, fF/fN = far/near foot
// relative to the ground origin, tF/tN = toe angle, rot = whole-body rotation.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'sheva',
  name: 'SHEVA',
  title: 'THE LIGHTNING',
  team: { name: 'YELLOW', color: '#ffd23a' },
  blurb: ['LIGHTNING FAST.', 'LONG REACH, LIGHT', 'HITS. NEVER STOPS.'],
  stats: { power: 1, speed: 5, range: 4 },
  aura: '#ffe14a',
  stage: 'harbor',
  photo: { id: 'sheva', crop: [34, 2, 188, 188] },
  physics: { hp: 1000, walkF: 4.3, walkB: 3.6, run: 7.4, jumpV: -10.0, jumpX: 4.5, backdash: 5.8, pushW: 12, throwRange: 52 },
  // skinny, a little taller than Dule, with long arms
  rig: { k: 1.18, headR: 5.8, torso: 27.5, upper: 16.5, fore: 16, thigh: 22.5, shin: 22.5 },
  ai: { reach: 80, ultRange: 250, throwBias: 0.05, projBias: 0.4, confirm: 'f' },
  head3d: {
    sex: 'm', size: 19, hair: 'curly', hairline: 0.2, beard: 'stubble',
    jaw: 0.9, chin: 0.95, cheek: 0.9, brow: 0.75, nose: 1.0, lips: 0.92, neck: 0.12,
    glasses: { color: '#141518', thick: 0.026 },
  },
  look: {
    skin: '#e6b89a',
    eyes: '#566676',
    hair: { style: 'short', color: '#6e4a2e' },
    beard: { style: 'short', color: '#b88a6c' },
    build: 'leanM',
    top: { style: 'hoodie', color: '#f2c12e', trim: '#1b1b1d' },
    legs: { r: [5.2, 4.2, 4.2, 3.2], pants: '#1d1f22', style: 'fitted', feet: 'shoes', feetColor: '#f2c12e' },
    belt: null,
  },
  // mirror-match palette: his real-life black hoodie with yellow details
  altLooks: [
    { top: { color: '#202124', trim: '#ffd23a' }, legs: { pants: '#3a3524', feetColor: '#1b1b1d' } },
  ],

  stance: { hip: [0, -41], lean: 9, head: -6, hN: [13, 2], hF: [19, 2], fN: [-14, 0], fF: [13, 0] },
  crouch: { hip: [1, -25], lean: 22, head: -16, fF: [14, 0], fN: [-14, 0] },

  moves: {
    // ---- light chain ----------------------------------------------------------
    L1: { name: 'JAB', startup: 3, active: 2, recovery: 7, dmg: 22, stun: 14, bstun: 10, stop: 6, push: 1.6, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 6.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [9, -6], lean: 6 }, strike: { hip: [3, -41], lean: 14, head: -12, hF: [36, -5], hN: [9, -10], fF: [15, 0] } } },
    L2: { name: 'STRAIGHT', startup: 4, active: 2, recovery: 9, dmg: 26, stun: 15, bstun: 11, stop: 6, push: 2.0, meter: 5, vel: [[1, 6, 2.2]],
      hit: { a: 'elN', b: 'haN', r: 6.5 }, chain: 'L3', cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-1, -41], lean: 4, hN: [2, -6], hF: [10, -8] }, strike: { hip: [6, -40], lean: 22, head: -18, hN: [38, -4], hF: [6, -2], fF: [16, 0], fN: [-12, 0] } } },
    L3: { name: 'LIGHTNING KICK', startup: 7, active: 3, recovery: 17, dmg: 42, stun: 20, bstun: 12, stop: 9, push: 6.5, meter: 7, vel: [[1, 8, 1.6]],
      hit: { a: 'knN', b: 'toN', r: 6.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-2, -43], lean: -6, head: -2, fN: [4, -28], tN: 30, hF: [10, -10], hN: [2, -8] },
        strike: { hip: [-3, -44], lean: -26, head: 20, fN: [50, -66], tN: -10, fF: [2, 0], hF: [4, -14], hN: [-10, -4] }, follow: { fN: [48, -63], lean: -24 } } },
    // ---- directional lights ---------------------------------------------------------
    '6L': { name: 'STEP JAB', startup: 5, active: 2, recovery: 8, dmg: 24, stun: 15, bstun: 10, stop: 6, push: 1.8, meter: 4, vel: [[1, 7, 4.0]],
      hit: { a: 'elF', b: 'haF', r: 6.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hip: [2, -40], lean: 14, hF: [8, -4], fF: [17, 0] }, strike: { hip: [8, -40], lean: 20, head: -16, hF: [36, -4], hN: [8, -8], fF: [19, 0], fN: [-11, 0] } } },
    '4L': { name: 'FADE BACKFIST', startup: 4, active: 3, recovery: 9, dmg: 24, stun: 14, bstun: 9, stop: 6, push: 3.5, meter: 4, vel: [[1, 9, -2.6]],
      hit: { a: 'elF', b: 'haF', r: 6.5 }, cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-4, -41], lean: -6, hF: [-4, -8], eF: 1 }, strike: { hip: [-4, -42], lean: -2, head: -8, hF: [34, -10], eF: -1, hN: [8, -4], fF: [11, 0], fN: [-17, 0] } } },
    '2L': { name: 'SNAP LOW KICK', startup: 3, active: 2, recovery: 8, dmg: 20, stun: 14, bstun: 10, stop: 5, push: 1.6, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 4.5 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [10, -3], hip: [0, -25] }, strike: { hip: [-3, -24], lean: 8, head: -10, fF: [46, -2], tF: 0, fN: [-14, 0], hF: [10, -8] } } },
    // ---- heavies ---------------------------------------------------------------------
    H: { name: 'VOLT ROUNDHOUSE', startup: 7, active: 3, recovery: 17, dmg: 64, stun: 20, bstun: 15, stop: 10, push: 6, meter: 8,
      hit: { a: 'knN', b: 'toN', r: 6.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-1, -42], lean: -4, fN: [2, -30], tN: 40, hF: [12, -12], hN: [0, -6] },
        strike: { hip: [0, -44], lean: -32, head: 26, fN: [50, -72], tN: 20, fF: [3, 0], hF: [0, -16], hN: [-12, -2] }, follow: { fN: [46, -66], lean: -28 } } },
    '6H': { name: 'AXE KICK', startup: 15, active: 3, recovery: 13, dmg: 54, stun: 19, bstun: 13, stop: 10, push: 4, meter: 8, level: 'high',
      hit: { a: 'knN', b: 'toN', r: 7 }, vel: [[5, 14, 3.0]], sfx: 'heavy', react: 'high',
      anim: { keys: [
        { t: 0, hip: [-1, -42], lean: -4, fN: [6, -32], tN: 20, e: 'out' },
        { t: 7, hip: [-2, -44], lean: -14, head: 6, fN: [18, -88], tN: -40, hF: [6, -12], hN: [-6, -8], e: 'out' },
        { t: 14, hip: [0, -45], lean: -16, fN: [22, -90], e: 'inOut' },
        { t: 15, hip: [6, -42], lean: 18, head: -12, fN: [42, -24], tN: 40, fF: [8, 0], hF: [12, -4], hN: [2, -2], e: 'snap' },
        { t: 18, fN: [42, -20], e: 'out' },
        { t: 31, reset: true, e: 'inOut' }] } },
    '4H': { name: 'HOP-BACK KICK', startup: 8, active: 4, recovery: 14, dmg: 52, stun: 19, bstun: 13, stop: 9, push: 7, meter: 7, vel: [[1, 12, -3.0]],
      hit: { a: 'knF', b: 'toF', r: 6.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [-4, -46], lean: -10, fF: [6, -22], fN: [-15, -4], tF: 30, kF: 1 },
        strike: { hip: [-4, -46], lean: -18, head: 10, fF: [46, -42], tF: 10, fN: [-17, -2], hF: [6, -14], hN: [-10, -6] } } },
    '2H': { name: 'LONG SWEEP', startup: 7, active: 3, recovery: 20, dmg: 56, stun: 0, bstun: 14, stop: 9, push: 4, meter: 8, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 5.5 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [0, -21], lean: 28, fN: [-17, 0], hF: [14, 4] },
        strike: { hip: [-6, -18], lean: 38, head: -26, fN: [52, -1], tN: 0, fF: [-13, 0], hF: [10, 14], hN: [2, 12] }, follow: { fN: [50, -1] } } },
    // ---- running attacks ---------------------------------------------------------------
    runL: { name: 'FLASH PUNCH', startup: 4, active: 4, recovery: 13, dmg: 44, stun: 19, bstun: 12, stop: 9, push: 6, meter: 6, vel: [[0, 9, 6], [9, 14, 2]],
      hit: { a: 'elN', b: 'haN', r: 8 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'lightning',
      anim: { windup: { hip: [4, -39], lean: 24, hN: [-6, 0], hF: [14, -6] }, strike: { hip: [9, -39], lean: 30, head: -22, hN: [38, -6], hF: [-6, 6], fF: [22, 0], fN: [-22, 0] } } },
    runH: { name: 'SLIDE KICK', startup: 5, active: 12, recovery: 15, dmg: 52, stun: 0, bstun: 13, stop: 9, push: 4, meter: 7, level: 'low',
      vel: [[0, 6, 7.5], [6, 18, 6], [18, 24, 1.5]], hit: { a: 'knF', b: 'toF', r: 6 }, kd: 1, launch: [2.5, -4.5], sfx: 'heavy', react: 'body', dust: true,
      anim: { keys: [
        { t: 0, hip: [0, -30], lean: 0, fF: [17, -6], fN: [-11, 0], hF: [6, 0], hN: [-6, 2] },
        { t: 5, hip: [-6, -14], lean: -38, head: 30, fF: [46, -3], tF: 0, fN: [6, 0], kN: 1, hF: [-4, 14], hN: [-12, 14], e: 'snap' },
        { t: 17, hip: [-6, -14], e: 'linear' },
        { t: 32, reset: true, e: 'inOut' }] } },
    // ---- air ---------------------------------------------------------------------------
    jL: { name: 'AIR JAB', startup: 3, active: 8, recovery: 6, dmg: 32, stun: 15, bstun: 11, stop: 7, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 6 }, react: 'high',
      anim: { windup: { hF: [4, -10], lean: 2 }, strike: { hip: [0, -44], lean: 22, head: -14, hF: [30, 10], hN: [6, -4], fF: [8, -18], fN: [-4, -24] } } },
    jH: { name: 'FLYING KICK', startup: 5, active: 8, recovery: 8, dmg: 58, stun: 19, bstun: 14, stop: 9, push: 3.5, meter: 7, level: 'high', air: true,
      hit: { a: 'knF', b: 'toF', r: 7 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fF: [6, -28], lean: 0 }, strike: { hip: [0, -46], lean: -12, head: 4, fF: [44, -28], tF: 30, fN: [-4, -36], hF: [2, -12], hN: [-8, -4] } } },
    j2H: { name: 'THUNDER DIVE', startup: 4, active: 30, recovery: 4, dmg: 46, stun: 18, bstun: 12, stop: 8, push: 4, meter: 6, level: 'high', air: true,
      dive: { frame: 4, vx: 6.2, vy: 8.2 }, hit: { a: 'knF', b: 'toF', r: 7 }, landRec: 7, sfx: 'heavy', react: 'high', after: true, fx: 'lightning',
      anim: { windup: { lean: -10, fF: [4, -32], fN: [-6, -28] }, strike: { hip: [0, -44], lean: -20, head: 14, fF: [28, 4], tF: 50, fN: [-6, -32], hF: [4, -14], hN: [-10, -8] } } },
    // ---- specials -------------------------------------------------------------------------
    proj: { name: 'VOLT ARROW', type: 'special', startup: 11, active: 1, recovery: 22, meter: 6, sfx: 'proj',
      proj: { frame: 11, from: 'haF', speed: 7.8, dmg: 50, chip: 8, stun: 19, bstun: 14, stop: 7, push: 4, kind: 'bolt', color: '#ffe14a', w: 26, h: 12 },
      anim: { keys: [
        { t: 0, hip: [-3, -40], lean: -10, head: 4, hF: [-10, 6], hN: [-12, 2], fF: [15, 0], fN: [-15, 0], e: 'out' },
        { t: 10, hip: [-4, -39], lean: -14, e: 'inOut' },
        { t: 11, hip: [7, -39], lean: 20, head: -16, hF: [34, -4], hN: [30, 0], fF: [18, 0], fN: [-15, 0], openF: 1, openN: 1, e: 'snap' },
        { t: 20, hip: [6, -39], e: 'out' },
        { t: 34, reset: true, e: 'inOut' }] } },
    rush: { name: 'LIGHTNING RUSH', type: 'special', startup: 6, active: 12, recovery: 20, dmg: 76, chip: 10, stun: 0, bstun: 14, stop: 11, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 8 }, vel: [[2, 6, 6], [6, 18, 10.5], [18, 23, 2]], kd: 1, launch: [4.2, -4.6], after: true, fx: 'lightning',
      cancel: ['U'], react: 'body',
      anim: { keys: [
        { t: 0, hip: [-2, -37], lean: 30, head: -20, fN: [-19, 0], fF: [11, 0], hN: [-4, 2], hF: [14, -6], e: 'out' },
        { t: 5, hip: [-3, -36], e: 'inOut' },
        { t: 6, hip: [6, -38], lean: 28, head: -22, hN: [38, -4], hF: [-4, 6], fF: [19, 0], fN: [-21, 0], e: 'snap' },
        { t: 18, hip: [6, -39], e: 'linear' },
        { t: 38, reset: true, e: 'inOut' }] } },
    rise: { name: 'THUNDER KNEE', type: 'special', startup: 3, active: 12, recovery: 38, dmg: 54, chip: 8, stun: 0, bstun: 16, stop: 9, push: 3, meter: 10,
      hit: { a: 'hipN', b: 'knN', r: 9 }, multi: { count: 2, gap: 6 }, invuln: [1, 8], jump: { frame: 3, vx: 2.2, vy: -9.2 }, landRec: 12,
      kd: 1, launch: [2.2, -7.8], cancel: ['U'], react: 'high', fx: 'lightning',
      anim: { keys: [
        { t: 0, hip: [0, -30], lean: 18, head: -12, fN: [-11, 0], fF: [11, 0], hF: [10, 4], hN: [4, 2], e: 'out' },
        { t: 3, hip: [0, -45], lean: -6, head: -4, fN: [20, -50], kN: 1, fF: [-4, -12], hF: [14, -24], hN: [-6, -26], eF: 1, e: 'snap' },
        { t: 9, hip: [0, -46], lean: -10, fN: [22, -56], e: 'linear' },
        { t: 16, rot: -360, fN: [8, -28], fF: [-2, -18], lean: 4, e: 'linear' },
        { t: 30, fF: [8, -6], fN: [-8, -3], rot: -360, hF: [12, -12], hN: [6, -14], e: 'inOut' }] } },
    // ---- ultimate: lightning dash -> blur of strikes -> thunder dive ---------------------------
    ult: { name: 'THUNDER GOD', type: 'super', behavior: 'rushCinematic', cine: 'thunder',
      startup: 4, active: 22, recovery: 26, dmg: 0, chip: 40, bstun: 22, stop: 4, push: 5, meter: 0,
      hit: { a: 'knN', b: 'toN', r: 14 }, invuln: [1, 16], vel: [[2, 26, 11.5], [26, 30, 2.5]], after: true, react: 'body', fx: 'lightning',
      anim: { keys: [
        { t: 0, hip: [0, -30], lean: 24, head: -14, fN: [-14, 0], fF: [12, 0], hF: [-10, 4], hN: [-12, 6], glow: 1, e: 'out' },
        { t: 3, hip: [0, -43], lean: -10, head: 6, fN: [46, -40], tN: 0, fF: [-6, -14], kF: 1, hF: [6, -18], hN: [-14, -6], e: 'snap' },
        { t: 26, hip: [0, -43], e: 'linear' },
        { t: 52, reset: true, e: 'inOut' }] } },
  },

  // throw: knee to the body, then a spinning toss
  throw: {
    name: 'SPARK TOSS', len: 46,
    def: [
      { t: 0, dx: 30, dy: 0, anim: 'thrownHold' },
      { t: 9, dx: 28, dy: -2, anim: 'hitBody' },
      { t: 20, dx: 26, dy: -6, anim: 'thrownHold' },
    ],
    hits: [{ t: 9, dmg: 34, spark: 'light' }, { t: 24, dmg: 66, spark: 'heavy', release: { vx: 6.8, vy: -6.2 } }],
  },

  cine: {
    thunder: {
      anim: 'thunderCine', len: 98,
      self: [{ t: 0, dy: 0 }, { t: 42, dy: 0 }, { t: 54, dy: -78 }, { t: 62, dy: -84 }, { t: 68, dy: 0 }],
      fx: { kind: 'lightning' },
      hold: [{ t: 0, dx: 24, dy: 0, anim: 'hitHigh' }, { t: 42, dx: 24, dy: 0 }, { t: 46, dx: 26, dy: -10, anim: 'airHit' }, { t: 62, dx: 30, dy: -6 }],
      hits: [
        { t: 2, dmg: 13, react: 'hitHigh' }, { t: 6, dmg: 13, react: 'hitBody' }, { t: 10, dmg: 13, react: 'hitHigh' }, { t: 14, dmg: 13, react: 'hitBody', bolt: true },
        { t: 18, dmg: 13, react: 'hitHigh' }, { t: 22, dmg: 13, react: 'hitBody' }, { t: 26, dmg: 13, react: 'hitHigh', bolt: true },
        { t: 30, dmg: 13, react: 'hitBody' }, { t: 34, dmg: 13, react: 'hitHigh' }, { t: 38, dmg: 14, react: 'hitBody', bolt: true },
        { t: 45, dmg: 30, react: 'airHit', spark: 'heavy', bolt: true },
        { t: 64, dmg: 142, final: true, launch: [2.4, 9], spark: 'super', quake: true, bolt: true, react: 'airHit' },
      ],
    },
  },

  anims: {
    // blur of alternating punches and kicks, a rising kick, a flip and a thunder dive
    thunderCine: { keys: [
      { t: 0, hip: [2, -40], lean: 18, head: -12, hF: [36, -5], hN: [8, -10], fF: [15, 0], fN: [-14, 0], glow: 1, e: 'snap' },
      { t: 4, hip: [5, -39], lean: 22, head: -18, hN: [38, -4], hF: [6, -2], e: 'snap' },
      { t: 8, hip: [-2, -43], lean: -20, head: 16, fN: [46, -58], tN: -10, hF: [4, -14], hN: [-10, -4], e: 'snap' },
      { t: 12, hip: [4, -39], lean: 20, head: -14, fN: [-14, 0], hF: [36, 4], hN: [8, -8], e: 'snap' },
      { t: 16, hip: [-3, -42], lean: -10, fF: [44, -36], tF: 10, hF: [6, -14], hN: [-10, -6], e: 'snap' },
      { t: 20, hip: [5, -39], lean: 22, head: -18, fF: [15, 0], hN: [38, -8], hF: [6, -2], e: 'snap' },
      { t: 24, hip: [-2, -43], lean: -26, head: 20, fN: [48, -64], tN: -10, hN: [-10, -4], e: 'snap' },
      { t: 28, hip: [3, -40], lean: 16, fN: [-14, 0], hF: [36, -6], hN: [8, -10], e: 'snap' },
      { t: 32, hip: [5, -39], lean: 22, hN: [38, 2], hF: [6, -2], e: 'snap' },
      { t: 36, hip: [-3, -42], lean: -14, fF: [46, -40], tF: 10, hF: [6, -14], hN: [-10, -6], e: 'snap' },
      { t: 40, hip: [0, -28], lean: 24, head: -16, fF: [12, 0], fN: [-14, 0], hF: [10, 6], hN: [4, 4], e: 'out' },
      { t: 45, hip: [0, -45], lean: -14, head: 10, fN: [24, -78], tN: -30, fF: [-4, -12], hF: [4, -24], hN: [-10, -2], e: 'snap' },
      { t: 54, hip: [0, -43], lean: 10, fN: [6, -30], fF: [8, -24], tN: 30, hF: [12, -12], hN: [6, -14], rot: -180, e: 'linear' },
      { t: 60, rot: -360, fN: [10, -36], fF: [6, -30], e: 'out' },
      { t: 64, hip: [0, -43], lean: -20, head: 14, fF: [30, 6], tF: 50, fN: [-6, -32], hF: [4, -14], hN: [-10, -8], rot: -360, e: 'snap' },
      { t: 68, hip: [2, -28], lean: 24, fF: [16, 0], fN: [-14, 0], tF: 0, rot: -360, glow: 0, e: 'out' },
      { t: 82, hip: [2, -30], rot: -360, e: 'inOut' },
      { t: 98, reset: true, rot: -360, e: 'inOut' }] },
    ultPose: { keys: [
      { t: 0, hip: [0, -42], lean: 2, hF: [8, -12], hN: [8, -10], head: -2, e: 'out' },
      { t: 12, hip: [0, -43], lean: -6, head: -16, hF: [4, -34], hN: [-6, 8], eF: 1, fF: [16, 0], fN: [-16, 0], openF: 1, glow: 1, e: 'out' },
      { t: 60, hip: [0, -43] }] },
    throw: { keys: [
      { t: 0, hip: [3, -40], lean: 16, hF: [28, -4], hN: [26, 0], openF: 1, openN: 1, e: 'out' },
      { t: 5, hip: [2, -42], lean: 10, hF: [20, -6], hN: [20, -2], e: 'out' },
      { t: 9, hip: [2, -43], lean: 4, fN: [20, -34], tN: 30, e: 'snap' },
      { t: 15, fN: [-14, 0], tN: 0, lean: -6, e: 'inOut' },
      { t: 20, hip: [-4, -40], lean: -22, head: 12, hF: [10, -2], hN: [8, 0], e: 'inOut' },
      { t: 24, hip: [6, -40], lean: 30, head: -18, hF: [34, -10], hN: [32, -6], fF: [17, 0], e: 'snap' },
      { t: 46, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -40], lean: 16, hF: [30, -4], hN: [28, 0], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [4, -40], e: 'linear' },
      { t: 22, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 8, hip: [0, -35], lean: 18, head: -14, hF: [10, 4], hN: [4, 6], e: 'out' },
      { t: 20, hip: [0, -44], lean: -2, head: -12, fF: [8, 0], fN: [-10, 0], hF: [6, -36], hN: [4, 8], eF: 1, openF: 1, e: 'outBack' },
      { t: 50, hip: [0, -43], e: 'inOut' },
      { t: 80, hip: [0, -44], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -44], lean: 0, head: 0, hF: [2, 24], hN: [-2, 24], fF: [6, 0], fN: [-6, 0] },
      { t: 18, hip: [0, -44], lean: 0, head: -6, e: 'linear' },
      { t: 28, hip: [0, -38], lean: 14, head: -10, fF: [15, 0], fN: [-15, 0], hF: [22, -12], hN: [10, -6], e: 'out' },
      { t: 36, hip: [0, -41], lean: 9, hF: [19, 2], hN: [13, 2], fF: [13, 0], fN: [-14, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
