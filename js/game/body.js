'use strict';
// ---------------------------------------------------------------------------
// Generic character renderer: arcade karate fighters.
// A character's appearance is pure data (its `look`): skin, build, gi colors,
// belt, wraps... This module turns a solved skeleton + look into pixel art.
//
// The body is drawn as a few smooth-skinned layers (see "Skinned layers" in
// engine/raster.js), back to front:
//   far arm, far sleeve, far leg, far trouser leg, near leg, near trouser leg,
//   neck, gi jacket (torso + traps + skirt), belt, belt tails, head,
//   near arm, near sleeve.
// Each layer is ONE continuous distance field (limbs merged with a smooth
// minimum), so there are no seams or ball joints, and the outline is drawn
// once for the whole figure. Cloth (sleeves, trousers, jacket skirt) is a
// separate layer over the anatomy: wider than the limb inside it, sagging on
// the side that faces the ground, and the skirt hem and belt tails swing on
// secondary-motion chains.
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
  build: 'athleticM',             // anatomy preset (see BUILDS), scaled by rig.k
  // karate gi. color: jacket; pants: trousers (default = color); trim: lapels, cuffs, jacket edge;
  // sleeves: 'long' | 'mid' (to mid-forearm) | 'short' | 'none' (torn off); length: jacket skirt length
  gi: { color: '#ecebe4', pants: null, trim: null, sleeves: 'mid', length: 1 },
  belt: { color: '#1c1a1e', tails: true },
  wraps: null,                    // hand wraps color (fists and wrists)
};

// Anatomy presets: [t, front, back] radius profiles at body scale 1.
// front = anterior side (chest, biceps, quads, shin), back = posterior (back, triceps, hamstrings, calf).
// Heroic arcade proportions: broad chest, thick neck, heavy forearms, big fists and feet.
const HERO = {
  torso: [[0, 7.2, 7.4], [0.22, 6.6, 6.6], [0.45, 7.4, 7.0], [0.68, 8.9, 7.8], [0.86, 9.3, 8.0], [1, 5.8, 6.0]],
  upper: [[0, 5.0, 5.0], [0.4, 5.3, 4.8], [0.85, 3.9, 3.9], [1, 3.6, 3.7]],
  fore: [[0, 3.9, 3.9], [0.25, 4.5, 4.1], [0.7, 3.5, 3.2], [1, 2.9, 2.6]],
  thigh: [[0, 5.2, 5.6], [0.3, 5.4, 5.0], [0.75, 4.3, 3.9], [1, 3.4, 3.4]],
  shin: [[0, 3.8, 4.0], [0.28, 3.5, 5.0], [0.7, 2.7, 3.2], [1, 2.3, 2.4]],
  neck: 3.9, trap: 4.0, fist: 3.2, foot: 2.9,
};
const scaleProf = (prof, f, fb = f) => prof.map(([t, a, b]) => [t, a * f, b * fb]);
function makeBuild(m, extra = {}) {
  return {
    torso: scaleProf(HERO.torso, m.torso), upper: scaleProf(HERO.upper, m.arm), fore: scaleProf(HERO.fore, m.arm),
    thigh: scaleProf(HERO.thigh, m.leg), shin: scaleProf(HERO.shin, m.leg),
    neck: HERO.neck * m.neck, trap: HERO.trap * m.torso, fist: HERO.fist * m.fist, foot: HERO.foot * m.foot, ...extra,
  };
}
const BUILDS = {
  athleticM: makeBuild({ torso: 1, arm: 1, leg: 1, neck: 1, fist: 1, foot: 1 }),
  leanM: makeBuild({ torso: 0.86, arm: 0.84, leg: 0.86, neck: 0.84, fist: 0.9, foot: 0.92 }),   // long and wiry
  stockyM: makeBuild({ torso: 1.06, arm: 1.08, leg: 1.06, neck: 1.1, fist: 1.06, foot: 1.02 }), // compact and solid
  heavyM: makeBuild({ torso: 1.05, arm: 1.1, leg: 1.06, neck: 1.08, fist: 1.1, foot: 1.06 }),
  bigM: makeBuild({ torso: 1, arm: 1.16, leg: 1.12, neck: 1.3, fist: 1.16, foot: 1.1 }, {     // big, with a belly
    torso: [[0, 9.2, 8.8], [0.22, 10.4, 8.4], [0.42, 11.0, 8.6], [0.62, 10.6, 9.0], [0.82, 10.4, 9.2], [1, 7.0, 7.4]],
  }),
  athleticF: makeBuild({ torso: 0.8, arm: 0.76, leg: 0.84, neck: 0.66, fist: 0.8, foot: 0.84 }),
};

