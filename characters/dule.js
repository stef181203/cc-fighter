'use strict';
// ---------------------------------------------------------------------------
// DULE — "The Void". TEAM VIOLET. Element: VOID (dark energy).
// Compact and quick: a street boxer with fast hands and violet fire. Solid
// damage and good speed, but he has to get close: his reach is short.
// Ultimate: BLACK HOLE, a slow orb of void that drags the opponent in, grinds
// through them with a burst of hits and implodes.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'dule',
  name: 'DULE',
  title: 'THE VOID',
  team: { name: 'VIOLET', color: '#9b5cf0' },
  blurb: ['A QUICK BRAWLER.', 'FAST HANDS AND', 'DARK VOID ENERGY.'],
  stats: { power: 3, speed: 4, range: 3 },
  aura: '#b47cff',
  stage: 'bamboo',
  photo: { id: 'dule', crop: [22, 10, 212, 212] },
  physics: { hp: 1070, walkF: 3.95, walkB: 3.35, run: 6.6, jumpV: -9.9, jumpX: 4.1, backdash: 5.1, pushW: 14, throwRange: 48 },
  // compact frame, slightly shorter than Sheva
  rig: { k: 1.18, headR: 5.8, torso: 27, upper: 15, fore: 14.5, thigh: 21, shin: 21 },
  ai: { reach: 63, ultRange: 300, throwBias: 0.1, projBias: 0.25, confirm: 'mix' },
  head3d: {
    sex: 'm', size: 19, hair: 'slick', hairline: 0.25, bun: true, beard: 'full', beardLen: 0.8, stache: 1.3,
    jaw: 1.05, chin: 1.0, cheek: 1.05, brow: 1.3, nose: 1.25, lips: 1.0, neck: 0.15,
  },
  look: {
    skin: '#d49a76',
    eyes: '#2a1a12',
    hair: { style: 'short', color: '#1f1714' },
    beard: { style: 'full', color: '#231a16' },
    build: 'stockyM',
    top: { style: 'hoodie', color: '#9a6ad8', trim: '#f2ecff' },
    arms: { wraps: '#2a2230' },
    legs: { r: [6.0, 5.0, 5.0, 3.8], pants: '#1b1a20', style: 'fitted', feet: 'shoes', feetColor: '#f0eef4' },
  },
  // mirror-match palette: black hoodie with violet details
  altLooks: [
    { top: { color: '#24202c', trim: '#b47cff' }, arms: { wraps: '#9b5cf0' }, legs: { pants: '#3a2f4a', feetColor: '#2a2230' } },
  ],

  stance: { hip: [0, -39], lean: 12, head: -10, hN: [11, 1], hF: [16, 0], fN: [-13, 0], fF: [12, 0] },
  crouch: { hip: [1, -24], lean: 22, head: -18, fF: [13, 0], fN: [-13, 0] },

  moves: {
    // ---- boxing chain ------------------------------------------------------------
    L1: { name: 'JAB', startup: 4, active: 2, recovery: 7, dmg: 28, stun: 15, bstun: 10, stop: 7, push: 1.6, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 7 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [8, -6], lean: 8 }, strike: { hip: [3, -39], lean: 16, head: -14, hF: [28, -6], hN: [8, -10], fF: [14, 0] } } },
    L2: { name: 'CROSS', startup: 5, active: 2, recovery: 9, dmg: 34, stun: 16, bstun: 11, stop: 8, push: 2.0, meter: 5, vel: [[1, 6, 2.0]],
      hit: { a: 'elN', b: 'haN', r: 7 }, chain: 'L3', cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-1, -39], lean: 6, hN: [2, -6], hF: [10, -8] }, strike: { hip: [6, -38], lean: 24, head: -18, hN: [30, -5], hF: [6, -2], fF: [15, 0], fN: [-11, 0] } } },
    L3: { name: 'RISING UPPERCUT', startup: 7, active: 3, recovery: 17, dmg: 58, stun: 22, bstun: 12, stop: 11, push: 6, meter: 7, vel: [[1, 7, 2.6]],
      hit: { a: 'elF', b: 'haF', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [2, -33], lean: 22, head: -14, hF: [12, 10], hN: [8, -6], fF: [15, 0] },
        strike: { hip: [7, -40], lean: 4, head: -6, hF: [24, -20], eF: 1, hN: [6, -6], fF: [17, 0] }, follow: { hF: [22, -22] } } },
    '6L': { name: 'STEP JAB', startup: 6, active: 2, recovery: 8, dmg: 30, stun: 15, bstun: 10, stop: 7, push: 1.8, meter: 4, vel: [[1, 7, 3.4]],
      hit: { a: 'elF', b: 'haF', r: 7 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hip: [2, -38], lean: 14, hF: [8, -4], fF: [16, 0] }, strike: { hip: [7, -38], lean: 22, head: -16, hF: [28, -4], hN: [8, -8], fF: [18, 0], fN: [-10, 0] } } },
    '4L': { name: 'SLIP HOOK', startup: 5, active: 3, recovery: 9, dmg: 32, stun: 15, bstun: 10, stop: 7, push: 3.2, meter: 4, vel: [[1, 8, -2.0]],
      hit: { a: 'elF', b: 'haF', r: 7.5 }, cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-4, -36], lean: -10, head: 4, hF: [-2, -4], eF: 1 }, strike: { hip: [-2, -37], lean: 14, head: -12, hF: [26, -8], eF: 1, hN: [8, -6], fF: [11, 0], fN: [-16, 0] } } },
    '2L': { name: 'LOW BODY JAB', startup: 4, active: 2, recovery: 8, dmg: 26, stun: 14, bstun: 10, stop: 6, push: 1.6, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 5 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [10, -3], hip: [0, -24] }, strike: { hip: [-3, -23], lean: 10, head: -12, fF: [36, -2], tF: 0, fN: [-13, 0], hF: [24, 6], hN: [6, -4] } } },
    // ---- heavies -----------------------------------------------------------------------
    H: { name: 'HAYMAKER', startup: 9, active: 3, recovery: 17, dmg: 82, stun: 22, bstun: 15, stop: 12, push: 6.5, meter: 8,
      hit: { a: 'elN', b: 'haN', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'void',
      anim: { windup: { hip: [-4, -39], lean: -8, head: -6, hN: [-12, -2], hF: [10, -6] },
        strike: { hip: [8, -37], lean: 30, head: -24, hN: [30, -8], hF: [2, 4], fF: [18, 0], fN: [-14, 0] }, follow: { hN: [29, -6] } } },
    '6H': { name: 'HAMMER FIST', startup: 17, active: 3, recovery: 14, dmg: 70, stun: 20, bstun: 13, stop: 12, push: 4, meter: 8, level: 'high',
      hit: { a: 'elF', b: 'haF', r: 9 }, vel: [[5, 16, 2.0]], sfx: 'heavy', react: 'high',
      anim: { keys: [
        { t: 0, hip: [-2, -40], lean: -8, hF: [6, -22], eF: 1, e: 'out' },
        { t: 9, hip: [-3, -42], lean: -18, head: 6, hF: [2, -30], hN: [4, -8], eF: 1, e: 'out' },
        { t: 16, hip: [-3, -42], lean: -20, e: 'inOut' },
        { t: 17, hip: [8, -34], lean: 34, head: -18, hF: [26, 10], eF: -1, hN: [6, 2], fF: [18, 0], fN: [-13, 0], e: 'snap' },
        { t: 20, hip: [8, -33], e: 'out' },
        { t: 35, reset: true, e: 'inOut' }] } },
    '4H': { name: 'LIVER SHOT', startup: 10, active: 3, recovery: 15, dmg: 74, stun: 24, bstun: 13, stop: 12, push: 5, meter: 8, vel: [[1, 9, -1.4]],
      hit: { a: 'elF', b: 'haF', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [-5, -35], lean: -6, head: 4, hF: [-8, 8], eF: 1 },
        strike: { hip: [3, -33], lean: 26, head: -16, hF: [26, 12], eF: 1, hN: [8, -6], fF: [15, 0], fN: [-16, 0] } } },
    '2H': { name: 'LEG SWEEP', startup: 9, active: 3, recovery: 20, dmg: 70, stun: 0, bstun: 14, stop: 11, push: 4, meter: 8, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 6 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [0, -19], lean: 28, fN: [-16, 0], hF: [14, 4] },
        strike: { hip: [-6, -16], lean: 38, head: -26, fN: [42, -1], tN: 0, fF: [-12, 0], hF: [10, 14], hN: [2, 12] }, follow: { fN: [40, -1] } } },
    // ---- running attacks ------------------------------------------------------------------
    runL: { name: 'SUPERMAN PUNCH', startup: 5, active: 4, recovery: 14, dmg: 58, stun: 20, bstun: 12, stop: 11, push: 6, meter: 6, vel: [[0, 9, 5.4], [9, 14, 2]],
      hit: { a: 'elN', b: 'haN', r: 8 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true,
      anim: { windup: { hip: [4, -40], lean: 18, hN: [-6, -2], fF: [6, -16], hF: [12, -6] },
        strike: { hip: [10, -42], lean: 28, head: -22, hN: [32, -8], hF: [-6, 6], fF: [14, -10], fN: [-20, -14], tN: 40 } } },
    runH: { name: 'BASEBALL SLIDE', startup: 6, active: 12, recovery: 15, dmg: 64, stun: 0, bstun: 13, stop: 10, push: 4, meter: 7, level: 'low',
      vel: [[0, 6, 6.2], [6, 18, 4.8], [18, 24, 1.5]], hit: { a: 'knF', b: 'toF', r: 6.5 }, kd: 1, launch: [2.5, -4.5], sfx: 'heavy', react: 'body', dust: true,
      anim: { keys: [
        { t: 0, hip: [0, -28], lean: 0, fF: [15, -6], fN: [-10, 0], hF: [6, 0], hN: [-6, 2] },
        { t: 6, hip: [-6, -13], lean: -38, head: 30, fF: [38, -3], tF: 0, fN: [6, 0], kN: 1, hF: [-4, 14], hN: [-12, 14], e: 'snap' },
        { t: 18, hip: [-6, -13], e: 'linear' },
        { t: 34, reset: true, e: 'inOut' }] } },
    // ---- air ------------------------------------------------------------------------------
    jL: { name: 'AIR HOOK', startup: 4, active: 8, recovery: 6, dmg: 38, stun: 15, bstun: 11, stop: 8, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7 }, react: 'high',
      anim: { windup: { hF: [2, -12], lean: 2 }, strike: { hip: [0, -42], lean: 24, head: -14, hF: [24, 10], hN: [6, -4], fF: [8, -16], fN: [-4, -22] } } },
    jH: { name: 'KNEE DROP', startup: 6, active: 8, recovery: 7, dmg: 70, stun: 19, bstun: 14, stop: 11, push: 3.5, meter: 7, level: 'high', air: true,
      hit: { a: 'hipF', b: 'knF', r: 9 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fF: [4, -26], lean: 0 }, strike: { hip: [0, -42], lean: 14, head: -10, fF: [22, -22], kF: 1, tF: 40, fN: [-6, -26], hF: [16, -2], hN: [12, -6] } } },
    j2H: { name: 'ELBOW DROP', startup: 5, active: 30, recovery: 4, dmg: 58, stun: 18, bstun: 12, stop: 10, push: 4, meter: 6, level: 'high', air: true,
      dive: { frame: 5, vx: 3.4, vy: 8.4 }, hit: { a: 'shF', b: 'elF', r: 9 }, landRec: 10, sfx: 'heavy', react: 'high', after: true,
      anim: { windup: { lean: -6, hF: [6, -20], eF: 1, fF: [8, -28] }, strike: { hip: [0, -40], lean: 30, head: -18, hF: [4, 4], eF: -1, hN: [8, -6], fF: [6, -16], fN: [-8, -20] } } },
    // ---- specials -----------------------------------------------------------------------------
    proj: { name: 'VOID ORB', type: 'special', startup: 12, active: 1, recovery: 24, meter: 6, sfx: 'proj',
      proj: { frame: 12, from: 'haF', speed: 4.6, range: 200, dmg: 66, chip: 12, stun: 21, bstun: 15, stop: 9, push: 4, kind: 'void', color: '#8a4ae0', w: 18, h: 18 },
      anim: { keys: [
        { t: 0, hip: [-3, -37], lean: -12, head: 4, hF: [-8, 8], hN: [-10, 4], fF: [14, 0], fN: [-14, 0], e: 'out' },
        { t: 11, hip: [-4, -36], lean: -16, e: 'inOut' },
        { t: 12, hip: [7, -37], lean: 22, head: -16, hF: [28, -2], hN: [26, 2], fF: [17, 0], fN: [-14, 0], openF: 1, openN: 1, e: 'snap' },
        { t: 22, hip: [6, -37], e: 'out' },
        { t: 37, reset: true, e: 'inOut' }] } },
    rush: { name: 'VOID HOOK', type: 'special', startup: 8, active: 12, recovery: 22, dmg: 94, chip: 14, stun: 0, bstun: 14, stop: 13, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 9 }, vel: [[3, 8, 5], [8, 20, 7.6], [20, 25, 2]], kd: 1, launch: [4.4, -4.8], after: true, fx: 'void',
      cancel: ['U'], react: 'body',
      anim: { keys: [
        { t: 0, hip: [-2, -34], lean: 26, head: -18, fN: [-17, 0], fF: [10, 0], hN: [-8, 2], hF: [12, -6], e: 'out' },
        { t: 7, hip: [-3, -33], e: 'inOut' },
        { t: 8, hip: [7, -36], lean: 30, head: -22, hN: [30, -6], hF: [-4, 6], fF: [18, 0], fN: [-19, 0], e: 'snap' },
        { t: 20, hip: [7, -36], e: 'linear' },
        { t: 42, reset: true, e: 'inOut' }] } },
    rise: { name: 'ABYSS UPPERCUT', type: 'special', startup: 4, active: 11, recovery: 38, dmg: 100, chip: 12, stun: 0, bstun: 17, stop: 12, push: 3, meter: 10,
      hit: { a: 'elF', b: 'haF', r: 9 }, invuln: [1, 7], jump: { frame: 4, vx: 1.6, vy: -8.2 }, landRec: 15, kd: 1, launch: [2, -8.6],
      cancel: ['U'], react: 'high', fx: 'void',
      anim: { keys: [
        { t: 0, hip: [0, -26], lean: 24, head: -16, hF: [8, 10], fN: [-12, 0], fF: [12, 0], e: 'out' },
        { t: 3, hip: [0, -25], e: 'linear' },
        { t: 4, hip: [2, -44], lean: -8, head: 6, hF: [10, -32], eF: 1, hN: [6, 2], fN: [-10, -6], fF: [12, -12], tF: 30, e: 'snap' },
        { t: 15, hip: [2, -44], lean: -10, hF: [8, -30], rot: -20, e: 'linear' },
        { t: 30, hip: [0, -42], lean: 6, hF: [8, -14], eF: -1, fF: [8, -6], fN: [-8, -3], rot: 0, e: 'inOut' }] } },
    // ---- ultimate: giant violet fireball -------------------------------------------------------
    ult: { name: 'BLACK HOLE', type: 'super', behavior: 'superProjectile',
      startup: 16, active: 2, recovery: 26, dmg: 0, meter: 0, invuln: [1, 18], react: 'body',
      superProj: { frame: 16, from: 'haF', speed: 2.6, grind: 0.35, pull: 1.7, dmg: 24, finalDmg: 140, chip: 6, hits: 8, interval: 6, stun: 20, bstun: 14, stop: 14, push: 5,
        kind: 'void', super: true, color: '#8a4ae0', w: 48, h: 48, launch: [4, -7], kd: 1 },
      anim: { keys: [
        { t: 0, hip: [-2, -36], lean: -10, head: -8, hN: [-8, 6], hF: [-6, 8], openF: 1, openN: 1, fF: [17, 0], fN: [-17, 0], glow: 1, e: 'out' },
        { t: 15, hip: [-5, -34], lean: -18, head: -2, hN: [-12, 8], hF: [-10, 10], e: 'inOut' },
        { t: 16, hip: [8, -36], lean: 26, head: -20, hF: [30, -2], hN: [28, 2], openF: 1, openN: 1, fF: [19, 0], e: 'snap' },
        { t: 30, hip: [7, -36], e: 'out' },
        { t: 44, reset: true, e: 'inOut' }] } },
  },

  // throw: clinch, two knees, shove
  throw: {
    name: 'CLINCH KNEES', len: 46,
    def: [
      { t: 0, dx: 28, dy: 0, anim: 'thrownHold' },
      { t: 8, dx: 26, dy: -2, anim: 'hitBody' },
      { t: 16, dx: 26, dy: -2, anim: 'hitBody' },
      { t: 24, dx: 28, dy: -4, anim: 'thrownHold' },
    ],
    hits: [{ t: 8, dmg: 32, spark: 'light' }, { t: 16, dmg: 32, spark: 'light' }, { t: 26, dmg: 50, spark: 'heavy', release: { vx: 5.6, vy: -5.4 } }],
  },

  anims: {
    ultPose: { keys: [
      { t: 0, hip: [0, -39], lean: 4, hN: [6, 2], hF: [8, 2], e: 'out' },
      { t: 12, hip: [0, -34], lean: 16, head: -18, hN: [-6, 10], hF: [-4, 12], openF: 1, openN: 1, fF: [17, 0], fN: [-17, 0], glow: 1, e: 'out' },
      { t: 22, hip: [0, -38], lean: -6, head: -10, hN: [8, -26], hF: [12, -24], eN: 1, eF: 1, e: 'snap' },
      { t: 60, hip: [0, -38] }] },
    throw: { keys: [
      { t: 0, hip: [3, -38], lean: 16, hF: [24, -8], hN: [22, -4], openF: 1, openN: 1, e: 'out' },
      { t: 5, hip: [2, -39], lean: 10, hF: [18, -12], hN: [18, -10], e: 'out' },
      { t: 8, hip: [2, -40], lean: 4, fN: [16, -30], tN: 30, e: 'snap' },
      { t: 12, fN: [-12, 0], tN: 0, e: 'inOut' },
      { t: 16, fN: [16, -30], tN: 30, e: 'snap' },
      { t: 20, fN: [-12, 0], tN: 0, lean: -4, e: 'inOut' },
      { t: 26, hip: [6, -38], lean: 28, head: -16, hF: [28, -6], hN: [26, -2], fF: [16, 0], openF: 1, openN: 1, e: 'snap' },
      { t: 46, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -38], lean: 16, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [4, -38], e: 'linear' },
      { t: 24, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 10, hip: [0, -34], lean: 16, head: -14, hF: [12, 6], hN: [8, 8], e: 'out' },
      { t: 22, hip: [0, -41], lean: -4, head: -14, fF: [10, 0], fN: [-12, 0], hF: [8, -32], hN: [10, -30], eF: 1, eN: 1, e: 'outBack' },
      { t: 50, hip: [0, -40], e: 'inOut' },
      { t: 80, hip: [0, -41], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -41], lean: 0, head: 0, hF: [2, 22], hN: [-2, 22], fF: [6, 0], fN: [-6, 0] },
      { t: 16, hip: [0, -41], lean: 4, head: -4, hF: [10, -16], hN: [8, -14], e: 'inOut' },
      { t: 26, hip: [0, -38], lean: 14, head: -10, hF: [18, -4], hN: [12, -2], fF: [13, 0], fN: [-13, 0], e: 'out' },
      { t: 36, hip: [0, -39], lean: 12, hF: [16, 0], hN: [11, 1], fF: [12, 0], fN: [-13, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
