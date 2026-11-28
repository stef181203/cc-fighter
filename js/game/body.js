'use strict';
// ---------------------------------------------------------------------------
// Generic character renderer.
// A character's appearance is pure data (its `look`): skin, hair style, beard,
// outfit, gear... This module turns a solved skeleton + look into pixel art.
// New styles are added by registering functions in HAIR / BEARD / TOPS.
//
// Head-space helper hp(a, b): a point `a` head-radii toward the face and `b`
// head-radii up from the head center (follows head tilt and body rotation).
// ---------------------------------------------------------------------------
const FLAT_CACHE = new Map();
function flatRamp(hex) {
  let r = FLAT_CACHE.get(hex);
  if (!r) { const c = packHex(hex); r = { hi: c, mid: c, lo: c, out: c }; FLAT_CACHE.set(hex, r); }
  return r;
}
function deepMerge(base, over) {
  if (!over) return base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const k in over) {
    const v = over[k];
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' ? deepMerge(base[k], v) : v;
  }
  return out;
}

const LOOK_DEFAULTS = {
  skin: '#d9a07a',
  eyes: '#22302a', sclera: '#f4f6ee', brows: null, lips: null,
  hair: { style: 'short', color: '#1c1f1d' },
  beard: null,
  headband: null,
  face: null,                     // { image: <data url>, crop: [x,y,w,h], hideHair: false }
  top: { style: 'tank', color: '#2f6b4a', trim: null },
  arms: { r: [3.6, 3.2, 3.8], sleeve: null, sleeveColor: null, wraps: null, gauntlet: null },
  legs: { r: [5.6, 4.6, 4.6, 3.5], pants: '#24282a', style: 'fitted', feet: 'shoes', feetColor: '#e9ece4' },
  torso: { r: [6.4, 8.2] },
  build: 'athleticM',             // anatomy preset (see BUILDS), scaled by rig.k
  belt: null, sash: null, shoulderPad: null, necklace: null,
};