// Draw layers (back to front). Also the bit used in layer `joins` masks.
const LY = { farArm: 1, farSleeve: 2, farLeg: 3, farPants: 4, nearLeg: 5, nearPants: 6, neck: 7, torso: 8, belt: 9, tails: 10, head: 11, nearArm: 12, nearSleeve: 13 };
const LBIT = id => 1 << id;

// Gi cut, in body units (times rig.k): how much the cloth stands off the body
const GI = {
  jacket: 1.0, blouse: 0.9,      // jacket over the torso, bunching above the belt
  sleeve: [1.5, 1.8], cuff: 1.4, // sleeve over the upper arm (front, back), extra flare at the cuff
  pants: [1.4, 1.6], hem: 1.6,   // trouser leg over the thigh, extra flare at the hem
  beltH: 3.4, hemLen: 12,       // belt height above the hip joint, jacket skirt length below the belt
  pantsCut: 0.8,                 // trousers end this far down the shin (above the ankle)
};
const SLEEVE_CUT = { long: 0.86, mid: 0.4 };

// sample a profile over [t0, t1] into a new 0..1 profile, adding (front, back) cloth offsets that ramp from a0 to a1
function clothProf(prof, t0, t1, a0, a1, b0 = a0, b1 = a1) {
  const out = [];
  for (let i = 0; i <= 6; i++) {
    const u = i / 6, p = profAt(prof, t0 + (t1 - t0) * u);
    out.push([u, p[1] + a0 + (a1 - a0) * u, p[2] + b0 + (b1 - b0) * u]);
  }
  return out;
}
// Body-unit shapes for a look (cached on its palette)
function giShapes(look) {
  const b = BUILDS[look.build] || BUILDS.athleticM;
  const g = look.gi || LOOK_DEFAULTS.gi;
  const torso = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, p = profAt(b.torso, t);
    const bl = GI.blouse * Math.exp(-Math.pow((t - 0.3) / 0.09, 2));
    torso.push([t, p[1] + GI.jacket + bl, p[2] + GI.jacket + bl]);
  }
  const cut = SLEEVE_CUT[g.sleeves] || 0.5;
  const n = b.neck;
  return {
    b, torso, cut,
    neck: [[0, n * 1.3, n * 1.25], [0.45, n, n], [1, n * 0.92, n * 0.92]],
    trap: [[0, b.trap + GI.jacket, b.trap + GI.jacket], [1, b.trap * 0.85 + GI.jacket, b.trap * 0.85 + GI.jacket]],
    sleeveUp: clothProf(b.upper, 0, 1, GI.sleeve[0] + 0.5, GI.sleeve[0], GI.sleeve[1] + 0.5, GI.sleeve[1]),
    sleeveShort: clothProf(b.upper, 0, 0.8, GI.sleeve[0] + 0.5, GI.sleeve[0] + GI.cuff * 0.6, GI.sleeve[1] + 0.5, GI.sleeve[1] + GI.cuff * 0.6),
    sleeveFore: clothProf(b.fore, 0, cut, GI.sleeve[0] + 0.3, GI.sleeve[0] + GI.cuff, GI.sleeve[1] + 0.3, GI.sleeve[1] + GI.cuff),
    shinLow: clothProf(b.shin, 0.5, 1, 0, 0),
    pantsThigh: clothProf(b.thigh, 0, 1, GI.pants[0], GI.pants[0] + 0.3, GI.pants[1], GI.pants[1] + 0.3),
    pantsShin: clothProf(b.shin, 0, GI.pantsCut, GI.pants[0] + 0.4, GI.pants[0] + GI.hem, GI.pants[1] + 0.4, GI.pants[1] + GI.hem),
    fist: scaleProf([[0, 3.1, 2.9], [0.4, 3.8, 3.5], [1, 3.6, 3.1]], b.fist / 3.2),
    hand: scaleProf([[0, 2.4, 2.0], [0.5, 2.4, 1.9], [0.85, 2.1, 1.6], [1, 1.7, 1.3]], b.fist / 3.2),
    foot: scaleProf([[0, 2.5, 2.5], [0.3, 2.8, 2.1], [0.75, 2.1, 1.5], [1, 1.6, 1.15]], b.foot / 2.9),
    hemLen: GI.hemLen * (g.length || 1),
  };
}
// Where the belt and jacket skirt sit (shared by the renderer and the chain specs)
function giFrame(look, rig) {
  const k = rig.k, S = giShapes(look);
  const len = rig.torso * k + 3 * k;
  const tBelt = (GI.beltH * k + 3 * k) / len;
  const p = profAt(S.torso, tBelt);
  return { beltH: GI.beltH * k, wF: p[1] * k, wB: p[2] * k, hemLen: S.hemLen * k };
}

