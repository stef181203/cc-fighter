'use strict';
// ---------------------------------------------------------------------------
// DARE — "The Moon". TEAM INDIGO. Element: MOON (silver moonlight).
// LOCKED: unlocked with the password on the select screen.
// Sheva's height, a touch bulkier, maxed out: fast, long and strong. A karate
// master of the knife-hand (shuto): blade-hand strikes, a flip kick and
// spinning moon blades.
// Ultimate: LUNAR ECLIPSE, the sky goes dark under an eclipse while he dashes
// back and forth through the opponent leaving crescent slashes, then drops a
// full-moon slash from above.
// ---------------------------------------------------------------------------
defineCharacter({
  id: 'dare',
  locked: true,
  name: 'DARE',
  title: 'THE MOON',
  team: { name: 'INDIGO', color: '#5a4fe0' },
  blurb: ['MAXED OUT.', 'BLADE HANDS AND', 'MOONLIGHT.'],
  stats: { power: 5, speed: 5, range: 5 },
  aura: '#b8bcff',
  stage: 'harbor',
  photo: { id: 'dare', crop: [36, 16, 190, 190] },
  physics: { hp: 1120, walkF: 4.3, walkB: 3.6, run: 7.4, jumpV: -10.0, jumpX: 4.5, backdash: 5.8, pushW: 13, throwRange: 54 },
  rig: { k: 1.19, headR: 5.8, torso: 27.5, upper: 17, fore: 16.5, thigh: 22.5, shin: 22.5 },
  ai: { reach: 84, ultRange: 220, throwBias: 0.06, projBias: 0.35, confirm: 'f' },
  head3d: {
    sex: 'm', size: 19, hair: 'short', hairline: 0.2, hairVolume: 0.055, beard: 'full', beardLen: 0.85, smile: true,
    jaw: 1.05, chin: 1.0, cheek: 1.1, brow: 1.1, nose: 1.1, lips: 1.0, neck: 0.15,
  },
  look: {
    skin: '#dca482',
    eyes: '#6a7a4a',
    hair: { style: 'short', color: '#2a1e18' },
    beard: { style: 'full', color: '#4a3424' },
    build: 'athleticM',
    // bright indigo gi with silver-white lapels and a silver belt
    // (Costa shares the INDIGO team: he wears the dark sleeveless gi with violet)
    gi: { color: '#5248de', trim: '#eceeff', sleeves: 'mid' },
    belt: { color: '#d4d8ee' },
  },
  // mirror-match palette: moon-white gi with indigo lapels and belt
  altLooks: [
    { gi: { color: '#e4e4ee', trim: '#5248de' }, belt: { color: '#4038b8' } },
  ],

  // deep karate stance, blade hands forward
  stance: { hip: [0, -40], lean: 6, head: -6, hN: [12, -2], hF: [24, -8], fN: [-17, 0], fF: [15, 0], openF: 1, openN: 1 },
  crouch: { hip: [1, -26], lean: 20, head: -14, fF: [15, 0], fN: [-15, 0] },

  moves: {
    L1: { name: 'SHUTO', startup: 3, active: 2, recovery: 7, dmg: 34, stun: 14, bstun: 10, stop: 7, push: 1.6, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 7.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hF: [10, -14], eF: 1, lean: 4 }, strike: { hip: [3, -40], lean: 12, head: -10, hF: [40, -8], openF: 1, hN: [10, -6], fF: [16, 0] } } },
    L2: { name: 'REVERSE SHUTO', startup: 4, active: 2, recovery: 9, dmg: 40, stun: 15, bstun: 11, stop: 7, push: 2, meter: 5, vel: [[1, 6, 2]],
      hit: { a: 'elN', b: 'haN', r: 7.5 }, chain: 'L3', cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-1, -40], lean: 4, hN: [0, -10], eN: 1 }, strike: { hip: [6, -39], lean: 22, head: -16, hN: [40, -6], openN: 1, hF: [6, -2], fF: [17, 0], fN: [-14, 0] } } },
    L3: { name: 'CRESCENT SLASH', startup: 7, active: 3, recovery: 17, dmg: 70, stun: 21, bstun: 12, stop: 10, push: 6.5, meter: 7, spin: [1, 6], vel: [[1, 7, 1.8]],
      hit: { a: 'elF', b: 'haF', r: 9 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'moon',
      anim: { windup: { hip: [-2, -40], lean: -4, hF: [-6, -16], eF: 1 }, strike: { hip: [5, -41], lean: 20, head: -14, hF: [42, -14], openF: 1, eF: -1, hN: [-8, -4], fF: [17, 0] } } },
    '6L': { name: 'LUNGE SHUTO', startup: 5, active: 3, recovery: 8, dmg: 38, stun: 15, bstun: 10, stop: 7, push: 1.8, meter: 4, vel: [[1, 7, 4]],
      hit: { a: 'elF', b: 'haF', r: 7.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], react: 'high',
      anim: { windup: { hip: [2, -39], lean: 14, hF: [10, -6], fF: [17, 0] }, strike: { hip: [10, -38], lean: 26, head: -16, hF: [42, -4], openF: 1, hN: [8, -6], fF: [22, 0], fN: [-12, 0] } } },
    '4L': { name: 'MOON GUARD', startup: 4, active: 3, recovery: 9, dmg: 38, stun: 14, bstun: 9, stop: 7, push: 3.5, meter: 4, vel: [[1, 9, -2.6]],
      hit: { a: 'elF', b: 'haF', r: 7.5 }, cancel: ['S', 'U'], react: 'high',
      anim: { windup: { hip: [-4, -41], lean: -6, hF: [-2, -12], eF: 1 }, strike: { hip: [-4, -41], lean: -2, head: -8, hF: [36, -16], eF: 1, openF: 1, hN: [8, -4], fF: [11, 0], fN: [-18, 0] } } },
    '2L': { name: 'LOW SPEAR HAND', startup: 3, active: 2, recovery: 8, dmg: 30, stun: 14, bstun: 10, stop: 6, push: 1.6, meter: 4, level: 'low', crouch: true,
      hit: { a: 'elF', b: 'haF', r: 6 }, chain: '2L', cancel: ['S', 'U'], react: 'body',
      anim: { windup: { hF: [10, 6] }, strike: { hip: [-1, -25], lean: 30, head: -12, hF: [42, 16], openF: 1, hN: [8, 2], fF: [16, 0], fN: [-14, 0] } } },
    H: { name: 'FULL MOON KICK', startup: 7, active: 3, recovery: 17, dmg: 102, stun: 21, bstun: 15, stop: 12, push: 6, meter: 8, spin: [2, 7],
      hit: { a: 'knN', b: 'toN', r: 7.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high', fx: 'moon',
      anim: { windup: { hip: [-1, -42], lean: -4, fN: [2, -28], tN: 30 }, strike: { hip: [-2, -45], lean: -32, head: 24, fN: [52, -60], tN: 0, fF: [3, 0], hF: [0, -16], hN: [-12, -2] } } },
    '6H': { name: 'MOONFALL FLIP', startup: 15, active: 3, recovery: 13, dmg: 94, stun: 20, bstun: 13, stop: 12, push: 4, meter: 8, level: 'high',
      hit: { a: 'knN', b: 'toN', r: 7.5 }, vel: [[3, 14, 3]], sfx: 'heavy', react: 'high', fx: 'moon',
      anim: { keys: [
        { t: 0, hip: [-1, -42], lean: -6, fN: [6, -20], e: 'out' },
        { t: 7, hip: [0, -52], lean: -30, rot: -140, fN: [20, -56], fF: [-6, -22], hF: [-4, 10], hN: [-8, 8], e: 'linear' },
        { t: 14, hip: [0, -52], rot: -300, e: 'linear' },
        { t: 15, hip: [6, -42], lean: 18, head: -12, rot: -360, fN: [42, -20], tN: 40, fF: [8, 0], hF: [12, -4], hN: [2, -2], e: 'snap' },
        { t: 18, rot: -360, fN: [42, -16], e: 'out' },
        { t: 31, reset: true, rot: -360, e: 'inOut' }] } },
    '4H': { name: 'HALF MOON', startup: 8, active: 4, recovery: 14, dmg: 92, stun: 20, bstun: 13, stop: 11, push: 7, meter: 7, vel: [[1, 12, -3]],
      hit: { a: 'knF', b: 'toF', r: 7 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high',
      anim: { windup: { hip: [-4, -45], lean: -10, fF: [6, -24], tF: 30 }, strike: { hip: [-4, -46], lean: -26, head: 14, fF: [42, -58], tF: -10, fN: [-18, -2], hF: [6, -14], hN: [-10, -6] } } },
    '2H': { name: 'NEW MOON SWEEP', startup: 7, active: 4, recovery: 19, dmg: 96, stun: 0, bstun: 14, stop: 11, push: 4, meter: 8, level: 'low', crouch: true, spin: [2, 10],
      hit: { a: 'knN', b: 'toN', r: 6 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body',
      anim: { windup: { hip: [0, -18], lean: 30, fN: [-16, 0], hF: [14, 6] }, strike: { hip: [-8, -14], lean: 44, head: -26, fN: [54, 0], tN: 0, fF: [-12, 0], hF: [10, 14], hN: [2, 12] } } },
    runL: { name: 'SHADOW STRIKE', startup: 4, active: 4, recovery: 13, dmg: 80, stun: 20, bstun: 12, stop: 11, push: 6, meter: 6, vel: [[0, 9, 6.4], [9, 14, 2]],
      hit: { a: 'elN', b: 'haN', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body', after: true, fx: 'moon',
      anim: { windup: { hip: [4, -38], lean: 24, hN: [-6, -8], eN: 1 }, strike: { hip: [10, -38], lean: 32, head: -22, hN: [44, -6], openN: 1, hF: [-6, 6], fF: [22, 0], fN: [-22, 0] } } },
    runH: { name: 'FLYING SIDE KICK', startup: 6, active: 10, recovery: 16, dmg: 88, stun: 0, bstun: 14, stop: 11, push: 5, meter: 7,
      vel: [[0, 16, 6.2], [16, 20, 1.5]], hit: { a: 'knF', b: 'toF', r: 8 }, kd: 1, launch: [3, -5], sfx: 'heavy', react: 'body',
      anim: { keys: [
        { t: 0, hip: [0, -38], lean: 10, fF: [12, -4], fN: [-14, 0], hF: [10, -4], hN: [4, -2] },
        { t: 6, hip: [0, -50], lean: -24, head: 10, fF: [48, -36], tF: 0, fN: [-6, -20], kN: 1, hF: [6, -14], hN: [-10, -6], e: 'snap' },
        { t: 16, hip: [0, -48], e: 'linear' },
        { t: 32, reset: true, e: 'inOut' }] } },
    jL: { name: 'AIR SHUTO', startup: 3, active: 8, recovery: 6, dmg: 46, stun: 15, bstun: 11, stop: 8, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7 }, react: 'high',
      anim: { windup: { hF: [4, -12], eF: 1 }, strike: { hip: [0, -46], lean: 22, head: -14, hF: [36, 8], openF: 1, hN: [6, -4], fF: [8, -18], fN: [-4, -24] } } },
    jH: { name: 'MOON ARC KICK', startup: 5, active: 8, recovery: 8, dmg: 96, stun: 19, bstun: 14, stop: 11, push: 3.5, meter: 7, level: 'high', air: true,
      hit: { a: 'knN', b: 'toN', r: 7.5 }, sfx: 'heavy', react: 'high',
      anim: { windup: { fN: [6, -28], tN: 30 }, strike: { hip: [0, -48], lean: -30, head: 16, fN: [46, -40], tN: 0, fF: [-4, -30], hF: [4, -14], hN: [-8, -6] } } },
    j2H: { name: 'CRESCENT DIVE', startup: 4, active: 30, recovery: 4, dmg: 84, stun: 18, bstun: 12, stop: 10, push: 4, meter: 6, level: 'high', air: true,
      dive: { frame: 4, vx: 4, vy: 9 }, hit: { a: 'knN', b: 'toN', r: 7.5 }, landRec: 7, sfx: 'heavy', react: 'high', fx: 'moon',
      anim: { windup: { lean: -10, fN: [8, -32] }, strike: { hip: [0, -46], lean: -6, head: 8, fN: [22, 12], tN: 90, fF: [-8, -30], hF: [6, -14], hN: [-10, -8] } } },
    // ---- specials: moon ------------------------------------------------------------------
    proj: { name: 'MOON BLADE', type: 'special', startup: 10, active: 1, recovery: 20, meter: 6, sfx: 'proj',
      proj: { frame: 10, from: 'haF', speed: 6.6, dmg: 80, chip: 12, stun: 21, bstun: 15, stop: 9, push: 4, kind: 'moon', color: '#c9ccff', w: 22, h: 22 },
      anim: { keys: [
        { t: 0, hip: [-3, -40], lean: -12, head: 4, hF: [-10, -14], openF: 1, eF: 1, fF: [15, 0], fN: [-16, 0], e: 'out' },
        { t: 9, hip: [-4, -40], lean: -16, e: 'inOut' },
        { t: 10, hip: [6, -40], lean: 20, head: -14, hF: [40, 4], openF: 1, hN: [6, -4], fF: [18, 0], fN: [-16, 0], e: 'snap' },
        { t: 18, hip: [6, -40], e: 'out' },
        { t: 30, reset: true, e: 'inOut' }] } },
    rush: { name: 'LUNAR DASH', type: 'special', startup: 5, active: 12, recovery: 18, dmg: 118, chip: 14, stun: 0, bstun: 14, stop: 13, push: 3, meter: 10,
      hit: { a: 'elF', b: 'haF', r: 9 }, vel: [[2, 5, 6], [5, 17, 11], [17, 21, 2]], kd: 1, launch: [4.4, -5], after: true, fx: 'moon',
      cancel: ['U'], react: 'body',
      anim: { keys: [
        { t: 0, hip: [-2, -38], lean: 30, head: -18, hF: [-10, 2], hN: [-6, 4], fN: [-20, 0], fF: [11, 0], e: 'out' },
        { t: 4, hip: [-3, -37], e: 'inOut' },
        { t: 5, hip: [8, -39], lean: 30, head: -22, hF: [42, -6], openF: 1, hN: [-6, 6], fF: [20, 0], fN: [-22, 0], e: 'snap' },
        { t: 17, hip: [8, -39], e: 'linear' },
        { t: 36, reset: true, e: 'inOut' }] } },
    rise: { name: 'RISING CRESCENT', type: 'special', startup: 3, active: 12, recovery: 36, dmg: 128, chip: 14, stun: 0, bstun: 17, stop: 13, push: 3, meter: 10,
      hit: { a: 'knN', b: 'toN', r: 9 }, invuln: [1, 9], jump: { frame: 3, vx: 1.2, vy: -9.6 }, landRec: 13, kd: 1, launch: [2, -9],
      cancel: ['U'], react: 'high', fx: 'moon',
      anim: { keys: [
        { t: 0, hip: [0, -30], lean: 20, head: -12, fN: [-12, 0], fF: [12, 0], hF: [10, 4], hN: [4, 2], e: 'out' },
        { t: 3, hip: [0, -48], lean: -20, head: 12, fN: [20, -70], tN: -20, fF: [-4, -12], hF: [4, -20], hN: [-10, -4], e: 'snap' },
        { t: 10, rot: -200, fN: [10, -40], e: 'linear' },
        { t: 16, rot: -360, fN: [6, -24], fF: [-4, -18], lean: 4, e: 'out' },
        { t: 30, rot: -360, fF: [8, -6], fN: [-8, -3], hF: [14, -10], hN: [6, -12], e: 'inOut' }] } },
    // ---- ultimate: eclipse + dashing crescent slashes ------------------------------------------
    ult: { name: 'LUNAR ECLIPSE', type: 'super', behavior: 'rushCinematic', cine: 'eclipse',
      startup: 4, active: 20, recovery: 24, dmg: 0, chip: 45, bstun: 22, stop: 4, push: 5, meter: 0,
      hit: { a: 'elF', b: 'haF', r: 13 }, invuln: [1, 16], vel: [[2, 22, 9.6], [22, 26, 2]], after: true, react: 'body', fx: 'moon',
      anim: { keys: [
        { t: 0, hip: [-2, -36], lean: 26, head: -16, hF: [-10, 2], hN: [-6, 4], fN: [-20, 0], fF: [11, 0], glow: 1, e: 'out' },
        { t: 3, hip: [-3, -35], e: 'inOut' },
        { t: 4, hip: [8, -39], lean: 30, head: -22, hF: [42, -6], openF: 1, hN: [-6, 6], fF: [20, 0], fN: [-22, 0], e: 'snap' },
        { t: 24, hip: [8, -39], e: 'linear' },
        { t: 48, reset: true, e: 'inOut' }] } },
  },

  // throw: overhead moonsault toss
  throw: {
    name: 'MOONSAULT TOSS', len: 50,
    def: [
      { t: 0, dx: 28, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 10, dy: -44, anim: 'liftHold' },
      { t: 20, dx: -24, dy: -26, anim: 'thrownHold' },
    ],
    hits: [{ t: 12, dmg: 40, spark: 'light' }, { t: 22, dmg: 96, spark: 'heavy', release: { vx: -6.4, vy: -4.6, behind: true } }],
  },

  cine: {
    eclipse: {
      anim: 'eclipseCine', len: 104, moveX: true, holdFixed: true,
      self: [
        { t: 0, dx: 0 }, { t: 4, dx: 78 }, { t: 8, dx: 78 }, { t: 12, dx: -6 }, { t: 16, dx: -6 }, { t: 20, dx: 78 }, { t: 24, dx: 78 },
        { t: 28, dx: -6 }, { t: 32, dx: -6 }, { t: 36, dx: 78 }, { t: 40, dx: 78 },
        { t: 46, dx: 40, dy: -62 }, { t: 54, dx: 38, dy: -88 }, { t: 58, dx: 38, dy: -88 }, { t: 62, dx: 32, dy: 0 }],
      fx: { kind: 'moon', from: 0, to: 92 },
      hold: [{ t: 0, dx: 0, dy: 0, anim: 'hitHigh' }, { t: 40, dx: 0, dy: 0 }, { t: 46, dx: 0, dy: -34, anim: 'airHit' }, { t: 58, dx: 0, dy: -44 }, { t: 62, dx: 0, dy: -10 }],
      hits: [
        { t: 2, dmg: 30, react: 'hitHigh', slash: true }, { t: 10, dmg: 30, react: 'hitBody', slash: true }, { t: 18, dmg: 30, react: 'hitHigh', slash: true },
        { t: 26, dmg: 30, react: 'hitBody', slash: true }, { t: 34, dmg: 30, react: 'hitHigh', slash: true },
        { t: 46, dmg: 34, react: 'airHit', spark: 'heavy', slash: true },
        { t: 62, dmg: 250, final: true, launch: [2.2, 8.5], spark: 'super', quake: true, slash: true, react: 'airHit' },
      ],
    },
  },

  anims: {
    // dash-slashes (he turns to face the opponent after every pass), a rising slash and a full-moon drop
    eclipseCine: { keys: [
      { t: 0, hip: [8, -38], lean: 30, head: -20, hF: [42, -6], openF: 1, hN: [-8, 6], fF: [20, 0], fN: [-22, 0], glow: 1, e: 'snap' },
      { t: 6, hip: [2, -40], lean: 6, hF: [16, -24], eF: 1, hN: [10, -4], e: 'out' },
      { t: 9, hip: [8, -38], lean: 30, hF: [42, -2], eF: -1, e: 'snap' },
      { t: 14, hip: [2, -40], lean: 6, hF: [16, -24], eF: 1, e: 'out' },
      { t: 17, hip: [8, -38], lean: 30, hF: [42, -10], eF: -1, e: 'snap' },
      { t: 22, hip: [2, -40], lean: 6, hF: [16, -24], eF: 1, e: 'out' },
      { t: 25, hip: [8, -38], lean: 30, hF: [42, -2], eF: -1, e: 'snap' },
      { t: 30, hip: [2, -40], lean: 6, hF: [16, -24], eF: 1, e: 'out' },
      { t: 33, hip: [8, -38], lean: 30, hF: [42, -8], eF: -1, e: 'snap' },
      { t: 42, hip: [0, -30], lean: 20, hF: [10, 6], hN: [4, 4], e: 'out' },
      { t: 46, hip: [0, -48], lean: -10, head: 6, hF: [20, -40], eF: 1, fN: [10, -30], fF: [-6, -16], e: 'snap' },
      { t: 54, hip: [0, -46], lean: 6, rot: -180, hF: [14, -24], fN: [6, -28], fF: [8, -24], e: 'linear' },
      { t: 60, hip: [0, -46], rot: -360, hF: [8, -40], eF: 1, e: 'out' },
      { t: 62, hip: [6, -36], lean: 36, head: -14, rot: -360, hF: [40, 10], eF: -1, openF: 1, fF: [16, 0], fN: [-16, 0], e: 'snap' },
      { t: 70, hip: [6, -30], lean: 30, rot: -360, e: 'out' },
      { t: 86, hip: [4, -32], rot: -360, glow: 0, e: 'inOut' },
      { t: 104, reset: true, rot: -360, e: 'inOut' }] },
    ultPose: { keys: [
      { t: 0, hip: [0, -41], lean: 2, hF: [10, -12], hN: [8, -8], openF: 1, openN: 1, e: 'out' },
      { t: 12, hip: [0, -36], lean: 10, head: -12, hF: [4, -36], eF: 1, hN: [22, -4], openF: 1, openN: 1, fF: [18, 0], fN: [-18, 0], glow: 1, e: 'out' },
      { t: 60, hip: [0, -36] }] },
    throw: { keys: [
      { t: 0, hip: [3, -40], lean: 16, hF: [28, -6], hN: [26, -2], openF: 1, openN: 1, e: 'out' },
      { t: 10, hip: [0, -42], lean: -6, head: -12, hF: [10, -28], hN: [8, -30], eF: 1, eN: 1, e: 'out' },
      { t: 20, hip: [-4, -40], lean: -28, head: 18, hF: [-14, -20], hN: [-16, -18], e: 'inOut' },
      { t: 22, hip: [-6, -38], lean: -34, head: 22, hF: [-24, -8], hN: [-26, -6], e: 'snap' },
      { t: 50, reset: true, e: 'inOut' }] },
    throwWhiff: { keys: [
      { t: 0, hip: [3, -40], lean: 16, hF: [30, -6], hN: [28, -2], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [4, -40], e: 'linear' },
      { t: 22, reset: true, e: 'inOut' }] },
    victory: { keys: [
      { t: 0, e: 'linear' },
      { t: 10, hip: [0, -36], lean: 14, head: -12, hF: [18, -10], hN: [10, -6], openF: 1, openN: 1, e: 'out' },
      { t: 24, hip: [0, -44], lean: 0, head: -10, fF: [6, 0], fN: [-6, 0], hF: [2, -18], hN: [4, -16], eF: 1, eN: 1, e: 'outBack' },
      { t: 80, hip: [0, -44], e: 'inOut' }] },
    intro: { keys: [
      { t: 0, hip: [0, -44], lean: 0, head: 0, hF: [4, -14], hN: [2, -16], eF: 1, eN: 1, openF: 1, openN: 1, fF: [4, 0], fN: [-4, 0] },
      { t: 20, hip: [0, -44], lean: 10, head: 6, e: 'inOut' },
      { t: 32, hip: [0, -40], lean: 6, hN: [12, -2], hF: [24, -8], fF: [15, 0], fN: [-17, 0], e: 'outBack' },
      { t: 60, reset: true }] },
  },
});