// Anatomy presets: [t, front, back] radius profiles at body scale 1.
// front = anterior side (chest, biceps, quads, shin), back = posterior (back, triceps, hamstrings, calf)
const BUILDS = {
  athleticF: {
    torso: [[0, 6.0, 7.0], [0.2, 5.0, 5.9], [0.42, 5.0, 5.2], [0.62, 6.2, 5.6], [0.78, 7.0, 6.0], [0.92, 6.2, 5.8], [1, 4.4, 4.6]],
    upper: [[0, 3.2, 3.2], [0.38, 3.2, 3.1], [0.82, 2.5, 2.6], [1, 2.3, 2.4]],
    fore: [[0, 2.5, 2.6], [0.22, 2.9, 2.8], [0.78, 2.0, 2.0], [1, 1.8, 1.8]],
    thigh: [[0, 5.4, 6.2], [0.3, 5.7, 5.3], [0.72, 4.4, 3.9], [1, 3.3, 3.3]],
    shin: [[0, 3.3, 3.5], [0.26, 3.0, 4.4], [0.68, 2.3, 2.8], [1, 1.9, 2.0]],
    neck: 2.4, delt: 3.4, trap: 2.2, fist: 2.5, foot: 2.3,
  },
  athleticM: {
    torso: [[0, 6.6, 7.0], [0.22, 6.0, 6.2], [0.45, 6.6, 6.2], [0.68, 8.2, 7.0], [0.86, 8.6, 7.4], [1, 5.6, 5.8]],
    upper: [[0, 4.0, 4.0], [0.38, 4.2, 3.8], [0.82, 3.1, 3.2], [1, 2.9, 3.0]],
    fore: [[0, 3.1, 3.2], [0.22, 3.6, 3.4], [0.78, 2.5, 2.5], [1, 2.3, 2.3]],
    thigh: [[0, 6.0, 6.4], [0.3, 6.4, 5.8], [0.72, 5.0, 4.4], [1, 3.8, 3.8]],
    shin: [[0, 3.8, 4.0], [0.26, 3.4, 5.0], [0.68, 2.7, 3.2], [1, 2.2, 2.3]],
    neck: 3.2, delt: 4.2, trap: 3.0, fist: 3.0, foot: 2.6,
  },
  leanM: {   // skinny, long-limbed
    torso: [[0, 5.6, 6.2], [0.22, 5.0, 5.4], [0.45, 5.4, 5.3], [0.68, 6.6, 6.0], [0.86, 7.0, 6.2], [1, 4.8, 5.0]],
    upper: [[0, 3.0, 3.0], [0.38, 3.0, 2.9], [0.82, 2.4, 2.5], [1, 2.2, 2.3]],
    fore: [[0, 2.4, 2.5], [0.22, 2.7, 2.6], [0.78, 2.0, 2.0], [1, 1.8, 1.8]],
    thigh: [[0, 5.0, 5.4], [0.3, 5.1, 4.7], [0.72, 4.0, 3.6], [1, 3.1, 3.1]],
    shin: [[0, 3.1, 3.3], [0.26, 2.8, 3.8], [0.68, 2.2, 2.6], [1, 1.8, 1.9]],
    neck: 2.4, delt: 3.1, trap: 2.3, fist: 2.5, foot: 2.4,
  },
  stockyM: { // compact and solid
    torso: [[0, 7.2, 7.4], [0.22, 7.0, 6.8], [0.45, 7.4, 6.8], [0.68, 8.8, 7.6], [0.86, 9.0, 7.8], [1, 6.0, 6.2]],
    upper: [[0, 4.4, 4.4], [0.38, 4.6, 4.2], [0.82, 3.4, 3.5], [1, 3.2, 3.3]],
    fore: [[0, 3.4, 3.5], [0.22, 3.9, 3.7], [0.78, 2.8, 2.8], [1, 2.5, 2.5]],
    thigh: [[0, 6.5, 6.9], [0.3, 6.8, 6.2], [0.72, 5.3, 4.7], [1, 4.0, 4.0]],
    shin: [[0, 4.0, 4.2], [0.26, 3.6, 5.2], [0.68, 2.9, 3.4], [1, 2.4, 2.5]],
    neck: 3.6, delt: 4.6, trap: 3.6, fist: 3.3, foot: 2.8,
  },
  bigM: {    // big and heavy, with a belly
    torso: [[0, 9.0, 9.0], [0.22, 10.2, 8.6], [0.42, 11.0, 8.8], [0.62, 10.6, 9.2], [0.82, 10.4, 9.4], [1, 7.4, 7.8]],
    upper: [[0, 5.2, 5.2], [0.38, 5.4, 5.0], [0.82, 4.2, 4.3], [1, 3.9, 4.0]],
    fore: [[0, 4.1, 4.2], [0.22, 4.5, 4.3], [0.78, 3.4, 3.4], [1, 3.1, 3.1]],
    thigh: [[0, 7.8, 8.2], [0.3, 8.0, 7.4], [0.72, 6.3, 5.6], [1, 4.8, 4.8]],
    shin: [[0, 4.8, 5.0], [0.26, 4.4, 6.0], [0.68, 3.5, 4.1], [1, 3.0, 3.0]],
    neck: 4.8, delt: 5.4, trap: 4.8, fist: 3.8, foot: 3.2,
  },
  heavyM: {
    torso: [[0, 8.0, 8.4], [0.25, 8.6, 7.6], [0.5, 8.8, 8.0], [0.72, 9.8, 8.8], [0.88, 10.0, 9.0], [1, 7.0, 7.4]],
    upper: [[0, 5.0, 5.0], [0.38, 5.4, 4.8], [0.82, 4.0, 4.2], [1, 3.7, 3.9]],
    fore: [[0, 4.0, 4.1], [0.22, 4.6, 4.3], [0.78, 3.3, 3.3], [1, 3.0, 3.0]],
    thigh: [[0, 7.2, 7.6], [0.3, 7.6, 7.0], [0.72, 6.0, 5.4], [1, 4.6, 4.6]],
    shin: [[0, 4.6, 4.8], [0.26, 4.2, 6.0], [0.68, 3.3, 4.0], [1, 2.8, 2.9]],
    neck: 4.4, delt: 5.4, trap: 4.4, fist: 3.6, foot: 3.0,
  },
};
const scaleProf = (prof, f, fb = f) => prof.map(([t, a, b]) => [t, a * f, b * fb]);
// global slimming pass: keeps every build's character but avoids heavy, sumo-like legs
const BUILD_SLIM = { torso: 0.93, upper: 0.94, fore: 0.94, thigh: 0.8, shin: 0.85 };
for (const b of Object.values(BUILDS)) for (const part in BUILD_SLIM) b[part] = scaleProf(b[part], BUILD_SLIM[part]);