// Tone ramps: [deep shadow, shadow, mid, light, highlight] + outline. Shadows shift cool
// (indigo for cloth, warm red-brown for skin), lights shift warm.
const RAMP_TINTS = {
  skin: { lo2: '#3a1222', lo: '#82333a', hi: '#fff2dc', hi2: '#fffcf4', out: '#1e0a0e', a: [0.62, 0.4, 0.34, 0.6, 0.82] },
  cloth: { lo2: '#0e0a24', lo: '#241a4c', hi: '#fff8ea', hi2: '#ffffff', out: '#08060f', a: [0.66, 0.4, 0.3, 0.55, 0.84] },
};
function toneRamp(hex, kind) {
  const T = RAMP_TINTS[kind];
  return {
    hex,
    t: [packHex(mixHex(hex, T.lo2, T.a[0])), packHex(mixHex(hex, T.lo, T.a[1])), packHex(hex), packHex(mixHex(hex, T.hi, T.a[2])), packHex(mixHex(hex, T.hi2, T.a[3]))],
    out: packHex(mixHex(hex, T.out, T.a[4])),
  };
}
const farHex = hex => mixHex(hex, '#1c1640', 0.16);   // limbs on the far side sit slightly in shadow

// Resolve a look into the palette: ramps for the painted head + the material table for the body
function buildLookPalette(look) {
  const P = {};
  const add = (name, hex) => { if (!hex) return; P[name] = makeRamp(hex); P[name + 'D'] = makeRamp(shade(hex, -0.22)); };
  add('skin', look.skin);
  add('hair', look.hair && look.hair.color);
  add('beard', look.beard && look.beard.color);
  add('band', look.headband && look.headband.color);
  P.eye = look.eyes;
  P.sclera = look.sclera;
  P.brow = look.brows || (look.hair && look.hair.style !== 'bald' ? shade(look.hair.color, -0.15) : shade(look.skin, -0.55));
  P.lips = look.lips || shade(look.skin, -0.35);
  P.mouth = '#3a1418';
  // body materials (index 0 = none)
  const gi = look.gi || LOOK_DEFAULTS.gi;
  const belt = typeof look.belt === 'string' ? { color: look.belt } : (look.belt || null);
  P.M = [null]; P.mi = {};
  const mat = (name, hex, kind) => {
    P.mi[name] = P.M.length; P.M.push(toneRamp(hex, kind));
    P.mi[name + 'D'] = P.M.length; P.M.push(toneRamp(farHex(hex), kind));
  };
  mat('skin', look.skin, 'skin');
  mat('gi', gi.color, 'cloth');
  mat('pants', gi.pants || gi.color, 'cloth');
  mat('trim', gi.trim || shade(gi.color, -0.35), 'cloth');
  mat('belt', belt ? belt.color : gi.color, 'cloth');
  mat('wraps', look.wraps || '#eeeae0', 'cloth');
  P.belt = belt;
  P.S = giShapes(look);
  return P;
}

// tone from the light term (see layerFill): cloth reads matte, skin gets a sheen
const toneCloth = lv => (lv > 0.8 ? 3 : lv > 0.36 ? 2 : lv > -0.12 ? 1 : 0);
const toneSkin = lv => (lv > 0.9 ? 4 : lv > 0.62 ? 3 : lv > 0.24 ? 2 : lv > -0.15 ? 1 : 0);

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
      if (c >>> 24 > 128) { buf.data[j * buf.w + i] = buf.override ? buf.override.mid : c; buf.direct(j * buf.w + i); }
    }
  }
}

const v2 = {
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  dir(a, b) { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; },
  add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s],
};

