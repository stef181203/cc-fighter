'use strict';
// ---------------------------------------------------------------------------
// KIRA — "Storm Kickboxer". Fast, long legs, rushdown with flashy kicks.
// ---------------------------------------------------------------------------
const CHARS = {};

CHARS.kira = (() => {
  const S = poseClone(BASE_POSE);
  const C = poseMerge(S, { hip: [1, -25], lean: 20, head: -16, fF: [13, 0], fN: [-13, 0] });

  const def = {
    id: 'kira',
    name: 'KIRA',
    title: 'STORM KICKBOXER',
    blurb: ['FAST AND AGILE.', 'LONG KICKS, QUICK', 'RUSH-DOWN COMBOS.'],
    stats: { power: 3, speed: 5, range: 4 },
    rig: { k: 1.0, torso: 28, upper: 15, fore: 14.5, thigh: 22, shin: 22, foot: 6.5, headR: 6.6 },
    hp: 1000,
    walkF: 2.5, walkB: 2.0, jumpV: -9.2, jumpX: 3.2, dashF: 4.6, dashB: 4.4, pushW: 12, throwRange: 46,
    aura: '#5ff2e0',
    palettes: [
      { skin: '#f2c29b', hair: '#2d2547', top: '#1fb4a5', pants: '#2c2e48', wrap: '#f1ece2', belt: '#e8b33c', band: '#e5414b', eye: '#1a1020' },
      { skin: '#e8b48a', hair: '#ece4d4', top: '#d6407e', pants: '#3a1f4f', wrap: '#ffe9b0', belt: '#8fe3ff', band: '#38c0e8', eye: '#1a1020' },
    ],
    stance: S, crouchStance: C,
    chains: [
      { anchor: (J, hp) => hp(-6.2, 3.4), n: 7, seg: 4.2, grav: 0.3, damp: 0.86, drift: 0.13 },   // ponytail
      { anchor: (J, hp) => hp(-6.4, 3.0), n: 4, seg: 3.4, grav: 0.2, damp: 0.86, drift: 0.2 },   // headband tails
    ],
  };

  // --- Moves ----------------------------------------------------------------
  def.moves = {
    L1: { name: 'JAB', startup: 4, active: 2, recovery: 7, dmg: 28, stun: 14, bstun: 10, stop: 7, push: 1.6, meter: 4,
      hit: { a: 'elF', b: 'haF', r: 6.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], sfx: 'light', react: 'high' },
    L2: { name: 'CROSS', startup: 5, active: 2, recovery: 10, dmg: 32, stun: 16, bstun: 11, stop: 7, push: 2.0, meter: 5, vel: [[1, 6, 1.8]],
      hit: { a: 'elN', b: 'haN', r: 6.5 }, chain: 'L3', cancel: ['S', 'U'], sfx: 'light', react: 'high' },
    L3: { name: 'HIGH SIDE KICK', startup: 8, active: 3, recovery: 16, dmg: 55, stun: 21, bstun: 14, stop: 10, push: 6.5, meter: 7, vel: [[1, 8, 1.2]],
      hit: { a: 'knN', b: 'toN', r: 6 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high' },
    cL: { name: 'LOW KICK', startup: 4, active: 2, recovery: 9, dmg: 24, stun: 14, bstun: 10, stop: 6, push: 1.6, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 4.5 }, chain: 'cL', cancel: ['S', 'U'], sfx: 'light', react: 'body' },
    sH: { name: 'CRESCENT KICK', startup: 8, active: 3, recovery: 18, dmg: 80, stun: 21, bstun: 15, stop: 11, push: 6, meter: 8,
      hit: { a: 'knN', b: 'toN', r: 6.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'high' },
    cH: { name: 'SWEEP', startup: 8, active: 3, recovery: 21, dmg: 70, stun: 0, bstun: 14, stop: 10, push: 4, meter: 8, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 5.5 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body' },
    fH: { name: 'AXE KICK', startup: 17, active: 3, recovery: 14, dmg: 66, stun: 19, bstun: 13, stop: 11, push: 4, meter: 8, level: 'high',
      hit: { a: 'knN', b: 'toN', r: 7 }, vel: [[5, 16, 2.6]], sfx: 'heavy', react: 'high' },
    jL: { name: 'AIR PUNCH', startup: 4, active: 8, recovery: 6, dmg: 40, stun: 15, bstun: 11, stop: 8, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 6 }, sfx: 'light', react: 'high' },
    jH: { name: 'FLYING KICK', startup: 6, active: 8, recovery: 8, dmg: 72, stun: 19, bstun: 14, stop: 10, push: 3.5, meter: 7, level: 'high', air: true,
      hit: { a: 'knF', b: 'toF', r: 7 }, sfx: 'heavy', react: 'high' },
    proj: { name: 'GALE CRESCENT', type: 'special', startup: 13, active: 1, recovery: 26, meter: 6, sfx: 'proj',
      proj: { frame: 13, from: 'haF', speed: 4.8, dmg: 70, chip: 10, stun: 20, bstun: 15, stop: 8, push: 4, kind: 'crescent', color: '#5ff2e0', w: 18, h: 22 } },
    rush: { name: 'GALE RUSH', type: 'special', startup: 7, active: 12, recovery: 18, dmg: 92, chip: 12, stun: 0, bstun: 16, stop: 12, push: 6, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 8 }, vel: [[3, 7, 5], [7, 19, 8.5], [19, 24, 2]], kd: 1, launch: [4.2, -4.6], after: true,
      cancel: ['U'], sfx: 'heavy', react: 'body' },
    rise: { name: 'CYCLONE RISE', type: 'special', startup: 3, active: 12, recovery: 40, dmg: 62, chip: 10, stun: 0, bstun: 16, stop: 10, push: 3, meter: 10,
      hit: { a: 'knN', b: 'toN', r: 8 }, multi: { count: 2, gap: 6 }, invuln: [1, 8], jump: { frame: 3, vx: 1.8, vy: -8.6 }, landRec: 12,
      kd: 1, launch: [2.2, -7.8], cancel: ['U'], sfx: 'heavy', react: 'high' },
    U: { name: 'TEMPEST FURY', type: 'super', startup: 4, active: 22, recovery: 26, dmg: 0, chip: 40, bstun: 22, stop: 4, push: 5, meter: 0,
      hit: { a: 'chest', b: 'haN', r: 11 }, invuln: [1, 14], vel: [[3, 26, 10.5], [26, 32, 3]], after: true, cine: 'kiraCine', sfx: 'heavy', react: 'body' },
  };

  def.throwScript = {
    name: 'SPIN TOSS', len: 48,
    def: [
      { t: 0, dx: 30, dy: 0, anim: 'thrownHold' },
      { t: 10, dx: 28, dy: -2, anim: 'hitBody' },
      { t: 22, dx: 26, dy: -6, anim: 'thrownHold' },
    ],
    hits: [{ t: 10, dmg: 40, spark: 'light' }, { t: 26, dmg: 80, spark: 'heavy', release: { vx: 6.4, vy: -6.2 } }],
  };

  def.cine = {
    kiraCine: {
      len: 100, hold: [38, 0],
      hits: [
        { t: 3, dmg: 26, react: 'hitHigh' }, { t: 8, dmg: 26, react: 'hitBody' }, { t: 13, dmg: 26, react: 'hitHigh' },
        { t: 18, dmg: 26, react: 'hitBody' }, { t: 23, dmg: 28, react: 'hitHigh' }, { t: 28, dmg: 28, react: 'hitBody' },
        { t: 35, dmg: 30, react: 'hitHigh' },
        { t: 58, dmg: 140, react: 'airHit', final: true, launch: [3.2, -10.5], spark: 'super' },
      ],
      jump: { t: 56, vx: 1.2, vy: -9 },
    },
  };

  // --- Animations --------------------------------------------------------------
  def.buildAnims = function (A) {
    const m = def.moves;
    A.L1 = makeAnim(S, strikeKeys(m.L1,
      { hF: [8, -6], lean: 6 },
      { hip: [3, -41], lean: 14, head: -12, hF: [30, -5], hN: [8, -10], fF: [14, 0] }));
    A.L2 = makeAnim(S, strikeKeys(m.L2,
      { hip: [-1, -41], lean: 4, hN: [2, -6], hF: [10, -8] },
      { hip: [6, -40], lean: 22, head: -18, hN: [32, -4], hF: [6, -2], fF: [15, 0], fN: [-11, 0] }));
    A.L3 = makeAnim(S, strikeKeys(m.L3,
      { hip: [-2, -43], lean: -6, head: -2, fN: [4, -26], tN: 30, hF: [10, -10], hN: [2, -8] },
      { hip: [-3, -44], lean: -26, head: 20, fN: [44, -62], tN: -10, fF: [2, 0], hF: [4, -14], hN: [-10, -4] },
      { fN: [42, -60], lean: -24 }));
    A.cL = makeAnim(C, strikeKeys(m.cL,
      { fF: [10, -3], hip: [0, -25] },
      { hip: [-3, -24], lean: 8, head: -10, fF: [40, -2], tF: 0, fN: [-13, 0], hF: [10, -8] }));
    A.sH = makeAnim(S, strikeKeys(m.sH,
      { hip: [-1, -42], lean: -4, fN: [2, -28], tN: 40, hF: [12, -12], hN: [0, -6] },
      { hip: [0, -44], lean: -32, head: 26, fN: [44, -70], tN: 20, fF: [3, 0], hF: [0, -16], hN: [-12, -2] },
      { fN: [40, -64], lean: -28 }));
    A.cH = makeAnim(C, strikeKeys(m.cH,
      { hip: [0, -20], lean: 28, fN: [-16, 0], hF: [14, 4] },
      { hip: [-6, -17], lean: 38, head: -26, fN: [46, -1], tN: 0, fF: [-12, 0], hF: [10, 14], hN: [2, 12] },
      { fN: [44, -1] }));
    A.fH = makeAnim(S, [
      { t: 0, hip: [-1, -42], lean: -4, fN: [6, -30], tN: 20, e: 'out' },
      { t: 8, hip: [-2, -44], lean: -14, head: 6, fN: [16, -82], tN: -40, hF: [6, -12], hN: [-6, -8], e: 'out' },
      { t: 16, hip: [0, -45], lean: -16, fN: [20, -84], e: 'inOut' },
      { t: 17, hip: [6, -42], lean: 18, head: -12, fN: [38, -22], tN: 40, fF: [8, 0], hF: [12, -4], hN: [2, -2], e: 'snap' },
      { t: 20, fN: [38, -18], e: 'out' },
      { t: 34, reset: true, e: 'inOut' },
    ]);
    const AB = A.airBase;
    A.jL = makeAnim(AB, strikeKeys(m.jL,
      { hF: [4, -10], lean: 2 },
      { hip: [0, -44], lean: 22, head: -14, hF: [26, 10], hN: [6, -4], fF: [8, -16], fN: [-4, -22] }));
    A.jH = makeAnim(AB, strikeKeys(m.jH,
      { fF: [6, -26], lean: 0 },
      { hip: [0, -46], lean: -12, head: 4, fF: [38, -26], tF: 30, fN: [-4, -34], hF: [2, -12], hN: [-8, -4] }));
    A.proj = makeAnim(S, [
      { t: 0, hip: [-3, -40], lean: -10, head: 4, hF: [-10, 6], hN: [-12, 2], fF: [14, 0], fN: [-14, 0], e: 'out' },
      { t: 12, hip: [-4, -38], lean: -14, e: 'inOut' },
      { t: 13, hip: [7, -39], lean: 20, head: -16, hF: [28, -4], hN: [26, 0], fF: [17, 0], fN: [-14, 0], openF: 1, openN: 1, e: 'snap' },
      { t: 22, hip: [6, -39], e: 'out' },
      { t: 40, reset: true, e: 'inOut' },
    ]);
    A.rush = makeAnim(S, [
      { t: 0, hip: [-2, -36], lean: 30, head: -20, fN: [-18, 0], fF: [10, 0], hN: [-4, 2], hF: [14, -6], e: 'out' },
      { t: 6, hip: [-3, -35], e: 'inOut' },
      { t: 7, hip: [6, -37], lean: 28, head: -22, hN: [33, -4], hF: [-4, 6], fF: [18, 0], fN: [-20, 0], e: 'snap' },
      { t: 19, hip: [6, -38], e: 'linear' },
      { t: 37, reset: true, e: 'inOut' },
    ]);
    A.rise = makeAnim(S, [
      { t: 0, hip: [0, -30], lean: 18, head: -12, fN: [-10, 0], fF: [10, 0], hF: [10, 4], hN: [4, 2], e: 'out' },
      { t: 3, hip: [0, -46], lean: -14, head: 10, fN: [22, -72], tN: -30, fF: [-4, -10], hF: [4, -24], hN: [-10, -2], e: 'snap' },
      { t: 8, rot: -120, e: 'linear' },
      { t: 15, rot: -330, fN: [8, -26], fF: [-2, -16], lean: 4, e: 'linear' },
      { t: 19, rot: -360, fN: [-4, -18], fF: [8, -22], tN: 30, hF: [12, -12], hN: [6, -14], head: -4, e: 'out' },
      { t: 30, fF: [8, -6], fN: [-8, -3], e: 'inOut' },
    ]);
    A.ultPose = makeAnim(S, [
      { t: 0, hip: [0, -42], lean: 2, hF: [8, -12], hN: [8, -10], head: -2, e: 'out' },
      { t: 16, hip: [0, -35], lean: 14, head: -18, hF: [-14, 4], hN: [-16, 6], fF: [16, 0], fN: [-16, 0], glow: 1, e: 'out' },
      { t: 60, hip: [0, -35] },
    ]);
    A.U = makeAnim(S, [
      { t: 0, hip: [0, -36], lean: 28, hF: [-10, 4], hN: [-14, 6], fN: [-18, 0], fF: [12, 0], glow: 1, e: 'out' },
      { t: 3, hip: [6, -38], lean: 32, head: -24, hN: [30, -6], hF: [-8, 4], fF: [18, -4], fN: [-22, 0], e: 'snap' },
      { t: 27, hip: [6, -38], e: 'linear' },
      { t: 52, reset: true, e: 'inOut' },
    ]);
    // Cinematic flurry
    const pN = { hip: [5, -40], lean: 20, head: -16, hN: [30, -6], hF: [6, -6], fF: [15, 0], fN: [-12, 0] };
    const pF = { hip: [5, -40], lean: 16, head: -14, hF: [30, -2], hN: [6, -10], fF: [15, 0], fN: [-12, 0] };
    const pK = { hip: [0, -44], lean: -14, head: 10, fN: [36, -50], tN: 0, fF: [2, 0], hF: [6, -12], hN: [-8, -4] };
    const keys = [{ t: 0, ...pF }];
    const seq = [pN, pF, pK, pN, pF, pN];
    let t = 0;
    seq.forEach((p, i) => { t = 3 + i * 5; keys.push({ t: t - 2, reset: true, ...p, hN: [6, -8], hF: [8, -6], e: 'out' }); keys.push({ t, reset: true, ...p, e: 'snap' }); });
    keys.push({ t: 33, reset: true, hip: [-2, -42], lean: -4, fN: [6, -30], tN: 30, hF: [12, -10], e: 'out' });
    keys.push({ t: 35, reset: true, hip: [-2, -44], lean: -30, head: 24, fN: [46, -66], tN: 10, fF: [3, 0], hF: [0, -16], hN: [-12, -2], e: 'snap' });
    keys.push({ t: 46, reset: true, hip: [0, -26], lean: 22, head: -18, glow: 1, e: 'inOut' });
    keys.push({ t: 55, hip: [0, -24], e: 'linear' });
    keys.push({ t: 58, reset: true, hip: [0, -46], lean: -14, head: 10, fN: [20, -74], tN: -30, fF: [-4, -10], hF: [4, -24], hN: [-10, -2], glow: 1, e: 'snap' });
    keys.push({ t: 66, rot: -180, e: 'linear' });
    keys.push({ t: 74, rot: -360, fN: [-4, -18], fF: [8, -22], tN: 30, hF: [12, -12], hN: [6, -14], head: -4, glow: 0, e: 'out' });
    keys.push({ t: 84, fF: [8, -6], fN: [-8, -3], e: 'inOut' });
    A.kiraCine = makeAnim(S, keys);
    A.throw = makeAnim(S, [
      { t: 0, hip: [3, -40], lean: 16, hF: [24, -4], hN: [24, 0], openF: 1, openN: 1, e: 'out' },
      { t: 5, hip: [2, -42], lean: 10, hF: [18, -6], hN: [18, -2], e: 'out' },
      { t: 10, hip: [2, -43], lean: 4, fN: [18, -32], tN: 30, e: 'snap' },
      { t: 16, fN: [-13, 0], tN: 0, lean: -6, e: 'inOut' },
      { t: 22, hip: [-4, -40], lean: -22, head: 12, hF: [10, -2], hN: [8, 0], e: 'inOut' },
      { t: 26, hip: [6, -40], lean: 30, head: -18, hF: [30, -10], hN: [28, -6], fF: [16, 0], e: 'snap' },
      { t: 48, reset: true, e: 'inOut' },
    ]);
    A.throwWhiff = makeAnim(S, [
      { t: 0, hip: [3, -40], lean: 16, hF: [26, -4], hN: [24, 0], openF: 1, openN: 1, e: 'out' },
      { t: 6, hip: [4, -40], e: 'linear' },
      { t: 24, reset: true, e: 'inOut' },
    ]);
    A.victory = makeAnim(S, [
      { t: 0, e: 'linear' },
      { t: 8, hip: [0, -34], lean: 18, head: -14, hF: [10, 4], hN: [4, 6], e: 'out' },
      { t: 20, hip: [0, -44], lean: -2, head: -12, fF: [8, 0], fN: [-10, 0], hF: [6, -32], hN: [4, 8], eF: 1, e: 'outBack' },
      { t: 50, hip: [0, -43], e: 'inOut' },
      { t: 80, hip: [0, -44], e: 'inOut' },
    ]);
    A.intro = makeAnim(S, [
      { t: 0, hip: [0, -44], lean: 0, head: 0, hF: [2, 22], hN: [-2, 22], fF: [6, 0], fN: [-6, 0] },
      { t: 20, hip: [0, -44], lean: 0, head: -6, e: 'linear' },
      { t: 30, hip: [0, -37], lean: 14, head: -10, fF: [14, 0], fN: [-14, 0], hF: [20, -12], hN: [10, -6], e: 'out' },
      { t: 38, hip: [0, -41], lean: 10, hF: [16, -6], hN: [9, -9], fF: [12, 0], fN: [-13, 0], e: 'outBack' },
      { t: 60, reset: true },
    ]);
  };

  // --- Rendering -----------------------------------------------------------------
  def.draw = function (buf, J, P, f) {
    const up = J.hup, fw = J.hfwd, hd = J.head, pose = J.pose;
    const hp = (fx, ux) => [hd[0] + fw[0] * fx + up[0] * ux, hd[1] + fw[1] * fx + up[1] * ux];
    const tl = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1;
    const pr = [-(J.neck[1] - J.hip[1]) / tl, (J.neck[0] - J.hip[0]) / tl];

    // ponytail + headband tails (behind)
    const tail = f.chainLocal(0);
    if (tail) {
      const prims = [];
      for (let i = 0; i < tail.length - 1; i++) {
        const r0 = 3.6 - i * 0.4, r1 = 3.6 - (i + 1) * 0.4;
        prims.push([tail[i][0], tail[i][1], tail[i + 1][0], tail[i + 1][1], r0, r1, P.hair]);
      }
      rasterGroup(buf, prims);
    }
    const band = f.chainLocal(1);
    if (band) {
      const prims = [];
      for (let i = 0; i < band.length - 1; i++) prims.push([band[i][0], band[i][1], band[i + 1][0], band[i + 1][1], 1.2, 1.0, P.band]);
      rasterGroup(buf, prims);
    }
    // far arm
    const fist = (h, e, r, ramp, open) => {
      if (!open) return [h[0], h[1], h[0], h[1], r, r, ramp];
      const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1;
      return [h[0], h[1], h[0] + dx / l * 3, h[1] + dy / l * 3, r * 0.8, r * 0.65, ramp];
    };
    rasterGroup(buf, [
      [J.shF[0], J.shF[1], J.elF[0], J.elF[1], 3.4, 3.0, P.skinD],
      [J.elF[0], J.elF[1], J.haF[0], J.haF[1], 3.0, 2.8, P.skinD],
      fist(J.haF, J.elF, 3.7, P.wrapD, pose.openF),
    ]);
    // far leg
    rasterGroup(buf, [
      [J.hipF[0], J.hipF[1], J.knF[0], J.knF[1], 5.4, 4.4, P.pantsD],
      [J.knF[0], J.knF[1], J.anF[0], J.anF[1], 4.4, 3.4, P.pantsD],
      [J.anF[0], J.anF[1], J.toF[0], J.toF[1], 2.7, 2.2, P.wrapD],
    ]);
    // torso
    rasterGroup(buf, [
      [J.hip[0], J.hip[1], J.hip[0], J.hip[1], 6.6, 6.6, P.pants],
      [J.pelvis[0], J.pelvis[1], J.chest[0], J.chest[1], 6.0, 8.0, P.top],
      [J.shN[0], J.shN[1], J.shF[0], J.shF[1], 4.2, 4.2, P.top],
    ]);
    rasterGroup(buf, [[J.pelvis[0] - pr[0] * 6, J.pelvis[1] - pr[1] * 6, J.pelvis[0] + pr[0] * 6, J.pelvis[1] + pr[1] * 6, 1.6, 1.6, P.belt]]);
    // head
    rasterGroup(buf, [
      [J.neck[0], J.neck[1], ...hp(0, -3), 2.6, 2.6, P.skin],
      [hd[0], hd[1], hd[0], hd[1], 6.6, 6.6, P.skin],
      [...hp(3.6, -2.6), ...hp(5.4, -2.2), 1.6, 1.4, P.skin],
    ]);
    rasterGroup(buf, [
      [...hp(-2.6, 2.8), ...hp(-3.8, -1.4), 5.6, 4.4, P.hair],
      [...hp(0.5, 4.6), ...hp(4.2, 3.6), 2.6, 1.6, P.hair],
    ]);
    rasterGroup(buf, [[...hp(-5.8, 3.0), ...hp(5.6, 2.8), 1.1, 1.1, P.band]]);
    const eye = hp(3.7, -0.4);
    rasterPx(buf, eye[0], eye[1], P.eye);
    const ey2 = hp(3.7, 0.7);
    rasterPx(buf, ey2[0], ey2[1], P.eye);
    const brow = hp(3.2, 1.9);
    rasterPx(buf, brow[0], brow[1], P.hair.out);
    if (pose.face) { const m = hp(4.6, -3.6); rasterPx(buf, m[0], m[1], P.eye); }
    // near leg
    rasterGroup(buf, [
      [J.hipN[0], J.hipN[1], J.knN[0], J.knN[1], 5.6, 4.6, P.pants],
      [J.knN[0], J.knN[1], J.anN[0], J.anN[1], 4.6, 3.5, P.pants],
      [J.anN[0], J.anN[1], J.toN[0], J.toN[1], 2.8, 2.3, P.wrap],
    ]);
    const ankle = (a, kn) => [lerp(kn[0], a[0], 0.78), lerp(kn[1], a[1], 0.78)];
    const an = ankle(J.anN, J.knN);
    rasterGroup(buf, [[an[0], an[1], J.anN[0], J.anN[1], 3.4, 3.2, P.wrap]]);
    // near arm
    const wr = [lerp(J.elN[0], J.haN[0], 0.55), lerp(J.elN[1], J.haN[1], 0.55)];
    rasterGroup(buf, [
      [J.shN[0], J.shN[1], J.elN[0], J.elN[1], 3.6, 3.2, P.skin],
      [J.elN[0], J.elN[1], J.haN[0], J.haN[1], 3.2, 2.9, P.skin],
      [wr[0], wr[1], J.haN[0], J.haN[1], 3.1, 3.1, P.wrap],
      fist(J.haN, J.elN, 3.9, P.wrap, pose.openN),
    ]);
  };

  return def;
})();