// Resolve a look into the palette of material ramps used for drawing
function buildLookPalette(look) {
  const P = {};
  const add = (name, hex) => { if (!hex) return; P[name] = makeRamp(hex); P[name + 'D'] = makeRamp(shade(hex, -0.22)); };
  add('skin', look.skin);
  add('hair', look.hair && look.hair.color);
  add('beard', look.beard && look.beard.color);
  add('top', look.top.color);
  add('trim', look.top.trim || shade(look.top.color, -0.3));
  add('sleeve', look.arms.sleeveColor || look.top.color);
  add('wraps', look.arms.wraps);
  add('gauntlet', look.arms.gauntlet);
  add('pants', look.legs.pants);
  add('feet', look.legs.feetColor);
  add('belt', look.belt);
  add('sash', look.sash && look.sash.color);
  add('band', look.headband && look.headband.color);
  add('pad', look.shoulderPad);
  P.eye = look.eyes;
  P.sclera = look.sclera;
  P.brow = look.brows || (look.hair && look.hair.style !== 'bald' ? shade(look.hair.color, -0.15) : shade(look.skin, -0.55));
  P.lips = look.lips || shade(look.skin, -0.35);
  P.mouth = '#3a1418';
  P.necklace = look.necklace;
  return P;
}

// ---- hair styles: { back(d), front(d), chains(R) } ---------------------------------
const HAIR = {
  none: {},
  bald: {
    front(d) { const s = d.hp(-0.15, 0.62); rasterPx(d.buf, s[0], s[1], d.P.skin.hi); },
  },
  topknot: {
    front(d) {
      rasterGroup(d.buf, [[...d.hp(-0.4, 0.95), ...d.hp(-0.4, 0.95), d.R * 0.32, d.R * 0.32, d.P.hair]]);
      const s = d.hp(-0.1, 0.62); rasterPx(d.buf, s[0], s[1], d.P.skin.hi);
    },
    chains: (R) => [{ kind: 'hair', anchor: (J, hp) => hp(-0.5, 1.05), n: 3, seg: R * 0.42, r: [R * 0.22, R * 0.12], grav: 0.3, damp: 0.84, drift: 0.08 }],
  },
  short: {
    front(d) {
      rasterGroup(d.buf, [
        [...d.hp(-0.38, 0.44), ...d.hp(-0.56, -0.02), d.R * 0.68, d.R * 0.52, d.P.hair],
        [...d.hp(0.0, 0.74), ...d.hp(0.6, 0.62), d.R * 0.28, d.R * 0.16, d.P.hair],
      ]);
    },
  },
  ponytail: {
    front(d) {
      rasterGroup(d.buf, [
        [...d.hp(-0.42, 0.42), ...d.hp(-0.6, -0.12), d.R * 0.66, d.R * 0.5, d.P.hair],
        [...d.hp(-0.05, 0.74), ...d.hp(0.55, 0.62), d.R * 0.3, d.R * 0.16, d.P.hair],
      ]);
    },
    chains: (R) => [{ kind: 'hair', anchor: (J, hp) => hp(-0.8, 0.42), n: 7, seg: R * 0.5, r: [R * 0.44, R * 0.14], grav: 0.3, damp: 0.86, drift: 0.13 }],
  },
  long: {
    back(d) { rasterGroup(d.buf, [[...d.hp(-0.5, 0.2), ...d.hp(-0.7, -1.3), d.R * 0.8, d.R * 0.6, d.P.hairD]]); },
    front(d) { HAIR.short.front(d); },
    chains: (R) => [{ kind: 'hair', anchor: (J, hp) => hp(-0.7, -0.8), n: 5, seg: R * 0.5, r: [R * 0.5, R * 0.2], grav: 0.32, damp: 0.86, drift: 0.1 }],
  },
  bun: {
    front(d) {
      HAIR.short.front(d);
      rasterGroup(d.buf, [[...d.hp(-0.78, 0.6), ...d.hp(-0.78, 0.6), d.R * 0.4, d.R * 0.4, d.P.hair]]);
    },
  },
  spiky: {
    front(d) {
      const sp = [];
      for (const [a, b] of [[-0.7, 0.4], [-0.35, 0.75], [0.05, 0.85], [0.4, 0.7]]) sp.push([...d.hp(a, b), ...d.hp(a - 0.45, b + 0.5), d.R * 0.3, d.R * 0.08, d.P.hair]);
      rasterGroup(d.buf, [...sp, [...d.hp(-0.38, 0.44), ...d.hp(-0.56, -0.02), d.R * 0.68, d.R * 0.52, d.P.hair], [...d.hp(0.05, 0.74), ...d.hp(0.62, 0.62), d.R * 0.28, d.R * 0.15, d.P.hair]]);
    },
  },
  mohawk: {
    front(d) {
      rasterGroup(d.buf, [[...d.hp(-0.75, 0.6), ...d.hp(0.35, 0.95), d.R * 0.24, d.R * 0.2, d.P.hair], [...d.hp(-0.5, 0.75), ...d.hp(0.1, 1.15), d.R * 0.18, d.R * 0.12, d.P.hair]]);
    },
  },
  afro: {
    back(d) { rasterGroup(d.buf, [[...d.hp(-0.25, 0.35), ...d.hp(-0.25, 0.35), d.R * 1.2, d.R * 1.2, d.P.hair]]); },
    front(d) { rasterGroup(d.buf, [[...d.hp(0.15, 0.7), ...d.hp(0.6, 0.6), d.R * 0.3, d.R * 0.2, d.P.hair]]); },
  },
};