const Body = {
  _LI: Array.from({ length: 16 }, () => ({ ax: 0, ay: 0, r2: 0, joins: 0 })),

  // secondary-motion chains implied by a look: hair, headband tails, belt tails, jacket hem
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
    const G = giFrame(look, rig);
    // jacket skirt corners: their hang (last point - anchor) shapes the skirt, so the hem lags and sways
    out.push({ kind: 'hem', side: 1, anchor: (J, hp, at) => at(J.hip, G.wF, G.beltH), n: 3, seg: G.hemLen / 2, r: [0, 0], grav: 0.8, damp: 0.76, drift: 0.012 });
    out.push({ kind: 'hem', side: -1, anchor: (J, hp, at) => at(J.hip, -G.wB, G.beltH), n: 3, seg: G.hemLen / 2, r: [0, 0], grav: 0.8, damp: 0.76, drift: 0.02 });
    const belt = typeof look.belt === 'string' ? { color: look.belt } : look.belt;
    if (belt && belt.tails !== false) {
      out.push({ kind: 'belt', anchor: (J, hp, at) => at(J.hip, G.wF * 0.72, G.beltH - 0.3 * k), n: 4, seg: 2.5 * k, r: [1.25 * k, 1.1 * k], grav: 0.36, damp: 0.84, drift: 0.02 });
      out.push({ kind: 'belt', anchor: (J, hp, at) => at(J.hip, G.wF * 0.6, G.beltH - 0.3 * k), n: 4, seg: 2.9 * k, r: [1.2 * k, 1.05 * k], grav: 0.38, damp: 0.86, drift: 0.04 });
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
    const S = P.S, build = S.b;
    const chains = f ? f.chainsLocal() : (opts.chains || []);
    const LI = this._LI;
    for (const l of LI) { l.joins = 0; l.r2 = 0; }
    const d = { buf, J, look, P, R, k, hp, at, faceTex, build, S, td, pr, tl, chains, LI, mi: P.mi };
    const portrait = !!opts.portrait;
    const painted = def && def.head && !faceTex;
    const hair = HAIR[look.hair ? look.hair.style : 'none'] || HAIR.none;
    const hideHair = look.face && look.face.hideHair && faceTex;
    const expr = opts.expr || (f ? f.expression() : 'neutral');

    // 1. hair / headband chains behind the body (direct pixels)
    buf.curLayer = 0;
    for (const c of chains) {
      if (!c.pts || (c.spec.kind !== 'band' && c.spec.kind !== 'hair')) continue;
      const ramp = c.spec.kind === 'band' ? P.band : P.hair;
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

    // 2. far limbs, near leg
    if (!portrait) {
      this.arm(d, false);
      this.leg(d, false);
      this.leg(d, true);
    }
    // 3. neck, jacket, belt
    this.neck(d);
    this.torso(d);
    this.belt(d);
    // 4. head
    buf.curLayer = LY.head;
    if (painted && !opts.headless) {
      const deg = Math.atan2(up[0], -up[1]) / DEG;
      rasterSprite(buf, HeadArt.get(def, palIdx, look, expr, deg), hd[0], hd[1]);
    } else if (!opts.headless) {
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
    buf.curLayer = 0;
    // 5. near arm in front
    if (!portrait) this.arm(d, true);
    // 6. colors + outlines for the whole figure
    resolveLayers(buf, P.M, LI);
  },

  neck(d) {
    const { buf, J, k, S, hp, at, mi } = d;
    layerBegin(buf);
    const a = at(J.neck, 0, -3 * k), b = hp(0.05, -0.55);
    fieldLimb(buf, a[0], a[1], b[0], b[1], S.neck, k, -1, 0, 0);
    layerFill(buf, LY.neck, (id, t, s, lv) => mi.skin * 8 + toneSkin(lv));
  },

  // jacket: torso + trapezius slopes + the skirt below the belt, one continuous piece of cloth
  torso(d) {
    const { buf, J, k, S, td, at, mi, chains, look, P } = d;
    const base = [J.hip[0] - td[0] * 3 * k, J.hip[1] - td[1] * 3 * k], top = J.neck;
    const len = Math.hypot(top[0] - base[0], top[1] - base[1]) || 1;
    const tBelt = (GI.beltH * k + 3 * k) / len;
    const pt = (t, s) => {
      const p = profAt(S.torso, t), r = (s >= 0 ? p[1] : p[2]) * k;
      return at([base[0] + td[0] * len * t, base[1] + td[1] * len * t], s * r, 0);
    };
    d.pt = pt; d.tBelt = tBelt;
    // skirt corners hang from the belt line on their chains
    const pb = profAt(S.torso, tBelt), wF = pb[1] * k, wB = pb[2] * k;
    const hang = { 1: null, '-1': null };
    for (const c of chains) if (c.spec.kind === 'hem' && c.pts) hang[c.spec.side] = [c.pts[c.pts.length - 1][0] - c.pts[0][0], c.pts[c.pts.length - 1][1] - c.pts[0][1]];
    const hl = S.hemLen * k;
    // keep each corner within a cone around the torso's "down" so the skirt never flips out like a fin
    const cone = (h) => {
      if (!h) return [-td[0] * hl, -td[1] * hl];
      const l = Math.hypot(h[0], h[1]) || 1, dn = [-td[0], -td[1]];
      const c = (h[0] * dn[0] + h[1] * dn[1]) / l, sn = (dn[0] * h[1] - dn[1] * h[0]) / l;
      let a = Math.atan2(sn, c);
      const lim = 0.42;
      if (a > lim) a = lim; else if (a < -lim) a = -lim;
      const L = Math.max(hl * 0.8, Math.min(hl, l)), ca = Math.cos(a), sa = Math.sin(a);
      return [(dn[0] * ca - dn[1] * sa) * L, (dn[1] * ca + dn[0] * sa) * L];
    };
    const hF = cone(hang[1]), hB = cone(hang[-1]);
    const cF = at(J.hip, wF, GI.beltH * k), cB = at(J.hip, -wB, GI.beltH * k);
    const bF = at(J.hip, wF, GI.beltH * k + 2 * k), bB = at(J.hip, -wB, GI.beltH * k + 2 * k);
    const eF = v2.add(v2.add(cF, hF), d.pr, 1.4 * k), eB = v2.add(v2.add(cB, hB), d.pr, -1.8 * k);
    const skirt = [bB[0], bB[1], bF[0], bF[1], eF[0], eF[1], eB[0], eB[1]];
    const mid = v2.lerp(cB, cF, 0.5), midE = v2.lerp(eB, eF, 0.5);

    layerBegin(buf);
    fieldLimb(buf, base[0], base[1], top[0], top[1], S.torso, k, -1, 0, 0);
    const nb = at(J.neck, 0, -2.6 * k);
    fieldLimb(buf, nb[0], nb[1], J.shF[0], J.shF[1], S.trap, k, 1, 1, 2.4 * k);
    fieldLimb(buf, nb[0], nb[1], J.shN[0], J.shN[1], S.trap, k, 1, 2, 2.4 * k);
    fieldPoly(buf, skirt, 3, 1.2 * k, { thick: 3.5 * k, axis: [mid[0], mid[1], midE[0], midE[1]], half: (wF + wB) / 2 });
    const giM = mi.gi;
    layerFill(buf, LY.torso, (id, t, s, lv) => giM * 8 + toneCloth(lv));
    const L = LY.torso;
    // crossed lapels with the chest showing in the V
    const V = [...pt(0.97, -0.1), ...pt(0.97, 1.04), ...pt(0.42, 0.62)];
    paintPoly(buf, L, V, mi.skin);
    const l1a = pt(0.94, -0.2), l1b = pt(0.41, 0.62);
    paintLine(buf, L, l1a[0], l1a[1], l1b[0], l1b[1], mi.trim, 0);
    paintLine(buf, L, l1a[0] - td[0], l1a[1] - td[1], l1b[0] - td[0], l1b[1] - td[1], mi.trim, 0);
    // jacket front edge, down past the belt to the hem
    const e1 = pt(tBelt, 0.86), e2 = v2.lerp(eB, eF, 0.82);
    paintLine(buf, L, l1b[0], l1b[1], e1[0], e1[1], mi.trim, 0);
    paintLine(buf, L, e1[0], e1[1], e2[0], e2[1], mi.trim, 0);
    // pec line inside the V
    const p1 = pt(0.7, 0.3), p2 = pt(0.66, 0.8);
    paintLine(buf, L, p1[0], p1[1], p2[0], p2[1], -1, -1, mi.skin);
    // cloth folds
    const fold = (a, b, dt = -1) => paintLine(buf, L, a[0], a[1], b[0], b[1], -1, dt, giM);
    fold(pt(tBelt + 0.05, 0.32), pt(0.5, -0.32));
    fold(pt(tBelt + 0.05, 0.6), pt(0.43, 0.22));
    fold(pt(0.6, -0.5), pt(0.86, -0.82));
    fold(pt(tBelt + 0.03, -0.3), pt(0.34, -0.7));
    fold(v2.lerp(cB, cF, 0.38), v2.lerp(eB, eF, 0.3));
    fold(v2.lerp(cB, cF, 0.62), v2.lerp(eB, eF, 0.58));
  },

  belt(d) {
    const { buf, k, mi, chains, P } = d;
    if (!P.belt) return;
    const t = d.tBelt;
    const a = d.pt(t, -1.06), b = d.pt(t, 1.06), kn = d.pt(t, 0.76);
    const bandR = 1.45;
    layerBegin(buf);
    fieldLimb(buf, a[0], a[1], b[0], b[1], [[0, bandR, bandR], [1, bandR, bandR]], k, 1, 0, 0);
    fieldLimb(buf, kn[0], kn[1], kn[0], kn[1] + 0.01, [[0, 1.9, 1.9], [1, 1.9, 1.9]], k, 1, 1, 0.5 * k);
    layerFill(buf, LY.belt, (id, tt, s, lv) => mi.belt * 8 + (id === 1 ? Math.max(1, toneCloth(lv)) : toneCloth(lv)));
    // tails, hanging in front of the jacket
    layerBegin(buf);
    let any = false, id = 0;
    for (const c of chains) {
      if (c.spec.kind !== 'belt' || !c.pts) continue;
      any = true;
      const n = c.pts.length;
      for (let i = 0; i < n - 1; i++) {
        const r0 = lerp(c.spec.r[0], c.spec.r[1], i / (n - 1)), r1 = lerp(c.spec.r[0], c.spec.r[1], (i + 1) / (n - 1));
        fieldLimb(buf, c.pts[i][0], c.pts[i][1], c.pts[i + 1][0], c.pts[i + 1][1], [[0, r0, r0], [1, r1, r1]], 1, 1, id, 0.6 * k, i === n - 2 ? { cutB: true } : null);
      }
      id++;
    }
    if (any) layerFill(buf, LY.tails, (i, tt, s, lv) => mi.belt * 8 + toneCloth(lv));
  },

  arm(d, near) {
    const { buf, J, look, k, S, mi, LI } = d;
    const sh = near ? J.shN : J.shF, el = near ? J.elN : J.elF, ha = near ? J.haN : J.haF;
    const open = near ? J.pose.openN : J.pose.openF, eS = near ? J.pose.eN : J.pose.eF;
    const D = near ? '' : 'D';
    const LS = near ? LY.nearArm : LY.farArm, LC = near ? LY.nearSleeve : LY.farSleeve;
    const flip = -(eS || -1);
    const sl = look.gi.sleeves || 'mid';
    const bareUpper = sl === 'none' || sl === 'short';
    const dir = v2.dir(el, ha);
    const skin = mi['skin' + D], wraps = mi['wraps' + D];
    // anatomy: (upper arm), forearm and a big fist or blade hand, one smooth piece
    layerBegin(buf);
    if (bareUpper) fieldLimb(buf, sh[0], sh[1], el[0], el[1], S.b.upper, k, flip, 0, 0);
    fieldLimb(buf, el[0], el[1], ha[0], ha[1], S.b.fore, k, flip, 1, 1.4 * k);
    const ha0 = v2.add(ha, dir, open ? -0.4 * k : 0.6 * k), ha1 = v2.add(ha, dir, open ? 3.8 * k : 3.4 * k);
    fieldLimb(buf, ha0[0], ha0[1], ha1[0], ha1[1], open ? S.hand : S.fist, k, flip, 2, 0, open ? null : { cutB: true });
    const n = [dir[1] * flip, -dir[0] * flip];   // toward the thumb side
    const wr = !!look.wraps;
    layerFill(buf, LS, (id, t, s, lv) => ((wr && (id >= 2 || (id === 1 && t > 0.86))) ? wraps : skin) * 8 + toneSkin(lv));
    const hm = wr ? wraps : skin;
    if (!open) {   // wrist crease, knuckles, and the thumb folded across the fingers
      const c = v2.lerp(ha0, ha1, 0.6), r = S.fist[1][1] * k;
      const w0 = v2.add(ha0, n, r * 0.9), w1 = v2.add(ha0, n, -r * 0.9);
      paintLine(buf, LS, w0[0], w0[1], w1[0], w1[1], -1, -1, hm);
      paintLine(buf, LS, c[0] + n[0] * r * 0.9, c[1] + n[1] * r * 0.9, c[0] - n[0] * r * 0.3, c[1] - n[1] * r * 0.3, -1, -1, hm);
      const t0 = v2.add(v2.lerp(ha0, ha1, 0.25), n, r * 0.55), t1 = v2.add(v2.lerp(ha0, ha1, 0.75), n, r * 0.45);
      paintLine(buf, LS, t0[0], t0[1], t1[0], t1[1], -1, -1, hm);
    } else {      // wrist crease, fingers held together
      const r = S.hand[0][1] * k, w0 = v2.add(ha0, n, r * 0.9), w1 = v2.add(ha0, n, -r * 0.8);
      paintLine(buf, LS, w0[0], w0[1], w1[0], w1[1], -1, -1, hm);
      const f0 = v2.add(v2.lerp(ha0, ha1, 0.45), n, -0.2 * k), f1 = v2.add(v2.lerp(ha0, ha1, 0.95), n, -0.1 * k);
      paintLine(buf, LS, f0[0], f0[1], f1[0], f1[1], -1, -1, hm);
    }
    if (bareUpper) {   // muscle definition: deltoid cap and the biceps/triceps split
      const ua = v2.dir(sh, el), un = [ua[1] * flip, -ua[0] * flip], ur = S.b.upper[1][1] * k;
      const p0 = v2.add(v2.lerp(sh, el, 0.12), un, ur * 0.85), p1 = v2.add(v2.lerp(sh, el, 0.42), un, -ur * 0.3);
      paintLine(buf, LS, p0[0], p0[1], p1[0], p1[1], -1, -1, skin);
      const q0 = v2.add(v2.lerp(sh, el, 0.45), un, -ur * 0.15), q1 = v2.add(v2.lerp(sh, el, 0.82), un, -ur * 0.1);
      paintLine(buf, LS, q0[0], q0[1], q1[0], q1[1], -1, -1, skin);
      const li = LI[LS];
      li.ax = sh[0]; li.ay = sh[1]; li.r2 = Math.pow(S.b.upper[0][1] * k * 1.6, 2); li.joins = LBIT(LY.torso) | LBIT(LY.neck);
    }
    if (sl === 'none') return;
    // sleeve: loose cloth over the arm, sagging toward the ground, cut flat at the cuff
    layerBegin(buf);
    const top = v2.add(sh, v2.dir(el, sh), 1.2 * k);
    let cuffLen;
    if (sl === 'short') {
      const e = v2.lerp(sh, el, 0.8);
      fieldLimb(buf, top[0], top[1], e[0], e[1], S.sleeveShort, k, flip, 0, 0, { cutB: true, sag: 0.8 * k });
      cuffLen = Math.hypot(e[0] - top[0], e[1] - top[1]);
    } else {
      fieldLimb(buf, top[0], top[1], el[0], el[1], S.sleeveUp, k, flip, 0, 0, { sag: 0.9 * k });
      const e = v2.lerp(el, ha, S.cut);
      fieldLimb(buf, el[0], el[1], e[0], e[1], S.sleeveFore, k, flip, 1, 2.2 * k, { cutB: true, sag: 1.3 * k });
      cuffLen = Math.hypot(e[0] - el[0], e[1] - el[1]);
    }
    const cuffT = 1 - (1.5 * k) / (cuffLen || 1), cuffId = sl === 'short' ? 0 : 1;
    const giM = mi['gi' + D], trim = mi['trim' + D];
    layerFill(buf, LC, (id, t, s, lv) => (id === cuffId && t > cuffT ? trim : giM) * 8 + toneCloth(lv));
    // folds: creases on the inside of the elbow when it bends, one down the upper sleeve
    const u1 = v2.dir(el, sh), u2 = v2.dir(el, ha);
    const bend = u1[0] * u2[0] + u1[1] * u2[1];   // cos of the elbow angle (1 = folded)
    const inner = v2.dir([0, 0], [u1[0] + u2[0], u1[1] + u2[1]]);
    if (bend > -0.7) {
      const o = v2.add(el, inner, 1.2 * k);
      const a1 = v2.add(v2.add(el, u1, 5 * k), inner, 2.2 * k), a2 = v2.add(v2.add(el, u2, 4 * k), inner, 2.2 * k);
      paintLine(buf, LC, o[0], o[1], a1[0], a1[1], -1, -1, giM);
      paintLine(buf, LC, o[0], o[1], a2[0], a2[1], -1, -1, giM);
    }
    const f0 = v2.lerp(sh, el, 0.35), f1 = v2.lerp(sh, el, 0.75);
    const nn = [-u1[1] * flip * 2 * k, u1[0] * flip * 2 * k];
    paintLine(buf, LC, f0[0] + nn[0], f0[1] + nn[1], f1[0] - nn[0], f1[1] - nn[1], -1, -1, giM);
    const li = LI[LC];
    li.ax = sh[0]; li.ay = sh[1]; li.r2 = Math.pow(S.sleeveUp[0][1] * k * 1.5, 2); li.joins = LBIT(LY.torso) | LBIT(LY.neck);
  },

  leg(d, near) {
    const { buf, J, k, S, mi, LI } = d;
    const hip = near ? J.hipN : J.hipF, kn = near ? J.knN : J.knF, an = near ? J.anN : J.anF, to = near ? J.toN : J.toF;
    const kS = near ? J.pose.kN : J.pose.kF;
    const D = near ? '' : 'D';
    const LS = near ? LY.nearLeg : LY.farLeg, LP = near ? LY.nearPants : LY.farPants;
    const flip = kS || 1;
    const fdir = v2.dir(an, to), fup = [fdir[1], -fdir[0]];
    const sole = S.foot[1][2] * k * 0.95;
    const anV = v2.add(an, fup, sole * 0.9);
    // anatomy: shin and a big bare foot (sole resting on the ankle line)
    layerBegin(buf);
    const sk = v2.lerp(kn, anV, 0.5);   // the upper shin is always inside the trouser leg
    fieldLimb(buf, sk[0], sk[1], anV[0], anV[1], S.shinLow, k, flip, 0, 0, { cutA: true });
    const f0 = v2.add(v2.add(an, fup, sole), fdir, -2.0 * k), f1 = v2.add(v2.add(to, fup, sole), fdir, 1.3 * k);
    fieldLimb(buf, f0[0], f0[1], f1[0], f1[1], S.foot, k, 1, 1, 1.2 * k);
    const skin = mi['skin' + D];
    layerFill(buf, LS, (id, t, s, lv) => skin * 8 + toneSkin(lv));
    const tc = v2.lerp(f0, f1, 0.82);
    paintLine(buf, LS, tc[0], tc[1], tc[0] + fup[0] * 2 * k, tc[1] + fup[1] * 2 * k, -1, -1);
    // trouser leg: wide, hanging, ends above the ankle
    layerBegin(buf);
    const th0 = v2.add(hip, v2.dir(kn, hip), 1.5 * k);
    fieldLimb(buf, th0[0], th0[1], kn[0], kn[1], S.pantsThigh, k, flip, 0, 0, { sag: 1.4 * k });
    const hem = v2.lerp(kn, anV, GI.pantsCut);
    fieldLimb(buf, kn[0], kn[1], hem[0], hem[1], S.pantsShin, k, flip, 1, 2.6 * k, { cutB: true, sag: 1.0 * k });
    if (!near) {   // the low crotch of gi trousers: cloth webbing between the thighs
      const top = d.at(J.hip, 0, 1.5 * k), a = v2.lerp(J.hipF, J.knF, 0.42), b = v2.lerp(J.hipN, J.knN, 0.42);
      fieldPoly(buf, [top[0], top[1], a[0], a[1], b[0], b[1]], 2, 2.2 * k, { thick: 3 * k });
    }
    const pants = mi['pants' + D];
    const shinLen = Math.hypot(hem[0] - kn[0], hem[1] - kn[1]) || 1, hemT = 1 - (1.1 * k) / shinLen;
    layerFill(buf, LP, (id, t, s, lv) => pants * 8 + Math.max(0, toneCloth(lv) - (id === 1 && t > hemT ? 1 : 0)));
    // folds: creases behind a bent knee, one down the thigh, one down the shin
    const u1 = v2.dir(kn, hip), u2 = v2.dir(kn, an);
    const bend = u1[0] * u2[0] + u1[1] * u2[1];
    const inner = v2.dir([0, 0], [u1[0] + u2[0], u1[1] + u2[1]]);
    if (bend > -0.8) {
      const o = v2.add(kn, inner, 1.5 * k);
      const a1 = v2.add(v2.add(kn, u1, 6 * k), inner, 3 * k), a2 = v2.add(v2.add(kn, u2, 5 * k), inner, 3 * k);
      paintLine(buf, LP, o[0], o[1], a1[0], a1[1], -1, -1, pants);
      paintLine(buf, LP, o[0], o[1], a2[0], a2[1], -1, -1, pants);
    }
    const n1 = [-u1[1] * flip, u1[0] * flip];
    const g0 = v2.add(v2.lerp(hip, kn, 0.3), n1, -2.5 * k), g1 = v2.add(v2.lerp(hip, kn, 0.8), n1, 1.5 * k);
    paintLine(buf, LP, g0[0], g0[1], g1[0], g1[1], -1, -1, pants);
    const s0 = v2.add(v2.lerp(kn, hem, 0.25), n1, 1.5 * k), s1 = v2.add(v2.lerp(kn, hem, 0.9), n1, 2.4 * k);
    paintLine(buf, LP, s0[0], s0[1], s1[0], s1[1], -1, -1, pants);
    if (near) {   // the near thigh flows out of the crotch without a seam
      const li = LI[LP];
      li.ax = J.hip[0]; li.ay = J.hip[1] + 2 * k; li.r2 = Math.pow(6 * k, 2); li.joins = LBIT(LY.farPants);
    }
  },
};
