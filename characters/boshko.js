'use strict';
// ---------------------------------------------------------------------------
// BOSHKO — "The Sun". TEAM ORANGE. Element: SUN (light).
// Bato Bole's height, a little leaner: strong hits with average speed and reach.
// A sumo / judo style: open-palm strikes, shoves, a dropkick and a suplex,
// all glowing with sunlight.
// Ultimate: SOLAR FLARE, he calls down the sun: a pillar of light tracks the
// opponent anywhere on screen, locks on and burns down on them.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'boshko',
  name: 'BOSHKO',
  title: 'THE SUN',
  team: { name: 'ORANGE', color: '#ff8a1e' },
  blurb: ['STRONG AND STEADY.', 'GOOD AT EVERYTHING,', 'SHINES LIKE THE SUN.'],
  stats: { power: 4, speed: 3, range: 3 },
  aura: '#ffb340',
  stage: 'temple',
  photo: { id: 'boshko', crop: [50, 26, 168, 168] },
  physics: { hp: 1130, walkF: 3.4, walkB: 2.9, run: 5.8, jumpV: -9.6, jumpX: 3.8, backdash: 4.6, pushW: 17, throwRange: 58 },
  rig: { k: 1.24, headR: 6.1, torso: 27.5, upper: 14.5, fore: 14, thigh: 21, shin: 21 },
  ai: { reach: 62, ultRange: 400, throwBias: 0.14, projBias: 0.25, confirm: 'mix' },
  head3d: {
    sex: 'm', size: 21, hair: 'none', beard: 'full', beardLen: 0.8, smile: true,
    jaw: 1.1, chin: 1.0, cheek: 1.15, brow: 0.85, nose: 1.15, lips: 1.0, neck: 0.16,
  },
  look: {
    skin: '#efb898',
    eyes: '#6a7a5a',
    hair: { style: 'bald', color: '#9c5530' },
    beard: { style: 'full', color: '#9c5530' },
    build: 'heavyM',
    // orange short-sleeved gi, dark brown trim and belt
    gi: { color: '#f27c1c', trim: '#5a2c12', sleeves: 'short' },
    belt: { color: '#3c2416' },
  },
  // mirror-match palette: dark brown gi with orange trim and belt
  altLooks: [
    { gi: { color: '#463026', trim: '#ff8a1e' }, belt: { color: '#ff8a1e' } },
  ],

  // wide, low sumo-like stance with open hands
  stance: { hip: [0, -35], lean: 10, head: -8, hN: [14, 8], hF: [20, 6], fN: [-17, 0], fF: [16, 0], openF: 1, openN: 1 },
  crouch: { hip: [1, -22], lean: 22, head: -18, fF: [15, 0], fN: [-15, 0] },

  moves: {
    L1: { name: 'SUN PALM', startup: 5, active: 2, recovery: 10, dmg: 31, stun: 15, bstun: 11, stop: 8, push: 2, meter: 5,
      hit: { a: 'elF', b: 'haF', r: 8 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [10, 0], lean: 8 }, strike: { hip: [4, -35], lean: 18, head: -14, hF: [26, -4], openF: 1, hN: [10, -2], fF: [17, 0] } } },
    L2: { name: 'TWIN PALMS', startup: 6, active: 3, recovery: 12, dmg: 37, stun: 16, bstun: 12, stop: 9, push: 3.5, meter: 6, vel: [[1, 6, 1.6]],
      hit: { a: 'elN', b: 'haN', r: 9 }, chain: 'L3', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { hip: [-2, -35], lean: 0, hF: [4, 4], hN: [2, 6] }, strike: { hip: [6, -34], lean: 24, head: -18, hF: [26, -2], hN: [24, 2], openF: 1, openN: 1, fF: [18, 0] } } },
    L3: { name: 'RISING PALM', startup: 8, active: 3, recovery: 20, dmg: 62, stun: 22, bstun: 13, stop: 11, push: 6, meter: 8, vel: [[1, 8, 1.6]],
      hit: { a: 'elN', b: 'haN', r: 9 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'sun',
      anim: { windup: { hip: [0, -30], lean: 22, hN: [8, 10], openN: 1 }, strike: { hip: [5, -39], lean: -4, head: -2, hN: [16, -30], eN: 1, openN: 1, hF: [8, 2], fF: [18, 0] } } },
    '6L': { name: 'STEP SHOVE', startup: 7, active: 3, recovery: 11, dmg: 33, stun: 15, bstun: 11, stop: 8, push: 5, meter: 5, vel: [[1, 8, 2.6]],
      hit: { a: 'elF', b: 'haF', r: 8.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'body',
      anim: { windup: { hip: [2, -35], lean: 14, hF: [6, 4], hN: [4, 6] }, strike: { hip: [8, -34], lean: 26, head: -16, hF: [24, 0], hN: [22, 4], openF: 1, openN: 1, fF: [20, 0], fN: [-14, 0] } } },
    '4L': { name: 'KNEE GUARD', startup: 6, active: 3, recovery: 11, dmg: 34, stun: 15, bstun: 10, stop: 8, push: 4, meter: 4, vel: [[1, 9, -1.6]],
      hit: { a: 'hipN', b: 'knN', r: 8.5 }, cancel: ['S', 'U'], react: 'body',
      anim: { windup: { hip: [-3, -36], lean: 0, fN: [4, -12] }, strike: { hip: [-3, -37], lean: 8, head: -10, fN: [18, -32], kN: 1, hF: [14, -6], hN: [10, -4], fF: [12, 0] } } },
    '2L': { name: 'LOW SHIN', startup: 5, active: 2, recovery: 10, dmg: 28, stun: 14, bstun: 10, stop: 7, push: 2, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 5.5 }, cancel: ['S', 'U'], react: 'body',
      anim: { windup: { fF: [10, -4] }, strike: { hip: [-3, -22], lean: 12, head: -14, fF: [36, -4], tF: 0, hF: [12, -2] } } },
    H: { name: 'SOLAR PALM', startup: 10, active: 4, recovery: 19, dmg: 90, stun: 22, bstun: 15, stop: 13, push: 7, meter: 9,
      hit: { a: 'elN', b: 'haN', r: 9.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', fx: 'sun',
      anim: { windup: { hip: [-4, -36], lean: -8, head: -6, hN: [-10, 2], hF: [10, -6] },
        strike: { hip: [8, -33], lean: 28, head: -22, hN: [30, -2], openN: 1, hF: [2, 4], fF: [20, 0], fN: [-16, 0] }, follow: { hN: [29, -1] } } },
    '6H': { name: 'FALLING KNEE', startup: 18, active: 3, recovery: 16, dmg: 80, stun: 20, bstun: 14, stop: 12, push: 4, meter: 9, level: 'high',
      hit: { a: 'hipN', b: 'knN', r: 10 }, vel: [[5, 17, 2]], sfx: 'heavy', react: 'high',
      anim: { keys: [
        { t: 0, hip: [-2, -34], lean: -4, hF: [8, -6], hN: [6, -4], e: 'out' },
        { t: 9, hip: [0, -50], lean: -6, fN: [16, -30], kN: 1, fF: [-4, -10], hF: [10, -22], hN: [4, -24], e: 'out' },
        { t: 17, hip: [0, -51], e: 'inOut' },
        { t: 18, hip: [8, -40], lean: 20, head: -14, fN: [24, -16], kN: 1, fF: [-6, -6], hF: [16, -8], hN: [12, -6], e: 'snap' },
        { t: 21, hip: [8, -38], e: 'out' },
        { t: 38, reset: true, e: 'inOut' }] } },
    '4H': { name: 'SUNSET HOOK', startup: 11, active: 4, recovery: 17, dmg: 84, stun: 22, bstun: 14, stop: 12, push: 7, meter: 9, vel: [[1, 10, -2]],
      hit: { a: 'elF', b: 'haF', r: 9 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-6, -36], lean: -14, head: 8, hF: [-12, -4], eF: -1 },
        strike: { hip: [-2, -35], lean: 16, head: -14, hF: [26, -12], eF: 1, hN: [6, 6], fF: [13, 0], fN: [-20, 0] } } },
    '2H': { name: 'SWEEPING PALM', startup: 10, active: 4, recovery: 22, dmg: 80, stun: 0, bstun: 15, stop: 11, push: 4, meter: 9, level: 'low', crouch: true,
      hit: { a: 'elN', b: 'haN', r: 7.5 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [0, -20], lean: 30, hN: [-6, 8] }, strike: { hip: [4, -17], lean: 48, head: -24, hN: [30, 18], openN: 1, hF: [6, 10], fF: [18, 0], fN: [-18, 0] } } },
    runL: { name: 'SUN TACKLE', startup: 6, active: 6, recovery: 17, dmg: 66, stun: 21, bstun: 12, stop: 12, push: 7, meter: 7, vel: [[0, 10, 4.6], [10, 15, 1.5]],
      hit: { a: 'chest', b: 'shN', r: 12 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'sun',
      anim: { windup: { hip: [4, -32], lean: 34 }, strike: { hip: [10, -29], lean: 50, head: -30, hN: [20, 10], hF: [18, 14], fF: [20, 0], fN: [-22, 0] } } },
    runH: { name: 'DROPKICK', startup: 7, active: 10, recovery: 20, dmg: 74, stun: 0, bstun: 14, stop: 12, push: 5, meter: 8,
      vel: [[0, 7, 5], [7, 17, 4.6], [17, 22, 1]], hit: { a: 'knF', b: 'toF', r: 8 }, kd: 1, launch: [3, -4.5], sfx: 'heavy', react: 'body', dust: true,
      anim: { keys: [
        { t: 0, hip: [0, -34], lean: 6, fF: [14, -6], fN: [-12, 0], hF: [8, 0], hN: [-4, 2] },
        { t: 7, hip: [0, -30], lean: -62, head: 30, fF: [40, -26], tF: 60, fN: [36, -34], tN: 60, hF: [-12, 6], hN: [-16, 8], e: 'snap' },
        { t: 17, hip: [0, -26], e: 'linear' },
        { t: 37, reset: true, e: 'inOut' }] } },
    jL: { name: 'AIR PALM', startup: 5, active: 8, recovery: 6, dmg: 42, stun: 15, bstun: 11, stop: 9, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7.5 }, react: 'high',
      anim: { windup: { hF: [2, -10] }, strike: { hip: [0, -42], lean: 22, head: -14, hF: [24, 8], openF: 1, hN: [6, -2], fF: [8, -16], fN: [-4, -22] } } },
    jH: { name: 'SUN SPLASH', startup: 8, active: 8, recovery: 8, dmg: 80, stun: 20, bstun: 14, stop: 12, push: 3.5, meter: 8, level: 'high', air: true,
      hit: { a: 'hip', b: 'knF', r: 11 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fF: [6, -26], fN: [-4, -24] }, strike: { hip: [0, -40], lean: 10, head: -10, fF: [14, -20], fN: [10, -24], kF: 1, kN: 1, hF: [10, -6], hN: [8, -2] } } },
    j2H: { name: 'SOLAR STOMP', startup: 6, active: 30, recovery: 4, dmg: 66, stun: 19, bstun: 13, stop: 12, push: 4, meter: 7, level: 'high', air: true,
      dive: { frame: 6, vx: 0.6, vy: 10 }, hit: { a: 'knF', b: 'toF', r: 9 }, landRec: 12, quakeLand: true, sfx: 'heavy', react: 'high', fx: 'sun',
      anim: { windup: { lean: -4, fF: [8, -30] }, strike: { hip: [0, -40], lean: 0, head: -12, fF: [6, 8], tF: 90, fN: [-8, -24], hF: [10, -22], hN: [6, -24] } } },
    // ---- specials: sun -------------------------------------------------------------------
    proj: { name: 'SUN DISC', type: 'special', startup: 15, active: 1, recovery: 25, meter: 6, sfx: 'proj',
      proj: { frame: 15, from: 'haF', speed: 4.4, range: 250, dmg: 76, chip: 12, stun: 21, bstun: 15, stop: 9, push: 4, kind: 'sun', color: '#ffb340', w: 22, h: 22 },
      anim: { keys: [
        { t: 0, hip: [-2, -36], lean: -6, head: -10, hF: [4, -24], hN: [2, -26], openF: 1, openN: 1, eF: 1, eN: 1, e: 'out' },
        { t: 14, hip: [-3, -37], lean: -10, e: 'inOut' },
        { t: 15, hip: [6, -35], lean: 20, head: -16, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, fF: [18, 0], fN: [-16, 0], e: 'snap' },
        { t: 24, hip: [6, -35], e: 'out' },
        { t: 40, reset: true, e: 'inOut' }] } },
    rush: { name: 'SUNRISE CHARGE', type: 'special', startup: 9, active: 16, recovery: 24, dmg: 106, chip: 14, stun: 0, bstun: 14, stop: 14, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 11 }, vel: [[3, 9, 1.5], [9, 25, 6.0], [25, 29, 1.5]], armor: [2, 20], kd: 1, launch: [4.6, -5], after: true,
      cancel: ['U'], react: 'body', fx: 'sun',
      anim: { keys: [
        { t: 0, hip: [-4, -33], lean: 30, head: -14, hN: [-6, 4], hF: [-2, 4], fN: [-18, 0], e: 'out' },
        { t: 8, hip: [-5, -32], e: 'inOut' },
        { t: 9, hip: [6, -32], lean: 36, head: -26, hN: [26, -4], openN: 1, hF: [4, 6], fF: [20, 0], fN: [-20, 0], e: 'snap' },
        { t: 25, hip: [6, -33], e: 'linear' },
        { t: 49, reset: true, e: 'inOut' }] } },
    rise: { name: 'HIGH NOON', type: 'special', startup: 5, active: 10, recovery: 40, dmg: 110, chip: 14, stun: 0, bstun: 18, stop: 14, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 10 }, invuln: [1, 8], jump: { frame: 5, vx: 0.8, vy: -7.2 }, landRec: 17, kd: 1, launch: [2, -8.6],
      cancel: ['U'], react: 'high', fx: 'sun',
      anim: { keys: [
        { t: 0, hip: [0, -25], lean: 24, head: -16, hN: [8, 10], openN: 1, fN: [-12, 0], fF: [12, 0], e: 'out' },
        { t: 4, hip: [0, -24], e: 'linear' },
        { t: 5, hip: [2, -43], lean: -6, head: 6, hN: [12, -34], eN: 1, openN: 1, hF: [6, 2], fN: [-10, -6], fF: [12, -12], tF: 30, e: 'snap' },
        { t: 15, hip: [2, -43], lean: -8, hN: [10, -32], e: 'linear' },
        { t: 30, hip: [0, -42], lean: 6, hN: [8, -14], eN: -1, fF: [8, -6], fN: [-8, -3], e: 'inOut' }] } },
    // ---- ultimate: pillar of sunlight from the sky -------------------------------------------
    ult: { name: 'SOLAR FLARE', type: 'super', behavior: 'skyPillar',
      startup: 20, active: 30, recovery: 30, dmg: 0, meter: 0, invuln: [1, 24], react: 'body',
      pillar: { frame: 20, warn: 18, life: 52, w: 44, interval: 5, hits: 9, dmg: 26, chip: 5, finalDmg: 140, launch: [1.5, -8], color: '#ffc040' },
      anim: { keys: [
        { t: 0, hip: [0, -34], lean: 10, head: -6, hF: [8, 4], hN: [6, 6], openF: 1, openN: 1, glow: 1, e: 'out' },
        { t: 18, hip: [0, -38], lean: -10, head: -22, hF: [6, -32], hN: [4, -34], eF: 1, eN: 1, openF: 1, openN: 1, fF: [17, 0], fN: [-17, 0], e: 'inOut' },
        { t: 20, hip: [0, -39], lean: -12, head: -24, hF: [8, -34], hN: [6, -36], e: 'snap' },
        { t: 56, hip: [0, -39], e: 'linear' },
        { t: 80, reset: true, e: 'inOut' }] } },
  },

  // throw: belly-to-belly suplex
  throw: {
    name: 'SUN SUPLEX', len: 54,
    def: [
      { t: 0, dx: 26, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 10, dy: -40, anim: 'liftHold' },
      { t: 20, dx: -18, dy: -34, anim: 'liftHold' },
      { t: 26, dx: -32, dy: 0, anim: 'liftHold' },
    ],
    hits: [{ t: 26, dmg: 128, spark: 'heavy', quake: true, release: { vx: -2.5, vy: -3.2, behind: true } }],
  },

  anims: {
    ultPose: { keys: [
      { t: 0, hip: [0, -35], lean: 6, hN: [8, 6], hF: [10, 6], e: 'out' },
      { t: 12, hip: [0, -33], lean: 14, head: -16, hN: [16, -4], hF: [18, -6], openF: 1, openN: 1, fF: [18, 0], fN: [-18, 0], glow: 1, e: 'out' },
      { t: 60, hip: [0, -33] }] },
    throw: { keys: [
      { t: 0, hip: [3, -35], lean: 20, hF: [24, -6], hN: [22, -2], openF: 1, openN: 1, e: 'out' },
      { t: 10, hip: [0, -34], lean: -6, head: -10, hF: [10, -18], hN: [8, -16], e: 'inOut' },
      { t: 20, hip: [-4, -32], lean: -34, head: 20, hF: [-6, -24], hN: [-8, -22], e: 'inOut' },
      { t: 26, hip: [-6, -26], lean: -50, head: 30, hF: [-20, -6], hN: [-22, -4], e: 'snap' },
      { t: 34, hip: [-6, -27], e: 'out' },
      { t: 54, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -35], lean: 20, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'out' },
      { t: 7, hip: [4, -35], e: 'linear' },
      { t: 27, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 12, hip: [0, -30], lean: 6, head: -10, fF: [20, 0], fN: [-20, 0], hF: [16, 4], hN: [14, 6], openF: 1, openN: 1, e: 'out' },
      { t: 26, hip: [0, -36], lean: -4, head: -18, hF: [8, -30], hN: [6, -32], eF: 1, eN: 1, e: 'outBack' },
      { t: 80, hip: [0, -36], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -38], lean: 0, head: 0, hF: [4, 18], hN: [0, 18], fF: [8, 0], fN: [-8, 0] },
      { t: 16, hip: [0, -30], lean: 10, head: -8, fF: [20, 0], fN: [-20, 0], hF: [14, 10], hN: [12, 12], e: 'inOut' },
      { t: 30, hip: [0, -35], lean: 10, hN: [14, 8], hF: [20, 6], fF: [16, 0], fN: [-17, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