const BEARD = {
  full(d) {
    rasterGroup(d.buf, [
      [...d.hp(0.22, -0.7), ...d.hp(0.44, -1.18), d.R * 0.5, d.R * 0.32, d.P.beard],
      [...d.hp(-0.32, -0.2), ...d.hp(0.08, -0.66), d.R * 0.28, d.R * 0.42, d.P.beard],
      [...d.hp(0.6, -0.34), ...d.hp(0.92, -0.42), d.R * 0.15, d.R * 0.12, d.P.beard],
    ]);
  },
  short(d) {
    rasterGroup(d.buf, [
      [...d.hp(0.1, -0.48), ...d.hp(0.62, -0.68), d.R * 0.42, d.R * 0.3, d.P.beard],
      [...d.hp(0.58, -0.3), ...d.hp(0.88, -0.36), d.R * 0.14, d.R * 0.12, d.P.beard],
    ]);
  },
  goatee(d) {
    rasterGroup(d.buf, [
      [...d.hp(0.55, -0.66), ...d.hp(0.6, -0.95), d.R * 0.2, d.R * 0.14, d.P.beard],
      [...d.hp(0.58, -0.3), ...d.hp(0.88, -0.36), d.R * 0.13, d.R * 0.11, d.P.beard],
    ]);
  },
};

// ---- face features (drawn as fills, no outline) ------------------------------------------
function featLine(d, a, b, r, hex) {
  const buf = d.buf;
  if (r < 0.75) {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
    const col = packHex(hex);
    for (let i = 0; i <= n; i++) rasterPx(buf, lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n), col);
  } else rasterCapsule(buf, a[0], a[1], b[0], b[1], r, r, flatRamp(hex), 1);
}
function drawFace(d, expr) {
  const { hp, R, P } = d;
  const tex = d.faceTex;
  if (tex) { rasterHeadTexture(d.buf, d.J.head, d.J.hfwd, d.J.hup, R, tex); return; }
  const angry = expr === 'angry', pain = expr === 'pain', ko = expr === 'ko', happy = expr === 'happy';
  // eyes
  if (ko) {
    featLine(d, hp(0.32, 0.18), hp(0.52, -0.02), R * 0.06, P.eye);
    featLine(d, hp(0.32, -0.02), hp(0.52, 0.18), R * 0.06, P.eye);
  } else if (pain) {
    featLine(d, hp(0.3, 0.14), hp(0.56, 0.04), R * 0.07, P.eye);
    featLine(d, hp(0.8, 0.12), hp(0.92, 0.04), R * 0.06, P.eye);
  } else {
    featLine(d, hp(0.3, 0.06), hp(0.52, 0.06), R * 0.12, P.sclera);
    featLine(d, hp(0.52, 0.05), hp(0.56, 0.05), R * 0.088, P.eye);
    featLine(d, hp(0.86, 0.05), hp(0.88, 0.05), R * 0.085, P.eye);
  }
  // brows
  const bf = angry || pain ? 0.17 : happy ? 0.33 : 0.27;
  featLine(d, hp(0.26, 0.33), hp(0.6, bf + 0.03), R * 0.075, P.brow);
  featLine(d, hp(0.78, bf + 0.05), hp(0.94, bf), R * 0.07, P.brow);
  // mouth
  if (angry || pain || ko) {
    featLine(d, hp(0.6, -0.5), hp(0.74, -0.53), R * (pain ? 0.15 : 0.12), P.mouth);
  } else if (happy) {
    featLine(d, hp(0.5, -0.42), hp(0.62, -0.52), R * 0.07, P.lips);
    featLine(d, hp(0.62, -0.52), hp(0.8, -0.44), R * 0.07, P.lips);
  } else {
    featLine(d, hp(0.56, -0.5), hp(0.78, -0.48), R * 0.07, P.lips);
  }
}

