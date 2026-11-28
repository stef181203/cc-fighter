'use strict';
// ---------------------------------------------------------------------------
// Software rasterizer for character sprites.
// Characters are drawn every frame from their skeleton into a small pixel
// buffer: crisp outlined pixel art with 3-tone shading, at any pose.
// ---------------------------------------------------------------------------
const LIGHT_X = -0.55, LIGHT_Y = -0.835;

class SpriteBuffer {
  constructor(w, h, ox, oy) {
    this.w = w; this.h = h; this.ox = ox; this.oy = oy;
    this.canvas = makeCanvas(w, h);
    this.ctx = this.canvas.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.data = new Uint32Array(this.img.data.buffer);
    this.override = null;  // ramp that replaces every fill (hit flash etc.)
  }
  clear() { this.data.fill(0); }
  commit() { this.ctx.putImageData(this.img, 0, 0); }
  // Solid silhouette copy (for afterimages)
  silhouette(hex, alpha) {
    const cv = makeCanvas(this.w, this.h);
    const c = cv.getContext('2d');
    const img = c.createImageData(this.w, this.h);
    const out = new Uint32Array(img.data.buffer);
    const col = packHex(hex, Math.round(alpha * 255));
    const d = this.data;
    for (let i = 0; i < d.length; i++) if (d[i]) out[i] = col;
    c.putImageData(img, 0, 0);
    return cv;
  }
}

// One tapered capsule. mode 0 = outline pass (radius+1, solid), 1 = shaded fill
function rasterCapsule(buf, ax, ay, bx, by, ra, rb, ramp, mode) {
  const grow = mode === 0 ? 1 : 0;
  const R = Math.max(ra, rb) + grow + 1;
  const ox = buf.ox, oy = buf.oy, bw = buf.w, bh = buf.h, data = buf.data;
  let x0 = Math.floor(Math.min(ax, bx) - R + ox), x1 = Math.ceil(Math.max(ax, bx) + R + ox);
  let y0 = Math.floor(Math.min(ay, by) - R + oy), y1 = Math.ceil(Math.max(ay, by) + R + oy);
  if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0;
  if (x1 > bw - 1) x1 = bw - 1; if (y1 > bh - 1) y1 = bh - 1;
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1e-6;
  const rp = buf.override || ramp;
  const cOut = ramp.out, cHi = rp.hi, cMid = rp.mid, cLo = rp.lo;
  for (let j = y0; j <= y1; j++) {
    const py = j - oy + 0.5;
    const row = j * bw;
    for (let i = x0; i <= x1; i++) {
      const px = i - ox + 0.5;
      let t = ((px - ax) * dx + (py - ay) * dy) / len2;
      if (t < 0) t = 0; else if (t > 1) t = 1;
      const vx = px - (ax + dx * t), vy = py - (ay + dy * t);
      const d2 = vx * vx + vy * vy;
      const r = ra + (rb - ra) * t + grow;
      if (d2 > r * r) continue;
      if (mode === 0) { data[row + i] = (buf.override && buf.override.out) || cOut; continue; }
      const d = Math.sqrt(d2);
      const s = d > 0 ? ((vx * LIGHT_X + vy * LIGHT_Y) / d) * (d / r) : 0;
      data[row + i] = s > 0.4 ? cHi : s < -0.3 ? cLo : cMid;
    }
  }
}

// A group of primitives shares one outline: all outlines first, then fills,
// so joints inside a limb merge cleanly while separate limbs stay separated.
// prim: [ax, ay, bx, by, ra, rb, ramp]
function rasterGroup(buf, prims) {
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    if (p) rasterCapsule(buf, p[0], p[1], p[2], p[3], p[4], p[5], p[6], 0);
  }
  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    if (p) rasterCapsule(buf, p[0], p[1], p[2], p[3], p[4], p[5], p[6], 1);
  }
}

function rasterPx(buf, x, y, col) {
  const i = Math.floor(x + buf.ox), j = Math.floor(y + buf.oy);
  if (i < 0 || j < 0 || i >= buf.w || j >= buf.h) return;
  buf.data[j * buf.w + i] = buf.override ? (buf.override.out || col) : col;
}
// Filled triangle (no outline) for small details
function rasterTri(buf, x0, y0, x1, y1, x2, y2, col) {
  const ox = buf.ox, oy = buf.oy;
  const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2) + ox)), maxX = Math.min(buf.w - 1, Math.ceil(Math.max(x0, x1, x2) + ox));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2) + oy)), maxY = Math.min(buf.h - 1, Math.ceil(Math.max(y0, y1, y2) + oy));
  const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(area) < 1e-6) return;
  const c = buf.override ? buf.override.mid : col;
  for (let j = minY; j <= maxY; j++) {
    const py = j - oy + 0.5;
    for (let i = minX; i <= maxX; i++) {
      const px = i - ox + 0.5;
      const w0 = ((x1 - px) * (y2 - py) - (x2 - px) * (y1 - py)) / area;
      const w1 = ((x2 - px) * (y0 - py) - (x0 - px) * (y2 - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) buf.data[j * buf.w + i] = c;
    }
  }
}

