'use strict';
// ---------------------------------------------------------------------------
// TORVALD — "Mountain Monk". Big, slow, hits like an avalanche. Armored charge.
// ---------------------------------------------------------------------------
CHARS.torvald = (() => {
  const S = poseMerge(BASE_POSE, { hip: [0, -38], lean: 12, head: -10, hN: [13, 10], hF: [19, 8], fN: [-15, 0], fF: [14, 0] });
  const C = poseMerge(S, { hip: [1, -24], lean: 24, head: -20, fF: [14, 0], fN: [-14, 0] });

  const def = {
    id: 'torvald',
    name: 'TORVALD',
    title: 'MOUNTAIN MONK',
    blurb: ['SLOW BUT CRUSHING.', 'ARMORED CHARGE AND', 'HUGE DAMAGE.'],
    stats: { power: 5, speed: 2, range: 3 },
    rig: { k: 1.12, torso: 28, upper: 15, fore: 14.5, thigh: 22, shin: 22, foot: 6.5, headR: 6.6 },
    hp: 1080,
    walkF: 1.9, walkB: 1.6, jumpV: -8.6, jumpX: 2.8, dashF: 4.0, dashB: 3.8, pushW: 15, throwRange: 52,
    aura: '#ffb347',
    palettes: [
      { skin: '#c98a5e', beard: '#5a3a2a', vest: '#d9682b', pants: '#7a2b2b', wrap: '#e7dcc4', metal: '#d1a144', sash: '#f0c341', eye: '#1a1020' },
      { skin: '#a8714c', beard: '#ddd6c8', vest: '#3d6fb6', pants: '#26304a', wrap: '#cfd6e0', metal: '#a9b6c8', sash: '#e04a3c', eye: '#1a1020' },
    ],
    stance: S, crouchStance: C,
    chains: [
      { anchor: (J) => [J.pelvis[0] - 7, J.pelvis[1] + 1], n: 5, seg: 4.6, grav: 0.38, damp: 0.84 },  // sash tails
      { anchor: (J, hp) => hp(-3.5, 6.2), n: 3, seg: 3.4, grav: 0.3, damp: 0.84 },                  // topknot
    ],
  };

  def.moves = {
    L1: { name: 'PALM STRIKE', startup: 5, active: 2, recovery: 9, dmg: 34, stun: 15, bstun: 11, stop: 8, push: 1.8, meter: 5,
      hit: { a: 'elF', b: 'haF', r: 7.5 }, chain: 'L2', cancel: ['H', 'S', 'U'], sfx: 'light', react: 'high' },
    L2: { name: 'HAMMER HOOK', startup: 7, active: 3, recovery: 12, dmg: 42, stun: 17, bstun: 12, stop: 9, push: 2.2, meter: 6, vel: [[1, 7, 1.6]],
      hit: { a: 'elN', b: 'haN', r: 8 }, chain: 'L3', cancel: ['S', 'U'], sfx: 'light', react: 'high' },
    L3: { name: 'SKULL CRUSHER', startup: 9, active: 3, recovery: 18, dmg: 70, stun: 22, bstun: 15, stop: 12, push: 7.5, meter: 8, vel: [[1, 9, 1.4]],
      hit: { a: 'neck', b: 'head', r: 8 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body' },
    cL: { name: 'LOW STOMP', startup: 6, active: 2, recovery: 10, dmg: 30, stun: 14, bstun: 10, stop: 7, push: 2, meter: 4, level: 'low', crouch: true,
      hit: { a: 'knF', b: 'toF', r: 5.5 }, cancel: ['S', 'U'], sfx: 'light', react: 'body' },
    sH: { name: 'MOUNTAIN FIST', startup: 11, active: 4, recovery: 20, dmg: 96, stun: 22, bstun: 16, stop: 13, push: 7, meter: 9,
      hit: { a: 'elN', b: 'haN', r: 8.5 }, cancel: ['S', 'U'], sfx: 'heavy', react: 'body' },
    cH: { name: 'EARTH SWEEP', startup: 10, active: 4, recovery: 22, dmg: 86, stun: 0, bstun: 15, stop: 11, push: 4, meter: 9, level: 'low', crouch: true,
      hit: { a: 'knN', b: 'toN', r: 6.5 }, kd: 1, launch: [1.5, -3.2], cancel: ['S', 'U'], sfx: 'heavy', react: 'body' },
    fH: { name: 'OVERHEAD HAMMER', startup: 19, active: 3, recovery: 16, dmg: 86, stun: 20, bstun: 14, stop: 13, push: 4, meter: 9, level: 'high',
      hit: { a: 'shF', b: 'haF', r: 9 }, vel: [[6, 18, 1.3]], sfx: 'heavy', react: 'high', quake: true },
    jL: { name: 'HAMMER DROP', startup: 5, active: 8, recovery: 6, dmg: 46, stun: 15, bstun: 11, stop: 9, push: 2.5, meter: 5, level: 'high', air: true,
      hit: { a: 'elF', b: 'haF', r: 7 }, sfx: 'light', react: 'high' },
    jH: { name: 'BOULDER PRESS', startup: 8, active: 8, recovery: 8, dmg: 84, stun: 19, bstun: 14, stop: 12, push: 3.5, meter: 8, level: 'high', air: true,
      hit: { a: 'knF', b: 'toF', r: 9 }, sfx: 'heavy', react: 'high' },
    proj: { name: 'QUAKE WAVE', type: 'special', startup: 16, active: 1, recovery: 26, meter: 6, sfx: 'quake',
      proj: { frame: 16, from: 'haF', speed: 3.8, dmg: 80, chip: 12, stun: 22, bstun: 16, stop: 10, push: 4, kind: 'quake', color: '#ffb347', w: 22, h: 20, ground: true } },
    rush: { name: 'BULL CHARGE', type: 'special', startup: 9, active: 18, recovery: 20, dmg: 108, chip: 14, stun: 0, bstun: 18, stop: 14, push: 7, meter: 10,
      hit: { a: 'chest', b: 'shF', r: 13 }, vel: [[3, 9, 1.5], [9, 27, 6.6], [27, 31, 1.5]], armor: [2, 26], kd: 1, launch: [5, -5], after: true,
      cancel: ['U'], sfx: 'heavy', react: 'body' },
    rise: { name: 'TITAN UPPERCUT', type: 'special', startup: 4, active: 10, recovery: 40, dmg: 124, chip: 14, stun: 0, bstun: 18, stop: 14, push: 3, meter: 10,
      hit: { a: 'elN', b: 'haN', r: 9.5 }, invuln: [1, 7], jump: { frame: 4, vx: 1.2, vy: -7.4 }, landRec: 16, kd: 1, launch: [2, -8.4],
      cancel: ['U'], sfx: 'heavy', react: 'high' },
    U: { name: 'AVALANCHE RAMPAGE', type: 'super', startup: 6, active: 26, recovery: 30, dmg: 0, chip: 50, bstun: 24, stop: 4, push: 6, meter: 0,
      hit: { a: 'chest', b: 'shF', r: 15 }, invuln: [1, 30], vel: [[4, 32, 7.4], [32, 36, 2]], after: true, cine: 'torCine', sfx: 'heavy', react: 'body' },
  };

  def.throwScript = {
    name: 'AVALANCHE SLAM', len: 56,
    def: [
      { t: 0, dx: 32, dy: 0, anim: 'thrownHold' },
      { t: 8, dx: 22, dy: -20, anim: 'thrownHold' },
      { t: 16, dx: 4, dy: -64, anim: 'liftHold' },
      { t: 28, dx: 0, dy: -66, anim: 'liftHold' },
      { t: 34, dx: -40, dy: 0, anim: 'liftHold' },
    ],
    hits: [{ t: 34, dmg: 140, spark: 'heavy', quake: true, release: { vx: -2.5, vy: -3.5, behind: true } }],
  };

  def.cine = {
    torCine: {
      len: 112, hold: [36, 0],
      holdKeys: [
        { t: 0, dx: 42, dy: 0, anim: null },
        { t: 56, dx: 42, dy: 0, anim: null },
        { t: 66, dx: 8, dy: -70, anim: 'liftHold' },
        { t: 82, dx: 4, dy: -74, anim: 'liftHold' },
        { t: 90, dx: 42, dy: 0, anim: 'liftHold' },
      ],
      hits: [
        { t: 8, dmg: 45, react: 'hitHigh' }, { t: 20, dmg: 45, react: 'hitBody' },
        { t: 32, dmg: 45, react: 'hitHigh' }, { t: 44, dmg: 50, react: 'hitBody' },
        { t: 90, dmg: 215, react: 'lie', final: true, launch: [2.5, -4], spark: 'super', quake: true },
      ],
    },
  };

  def.buildAnims = function (A) {
    const m = def.moves;
    A.L1 = makeAnim(S, strikeKeys(m.L1,
      { hF: [8, -2], lean: 8 },
      { hip: [4, -38], lean: 18, head: -14, hF: [30, -4], hN: [10, -6], fF: [16, 0], openF: 1 }));
    A.L2 = makeAnim(S, strikeKeys(m.L2,
      { hip: [-2, -38], lean: 2, hN: [-6, -4] },
      { hip: [5, -37], lean: 24, head: -18, hN: [28, -8], hF: [6, 2], fF: [16, 0] }));
    A.L3 = makeAnim(S, strikeKeys(m.L3,
      { hip: [-4, -40], lean: -14, head: 6, hF: [12, -8], hN: [8, -10] },
      { hip: [8, -38], lean: 40, head: -6, hN: [8, 6], hF: [12, 4], fF: [18, 0], fN: [-14, 0] }));
    A.cL = makeAnim(C, strikeKeys(m.cL,
      { fF: [10, -4] },
      { hip: [-3, -23], lean: 12, head: -14, fF: [38, -2], tF: 0, hF: [12, -2] }));
    A.sH = makeAnim(S, strikeKeys(m.sH,
      { hip: [-4, -40], lean: -6, head: -6, hN: [-10, 0], hF: [10, -6] },
      { hip: [8, -37], lean: 28, head: -24, hN: [32, -6], hF: [2, 4], fF: [19, 0], fN: [-15, 0] },
      { hN: [31, -5] }));
    A.cH = makeAnim(C, strikeKeys(m.cH,
      { hip: [0, -20], lean: 30, fN: [-18, 0], hF: [14, 6] },
      { hip: [-6, -18], lean: 42, head: -30, fN: [48, -2], tN: 0, fF: [-12, 0], hF: [12, 16], hN: [4, 14] }));
    A.fH = makeAnim(S, [
      { t: 0, hip: [-2, -40], lean: -8, hN: [0, -20], hF: [4, -20], e: 'out' },
      { t: 10, hip: [-3, -42], lean: -18, head: 6, hN: [2, -30], hF: [6, -30], eN: 1, eF: 1, e: 'out' },
      { t: 18, hip: [-3, -43], lean: -20, e: 'inOut' },
      { t: 19, hip: [8, -34], lean: 36, head: -18, hN: [30, 10], hF: [32, 8], fF: [18, 0], fN: [-14, 0], eN: -1, eF: -1, e: 'snap' },
      { t: 22, hip: [8, -33], e: 'out' },
      { t: 38, reset: true, e: 'inOut' },
    ]);
    const AB = A.airBase;
    A.jL = makeAnim(AB, strikeKeys(m.jL,
      { hF: [2, -16], lean: 0 },
      { hip: [0, -44], lean: 26, head: -16, hF: [22, 14], hN: [6, -2], fF: [8, -16], fN: [-4, -22] }));
    A.jH = makeAnim(AB, strikeKeys(m.jH,
      { fF: [4, -28], fN: [-4, -24], lean: 0 },
      { hip: [0, -44], lean: 18, head: -14, fF: [30, -16], tF: 40, fN: [18, -22], hF: [18, -2], hN: [16, 4] }));
    A.proj = makeAnim(S, [
      { t: 0, hip: [-2, -42], lean: -12, head: 4, hN: [0, -28], hF: [4, -26], eN: 1, eF: 1, e: 'out' },
      { t: 15, hip: [-3, -43], lean: -16, e: 'inOut' },
      { t: 16, hip: [6, -24], lean: 50, head: -32, hN: [24, 22], hF: [26, 20], fF: [18, 0], fN: [-16, 0], eN: -1, eF: -1, e: 'snap' },
      { t: 26, hip: [6, -25], e: 'out' },
      { t: 43, reset: true, e: 'inOut' },
    ]);
    A.rush = makeAnim(S, [
      { t: 0, hip: [-4, -36], lean: 30, head: -14, hN: [-4, 6], hF: [-2, 4], fN: [-18, 0], e: 'out' },
      { t: 8, hip: [-5, -35], e: 'inOut' },
      { t: 9, hip: [6, -35], lean: 42, head: -30, hF: [12, -12], hN: [2, 4], fF: [20, 0], fN: [-20, 0], e: 'snap' },
      { t: 27, hip: [6, -36], e: 'linear' },
      { t: 47, reset: true, e: 'inOut' },
    ]);
    A.rise = makeAnim(S, [
      { t: 0, hip: [0, -28], lean: 24, head: -16, hN: [8, 10], fN: [-12, 0], fF: [12, 0], e: 'out' },
      { t: 3, hip: [0, -27], e: 'linear' },
      { t: 4, hip: [2, -46], lean: -8, head: 6, hN: [10, -34], eN: 1, hF: [6, 2], fN: [-10, -6], fF: [12, -12], tF: 30, e: 'snap' },
      { t: 14, hip: [2, -46], lean: -10, hN: [8, -32], e: 'linear' },
      { t: 30, hip: [0, -46], lean: 6, hN: [8, -14], eN: -1, fF: [8, -6], fN: [-8, -3], e: 'inOut' },
    ]);
    A.ultPose = makeAnim(S, [
      { t: 0, hip: [0, -38], lean: 4, hN: [6, 4], hF: [8, 4], e: 'out' },
      { t: 12, hip: [0, -40], lean: -10, head: -14, hN: [-4, -24], hF: [0, -26], eN: 1, eF: 1, fF: [18, 0], fN: [-18, 0], glow: 1, e: 'out' },
      { t: 22, hip: [0, -32], lean: 20, head: -20, hN: [16, 14], hF: [18, 12], eN: -1, eF: -1, e: 'snap' },
      { t: 60, hip: [0, -32] },
    ]);
    A.U = makeAnim(S, [
      { t: 0, hip: [-4, -36], lean: 30, head: -14, hN: [-4, 6], hF: [-2, 4], fN: [-18, 0], glow: 1, e: 'out' },
      { t: 5, hip: [-5, -35], e: 'inOut' },
      { t: 6, hip: [6, -35], lean: 42, head: -30, hF: [12, -12], hN: [2, 4], fF: [20, 0], fN: [-20, 0], e: 'snap' },
      { t: 32, hip: [6, -36], e: 'linear' },
      { t: 62, reset: true, e: 'inOut' },
    ]);
    // Cinematic: pummel, lift overhead, slam
    const hook = (n) => n
      ? { hip: [5, -37], lean: 24, head: -18, hN: [28, -8], hF: [6, 2], fF: [16, 0] }
      : { hip: [5, -37], lean: 22, head: -18, hF: [28, -10], hN: [6, -2], fF: [16, 0] };
    const wind = (n) => n ? { hip: [-2, -38], lean: 0, hN: [-8, -4], hF: [12, -6] } : { hip: [-2, -38], lean: 0, hF: [-6, -6], hN: [10, -8] };
    const keys = [{ t: 0, hip: [2, -38], lean: 16, hF: [24, -4], hN: [22, 0], openF: 1, openN: 1 }];
    [8, 20, 32, 44].forEach((t, i) => {
      keys.push({ t: t - 5, reset: true, ...wind(i % 2), e: 'out' });
      keys.push({ t, reset: true, ...hook(i % 2), e: 'snap' });
    });
    keys.push({ t: 56, reset: true, hip: [2, -30], lean: 26, hF: [24, 4], hN: [22, 8], openF: 1, openN: 1, e: 'inOut' });
    keys.push({ t: 66, reset: true, hip: [0, -40], lean: -6, head: -14, hF: [6, -34], hN: [4, -36], eF: 1, eN: 1, glow: 1, e: 'out' });
    keys.push({ t: 84, hip: [0, -42], lean: -12, e: 'inOut' });
    keys.push({ t: 90, reset: true, hip: [8, -26], lean: 52, head: -30, hF: [30, 16], hN: [28, 18], fF: [20, 0], fN: [-16, 0], glow: 1, e: 'snap' });
    keys.push({ t: 100, hip: [8, -27], e: 'out' });
    keys.push({ t: 112, reset: true, e: 'inOut' });
    A.torCine = makeAnim(S, keys);
    A.throw = makeAnim(S, [
      { t: 0, hip: [3, -38], lean: 20, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'out' },
      { t: 8, hip: [0, -36], lean: 6, hF: [14, -14], hN: [12, -12], e: 'inOut' },
      { t: 16, hip: [0, -40], lean: -4, head: -12, hF: [4, -34], hN: [2, -36], eF: 1, eN: 1, e: 'out' },
      { t: 28, hip: [0, -40], lean: -8, e: 'inOut' },
      { t: 34, hip: [-6, -30], lean: -40, head: 30, hF: [-26, 8], hN: [-28, 6], eF: -1, eN: -1, e: 'snap' },
      { t: 40, hip: [-6, -31], e: 'out' },
      { t: 56, reset: true, e: 'inOut' },
    ]);
    A.throwWhiff = makeAnim(S, [
      { t: 0, hip: [3, -38], lean: 20, hF: [28, -6], hN: [26, -2], openF: 1, openN: 1, e: 'out' },
      { t: 7, hip: [4, -38], e: 'linear' },
      { t: 26, reset: true, e: 'inOut' },
    ]);
    A.victory = makeAnim(S, [
      { t: 0, e: 'linear' },
      { t: 12, hip: [0, -40], lean: -4, head: -16, fF: [16, 0], fN: [-16, 0], hF: [-2, -24], hN: [-4, -26], eF: 1, eN: 1, e: 'out' },
      { t: 24, hip: [0, -36], lean: 8, head: -4, hF: [14, 6], hN: [12, 8], eF: -1, eN: -1, openF: 1, openN: 1, e: 'outBack' },
      { t: 52, hip: [0, -37], e: 'inOut' },
      { t: 80, hip: [0, -36], e: 'inOut' },
    ]);
    A.intro = makeAnim(S, [
      { t: 0, hip: [0, -42], lean: 2, head: 0, hF: [10, 2], hN: [10, 4], openF: 1, openN: 1, fF: [8, 0], fN: [-8, 0] },
      { t: 22, hip: [0, -38], lean: 18, head: -10, e: 'inOut' },
      { t: 32, hip: [0, -42], lean: 0, e: 'inOut' },
      { t: 44, reset: true, e: 'outBack' },
      { t: 60, reset: true },
    ]);
  };

  def.draw = function (buf, J, P, f) {
    const up = J.hup, fw = J.hfwd, hd = J.head, pose = J.pose;
    const hp = (fx, ux) => [hd[0] + fw[0] * fx + up[0] * ux, hd[1] + fw[1] * fx + up[1] * ux];
    const tl = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1;
    const td = [(J.neck[0] - J.hip[0]) / tl, (J.neck[1] - J.hip[1]) / tl];
    const pr = [-td[1], td[0]];
    const at = (p, a, b) => [p[0] + pr[0] * a + td[0] * b, p[1] + pr[1] * a + td[1] * b];

    // sash tails (behind)
    const sash = f.chainLocal(0);
    if (sash) {
      const prims = [];
      for (let i = 0; i < sash.length - 1; i++) prims.push([sash[i][0], sash[i][1], sash[i + 1][0], sash[i + 1][1], 2.4 - i * 0.2, 2.2 - i * 0.2, P.sash]);
      rasterGroup(buf, prims);
    }
    const fist = (h, e, r, ramp, open) => {
      if (!open) return [h[0], h[1], h[0], h[1], r, r, ramp];
      const dx = h[0] - e[0], dy = h[1] - e[1], l = Math.hypot(dx, dy) || 1;
      return [h[0], h[1], h[0] + dx / l * 3.5, h[1] + dy / l * 3.5, r * 0.8, r * 0.65, ramp];
    };
    const arm = (sh, el, ha, skin, metal, open) => {
      const g = [lerp(el[0], ha[0], 0.5), lerp(el[1], ha[1], 0.5)];
      rasterGroup(buf, [
        [sh[0], sh[1], el[0], el[1], 5.6, 4.8, skin],
        [el[0], el[1], ha[0], ha[1], 4.8, 4.2, skin],
      ]);
      rasterGroup(buf, [
        [g[0], g[1], ha[0], ha[1], 4.3, 4.0, metal],
        fist(ha, el, 4.5, metal, open),
      ]);
    };
    const leg = (hip, kn, an, to, pants, wrap) => {
      const s = [lerp(kn[0], an[0], 0.35), lerp(kn[1], an[1], 0.35)];
      rasterGroup(buf, [
        [hip[0], hip[1], kn[0], kn[1], 8.2, 7.0, pants],
        [kn[0], kn[1], s[0], s[1], 6.8, 6.0, pants],
      ]);
      rasterGroup(buf, [
        [s[0], s[1], an[0], an[1], 4.8, 4.0, wrap],
        [an[0], an[1], to[0], to[1], 3.4, 2.8, wrap],
      ]);
    };
    // far arm & leg
    arm(J.shF, J.elF, J.haF, P.skinD, P.metalD, pose.openF);
    leg(J.hipF, J.knF, J.anF, J.toF, P.pantsD, P.wrapD);
    // torso: vest back panel, bare chest front, sash
    rasterGroup(buf, [
      [J.hip[0], J.hip[1], J.hip[0], J.hip[1], 9.5, 9.5, P.pants],
      [...at(J.pelvis, -1.5, 0), ...at(J.chest, -2, 0), 9.2, 12.2, P.vest],
      [J.shN[0], J.shN[1], J.shF[0], J.shF[1], 5.5, 5.5, P.vest],
    ]);
    rasterGroup(buf, [
      [...at(J.pelvis, 3.5, 4), ...at(J.chest, 4.5, 0), 5.2, 7.2, P.skin],
    ]);
    rasterGroup(buf, [[...at(J.pelvis, -9.5, 0), ...at(J.pelvis, 9.5, 0), 3.0, 3.0, P.sash]]);
    // beads
    for (let i = 0; i < 5; i++) {
      const b = at(J.chest, 2 + i * 1.6, 5 - i * 1.2);
      rasterPx(buf, b[0], b[1], P.metal.hi);
    }
    // head: bald, heavy brow, big beard
    rasterGroup(buf, [
      [J.neck[0], J.neck[1], ...hp(0, -3), 4.4, 4.4, P.skin],
      [hd[0], hd[1], hd[0], hd[1], 7.2, 7.2, P.skin],
      [...hp(4, -2), ...hp(5.6, -1.8), 1.8, 1.6, P.skin],
    ]);
    rasterGroup(buf, [
      [...hp(1.4, -4.5), ...hp(3.2, -10), 5.0, 3.0, P.beard],
      [...hp(-2.5, -1.5), ...hp(1.2, -5), 3.0, 4.0, P.beard],
    ]);
    const top = f.chainLocal(1);
    if (top) {
      const prims = [[...hp(-3.5, 6.0), ...hp(-3.5, 6.0), 2.6, 2.6, P.beard]];
      for (let i = 0; i < top.length - 1; i++) prims.push([top[i][0], top[i][1], top[i + 1][0], top[i + 1][1], 2.0 - i * 0.4, 1.6 - i * 0.4, P.beard]);
      rasterGroup(buf, prims);
    }
    const brow1 = hp(2.4, 1.4), brow2 = hp(4.6, 1.0);
    rasterGroup(buf, [[brow1[0], brow1[1], brow2[0], brow2[1], 0.9, 0.9, P.beard]]);
    const eye = hp(3.9, -0.3);
    rasterPx(buf, eye[0], eye[1], P.eye);
    const ear = hp(-1.4, -0.6);
    rasterPx(buf, ear[0], ear[1], P.skin.lo);
    if (pose.face) { const m = hp(4.4, -4.2); rasterPx(buf, m[0], m[1], P.eye); }
    // near leg & arm, shoulder guard
    leg(J.hipN, J.knN, J.anN, J.toN, P.pants, P.wrap);
    arm(J.shN, J.elN, J.haN, P.skin, P.metal, pose.openN);
    rasterGroup(buf, [[J.shN[0], J.shN[1] - 1, J.shN[0] - 1, J.shN[1] + 1, 5.2, 4.6, P.metal]]);
  };

  return def;
})();