// Texture-mapped face (photo). The face occupies the front 3/4 of the head disc.
function rasterHeadTexture(buf, hd, fw, up, R, tex) {
  const ox = buf.ox, oy = buf.oy;
  const ext = R * 1.25;
  const x0 = Math.max(0, Math.floor(hd[0] - ext + ox)), x1 = Math.min(buf.w - 1, Math.ceil(hd[0] + ext + ox));
  const y0 = Math.max(0, Math.floor(hd[1] - ext + oy)), y1 = Math.min(buf.h - 1, Math.ceil(hd[1] + ext + oy));
  const u0 = -0.3 * R, uw = 1.42 * R, v0 = 1.02 * R, vh = 2.12 * R;
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const px = i - ox + 0.5 - hd[0], py = j - oy + 0.5 - hd[1];
      if (px * px + py * py > R * R * 1.08 && !(px * fw[0] + py * fw[1] > 0 && -(px * up[0] + py * up[1]) > 0.2 * R)) continue;
      const lx = px * fw[0] + py * fw[1];
      const ly = px * up[0] + py * up[1];
      const u = (lx - u0) / uw, v = (v0 - ly) / vh;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      const c = tex.data[Math.floor(v * tex.h) * tex.w + Math.floor(u * tex.w)];
      if (c >>> 24 > 128) buf.data[j * buf.w + i] = buf.override ? buf.override.mid : c;
    }
  }
}

