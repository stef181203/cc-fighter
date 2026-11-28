'use strict';
// ---------------------------------------------------------------------------
// Sculpted heads: a tiny signed-distance-field head model, ray-marched in 3/4
// view and quantized into pixel art. Proportions come from a real head shape
// (cranium, jaw, cheekbones, brow ridge, nose, lips, eye sockets, ears, neck),
// so faces stay anatomically correct at any size. Hair, headband, beard and
// topknot are extra volumes; expressions change brows, lids and mouth.
//
// Character spec (all optional): head3d: {
//   sex: 'f' | 'm', size: px per head unit in-game (~20),
//   jaw, chin, cheek, brow, nose, lips, neck  (shape multipliers, ~1),
//   hair: 'none' | 'ponytail' | 'short' | 'long' | 'curly' | 'spiky' | 'slick', hairVolume,
//   hairline (y of the front hairline, ~0.17; higher = receding), topknot, bun: true,
//   beard: null | 'full' | 'short' | 'stubble', beardLen, stache (mustache size),
//   glasses: { color, thick }, smile: true (neutral face shows teeth), headband: true,
//   anchors: { hair: [x, y, z], band: [x, y, z] }   // model space, for chains
// }
// Model space: head height ~1, y up, z = facing direction, x = sideways.
// ---------------------------------------------------------------------------
const M_SKIN = 1, M_HAIR = 2, M_BAND = 3, M_BEARD = 4, M_LIP = 5, M_EYE = 6, M_GLASS = 11;
const YAW = 58 * DEG, YC = Math.cos(YAW), YS = Math.sin(YAW);

