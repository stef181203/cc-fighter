'use strict';
// ---------------------------------------------------------------------------
// Animations shared by every fighter (built from each fighter's own stance)
// ---------------------------------------------------------------------------
function add2(a, b) { return [a[0] + b[0], a[1] + b[1]]; }

function buildCommonAnims(S, C, opts = {}) {
  const A = {};
  const air = poseMerge(S, { hip: [0, -46], lean: 6, head: -4, fF: [10, -22], fN: [-2, -18], tF: 30, tN: 30, hF: [12, -14], hN: [6, -16] });
  A.airBase = air;

  A.idle = makeAnim(S, [
    { t: 0 },
    { t: 26, hip: add2(S.hip, [0, 1.6]), lean: S.lean + 1.5, hN: add2(S.hN, [0, 1.6]), hF: add2(S.hF, [0.6, 1.4]) },
    { t: 52, reset: true },
  ], { loop: true });

  // Procedural shuffle walk: feet alternate around the stance positions
  const walk = (T, stride, back) => procAnim((frame) => {
    let ph = (frame % T) / T;
    if (back) ph = 1 - ph;
    const foot = (p) => {
      p = ((p % 1) + 1) % 1;
      if (p < 0.5) return [stride * (1 - 4 * p), 0];
      const q = (p - 0.5) * 2;
      return [-stride + 2 * stride * Ease.inOut(q), -Math.sin(q * Math.PI) * 5];
    };
    const a = foot(ph), b = foot(ph + 0.5);
    const p = poseClone(S);
    p.fF = [S.fF[0] + a[0] * 0.6, a[1]];
    p.fN = [S.fN[0] + b[0] * 0.6, b[1]];
    const bob = Math.abs(Math.sin(ph * Math.PI * 2));
    p.hip = [S.hip[0] + (back ? -1 : 1.5), S.hip[1] + bob * 1.4];
    p.lean = S.lean + (back ? -3 : 3);
    p.hN = add2(S.hN, [0, bob]);
    p.hF = add2(S.hF, [0, bob * 0.8]);
    return p;
  }, { loop: true });
  A.walkF = walk(22, 10, false);
  A.walkB = walk(26, 9, true);

  A.crouch = makeAnim(C, [
    { t: 0 },
    { t: 30, hip: add2(C.hip, [0, 0.8]), hF: add2(C.hF, [0, 1]) },
    { t: 60, reset: true },
  ], { loop: true });

  A.jumpSquat = makeAnim(S, [{ t: 0, hip: [0, -32], lean: 16, head: -12, hF: add2(S.hF, [0, 4]), hN: add2(S.hN, [0, 4]) }]);

  const rise = { hip: [0, -47], lean: 4, head: -4, fF: [6, -8], fN: [-6, -4], tF: 30, tN: 30, hF: [12, -14], hN: [6, -16] };
  const tuck = { hip: [0, -46], lean: 8, fF: [10, -24], fN: [-2, -20], hF: [12, -10], hN: [8, -12] };
  const fall = { hip: [0, -46], lean: 4, fF: [8, -6], fN: [-8, -3], tF: 20, tN: 20, hF: [14, -10], hN: [8, -12] };
  A.jumpN = makeAnim(S, [
    { t: 0, ...rise }, { t: 12, ...tuck, e: 'out' }, { t: 26, ...tuck }, { t: 38, ...fall, e: 'inOut' },
  ]);
  A.jumpF = makeAnim(S, [
    { t: 0, ...rise }, { t: 7, ...tuck, e: 'out' }, { t: 27, ...tuck, rot: 360, e: 'inOut' }, { t: 36, ...fall, rot: 360, e: 'out' },
  ]);
  A.jumpB = makeAnim(S, [
    { t: 0, ...rise }, { t: 7, ...tuck, e: 'out' }, { t: 27, ...tuck, rot: -360, e: 'inOut' }, { t: 36, ...fall, rot: -360, e: 'out' },
  ]);
  A.fall = makeAnim(S, [{ t: 0, ...fall }]);

  A.land = makeAnim(S, [
    { t: 0, hip: [0, -31], lean: 16, head: -12, hF: add2(S.hF, [0, 4]), hN: add2(S.hN, [0, 4]) },
    { t: 5, reset: true, e: 'out' },
  ]);

  A.dashF = makeAnim(S, [
    { t: 0, hip: [4, -35], lean: 26, head: -16, fF: [15, 0], fN: [-18, 0], hN: add2(S.hN, [-2, 4]), hF: add2(S.hF, [2, 4]) },
    { t: 6, hip: [6, -42], lean: 18, fF: [16, -7], fN: [-6, -10], tN: 40, e: 'out' },
    { t: 13, hip: [2, -36], lean: 16, fF: [13, 0], fN: [-12, 0], tN: 0, e: 'in' },
    { t: 18, reset: true, e: 'out' },
  ]);
  A.dashB = makeAnim(S, [
    { t: 0, hip: [-4, -38], lean: -10, head: 4, fF: [16, 0], fN: [-8, -6] },
    { t: 7, hip: [-6, -45], lean: -12, fF: [10, -12], fN: [-12, -5], tF: 30, e: 'out' },
    { t: 15, hip: [0, -35], lean: 8, fF: [12, 0], fN: [-14, 0], tF: 0, e: 'in' },
    { t: 21, reset: true, e: 'out' },
  ]);

  A.block = makeAnim(S, [{ t: 0, hip: add2(S.hip, [-2, 1]), lean: S.lean - 8, head: S.head + 4, hF: [8, -13], hN: [11, -6] }]);
  A.crouchBlock = makeAnim(C, [{ t: 0, hip: add2(C.hip, [-2, 0]), lean: C.lean - 6, head: C.head + 4, hF: [8, -13], hN: [11, -6] }]);

  // Hit reactions (len 20, time-scaled to the actual hitstun)
  A.hitHigh = makeAnim(S, [
    { t: 0, hip: add2(S.hip, [-6, 1]), lean: -18, head: -18, hF: [2, 8], hN: [-5, 6], fN: add2(S.fN, [-2, 0]), face: 1 },
    { t: 7, hip: add2(S.hip, [-7, 2]), lean: -20, head: -16, e: 'out' },
    { t: 20, reset: true, e: 'inOut' },
  ]);
  A.hitBody = makeAnim(S, [
    { t: 0, hip: add2(S.hip, [-5, 3]), lean: 34, head: 14, hF: [6, 10], hN: [2, 12], face: 1 },
    { t: 7, hip: add2(S.hip, [-6, 4]), lean: 36, e: 'out' },
    { t: 20, reset: true, e: 'inOut' },
  ]);
  A.hitCrouch = makeAnim(C, [
    { t: 0, hip: add2(C.hip, [-5, 0]), lean: -6, head: -18, hF: [0, 8], hN: [-5, 6], face: 1 },
    { t: 7, lean: -8, e: 'out' },
    { t: 20, reset: true, e: 'inOut' },
  ]);
  A.airHit = makeAnim(S, [
    { t: 0, hip: [0, -40], rot: -28, lean: -14, head: -24, fF: [12, -8], fN: [-2, -4], hF: [-4, -14], hN: [-12, -8], face: 1 },
    { t: 18, rot: -58, fF: [16, -14], fN: [6, -10], e: 'out' },
    { t: 40, rot: -82, e: 'inOut' },
  ]);
  const lie = { hip: [0, -9], rot: -86, lean: 0, head: 8, hF: [-2, 12], hN: [6, 12], fF: [2, 34], fN: [-3, 33], tF: 60, tN: 60, face: 1 };
  A.lieBase = poseMerge(S, lie);
  A.knockdown = makeAnim(S, [
    { t: 0, ...lie, hip: [0, -12] },
    { t: 4, hip: [0, -17], rot: -80, e: 'out' },
    { t: 9, hip: [0, -9], rot: -86, e: 'in' },
    { t: 13, hip: [0, -11], e: 'out' },
    { t: 17, hip: [0, -9], e: 'in' },
  ]);
  A.lie = makeAnim(S, [{ t: 0, ...lie }]);
  A.getup = makeAnim(S, [
    { t: 0, ...lie },
    { t: 10, reset: true, hip: [-2, -22], rot: 0, lean: 44, head: -30, fF: [12, 0], fN: [-12, 0], hF: [10, 6], hN: [4, 10], tF: 0, tN: 0, e: 'inOut' },
    { t: 18, hip: [0, -33], lean: 18, head: -10, hF: S.hF, hN: S.hN, e: 'out' },
    { t: 24, reset: true, e: 'inOut' },
  ]);
  A.dizzy = A.hitBody;

  A.thrownHold = makeAnim(S, [{ t: 0, hip: add2(S.hip, [-3, 2]), lean: 26, head: 10, hF: [8, 4], hN: [10, 6], face: 1 }]);
  A.liftHold = makeAnim(S, [{ t: 0, ...lie, hip: [0, -40] }]);

  A.techBreak = makeAnim(S, [
    { t: 0, hip: add2(S.hip, [-4, 2]), lean: -6, hF: [16, -4], hN: [14, -2], openF: 1, openN: 1 },
    { t: 18, reset: true },
  ]);

  // Running: long strides, pumping arms
  A.run = procAnim((frame) => {
    const T = 16, ph = (frame % T) / T;
    const foot = (q) => {
      q = ((q % 1) + 1) % 1;
      if (q < 0.42) return [15 - (q / 0.42) * 30, 0];
      const u = (q - 0.42) / 0.58;
      return [-15 + 31 * Ease.inOut(u), -Math.sin(u * Math.PI) * 11];
    };
    const a = foot(ph), b = foot(ph + 0.5);
    const p = poseClone(S);
    const sw = Math.sin(ph * Math.PI * 2);
    p.hip = [4, -41 + Math.abs(Math.cos(ph * Math.PI * 2)) * 2.2];
    p.lean = 24; p.head = -18;
    p.fF = [6 + a[0], a[1]]; p.fN = [2 + b[0], b[1]];
    p.tF = a[1] < -1 ? 30 : 0; p.tN = b[1] < -1 ? 30 : 0;
    p.hF = [8 + sw * 11, 6 - Math.cos(ph * Math.PI * 2) * 3];
    p.hN = [8 - sw * 11, 6 + Math.cos(ph * Math.PI * 2) * 3];
    return p;
  }, { loop: true });
  A.runStop = makeAnim(S, [
    { t: 0, hip: [-3, -34], lean: -12, head: 6, fF: [20, 0], fN: [-10, 0], hF: [18, -2], hN: [14, 2] },
    { t: 9, reset: true, e: 'out' },
  ]);
  A.backRoll = makeAnim(S, [
    { t: 0, hip: [0, -22], lean: 30, head: -20, fF: [10, -6], fN: [-4, -8], hF: [10, 6], hN: [6, 8] },
    { t: 4, hip: [0, -24], rot: -40, fF: [12, -18], fN: [4, -20], e: 'out' },
    { t: 16, rot: -330, e: 'linear' },
    { t: 20, hip: [0, -26], rot: -360, fF: [12, 0], fN: [-12, 0], e: 'out' },
    { t: 26, reset: true, rot: -360, e: 'inOut' },
  ]);
  A.guardPush = makeAnim(S, [
    { t: 0, hip: add2(S.hip, [-3, 1]), lean: -6, hF: [10, -10], hN: [10, -6] },
    { t: 3, hip: add2(S.hip, [3, 0]), lean: 14, hF: [26, -6], hN: [24, -2], openF: 1, openN: 1, e: 'snap' },
    { t: 18, reset: true, e: 'inOut' },
  ]);
  A.ultCineDefault = A.idle;
  return A;
}

// Generate the classic "anticipation -> snap -> hold -> recover" strike timeline
function strikeKeys(mv, windup, strike, follow, recover) {
  const s = mv.startup, a = mv.active, r = mv.recovery;
  const keys = [
    { t: 0, ...windup, e: 'out' },
    { t: Math.max(1, s - 1), ...windup, ...(mv.windup2 || {}), e: 'inOut' },
    { t: s, ...strike, e: 'snap' },
    { t: s + a, ...(follow || {}), e: 'out' },
    { t: s + a + r, reset: true, ...(recover || {}), e: 'inOut' },
  ];
  return keys;
}