// ---------------------------------------------------------------------------
// Anatomical limb: a segment whose cross-section has separate FRONT and BACK
// radius profiles along its length (biceps vs triceps, quads vs hamstrings,
// shin vs calf, chest vs back...). prof = [[t, front, back], ...] with t in 0..1.
// `flip` swaps which side is "front". `ramp` can be a function (t, s) -> ramp
// to paint clothing regions (s = -1 back edge .. +1 front edge).
// Shading uses 4 tones with a soft light from the upper front.
// ---------------------------------------------------------------------------
const LIMB_LX = 0.42, LIMB_LY = -0.9;
function profAt(prof, t) {
  if (t <= prof[0][0]) return prof[0];
  for (let i = 1; i < prof.length; i++) {
    const b = prof[i];
    if (t <= b[0]) {
      const a = prof[i - 1];
      let u = (t - a[0]) / (b[0] - a[0] || 1);
      u = u * u * (3 - 2 * u);
      return [t, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    }
  }
  return prof[prof.length - 1];
}
function rasterLimb(buf, ax, ay, bx, by, prof, ramp, mode, flip = 1, scale = 1) {
  const grow = mode === 0 ? 1 : 0;
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 0.001;
  const ux = dx / len, uy = dy / len;
  const nx = uy * flip, ny = -ux * flip;           // anterior normal
  // lookup table of radii along the segment
  const N = 24, F = new Float32Array(N + 1), B = new Float32Array(N + 1);
  let maxR = 0;
  for (let i = 0; i <= N; i++) {
    const p = profAt(prof, i / N);
    F[i] = p[1] * scale + grow; B[i] = p[2] * scale + grow;
    maxR = Math.max(maxR, F[i], B[i]);
  }
  const ox = buf.ox, oy = buf.oy, bw = buf.w, bh = buf.h, data = buf.data;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - maxR + ox - 1)), x1 = Math.min(bw - 1, Math.ceil(Math.max(ax, bx) + maxR + ox + 1));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by) - maxR + oy - 1)), y1 = Math.min(bh - 1, Math.ceil(Math.max(ay, by) + maxR + oy + 1));
  const fnRamp = typeof ramp === 'function';
  const ov = buf.override;
  const ldN = nx * LIMB_LX + ny * LIMB_LY, ldU = ux * LIMB_LX + uy * LIMB_LY;
  for (let j = y0; j <= y1; j++) {
    const py = j - oy + 0.5 - ay;
    const row = j * bw;
    for (let i = x0; i <= x1; i++) {
      const px = i - ox + 0.5 - ax;
      const along = px * ux + py * uy;
      let t = along / len;
      const tc = t < 0 ? 0 : t > 1 ? 1 : t;
      const e = (t - tc) * len;
      const d = px * nx + py * ny;
      const k = tc * N, k0 = k | 0, kf = k - k0, k1 = k0 < N ? k0 + 1 : N;
      const r = d >= 0 ? F[k0] + (F[k1] - F[k0]) * kf : B[k0] + (B[k1] - B[k0]) * kf;
      if (r <= 0 || d * d + e * e > r * r) continue;
      const rp = fnRamp ? ramp(tc, d / r) : ramp;
      if (!rp) continue;
      if (mode === 0) { data[row + i] = (ov && ov.out) || rp.out; continue; }
      const R = ov || rp;
      const s = d / r, c = e / r;
      const lv = s * ldN + c * ldU * 0.8 - (1 - Math.abs(s)) * 0.05;
      data[row + i] = lv > 0.42 ? R.hi : lv > -0.18 ? R.mid : lv > -0.62 ? R.lo : (R.lo2 || R.lo);
    }
  }
}
// Outline-then-fill group of mixed primitives:
// { cap: [ax, ay, bx, by, ra, rb], ramp } or { limb: [ax, ay, bx, by], prof, ramp, flip, scale }
function rasterShapes(buf, shapes) {
  for (const sh of shapes) if (sh) drawShape(buf, sh, 0);
  for (const sh of shapes) if (sh) drawShape(buf, sh, 1);
}
function drawShape(buf, sh, mode) {
  if (sh.cap) { const c = sh.cap; rasterCapsule(buf, c[0], c[1], c[2], c[3], c[4], c[5], sh.ramp, mode); }
  else { const l = sh.limb; rasterLimb(buf, l[0], l[1], l[2], l[3], sh.prof, sh.ramp, mode, sh.flip || 1, sh.scale || 1); }
}

// Blit a pre-built pixel sprite {w, h, data, px, py} so that its pivot lands on (x, y)
function rasterSprite(buf, spr, x, y) {
  const ox = Math.round(x - spr.px + buf.ox), oy = Math.round(y - spr.py + buf.oy);
  const ov = buf.override;
  for (let j = 0; j < spr.h; j++) {
    const ty = oy + j;
    if (ty < 0 || ty >= buf.h) continue;
    for (let i = 0; i < spr.w; i++) {
      const c = spr.data[j * spr.w + i];
      if (!c) continue;
      const tx = ox + i;
      if (tx < 0 || tx >= buf.w) continue;
      buf.data[ty * buf.w + tx] = ov ? (spr.outline && spr.outline[j * spr.w + i] ? c : ov.mid) : c;
    }
  }
}