const sdSph = (x, y, z, cx, cy, cz, r) => { const a = x - cx, b = y - cy, c = z - cz; return Math.sqrt(a * a + b * b + c * c) - r; };
function sdEll(x, y, z, cx, cy, cz, rx, ry, rz) {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
  const k0 = Math.sqrt(px * px + py * py + pz * pz);
  const k1 = Math.sqrt(px * px / (rx * rx) + py * py / (ry * ry) + pz * pz / (rz * rz));
  return k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
}
function sdCap(x, y, z, ax, ay, az, bx, by, bz, r) {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az;
  const h = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
  const a = px - dx * h, b = py - dy * h, c = pz - dz * h;
  return Math.sqrt(a * a + b * b + c * c) - r;
}
function sdBox(x, y, z, cx, cy, cz, hx, hy, hz) {
  const qx = Math.abs(x - cx) - hx, qy = Math.abs(y - cy) - hy, qz = Math.abs(z - cz) - hz;
  const a = qx > 0 ? qx : 0, b = qy > 0 ? qy : 0, c = qz > 0 ? qz : 0;
  return Math.sqrt(a * a + b * b + c * c) + Math.min(Math.max(qx, qy, qz), 0);
}
function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }
function smax(a, b, k) { return -smin(-a, -b, k); }
function hash3(a, b, c) { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }
// hair keeps its hue in the light (a plain light tint turns dark hair grey)
function hairRamp(hex) {
  if (!hex) return null;
  const [r, g, b] = hexToRgb(hex);
  const lift = c => Math.min(255, Math.round(c * 1.45 + 10));
  const hi = '#' + [lift(r), lift(g), lift(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  return { hex, hi: packHex(hi), mid: packHex(hex), lo: packHex(shade(hex, -0.3)), lo2: packHex(shade(hex, -0.52)), out: packHex(shade(hex, -0.74)) };
}
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function makeHeadSDF(sp, expr) {
  const f = sp.sex === 'f';
  const jaw = sp.jaw || (f ? 0.88 : 1.02), chin = sp.chin || (f ? 0.85 : 1.05), cheek = sp.cheek || 1;
  const brow = sp.brow || (f ? 0.55 : 1), nose = sp.nose || (f ? 0.85 : 1.05), lips = sp.lips || (f ? 1.12 : 0.95);
  const neck = sp.neck || (f ? 0.105 : 0.15);
  const hair = sp.hair || 'none';
  const g = sp.hairVolume !== undefined ? sp.hairVolume : ({ short: 0.045, curly: 0.05, spiky: 0.04, slick: 0.016 }[hair] || 0.028);
  const hl = sp.hairline !== undefined ? sp.hairline : 0.17;
  const smile = sp.smile && (expr === 'neutral' || expr === 'happy');
  const G = sp.glasses, gt = G ? (G.thick || 0.02) : 0;
  const out = { mat: M_SKIN };
  out.d = (x, y, z) => {
    const ax = Math.abs(x);
    let d = sdEll(x, y, z, 0, 0.1, -0.03, 0.3, 0.335, 0.37);
    d = smin(d, sdEll(x, y, z, 0, -0.17, 0.05, 0.235 * jaw, 0.25, 0.27), 0.1);
    d = smin(d, sdSph(x, y, z, 0, -0.36, 0.15 + 0.01 * chin, 0.085 * chin), 0.07);
    d = smin(d, sdSph(ax, y, z, 0.155, -0.05, 0.13, 0.1 * cheek), 0.06);
    d = smin(d, sdCap(x, y, z, -0.15, 0.075, 0.236, 0.15, 0.075, 0.236, 0.035 + 0.02 * brow), 0.05);
    d = smin(d, sdCap(x, y, z, 0, 0.05, 0.285, 0, -0.1, 0.33 + 0.025 * nose, 0.03 * nose), 0.03);
    d = smin(d, sdSph(x, y, z, 0, -0.115, 0.335 + 0.025 * nose, 0.04 * nose), 0.025);
    d = smin(d, sdSph(ax, y, z, 0.035, -0.135, 0.315, 0.028 * nose), 0.02);
    d = smin(d, sdEll(ax, y, z, 0.295, -0.02, -0.03, 0.035, 0.085, 0.055), 0.025);
    d = smin(d, sdCap(x, y, z, 0, -0.28, -0.04, 0, -0.62, -0.06, neck), 0.07);
    d = smax(d, -sdSph(ax, y, z, 0.095, 0.0, 0.275, 0.056 + 0.008 * brow), 0.03);
    let mat = M_SKIN;
    const lip = sdEll(x, y, z, 0, -0.232, 0.27, 0.078 * lips, 0.03 * lips, 0.036);
    if (lip < d + 0.006) mat = M_LIP;
    d = smin(d, lip, 0.012);
    const eye = sdSph(ax, y, z, 0.095, 0.0, 0.236, 0.047);
    if (eye < d) { d = eye; mat = M_EYE; }
    // stubble: a thin shell over the skin of the jaw, chin and upper lip
    if (sp.beard === 'stubble') {
      const lim = -0.08 + (-0.17 + 0.08) * sstep(0.06, 0.22, z);
      let reg = Math.max(sdEll(x, y, z, 0, -0.3, 0.08, 0.3, 0.33, 0.34), y - lim);
      reg = Math.min(reg, sdCap(ax, y, z, 0, -0.19, 0.31, 0.085, -0.205, 0.28, 0.028));
      reg = Math.max(reg, -sdEll(x, y, z, 0, -0.238, 0.29, 0.07, 0.024, 0.06));
      reg = Math.max(reg, -0.44 - y);
      const b = Math.max(d - 0.007, reg);
      if (b < d) { d = b; mat = M_BEARD; }
    }
    if (hair !== 'none') {
      const curly = hair === 'curly';
      let h = sdEll(x, y, z, 0, 0.11, -0.04, 0.3 + g, 0.335 + g, 0.37 + g);
      if (curly) {
        // extra volume on top and a messy fringe, with a bumpy curl surface
        h = smin(h, sdEll(x, y, z, 0, 0.3, 0.0, 0.27, 0.15, 0.34), 0.07);
        h = smin(h, sdSph(x, y, z, -0.03, 0.25, 0.27, 0.06), 0.04);
        h = smin(h, sdSph(x, y, z, 0.09, 0.26, 0.25, 0.05), 0.04);
        h = (h - 0.016 * Math.sin(x * 38 + 1.3) * Math.sin(y * 35 + 0.7) * Math.sin(z * 37 + 2.1)) * 0.8;
      } else if (hair === 'spiky') {
        // short messy hair: tufts sticking up and forward on top
        const top = sstep(0.12, 0.3, y);
        h -= top * 0.03 * Math.max(0, Math.sin(x * 44 + 0.4) * Math.sin(z * 40 + 1.1));
        h = smin(h, sdSph(x, y, z, 0.02, 0.27, 0.24, 0.05), 0.04);
        h *= 0.8;
      }
      h = Math.max(h, -sdBox(x, y, z, 0, hl - 0.39, 0.33, 0.5, 0.39, 0.3));
      if (hair === 'ponytail' || hair === 'short' || curly || hair === 'spiky' || hair === 'slick') h = Math.max(h, -sdBox(x, y, z, 0, -0.36, 0.02, 0.5, 0.27, 0.24));
      if (hair === 'long') h = smin(h, Math.max(sdEll(x, y, z, 0, -0.1, -0.12, 0.3, 0.45, 0.28), -sdBox(x, y, z, 0, -0.2, 0.3, 0.5, 0.45, 0.32)), 0.05);
      if (sp.bun) h = smin(h, sdSph(x, y, z, 0, 0.21, -0.42, 0.085), 0.03);
      if (h < d) { d = h; mat = M_HAIR; }
    }
    if (sp.headband) {
      const yb = 0.2 - 0.06 * z;
      const b = Math.max(sdEll(x, y, z, 0, 0.11, -0.04, 0.32 + g, 0.355 + g, 0.39 + g), Math.abs(y - yb) - 0.033);
      if (b < d) { d = b; mat = M_BAND; }
    }
    if (sp.topknot) {
      const t = Math.min(sdSph(x, y, z, 0, 0.47, -0.13, 0.085), sdCap(x, y, z, 0, 0.4, -0.08, 0, 0.5, -0.15, 0.045));
      if (t < d) { d = t; mat = M_HAIR; }
    }
    if (sp.beard && sp.beard !== 'stubble') {
      const long = (sp.beard === 'full' ? 1 : 0.6) * (sp.beardLen || 1);
      const st = sp.stache || 1;
      const lim = 0.02 + (-0.19 - 0.02) * sstep(0.06, 0.22, z);
      let b = Math.max(sdEll(x, y, z, 0, -0.27 - 0.06 * long, 0.08, 0.27, 0.27 + 0.08 * long, 0.31), y - lim);
      b = Math.max(b, -0.12 - z);
      b = Math.min(b, sdCap(ax, y, z, 0, -0.192, 0.31, 0.09 * st, -0.2, 0.29, 0.03 * st));
      b = Math.min(b, sdCap(ax, y, z, 0.09 * st, -0.2, 0.29, 0.105 * st, -0.27 - 0.02 * (st - 1), 0.26, 0.022 * st));
      if (expr === 'pain' || expr === 'ko' || expr === 'angry') b = Math.max(b, -sdEll(x, y, z, 0, -0.245, 0.3, 0.06, 0.035, 0.1));
      else if (smile) b = Math.max(b, -sdEll(x, y, z, 0, -0.238, 0.3, 0.062, 0.026, 0.1));
      if (b < d) { d = b; mat = M_BEARD; }
    }
    if (G) {
      // glasses: two rounded-rectangle frames, a bridge and temple arms (the lenses are clear)
      const qx = Math.abs(ax - 0.1) - 0.058, qy = Math.abs(y - 0.008) - 0.036;
      const r2 = Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2) + Math.min(Math.max(qx, qy), 0) - 0.014;
      const zc = 0.33 - 0.45 * ax * ax;
      let gd = Math.max(Math.abs(r2) - gt * 0.5, Math.abs(z - zc) - 0.011);
      gd = Math.min(gd, sdCap(x, y, z, -0.03, 0.03, 0.33, 0.03, 0.03, 0.33, gt * 0.45));
      gd = Math.min(gd, sdCap(ax, y, z, 0.17, 0.03, 0.318, 0.312, 0.04, 0.05, gt * 0.42));
      gd = Math.min(gd, sdCap(ax, y, z, 0.312, 0.04, 0.05, 0.3, 0.0, -0.08, gt * 0.42));
      if (gd < d) { d = gd; mat = M_GLASS; }
    }
    out.mat = mat;
    return d;
  };
  return out;
}

const Head3D = {
  cache: new Map(),
  bounds: { u0: -0.62, u1: 0.62, v0: -0.7, v1: 0.62 },

  project(x, y, z) { return [x * YC + z * YS, y, -x * YS + z * YC]; },
  // pixel geometry of a head at scale S
  frame(S) {
    const b = this.bounds;
    const w = Math.ceil((b.u1 - b.u0) * S) + 4, h = Math.ceil((b.v1 - b.v0) * S) + 4;
    return { w, h, px: Math.round(-b.u0 * S) + 2, py: Math.round(b.v1 * S) + 2 };
  },
  // pivot + chain anchors in pixel coordinates (used by Body.chainSpecs)
  anchorArt(sp) {
    const S = sp.size || 20, fr = this.frame(S);
    const anchors = {};
    for (const key in (sp.anchors || {})) {
      const [x, y, z] = sp.anchors[key];
      const [u, v] = this.project(x, y, z);
      anchors[key] = [fr.px + u * S, fr.py - v * S];
    }
    return { pivot: [fr.px, fr.py], anchors };
  },

  render(sp, look, expr, S, opts = {}) {
    const SS = opts.ss || 3;
    const fr = this.frame(S);
    const { w, h, px, py } = fr;
    const sdf = makeHeadSDF(sp, expr);
    const D = sdf.d;
    // light (view space: right, up, toward viewer) -> model space
    let lx = 0.5, ly = 0.62, lz = 0.62;
    const ll = Math.sqrt(lx * lx + ly * ly + lz * lz); lx /= ll; ly /= ll; lz /= ll;
    const Lx = lx * YC - lz * YS, Ly = ly, Lz = lx * YS + lz * YC;
    const vx = -YS, vz = YC;  // view direction into the screen, in model space (negated)
    const n = w * h;
    const NS = 11;
    const cnt = new Uint16Array(n * NS), lum = new Float32Array(n * NS);
    const depth = new Float32Array(n).fill(-9);
    const eyeIris = sp.irisCut || 0.72;
    const closed = expr === 'pain' || expr === 'happy';
    const mouthOpen = expr === 'pain' || expr === 'ko' ? 1 : expr === 'angry' ? 0.55 : 0;
    const browBias = expr === 'angry' ? -1 : expr === 'pain' ? 1 : 0;
    const smile = sp.smile && (expr === 'neutral' || expr === 'happy');
    const browThick = 0.017 + 0.008 * (sp.brow || 1);
    // trace one orthographic ray; result in tM (0 = miss), tL (light), tZ (depth)
    let tM = 0, tL = 0, tZ = 0;
    const trace = (u, v) => {
      tM = 0;
      const r2 = 0.9025 - u * u - (v + 0.1) * (v + 0.1);
      if (r2 <= 0 && v > -0.3) return;
      let Zv = r2 > 0 ? Math.sqrt(r2) + 0.02 : 0.6, x = 0, y = v, z = 0, hit = false;
      for (let k = 0; k < 48; k++) {
        x = u * YC - Zv * YS; z = u * YS + Zv * YC;
        const dd = D(x, y, z);
        if (dd < 0.002) { hit = true; break; }
        Zv -= dd > 0.003 ? dd : 0.003;
        if (Zv < -1) return;
      }
      if (!hit) return;
      const e = 0.004;
      const k1 = D(x + e, y - e, z - e), k2 = D(x - e, y - e, z + e), k3 = D(x - e, y + e, z - e), k4 = D(x + e, y + e, z + e);
      let nx = k1 - k2 - k3 + k4, ny = -k1 - k2 + k3 + k4, nz = -k1 + k2 - k3 + k4;
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const ao = clamp(D(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05) / 0.05, 0, 1);
      D(x, y, z);
      let m = sdf.mat;
      const ndl = nx * Lx + ny * Ly + nz * Lz;
      let lv = Math.pow(0.5 * ndl + 0.5, 1.6) * (0.55 + 0.45 * ao);
      const rim = 1 - Math.abs(nx * vx + nz * vz);
      lv += rim * rim * rim * 0.08;
      const ax = Math.abs(x);
      if (m === M_SKIN && z > 0.17 && ax > 0.03 && ax < 0.2) {
        const by = 0.105 + browBias * (0.2 - ax) * 0.28;
        if (Math.abs(y - by) < browThick) m = 7;
      }
      if (m === M_EYE) {
        if (closed || expr === 'ko') m = Math.abs(y) < 0.012 ? 7 : M_SKIN;
        else if ((z - 0.236) / 0.047 > eyeIris && y < 0.03) m = 8;
        else if (y > 0.028) m = 7;
      }
      if (m === M_LIP && smile && Math.abs(y + 0.236) < 0.011 && ax < 0.058) m = 10;
      if (m === M_LIP && mouthOpen > 0 && Math.abs(y + 0.235) < 0.011 + 0.016 * mouthOpen && ax < 0.055 + 0.01 * mouthOpen) m = expr === 'angry' && y > -0.236 ? 10 : 9;
      if (m === M_BEARD && mouthOpen > 0 && Math.abs(y + 0.245) < 0.03 && ax < 0.055 && z > 0.24) m = expr === 'angry' && y > -0.245 ? 10 : 9;
      if (m === M_HAIR && (sp.hair === 'curly' || sp.hair === 'spiky')) lv *= 0.78 + 0.34 * hash3(Math.floor(x * 34), Math.floor(y * 34), Math.floor(z * 34));
      else if (m === M_HAIR && sp.hair === 'slick') lv *= 0.86 + 0.18 * (0.5 + 0.5 * Math.sin(x * 70 + y * 26)) + 0.04 * hash3(Math.floor(x * 30), Math.floor(y * 30), Math.floor(z * 30));
      else if (m === M_HAIR) lv *= 0.9 + 0.12 * hash3(Math.floor(x * 28), Math.floor(y * 40), Math.floor(z * 28)) + 0.05 * Math.sin(x * 30 + z * 18 + y * 6);
      else if (m === M_BEARD && sp.beard === 'stubble') lv *= 0.9 + 0.2 * hash3(Math.floor(x * 60), Math.floor(y * 60), Math.floor(z * 60));
      else if (m === M_BEARD) lv *= 0.86 + 0.2 * hash3(Math.floor(x * 30), Math.floor(y * 30), Math.floor(z * 30));
      tM = m; tL = lv; tZ = Zv;
    };
    // pass 1: one ray per pixel center
    const center = new Uint8Array(n);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      trace((i + 0.5 - px) / S, -(j + 0.5 - py) / S);
      const p = j * w + i;
      center[p] = tM;
      if (tM) { cnt[p * NS + tM - 1] = SS * SS; lum[p * NS + tM - 1] = tL * SS * SS; depth[p] = tZ; }
    }
    // pass 2: supersample only where the material changes (edges, features)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j * w + i, c = center[p];
      const edge = (i > 0 && center[p - 1] !== c) || (i < w - 1 && center[p + 1] !== c) || (j > 0 && center[p - w] !== c) || (j < h - 1 && center[p + w] !== c);
      if (!edge) continue;
      cnt.fill(0, p * NS, p * NS + NS); lum.fill(0, p * NS, p * NS + NS);
      for (let sj = 0; sj < SS; sj++) for (let si = 0; si < SS; si++) {
        trace((i + (si + 0.5) / SS - px) / S, -(j + (sj + 0.5) / SS - py) / S);
        if (!tM) continue;
        cnt[p * NS + tM - 1]++; lum[p * NS + tM - 1] += tL;
        if (tZ > depth[p]) depth[p] = tZ;
      }
    }
    // resolve each pixel: majority material, averaged light -> palette tone
    const P = buildLookPalette(look);
    const ramps = {
      1: P.skin, 2: hairRamp(look.hair && look.hair.color) || P.skin, 3: P.band || P.skin,
      4: hairRamp(look.beard && look.beard.color) || hairRamp(look.hair && look.hair.color) || P.skin, 5: makeRamp(look.lips || shade(look.skin, -0.28)),
      6: makeRamp(look.sclera || '#efeee6'), 7: makeRamp(shade(look.hair && look.hair.color ? look.hair.color : '#2a2020', -0.2)),
      8: makeRamp(look.eyes || '#2a3a30'), 9: makeRamp('#4a1a1c'), 10: makeRamp('#eae4d6'),
      11: makeRamp(sp.glasses ? sp.glasses.color || '#16181b' : '#16181b'),
    };
    const data = new Uint32Array(n);
    const matOf = new Uint8Array(n);
    const half = SS * SS * 0.42;
    for (let p = 0; p < n; p++) {
      let tot = 0, best = -1, bc = 0;
      for (let m = 0; m < NS; m++) { const c = cnt[p * NS + m]; tot += c; if (c > bc) { bc = c; best = m; } }
      // small features (brows, iris, mouth, eye white, lips) win over skin when they cover enough of the pixel
      if (cnt[p * NS + 10] >= SS * SS * 0.25) { best = 10; bc = cnt[p * NS + 10]; }
      else if (best === 0 || best === 3) for (const fm of [6, 7, 8, 9, 5, 4]) { const c = cnt[p * NS + fm]; if (c >= SS * SS * 0.3) { best = fm; bc = c; break; } }
      if (tot < half) continue;
      const v = lum[p * NS + best] / bc;
      const id = best + 1;
      const r = ramps[id] || P.skin;
      const flat = id === 6 || id === 7 || id === 8 || id === 9 || id === 10;
      data[p] = flat ? (v > 0.5 ? r.mid : r.lo) : id === 11 ? (v > 0.8 ? r.hi : v > 0.45 ? r.mid : r.lo) : v > 0.74 ? r.hi : v > 0.46 ? r.mid : v > 0.26 ? r.lo : r.lo2;
      matOf[p] = id;
    }
    // silhouette outline (not at the bottom of the neck)
    const out = packHex(HEAD_OUTLINE);
    const neckCut = Math.round(py + 0.52 * S);
    const res = new Uint32Array(n);
    res.set(data);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = j * w + i;
      if (data[p]) continue;
      if (j > neckCut) continue;
      if ((i > 0 && data[p - 1]) || (i < w - 1 && data[p + 1]) || (j > 0 && data[p - w]) || (j < h - 1 && data[p + w])) res[p] = out;
    }
    // inner contour where hair / beard / band meet skin (reads like hand-drawn line art)
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const p = j * w + i;
      if (matOf[p] !== 1) continue;
      const nb = [matOf[p - 1], matOf[p + 1], matOf[p - w], matOf[p + w]];
      if (nb.some(q => q === 2 || q === 4 || q === 3)) res[p] = P.skin.lo2;
    }
    // crisp pixel features at small sizes (eyes / mouth can blur when downsampled)
    if (S < 30) this.crispFeatures(res, w, h, px, py, S, sp, expr, depth, ramps, matOf);
    return { w, h, data: res, px, py, outCol: out };
  },

  crispFeatures(res, w, h, px, py, S, sp, expr, depth, ramps, matOf) {
    const put = (x, y, z, col) => {
      const [u, v, dz] = this.project(x, y, z);
      const i = Math.round(px + u * S - 0.5), j = Math.round(py - v * S - 0.5);
      if (i < 0 || j < 0 || i >= w || j >= h) return;
      if (dz < depth[j * w + i] - 0.06) return;   // hidden behind the nose / head
      res[j * w + i] = col;
    };
    const dark = ramps[7].mid, iris = ramps[8].lo, white = ramps[6].mid, mouth = ramps[9].mid;
    const closed = expr === 'pain' || expr === 'happy' || expr === 'ko';
    for (const sx of [-1, 1]) {
      if (closed) { put(0.095 * sx, 0.0, 0.282, dark); put(0.075 * sx, 0.004, 0.27, dark); continue; }
      put(0.095 * sx, 0.004, 0.282, iris);
      if (sx < 0) put(0.06 * sx, 0.004, 0.272, white);
    }
    if (expr === 'pain' || expr === 'ko' || expr === 'angry') { put(0, -0.24, 0.305, mouth); put(0.03, -0.24, 0.3, mouth); }
    else if (sp.smile) { put(0.0, -0.236, 0.31, ramps[10].mid); put(0.035, -0.234, 0.3, ramps[10].mid); }
    else put(-0.02, -0.235, 0.305, ramps[5].lo2);
    if (sp.glasses) {
      // frame outline: top bar + outer side of each lens, bridge (reads as glasses at 1px)
      const gc = ramps[11].lo;
      for (const sx of [-1, 1]) {
        for (let t = 0; t <= (sx > 0 ? 0.6 : 1.0001); t += 0.25) put((0.03 + t * 0.14) * sx, 0.05, 0.33 - 0.45 * (0.03 + t * 0.14) ** 2, gc);
        put(0.172 * sx, 0.01, 0.318, gc);
        if (sp.glasses.thick > 0.022) for (let t = 0; t <= 1.0001; t += 0.5) put((0.04 + t * 0.12) * sx, -0.034, 0.33 - 0.45 * (0.04 + t * 0.12) ** 2, gc);
      }
    }
  },
};
