'use strict';
// ---------------------------------------------------------------------------
// Skeletal poses & keyframe animation.
// A pose describes the body with IK targets (feet relative to the ground
// origin, hands relative to their shoulder), so feet stay planted and fists
// land exactly where an attack is aimed. Poses are interpolated with easing
// and blended across state changes for fluid motion.
// ---------------------------------------------------------------------------
const VEC_KEYS = ['hip', 'hN', 'hF', 'fN', 'fF'];
const NUM_KEYS = ['lean', 'head', 'rot', 'tN', 'tF', 'sq'];
const FLAG_KEYS = ['kN', 'kF', 'eN', 'eF', 'face', 'openN', 'openF', 'glow'];

const BASE_POSE = {
  hip: [0, -41], lean: 8, head: -6, rot: 0, tN: 0, tF: 0, sq: 0,
  hN: [12, 3], hF: [17, 3], fN: [-13, 0], fF: [12, 0],
  kN: 1, kF: 1, eN: -1, eF: -1, face: 0, openN: 0, openF: 0, glow: 0,
};

function poseClone(p) {
  const o = {};
  for (const k of VEC_KEYS) o[k] = [p[k][0], p[k][1]];
  for (const k of NUM_KEYS) o[k] = p[k];
  for (const k of FLAG_KEYS) o[k] = p[k];
  return o;
}
function poseMerge(base, partial) {
  const o = poseClone(base);
  for (const k in partial) {
    if (k === 't' || k === 'e' || k === 'reset' || k === 'fx') continue;
    const v = partial[k];
    o[k] = Array.isArray(v) ? [v[0], v[1]] : v;
  }
  return o;
}
function poseLerp(a, b, t) {
  const o = {};
  for (const k of VEC_KEYS) o[k] = [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t];
  for (const k of NUM_KEYS) o[k] = a[k] + (b[k] - a[k]) * t;
  for (const k of FLAG_KEYS) o[k] = t < 0.5 ? a[k] : b[k];
  return o;
}

// Build an animation from partial keyframes. Each key inherits from the previous
// one; `reset: true` starts again from the base pose.
function makeAnim(base, keys, opts = {}) {
  let running = poseClone(base);
  const resolved = keys.map(k => {
    if (k.reset) running = poseClone(base);
    running = poseMerge(running, k);
    return { t: k.t, e: Ease[k.e || 'inOut'], pose: running, fx: k.fx };
  });
  return { keys: resolved, loop: !!opts.loop, len: resolved[resolved.length - 1].t, fn: null };
}
function procAnim(fn, opts = {}) {
  return { fn, loop: !!opts.loop, len: opts.len || 1, keys: null };
}

function sampleAnim(anim, frame, fighter) {
  if (anim.fn) return anim.fn(frame, fighter);
  const keys = anim.keys;
  if (keys.length === 1) return keys[0].pose;
  let f = frame;
  if (anim.loop && anim.len > 0) f = frame % anim.len;
  if (f <= keys[0].t) return keys[0].pose;
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f <= k.t) {
      const p = keys[i - 1];
      const span = k.t - p.t;
      const u = span > 0 ? (f - p.t) / span : 1;
      return poseLerp(p.pose, k.pose, k.e(clamp(u, 0, 1)));
    }
  }
  return keys[keys.length - 1].pose;
}

// --- Inverse kinematics --------------------------------------------------------
function ik2(sx, sy, tx, ty, l1, l2, bend) {
  let dx = tx - sx, dy = ty - sy;
  let d = Math.hypot(dx, dy);
  if (d < 1e-4) { dx = 0; dy = 1; d = 1; }
  const maxD = l1 + l2 - 0.05, minD = Math.abs(l1 - l2) + 1;
  const dd = clamp(d, minD, maxD);
  const ux = dx / d, uy = dy / d;
  const a = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1)) * -bend;
  const c = Math.cos(a), s = Math.sin(a);
  return [sx + (ux * c - uy * s) * l1, sy + (ux * s + uy * c) * l1, sx + ux * dd, sy + uy * dd];
}