const Body = {
  // secondary-motion chains (hair, headband tails, sash) implied by a look
  chainSpecs(look, rig, headArt) {
    const k = rig.k, R = rig.headR * k;
    const out = [];
    const fromArt = (key, fallback) => {
      if (!headArt || !headArt.anchors || !headArt.anchors[key]) return fallback;
      const [ax, ay] = headArt.anchors[key], [px, py] = headArt.pivot;
      const a = (ax - px) / R, b = (py - ay) / R;
      return (J, hp) => hp(a, b);
    };
    const hs = HAIR[look.hair ? look.hair.style : 'none'];
    if (hs && hs.chains && !(look.face && look.face.hideHair)) {
      for (const c of hs.chains(R)) out.push({ ...c, anchor: fromArt('hair', c.anchor) });
    }
    if (look.headband && look.headband.tails !== false)
      out.push({ kind: 'band', anchor: fromArt('band', (J, hp) => hp(-0.98, 0.42)), n: 4, seg: R * 0.5, r: [R * 0.17, R * 0.14], grav: 0.2, damp: 0.86, drift: 0.2 });
    if (look.sash && look.sash.tails !== false) {
      const hipR = BUILDS[look.build].torso[0][2] * k;
      out.push({ kind: 'sash', anchor: (J, hp, at) => at(J.pelvis, -hipR + 1, 0), n: 5, seg: 4.2 * k, r: [1.8 * k, 1.1 * k], grav: 0.38, damp: 0.84, drift: 0.06 });
    }
    return out;
  },

  draw(buf, J, look, P, f, opts = {}) {
    const R = J.R, k = J.k;
    const up = J.hup, fw = J.hfwd, hd = J.head;
    const hp = (a, b) => [hd[0] + fw[0] * a * R + up[0] * b * R, hd[1] + fw[1] * a * R + up[1] * b * R];
    const tl = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1;
    const td = [(J.neck[0] - J.hip[0]) / tl, (J.neck[1] - J.hip[1]) / tl];
    const pr = [-td[1], td[0]];
    const at = (p, a, b) => [p[0] + pr[0] * a + td[0] * b, p[1] + pr[1] * a + td[1] * b];
    const faceTex = look.face ? FaceLib.texture(look.face) : null;
    const def = opts.def || (f && f.def);
    const palIdx = opts.palIdx !== undefined ? opts.palIdx : (f ? f.palIdx : 0);
    const build = BUILDS[look.build] || BUILDS.athleticM;
    const d = { buf, J, look, P, R, k, hp, at, faceTex, build, td, pr, tl };
    const portrait = !!opts.portrait;
    const painted = def && def.head && !faceTex;
    const hair = HAIR[look.hair ? look.hair.style : 'none'] || HAIR.none;
    const hideHair = look.face && look.face.hideHair && faceTex;
    const expr = opts.expr || (f ? f.expression() : 'neutral');

    // 1. chains behind the body
    const chains = f ? f.chainsLocal() : (opts.chains || []);
    for (const c of chains) {
      if (!c.pts) continue;
      const ramp = c.spec.kind === 'band' ? P.band : c.spec.kind === 'sash' ? P.sash : P.hair;
      if (!ramp || (hideHair && c.spec.kind === 'hair')) continue;
      const prims = [];
      const n = c.pts.length;
      for (let i = 0; i < n - 1; i++) {
        const r0 = lerp(c.spec.r[0], c.spec.r[1], i / (n - 1)), r1 = lerp(c.spec.r[0], c.spec.r[1], (i + 1) / (n - 1));
        prims.push([c.pts[i][0], c.pts[i][1], c.pts[i + 1][0], c.pts[i + 1][1], r0, r1, ramp]);
      }
      rasterGroup(buf, prims);
    }
    if (!painted && !hideHair && hair.back) hair.back(d);

    // 2. far limbs (darker)
    if (!portrait) {
      this.arm(d, J.shF, J.elF, J.haF, 'D', J.pose.openF, J.pose.eF);
      this.leg(d, J.hipF, J.knF, J.anF, J.toF, 'D', J.pose.kF);
    }
    // 3. torso + near leg
    this.torso(d);
    if (!portrait) this.leg(d, J.hipN, J.knN, J.anN, J.toN, '', J.pose.kN);
    // 4. neck & head
    const neckTop = hp(0.05, -0.55);
    rasterShapes(buf, [{ limb: [J.neck[0] - td[0] * 2 * k, J.neck[1] - td[1] * 2 * k, neckTop[0], neckTop[1]],
      prof: [[0, build.neck * 1.25, build.neck * 1.15], [0.5, build.neck, build.neck], [1, build.neck, build.neck]], scale: k, flip: -1, ramp: P.skin }]);
    if (painted) {
      const deg = Math.atan2(up[0], -up[1]) / DEG;
      rasterSprite(buf, HeadArt.get(def, palIdx, look, expr, deg), hd[0], hd[1]);
    } else {
      rasterGroup(buf, [
        [hd[0], hd[1], hd[0], hd[1], R, R, P.skin],
        [...hp(0.28, -0.42), ...hp(0.56, -0.6), R * 0.42, R * 0.4, P.skin],
        [...hp(0.84, 0.02), ...hp(1.03, -0.1), R * 0.18, R * 0.15, P.skin],
      ]);
      featLine(d, hp(-0.12, -0.02), hp(-0.18, -0.16), R * 0.12, shade(look.skin, -0.25));
      drawFace(d, expr);
      if (look.beard && BEARD[look.beard.style] && !faceTex) BEARD[look.beard.style](d);
      if (!hideHair && hair.front) hair.front(d);
      if (look.headband) rasterGroup(buf, [[...hp(-0.98, 0.42), ...hp(0.96, 0.4), R * 0.14, R * 0.14, P.band]]);
    }
    // 5. near arm in front
    if (!portrait) this.arm(d, J.shN, J.elN, J.haN, '', J.pose.openN, J.pose.eN);
    if (look.shoulderPad) rasterShapes(buf, [{ cap: [J.shN[0], J.shN[1] - 1 * k, J.shN[0] - 1 * k, J.shN[1] + 1 * k, build.delt * 1.15 * k, build.delt * 1.05 * k], ramp: P.pad }]);
  },

  // material for the torso surface at (t along spine, s across: -1 back .. +1 front)
  torsoMaterial(d) {
    const { look, P } = d;
    const style = look.top.style;
    const beltT = 0.16;
    return (t, s) => {
      if (t < beltT) return P.pants;
      switch (style) {
        case 'tank': return t > 0.9 && s > 0.15 ? P.skin : P.top;
        case 'crop': return t > 0.46 ? (t > 0.9 && s > 0.15 ? P.skin : P.top) : P.skin;
        case 'vest': return s < 0.12 ? P.top : P.skin;
        case 'gi': return t > 0.7 && s > 0.3 && s < 0.3 + (t - 0.7) * 3 ? P.skin : P.top;
        case 'tee': case 'sweater': {
          if (t > 0.92 && s > 0.2) return P.skin;
          if (look.top.stripes) for (const y of look.top.stripes) if (Math.abs(t - y) < 0.025) return P.trim;
          return P.top;
        }
        case 'hoodie': return t > 0.93 && s > 0.3 ? P.skin : (t > 0.24 && t < 0.42 && s > 0.35 ? P.topD : P.top);
        default: return P.skin;
      }
    };
  },

  torso(d) {
    const { buf, J, look, P, k, at, build, td } = d;
    const prof = build.torso;
    const base = [J.hip[0] - td[0] * 3 * k, J.hip[1] - td[1] * 3 * k];
    const top = [J.neck[0], J.neck[1]];
    const mat = this.torsoMaterial(d);
    const shoulderRamp = look.top.style === 'shirtless' ? P.skin : P.top;
    const trap = build.trap * k;
    rasterShapes(buf, [
      { limb: [base[0], base[1], top[0], top[1]], prof, ramp: mat, flip: -1, scale: k },
      { cap: [J.neck[0] - td[0] * 3 * k, J.neck[1] - td[1] * 3 * k, J.shF[0], J.shF[1], trap, trap * 0.9], ramp: shoulderRamp },
      { cap: [J.neck[0] - td[0] * 3 * k, J.neck[1] - td[1] * 3 * k, J.shN[0], J.shN[1], trap, trap * 0.9], ramp: shoulderRamp },
    ]);
    if (look.top.style === 'hoodie') {
      // the hood bunched on the upper back, behind the neck
      rasterShapes(buf, [{ cap: [...at(J.neck, -trap * 1.0, -1.2 * k), ...at(J.neck, -trap * 0.5, 1.4 * k), trap * 1.05, trap * 0.85], ramp: P.topD }]);
    }
    // surface detail: muscle definition on bare skin, tank-top straps, folds
    const len = Math.hypot(top[0] - base[0], top[1] - base[1]);
    const pt = (t, s) => {
      const p = profAt(prof, t);
      const r = (s >= 0 ? p[1] : p[2]) * k;
      return at([base[0] + td[0] * len * t, base[1] + td[1] * len * t], s * r, 0);
    };
    const skinFront = look.top.style === 'vest' || look.top.style === 'shirtless';
    const col = shade(look.skin, -0.32);
    if (skinFront) {
      featLine(d, pt(0.7, 0.25), pt(0.73, 0.95), 0.5, col);
      for (const t of [0.34, 0.45, 0.56]) featLine(d, pt(t, 0.55), pt(t + 0.01, 0.85), 0.5, col);
      featLine(d, pt(0.3, 0.72), pt(0.62, 0.72), 0.5, shade(look.skin, -0.18));
    } else if (look.top.style === 'crop') {
      for (const t of [0.26, 0.36]) featLine(d, pt(t, 0.55), pt(t + 0.01, 0.85), 0.5, col);
    }
    if (look.top.trim && (look.top.style === 'tank' || look.top.style === 'crop')) {
      featLine(d, pt(0.9, 0.2), pt(0.93, 0.95), 0.5, look.top.trim);
      featLine(d, pt(0.6, 0.98), pt(0.6, 0.3), 0.5, shade(look.top.color, -0.18));
    }
    if (look.top.style === 'hoodie') {
      const tc = look.top.trim || shade(look.top.color, 0.5);
      featLine(d, pt(0.92, 0.55), pt(0.74, 0.62), 0.5, tc);
      featLine(d, pt(0.92, 0.8), pt(0.76, 0.86), 0.5, tc);
      featLine(d, pt(0.43, 0.4), pt(0.43, 0.98), 0.5, shade(look.top.color, -0.35));
    }
    if (look.sash) {
      const hipR = profAt(prof, 0.16);
      rasterShapes(buf, [{ cap: [...pt(0.16, -1.05), ...pt(0.16, 1.05), 2.8 * k, 2.8 * k], ramp: P.sash }]);
    } else if (look.belt) {
      rasterShapes(buf, [{ cap: [...pt(0.16, -1.0), ...pt(0.16, 1.0), 1.5 * k, 1.5 * k], ramp: P.belt }]);
    }
    if (look.necklace) {
      const c = packHex(look.necklace);
      for (let i = 0; i < 6; i++) { const b = pt(0.86 - i * 0.025, 0.2 + i * 0.13); rasterPx(buf, b[0], b[1], c); }
    }
  },

  arm(d, sh, el, ha, D, open, eSign) {
    const { buf, look, P, k, build } = d;
    const A = look.arms;
    const ts = look.top.style;
    const sleeve = A.sleeve || (ts === 'gi' || ts === 'hoodie' || ts === 'sweater' ? 'long' : ts === 'tee' ? 'short' : null);
    const skin = P['skin' + D], sl = P['sleeve' + D];
    const gear = A.gauntlet ? P['gauntlet' + D] : A.wraps ? P['wraps' + D] : null;
    const flip = -(eSign || -1);
    const upMat = sleeve === 'long' ? sl : sleeve === 'short' ? (t) => (t < 0.5 ? sl : skin) : skin;
    const foreMat = (t) => {
      if (A.gauntlet && t > 0.4) return gear;
      if (A.wraps && t > 0.6) return gear;
      if (sleeve === 'long' && t < 0.85) return sl;
      return skin;
    };
    const ux = ha[0] - el[0], uy = ha[1] - el[1], ul = Math.hypot(ux, uy) || 1;
    const dir = [ux / ul, uy / ul];
    const fs = build.fist * k;
    const sx = el[0] - sh[0], sy = el[1] - sh[1];
    const deltEnd = [sh[0] + sx * 0.42, sh[1] + sy * 0.42];
    const gScale = A.gauntlet ? 1.04 : 1;
    const hand = open
      ? { limb: [ha[0] - dir[0] * 0.5 * k, ha[1] - dir[1] * 0.5 * k, ha[0] + dir[0] * 5 * k, ha[1] + dir[1] * 5 * k], prof: [[0, 2.1, 1.7], [0.6, 2.0, 1.5], [1, 1.2, 1.0]], scale: k * fs / (2.5 * k), ramp: gear || skin, flip }
      : { limb: [ha[0] - dir[0] * 1.4 * k, ha[1] - dir[1] * 1.4 * k, ha[0] + dir[0] * 2.4 * k, ha[1] + dir[1] * 2.4 * k], prof: [[0, 2.2, 2.2], [0.45, 2.9, 2.7], [1, 2.4, 2.0]], scale: k * gScale * fs / (2.5 * k), ramp: gear || skin, flip };
    rasterShapes(buf, [
      { limb: [sh[0], sh[1], el[0], el[1]], prof: build.upper, ramp: upMat, flip, scale: k },
      { limb: [el[0], el[1], ha[0], ha[1]], prof: A.gauntlet ? build.fore.map(([t, a, b]) => [t, t > 0.4 ? a * 1.06 : a, t > 0.4 ? b * 1.06 : b]) : build.fore, ramp: foreMat, flip, scale: k },
      { limb: [sh[0] - sx * 0.08, sh[1] - sy * 0.08, deltEnd[0], deltEnd[1]], prof: [[0, build.delt * 0.95, build.delt], [0.45, build.delt * 1.05, build.delt * 1.02], [1, build.upper[1][1] * 0.95, build.upper[1][2] * 0.9]], ramp: sleeve ? sl : skin, flip, scale: k },
      hand,
    ]);
  },

  leg(d, hip, kn, an, to, D, kSign) {
    const { buf, look, P, k, build } = d;
    const Lg = look.legs;
    const baggy = Lg.style === 'baggy';
    const pants = P['pants' + D];
    const lower = Lg.feet === 'bare' || Lg.feet === 'shoes' ? P['skin' + D] : (P['feet' + D] || P['skin' + D]);
    const cutT = Lg.feet === 'boots' ? 0.45 : Lg.feet === 'wraps' ? 0.7 : baggy ? 0.84 : 0.9;
    const flip = kSign || 1;
    const thighProf = baggy ? scaleProf(build.thigh, 1.07, 1.05) : build.thigh;
    const shinProf = build.shin.map(([t, a, b]) => {
      const bag = baggy && t < cutT ? 1.1 + t * 0.12 : t < cutT ? 1.02 : 1;
      return [t, a * bag, b * (baggy && t < cutT ? 1.06 + t * 0.1 : 1)];
    });
    const fdx = to[0] - an[0], fdy = to[1] - an[1], fl = Math.hypot(fdx, fdy) || 1;
    const fdir = [fdx / fl, fdy / fl];
    const fs = build.foot / 2.3;
    rasterShapes(buf, [
      { limb: [hip[0], hip[1], kn[0], kn[1]], prof: thighProf, ramp: pants, flip, scale: k },
      { limb: [kn[0], kn[1], an[0], an[1]], prof: shinProf, ramp: (t) => (t < cutT ? pants : lower), flip, scale: k },
      { limb: [an[0] - fdir[0] * 1.6 * k, an[1] - fdir[1] * 1.6 * k, to[0] + fdir[0] * 0.8 * k, to[1] + fdir[1] * 0.8 * k],
        prof: [[0, 2.3, 2.4], [0.3, 2.5, 2.1], [0.75, 1.9, 1.3], [1, 1.4, 1.0]], ramp: P['feet' + D] || P['skin' + D], flip: 1, scale: k * fs },
    ]);
    if (baggy) {
      const m = [lerp(hip[0], kn[0], 0.6), lerp(hip[1], kn[1], 0.6)];
      featLine(d, m, [lerp(kn[0], an[0], 0.15), lerp(kn[1], an[1], 0.15)], 0.5, shade(look.legs.pants, -0.3));
    }
  },
};
