'use strict';
// ---------------------------------------------------------------------------
// COSTA — "The Cosmos". TEAM INDIGO. Element: COSMOS (stars, gravity).
// LOCKED: unlocked with the password on the select screen.
// Boshko's build, maxed out: heavyweight power with lightweight speed and long
// reach. A pro-wrestler: chops, lariats, a big boot, a flying elbow and a
// gravity powerbomb, sparkling with stardust.
// Ultimate: BIG BANG, a comet rush; on hit, gravity lifts the opponent while a
// meteor shower pounds them, then a supernova explodes. The strongest ultimate.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'costa',
  locked: true,
  name: 'COSTA',
  title: 'THE COSMOS',
  team: { name: 'INDIGO', color: '#5a4fe0' },
  blurb: ['MAXED OUT.', 'POWER, SPEED AND', 'REACH. NO WEAKNESS.'],
  stats: { power: 5, speed: 5, range: 5 },
  aura: '#8a80ff',
  stage: 'temple',
  photo: { id: 'costa', crop: [40, 20, 180, 180] },
  physics: { hp: 1150, walkF: 4.2, walkB: 3.5, run: 7.2, jumpV: -10.2, jumpX: 4.4, backdash: 5.6, pushW: 17, throwRange: 60 },
  rig: { k: 1.24, headR: 6.1, torso: 27.5, upper: 16, fore: 15.5, thigh: 21.5, shin: 21.5 },
  ai: { reach: 74, ultRange: 180, throwBias: 0.14, projBias: 0.3, confirm: 'mix' },
  head3d: {
    sex: 'm', size: 21, hair: 'spiky', hairline: 0.2, beard: 'stubble',
    jaw: 1.12, chin: 1.0, cheek: 1.15, brow: 1.0, nose: 1.15, lips: 0.95, neck: 0.17,
  },
  look: {
    skin: '#d9a37e',
    eyes: '#4a3c2a',
    hair: { style: 'short', color: '#2a2622' },
    beard: { style: 'short', color: '#4a4038' },
    build: 'heavyM',
    // deep navy-indigo gi with the sleeves torn off, violet trim, black belt, violet hand wraps
    // (Dare shares the INDIGO team: he wears the bright indigo gi with silver)
    gi: { color: '#2c2774', trim: '#9a90ff', sleeves: 'none' },
    belt: { color: '#131118' },
    wraps: '#a49cff',
  },
  // mirror-match palette: pale lavender gi, navy trim, belt and wraps
  altLooks: [
    { gi: { color: '#d6d2ea', trim: '#2c2774' }, belt: { color: '#2c2774' }, wraps: '#2c2774' },
  ],

  // upright wrestler stance, hands ready to grab
  stance: { hip: [0, -37], lean: 8, head: -8, hN: [14, 2], hF: [20, 0], fN: [-15, 0], fF: [14, 0], openF: 1 },
  crouch: { hip: [1, -24], lean: 24, head: -20, fF: [14, 0], fN: [-14, 0] },

  moves: {
    L1: { name: 'KNIFE CHOP', startup: 3, active: 2, recovery: 8, dmg: 36, stun: 15, bstun: 11, stop: 8, push: 1.8, meter: 5,
      hit: { a: 'elF', b: 'haF', r: 8 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [4, -16], eF: 1, lean: 4 }, strike: { hip: [4, -37], lean: 16, head: -12, hF: [32, -8], openF: 1, hN: [10, -4], fF: [16, 0] } } },
    L2: { name: 'FOREARM SMASH', startup: 4, active: 3, recovery: 10, dmg: 44, stun: 16, bstun: 12, stop: 9, push: 2.2, meter: 6, vel: [[1, 6, 1.8]],
      hit: { a: 'elN', b: 'haN', r: 8.5 }, chain: 'L3', cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-2, -37], lean: 2, hN: [-4, -6], eN: 1 }, strike: { hip: [6, -36], lean: 24, head: -18, hN: [28, -10], eN: 1, hF: [6, 2], fF: [17, 0] } } },
    L3: { name: 'LARIAT', startup: 7, active: 4, recovery: 18, dmg: 74, stun: 22, bstun: 13, stop: 12, push: 8, meter: 8, vel: [[1, 9, 2.4]],
      hit: { a: 'shN', b: 'haN', r: 9 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'stars',
      anim: { windup: { hip: [-4, -37], lean: -6, hN: [-14, -2] }, strike: { hip: [8, -35], lean: 30, head: -20, hN: [36, -14], hF: [-4, 6], fF: [20, 0], fN: [-15, 0] } } },
    '6L': { name: 'BIG BOOT', startup: 5, active: 3, recovery: 9, dmg: 40, stun: 16, bstun: 11, stop: 9, push: 3.5, meter: 5, vel: [[1, 6, 2.6]],
      hit: { a: 'knN', b: 'toN', r: 8 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { fN: [6, -18], tN: 40, lean: -2 }, strike: { hip: [0, -38], lean: -14, head: 6, fN: [42, -42], tN: 60, fF: [4, 0], hF: [12, -10], hN: [6, -8] } } },
    '4L': { name: 'BACK ELBOW', startup: 4, active: 3, recovery: 9, dmg: 40, stun: 15, bstun: 10, stop: 8, push: 4, meter: 4, vel: [[1, 8, -1.8]],
      hit: { a: 'shF', b: 'elF', r: 9 }, cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-4, -37], lean: -6, hF: [-4, -4], eF: 1 }, strike: { hip: [-2, -37], lean: 18, head: -12, hF: [12, -14], eF: 1, hN: [6, 4], fF: [12, 0], fN: [-18, 0] } } },
    '2L': { name: 'LOW BOOT', startup: 3, active: 2, recovery: 9, dmg: 32, stun: 14, bstun: 10, stop: 7, push: 2, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 6 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [10, -4] }, strike: { hip: [-3, -23], lean: 10, head: -14, fF: [42, -2], tF: 0, hF: [12, -4] } } },
    H: { name: 'METEOR LARIAT', startup: 7, active: 4, recovery: 18, dmg: 106, stun: 23, bstun: 16, stop: 14, push: 7, meter: 9,
      hit: { a: 'shN', b: 'haN', r: 10 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'stars',
      anim: { windup: { hip: [-5, -37], lean: -10, head: -6, hN: [-16, -6], hF: [10, -6] },
        strike: { hip: [9, -34], lean: 32, head: -22, hN: [38, -12], hF: [-6, 6], fF: [21, 0], fN: [-16, 0] }, follow: { hN: [36, -10] } } },
    '6H': { name: 'FLYING ELBOW', startup: 15, active: 3, recovery: 14, dmg: 98, stun: 21, bstun: 14, stop: 14, push: 4, meter: 9, level: 'high',
      hit: { a: 'shF', b: 'elF', r: 10 }, vel: [[4, 14, 2.6]], sfx: 'heavy', react: 'high', quake: true,
      anim: { keys: [
        { t: 0, hip: [-2, -36], lean: -4, hF: [6, -10], e: 'out' },
        { t: 8, hip: [0, -52], lean: -8, hF: [6, -26], eF: 1, fF: [8, -12], fN: [-10, -10], e: 'out' },
        { t: 14, hip: [0, -53], e: 'inOut' },
        { t: 15, hip: [8, -40], lean: 34, head: -14, hF: [14, 8], eF: 1, hN: [4, -4], fF: [14, -6], fN: [-10, -4], e: 'snap' },
        { t: 18, hip: [8, -38], e: 'out' },
        { t: 32, reset: true, e: 'inOut' }] } },
    '4H': { name: 'SPINNING CHOP', startup: 8, active: 4, recovery: 14, dmg: 94, stun: 22, bstun: 14, stop: 13, push: 8, meter: 9, vel: [[1, 8, -2]], spin: [2, 7],
      hit: { a: 'elF', b: 'haF', r: 9.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-6, -37], lean: -12, hF: [-8, -14], eF: 1 }, strike: { hip: [-2, -36], lean: 16, head: -14, hF: [34, -10], openF: 1, hN: [4, 6], fF: [13, 0], fN: [-20, 0] } } },
    '2H': { name: 'STAR SWEEP', startup: 7, active: 4, recovery: 20, dmg: 94, stun: 0, bstun: 15, stop: 12, push: 4, meter: 9, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 7 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'stars',
      anim: { windup: { hip: [0, -20], lean: 30, fN: [-18, 0], hF: [14, 6] }, strike: { hip: [-6, -17], lean: 40, head: -28, fN: [50, -2], tN: 0, fF: [-12, 0], hF: [12, 16], hN: [4, 14] } } },
    runL: { name: 'COMET SPEAR', startup: 4, active: 6, recovery: 14, dmg: 82, stun: 22, bstun: 12, stop: 13, push: 7, meter: 7, vel: [[0, 10, 6], [10, 15, 2]],
      hit: { a: 'chest', b: 'shN', r: 12 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'stars',
      anim: { windup: { hip: [4, -32], lean: 34 }, strike: { hip: [10, -30], lean: 50, head: -30, hN: [20, 10], hF: [18, 14], fF: [21, 0], fN: [-22, 0] } } },
    runH: { name: 'COMET KNEE', startup: 5, active: 8, recovery: 16, dmg: 90, stun: 0, bstun: 14, stop: 13, push: 5, meter: 8,
      vel: [[0, 8, 6.4], [8, 14, 2]], hit: { a: 'hipN', b: 'knN', r: 10 }, kd: 1, launch: [3, -5], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [4, -36], lean: 20, fN: [-10, -4] }, strike: { hip: [6, -44], lean: 6, head: -10, fN: [22, -34], kN: 1, fF: [-10, -4], hF: [16, -18], hN: [-6, -8] } } },
    jL: { name: 'AIR CHOP', startup: 3, active: 8, recovery: 6, dmg: 50, stun: 15, bstun: 11, stop: 9, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7.5 }, react: 'high',
      anim: { windup: { hF: [2, -14], eF: 1 }, strike: { hip: [0, -42], lean: 20, head: -14, hF: [30, 6], openF: 1, hN: [6, -2], fF: [8, -16], fN: [-4, -22] } } },
    jH: { name: 'FLYING CROSSBODY', startup: 6, active: 8, recovery: 8, dmg: 96, stun: 20, bstun: 14, stop: 13, push: 3.5, meter: 8, level: 'high', air: true,
      hit: { a: 'hip', b: 'chest', r: 14 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fF: [4, -26], fN: [-4, -24] }, strike: { hip: [0, -42], lean: 64, head: -10, fF: [-10, -20], fN: [-14, -16], hF: [18, 0], hN: [16, 4], openF: 1, openN: 1 } } },
    j2H: { name: 'METEOR ELBOW', startup: 4, active: 30, recovery: 4, dmg: 84, stun: 19, bstun: 13, stop: 13, push: 4, meter: 7, level: 'high', air: true,
      dive: { frame: 4, vx: 3, vy: 9.6 }, hit: { a: 'shF', b: 'elF', r: 11 }, landRec: 10, quakeLand: true, sfx: 'heavy', react: 'high', fx: 'stars',
      anim: { windup: { lean: -6, hF: [6, -22], eF: 1 }, strike: { hip: [0, -40], lean: 40, head: -16, hF: [8, 10], eF: 1, fF: [-6, -20], fN: [-12, -16], hN: [4, -6] } } },
    // ---- specials: cosmos ---------------------------------------------------------------
    proj: { name: 'COMET STAR', type: 'special', startup: 10, active: 1, recovery: 20, meter: 6, sfx: 'proj',
      proj: { frame: 10, from: 'haF', speed: 6, dmg: 90, chip: 14, stun: 22, bstun: 16, stop: 10, push: 4, kind: 'star', color: '#a59cff', w: 18, h: 18 },
      anim: { keys: [
        { t: 0, hip: [-3, -36], lean: -12, head: 4, hF: [-14, -12], eF: 1, fF: [15, 0], fN: [-15, 0], e: 'out' },
        { t: 9, hip: [-4, -37], lean: -16, e: 'inOut' },
        { t: 10, hip: [6, -36], lean: 22, head: -14, hF: [30, -10], openF: 1, hN: [6, 4], fF: [18, 0], fN: [-15, 0], e: 'snap' },
        { t: 18, hip: [6, -36], e: 'out' },
        { t: 30, reset: true, e: 'inOut' }] } },
    rush: { name: 'GRAVITY RUSH', type: 'special', startup: 6, active: 16, recovery: 18, dmg: 124, chip: 16, stun: 0, bstun: 14, stop: 15, push: 3, meter: 10,
      hit: { a: 'chest', b: 'shF', r: 13 }, vel: [[3, 6, 2], [6, 22, 7.8], [22, 26, 1.5]], armor: [2, 20], kd: 1, launch: [5, -5], after: true,
      cancel: ['U'], react: 'body', fx: 'stars',
      anim: { keys: [
        { t: 0, hip: [-4, -34], lean: 30, head: -14, hN: [-4, 6], hF: [-2, 4], fN: [-18, 0], e: 'out' },
        { t: 5, hip: [-5, -33], e: 'inOut' },
        { t: 6, hip: [6, -33], lean: 42, head: -30, hF: [12, -12], hN: [2, 4], fF: [20, 0], fN: [-20, 0], e: 'snap' },
        { t: 22, hip: [6, -34], e: 'linear' },
        { t: 40, reset: true, e: 'inOut' }] } },
    rise: { name: 'SUPERNOVA UPPERCUT', type: 'special', startup: 3, active: 10, recovery: 34, dmg: 130, chip: 16, stun: 0, bstun: 18, stop: 15, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 10 }, invuln: [1, 8], jump: { frame: 3, vx: 1.0, vy: -8.2 }, landRec: 14, kd: 1, launch: [2, -9],
      cancel: ['U'], react: 'high', fx: 'stars',
      anim: { keys: [
        { t: 0, hip: [0, -26], lean: 24, head: -16, hN: [8, 10], fN: [-12, 0], fF: [12, 0], e: 'out' },
        { t: 2, hip: [0, -25], e: 'linear' },
        { t: 3, hip: [2, -44], lean: -8, head: 6, hN: [10, -34], eN: 1, hF: [6, 2], fN: [-10, -6], fF: [12, -12], tF: 30, e: 'snap' },
        { t: 13, hip: [2, -44], lean: -10, hN: [8, -32], e: 'linear' },
        { t: 28, hip: [0, -43], lean: 6, hN: [8, -14], eN: -1, fF: [8, -6], fN: [-8, -3], e: 'inOut' }] } },
    // ---- ultimate: comet rush -> gravity lift + meteor shower + supernova ---------------------
    ult: { name: 'BIG BANG', type: 'super', behavior: 'rushCinematic', cine: 'bigbang',
      startup: 4, active: 20, recovery: 28, dmg: 0, chip: 45, bstun: 22, stop: 4, push: 5, meter: 0,
      hit: { a: 'chest', b: 'shN', r: 14 }, invuln: [1, 16], vel: [[2, 22, 9.0], [22, 26, 2]], after: true, react: 'body', fx: 'stars',
      anim: { keys: [
        { t: 0, hip: [-2, -32], lean: 22, head: -14, hF: [-6, 6], hN: [-8, 8], fF: [16, 0], fN: [-16, 0], glow: 1, e: 'out' },
        { t: 3, hip: [-3, -31], e: 'inOut' },
        { t: 4, hip: [9, -30], lean: 48, head: -28, hN: [20, 10], hF: [18, 14], fF: [21, 0], fN: [-22, 0], e: 'snap' },
        { t: 24, hip: [9, -30], e: 'linear' },
        { t: 52, reset: true, e: 'inOut' }] } },
  },

  // throw: gravity powerbomb
  throw: {
    name: 'GRAVITY BOMB', len: 56,
    def: [
      { t: 0, dx: 28, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 8, dy: -50, anim: 'liftHold' },
      { t: 22, dx: 6, dy: -66, anim: 'liftHold' },
      { t: 30, dx: 26, dy: 0, anim: 'airHit' },
    ],
    hits: [{ t: 30, dmg: 150, spark: 'heavy', quake: true, release: { vx: 2, vy: -4 } }],
  },

  cine: {
    bigbang: {
      anim: 'bigbangCine', len: 112,
      fx: [{ kind: 'starfall' }, { kind: 'supernova', from: 74, to: 108 }],
      hold: [{ t: 0, dx: 26, dy: 0, anim: 'airHit' }, { t: 16, dx: 40, dy: -54 }, { t: 70, dx: 42, dy: -58 }, { t: 74, dx: 40, dy: 0 }],
      hits: [
        { t: 8, dmg: 30, react: 'airHit' },
        { t: 22, dmg: 34, meteor: true }, { t: 30, dmg: 34, meteor: true, react: 'airHit' }, { t: 38, dmg: 34, meteor: true },
        { t: 46, dmg: 34, meteor: true, react: 'airHit' }, { t: 54, dmg: 34, meteor: true }, { t: 62, dmg: 36, meteor: true, react: 'airHit' },
        { t: 74, dmg: 230, final: true, launch: [2.4, -6], spark: 'super', quake: true, react: 'airHit' },
      ],
    },
  },

  anims: {
    // arms raised, holding the opponent in the air with gravity, then a slam down
    bigbangCine: { keys: [
      { t: 0, hip: [9, -30], lean: 48, head: -28, hN: [20, 10], hF: [18, 14], glow: 1 },
      { t: 10, hip: [0, -37], lean: -4, head: -18, hF: [22, -28], hN: [20, -30], openF: 1, openN: 1, eF: 1, eN: 1, fF: [17, 0], fN: [-17, 0], e: 'out' },
      { t: 40, hip: [0, -38], lean: -8, head: -20, hF: [24, -32], hN: [22, -34], e: 'inOut' },
      { t: 70, hip: [0, -39], lean: -12, head: -22, hF: [14, -40], hN: [12, -42], e: 'inOut' },
      { t: 74, hip: [6, -28], lean: 40, head: -10, hF: [26, 14], hN: [24, 16], eF: -1, eN: -1, e: 'snap' },
      { t: 90, hip: [6, -29], glow: 0, e: 'inOut' },
      { t: 112, reset: true, e: 'inOut' }] },
    ultPose: { keys: [
      { t: 0, hip: [0, -37], lean: 4, hN: [8, 2], hF: [10, 2], e: 'out' },
      { t: 12, hip: [0, -38], lean: -8, head: -18, hN: [6, -28], hF: [10, -30], openF: 1, openN: 1, eN: 1, eF: 1, fF: [18, 0], fN: [-18, 0], glow: 1, e: 'out' },
      { t: 22, hip: [0, -33], lean: 18, head: -16, hN: [16, 6], hF: [18, 4], eN: -1, eF: -1, e: 'snap' },
      { t: 60, hip: [0, -33] }] },
    throw: { keys: [
      { t: 0, hip: [3, -36], lean: 20, hF: [24, -6], hN: [22, -2], openF: 1, openN: 1, e: 'out' },
      { t: 10, hip: [0, -36], lean: -2, head: -14, hF: [8, -28], hN: [6, -30], eF: 1, eN: 1, e: 'out' },
      { t: 22, hip: [0, -38], lean: -6, hF: [6, -36], hN: [4, -38], e: 'inOut' },
      { t: 30, hip: [6, -24], lean: 40, head: -10, hF: [24, 10], hN: [22, 12], eF: -1, eN: -1, e: 'snap' },
      { t: 38, hip: [6, -25], e: 'out' },
      { t: 56, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -36], lean: 20, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [4, -36], e: 'linear' },
      { t: 24, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 10, hip: [0, -34], lean: 10, head: -12, hF: [16, 6], hN: [14, 8], e: 'out' },
      { t: 24, hip: [0, -38], lean: -6, head: -18, fF: [16, 0], fN: [-16, 0], hF: [-4, -26], hN: [-6, -28], eF: 1, eN: 1, e: 'outBack' },
      { t: 80, hip: [0, -38], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -39], lean: 0, head: 0, hF: [4, 18], hN: [0, 18], fF: [8, 0], fN: [-8, 0] },
      { t: 16, hip: [0, -38], lean: -4, head: -12, hF: [24, -14], hN: [-10, 14], openF: 1, e: 'inOut' },
      { t: 30, hip: [0, -37], lean: 8, hN: [14, 2], hF: [20, 0], fF: [14, 0], fN: [-15, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