// Solve a pose into joint positions (local space, facing right, y down, origin = feet)
function solvePose(rig, p) {
  const k = rig.k;
  const J = {};
  const hip = [p.hip[0] * k, p.hip[1] * k];
  const lean = p.lean * DEG;
  const tdx = Math.sin(lean), tdy = -Math.cos(lean);  // torso direction (up)
  const pfx = Math.cos(lean), pfy = Math.sin(lean);   // forward perpendicular
  const sq = p.sq || 0;
  const torso = rig.torso * k * (1 - sq * 0.12);
  J.hip = hip;
  J.neck = [hip[0] + tdx * torso, hip[1] + tdy * torso];
  J.chest = [hip[0] + tdx * (torso - 7 * k), hip[1] + tdy * (torso - 7 * k)];
  J.pelvis = [hip[0] + tdx * 3 * k, hip[1] + tdy * 3 * k];
  const shBase = [J.neck[0] - tdx * 3 * k, J.neck[1] - tdy * 3 * k];
  J.shN = [shBase[0] - pfx * 2.2 * k, shBase[1] - pfy * 2.2 * k];
  J.shF = [shBase[0] + pfx * 3.5 * k, shBase[1] + pfy * 3.5 * k];
  const ha = (p.lean + p.head) * DEG;
  const hdx = Math.sin(ha), hdy = -Math.cos(ha);
  const hr = rig.headR * k;
  J.head = [J.neck[0] + hdx * (2.5 * k + hr), J.neck[1] + hdy * (2.5 * k + hr)];
  J.hup = [hdx, hdy];
  J.hfwd = [Math.cos(ha), Math.sin(ha)];
  // arms
  const ua = rig.upper * k, fa = rig.fore * k;
  let r = ik2(J.shN[0], J.shN[1], J.shN[0] + p.hN[0] * k, J.shN[1] + p.hN[1] * k, ua, fa, p.eN);
  J.elN = [r[0], r[1]]; J.haN = [r[2], r[3]];
  r = ik2(J.shF[0], J.shF[1], J.shF[0] + p.hF[0] * k, J.shF[1] + p.hF[1] * k, ua, fa, p.eF);
  J.elF = [r[0], r[1]]; J.haF = [r[2], r[3]];
  // legs
  const th = rig.thigh * k, sh = rig.shin * k;
  J.hipN = [hip[0] - 2.6 * k, hip[1]];
  J.hipF = [hip[0] + 2.6 * k, hip[1]];
  r = ik2(J.hipN[0], J.hipN[1], p.fN[0] * k, p.fN[1] * k, th, sh, p.kN);
  J.knN = [r[0], r[1]]; J.anN = [r[2], r[3]];
  r = ik2(J.hipF[0], J.hipF[1], p.fF[0] * k, p.fF[1] * k, th, sh, p.kF);
  J.knF = [r[0], r[1]]; J.anF = [r[2], r[3]];
  const fl = rig.foot * k;
  J.toN = [J.anN[0] + Math.cos(p.tN * DEG) * fl, J.anN[1] + Math.sin(p.tN * DEG) * fl];
  J.toF = [J.anF[0] + Math.cos(p.tF * DEG) * fl, J.anF[1] + Math.sin(p.tF * DEG) * fl];
  // whole-body rotation around the hip (flips, knockdowns)
  if (p.rot) {
    const a = p.rot * DEG, c = Math.cos(a), s = Math.sin(a);
    const cx = hip[0], cy = hip[1];
    for (const key in J) {
      const v = J[key];
      if (key === 'hip') continue;
      if (key === 'hup' || key === 'hfwd') {
        const x = v[0], y = v[1];
        v[0] = x * c - y * s; v[1] = x * s + y * c;
        continue;
      }
      const x = v[0] - cx, y = v[1] - cy;
      v[0] = cx + x * c - y * s; v[1] = cy + x * s + y * c;
    }
  }
  J.pose = p;
  J.k = k;
  J.R = rig.headR * k;
  return J;
}

// Axis-aligned bounds of a set of joints (used for hurtboxes)
function jointBounds(J, keys, pad) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const k of keys) {
    const v = J[k];
    if (v[0] < x0) x0 = v[0]; if (v[0] > x1) x1 = v[0];
    if (v[1] < y0) y0 = v[1]; if (v[1] > y1) y1 = v[1];
  }
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
}
