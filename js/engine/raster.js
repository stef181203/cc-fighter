'use strict';
// ---------------------------------------------------------------------------
// Software rasterizer for character sprites.
// Characters are drawn every frame from their skeleton into a small pixel
// buffer: crisp outlined pixel art at any pose. Bodies use the smooth-skinned
// layers at the bottom of this file; the small direct-color primitives
// (capsules, pixels, sprites) are kept for heads, hair and details.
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
    // smooth-skinned layer state (see "Skinned layers" below)
    const n = w * h;
    this.fd = new Float32Array(n);   // blended distance field of the layer being built
    this.fr = new Float32Array(n);   // local radius (for the pseudo-3D normal)
    this.fb = new Float32Array(n);   // raw distance of the closest primitive
    this.ft = new Float32Array(n);   // closest primitive: position along it (0..1)
    this.fs = new Float32Array(n);   // closest primitive: side (-1 back .. +1 front)
    this.fp = new Uint8Array(n);     // closest primitive id
    this.st = new Uint16Array(n);    // which layer pass last touched the pixel
    this.stamp = 0;
    this.lay = new Uint8Array(n);    // layer id per pixel (draw order)
    this.mat = new Uint8Array(n);    // material index (0 = none, 255 = direct color already in data)
    this.tone = new Uint8Array(n);   // tone index 0..4 (deep shadow .. highlight)
    this.curLayer = 0;
    this.resetBounds();
  }
  resetBounds() { this.lx0 = this.ly0 = 1e9; this.lx1 = this.ly1 = -1; this.bx0 = this.by0 = 1e9; this.bx1 = this.by1 = -1; }
  clear() { this.data.fill(0); this.lay.fill(0); this.mat.fill(0); this.resetBounds(); }
  // mark a pixel written with a direct color (old-style primitives, sprites)
  direct(idx) { this.mat[idx] = 255; this.lay[idx] = this.curLayer; }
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
      buf.direct(row + i);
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
  buf.direct(j * buf.w + i);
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
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) { buf.data[j * buf.w + i] = c; buf.direct(j * buf.w + i); }
    }
  }
}

// Profile lookup: prof = [[t, front, back], ...] with t in 0..1 (smoothstep between samples).
// front = anterior side (biceps, quads, chest...), back = posterior (triceps, hamstrings, back).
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
      buf.direct(ty * buf.w + tx);
    }
  }
}

// ---------------------------------------------------------------------------
// Skinned layers.
// A body part is built as ONE smooth distance field: its primitives (tapered
// anatomical limbs, polygons) are merged with a smooth minimum, so elbows,
// knees and shoulders flow into each other with no seams or ball joints.
// Each finished layer is shaded from the field's pseudo-3D normal into
// material + tone buffers. resolveLayers() then turns those into colors and
// draws the outlines once for the whole figure: the outer silhouette, plus
// interior lines only where a part overlaps a part behind it (and not near
// the joint where the two are attached, e.g. a shoulder into the torso).
//
//   layerBegin(buf)
//   fieldLimb(buf, ax, ay, bx, by, prof, scale, flip, id, blend, opts)
//   fieldPoly(buf, pts, id, blend, opts)
//   layerFill(buf, layer, shader)      shader(id, t, s, light, x, y) -> mat * 8 + tone, or -1
//   paintLine / paintPoly              cloth folds, lapels, trims on a filled layer
//   resolveLayers(buf, mats, layerInfo)
// ---------------------------------------------------------------------------
const SKIN_L = (() => { const x = 0.55, y = -0.62, z = 0.5, n = Math.hypot(x, y, z); return [x / n, y / n, z / n]; })();

const IP_CURVE = Float32Array.from({ length: 64 }, (_, i) => Math.pow(i / 63, 0.6));

function layerBegin(buf) {
  buf.stamp = (buf.stamp + 1) & 0xffff;
  if (buf.stamp === 0) { buf.st.fill(0); buf.stamp = 1; }
  buf.lx0 = buf.ly0 = 1e9; buf.lx1 = buf.ly1 = -1;
}
// smooth-min one sample into the current layer field
function fieldPut(buf, i, d, r, t, s, id, k) {
  if (buf.st[i] !== buf.stamp) {
    buf.st[i] = buf.stamp; buf.fd[i] = d; buf.fr[i] = r; buf.fb[i] = d; buf.fp[i] = id; buf.ft[i] = t; buf.fs[i] = s;
    return;
  }
  const a = buf.fd[i];
  if (k > 0) {
    let h = 0.5 + 0.5 * (d - a) / k;
    h = h < 0 ? 0 : h > 1 ? 1 : h;
    buf.fd[i] = d + (a - d) * h - k * h * (1 - h);
    buf.fr[i] = r + (buf.fr[i] - r) * h;
  } else if (d < a) { buf.fd[i] = d; buf.fr[i] = r; }
  if (d < buf.fb[i]) { buf.fb[i] = d; buf.fp[i] = id; buf.ft[i] = t; buf.fs[i] = s; }
}
function layerBox(buf, x0, y0, x1, y1) {
  if (x0 < buf.lx0) buf.lx0 = x0; if (y0 < buf.ly0) buf.ly0 = y0;
  if (x1 > buf.lx1) buf.lx1 = x1; if (y1 > buf.ly1) buf.ly1 = y1;
}

// Anatomical limb into the field. prof = [[t, front, back], ...] (body units, times `scale`).
// opts: add (px added to every radius), sag (px of extra radius on the side facing the
// ground: loose cloth hanging), cutA/cutB (flat ends instead of round caps).
const _LF = new Float32Array(17), _LB = new Float32Array(17);
function fieldLimb(buf, ax, ay, bx, by, prof, scale, flip, id, k, opts) {
  const add = (opts && opts.add) || 0, sag = (opts && opts.sag) || 0;
  const cutA = opts && opts.cutA, cutB = opts && opts.cutB;
  const dx = bx - ax, dy = by - ay;
  const len = Math.hypot(dx, dy) || 0.001;
  const ux = dx / len, uy = dy / len;
  const nx = uy * flip, ny = -ux * flip;
  const sagF = sag * Math.max(0, ny), sagB = sag * Math.max(0, -ny);
  const N = 16;
  let maxR = 0;
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = profAt(prof, u), sg = Math.min(1, u * 2.5);
    _LF[i] = p[1] * scale + add + sagF * sg; _LB[i] = p[2] * scale + add + sagB * sg;
    if (_LF[i] > maxR) maxR = _LF[i]; if (_LB[i] > maxR) maxR = _LB[i];
  }
  const m = maxR + k + 2;
  const ox = buf.ox, oy = buf.oy, bw = buf.w;
  const x0 = Math.max(1, Math.floor(Math.min(ax, bx) - m + ox)), x1 = Math.min(bw - 2, Math.ceil(Math.max(ax, bx) + m + ox));
  const y0 = Math.max(1, Math.floor(Math.min(ay, by) - m + oy)), y1 = Math.min(buf.h - 2, Math.ceil(Math.max(ay, by) + m + oy));
  if (x0 > x1 || y0 > y1) return;
  layerBox(buf, x0, y0, x1, y1);
  const m2 = m * m;
  const { st, fd, fr, fb, fp, ft, fs } = buf, stamp = buf.stamp;
  for (let j = y0; j <= y1; j++) {
    const py = j - oy + 0.5 - ay;
    // x-range of this row that can be within m of the segment (capsule of radius m): the hull of
    // the band |perp| <= m with 0 <= along <= len, and the two end circles
    let lo = 1e9, hi = -1e9;
    const cy0 = m2 - py * py, py1 = py - dy;
    if (cy0 >= 0) { const w = Math.sqrt(cy0); if (-w < lo) lo = -w; if (w > hi) hi = w; }
    const cy1 = m2 - py1 * py1;
    if (cy1 >= 0) { const w = Math.sqrt(cy1); if (dx - w < lo) lo = dx - w; if (dx + w > hi) hi = dx + w; }
    if (Math.abs(uy) > 1e-6 && Math.abs(ux) > 1e-6) {
      // band: |px*uy - py*ux| <= m (perpendicular distance), along in [0, len]
      let b0 = (py * ux - m) / uy, b1 = (py * ux + m) / uy;
      if (b0 > b1) { const q = b0; b0 = b1; b1 = q; }
      let a0 = (0 - py * uy) / ux, a1 = (len - py * uy) / ux;
      if (a0 > a1) { const q = a0; a0 = a1; a1 = q; }
      const s0 = Math.max(a0, b0), s1 = Math.min(a1, b1);
      if (s0 <= s1) { if (s0 < lo) lo = s0; if (s1 > hi) hi = s1; }
    } else if (Math.abs(uy) <= 1e-6) {   // horizontal segment
      if (Math.abs(py) <= m) { const e0 = Math.min(0, dx), e1 = Math.max(0, dx); if (e0 < lo) lo = e0; if (e1 > hi) hi = e1; }
    } else {                             // vertical segment
      const t = py * uy; if (t >= 0 && t <= len) { if (-m < lo) lo = -m; if (m > hi) hi = m; }
    }
    if (lo > hi) continue;
    const ia = Math.max(x0, Math.floor(lo + ax + ox - 0.5)), ib = Math.min(x1, Math.ceil(hi + ax + ox - 0.5));
    for (let i = ia; i <= ib; i++) {
      const px = i - ox + 0.5 - ax;
      const along = px * ux + py * uy;
      const t = along / len;
      const tc = t < 0 ? 0 : t > 1 ? 1 : t;
      const perp = px * nx + py * ny;
      const kk = tc * N, k0 = kk | 0, kf = kk - k0, k1 = k0 < N ? k0 + 1 : N;
      // front/back radii blend smoothly across the axis (no ridge in the field)
      const rf = _LF[k0] + (_LF[k1] - _LF[k0]) * kf, rb = _LB[k0] + (_LB[k1] - _LB[k0]) * kf;
      let wq = 0.5 + perp / (rf + rb);
      wq = wq < 0 ? 0 : wq > 1 ? 1 : wq * wq * (3 - 2 * wq);
      const r = rb + (rf - rb) * wq;
      let d;
      if (cutA && t < 0) d = Math.max(Math.abs(perp) - r, -along);
      else if (cutB && t > 1) d = Math.max(Math.abs(perp) - r, along - len);
      else { const e = (t - tc) * len; d = Math.sqrt(perp * perp + e * e) - r; }
      if (d > k + 1.5) continue;   // too far to matter (unset neighbours read as "outside")
      // inlined fieldPut (hot path)
      const q = j * bw + i, sv = perp / (r || 1);
      if (st[q] !== stamp) { st[q] = stamp; fd[q] = d; fr[q] = r; fb[q] = d; fp[q] = id; ft[q] = t; fs[q] = sv; continue; }
      const a0 = fd[q];
      if (k > 0) {
        let h = 0.5 + 0.5 * (d - a0) / k;
        h = h < 0 ? 0 : h > 1 ? 1 : h;
        fd[q] = d + (a0 - d) * h - k * h * (1 - h);
        fr[q] = r + (fr[q] - r) * h;
      } else if (d < a0) { fd[q] = d; fr[q] = r; }
      if (d < fb[q]) { fb[q] = d; fp[q] = id; ft[q] = t; fs[q] = sv; }
    }
  }
}

// Simple polygon into the field. pts = [x0, y0, x1, y1, ...]. opts: thick (px, how round the
// edges shade), axis [ax, ay, bx, by] (t runs a->b), half (px half-width for s).
function fieldPoly(buf, pts, id, k, opts) {
  const n = pts.length >> 1;
  const thick = (opts && opts.thick) || 3;
  const ax = opts && opts.axis;
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (let q = 0; q < n; q++) { const x = pts[q * 2], y = pts[q * 2 + 1]; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
  const m = k + 2, ox = buf.ox, oy = buf.oy, bw = buf.w;
  const x0 = Math.max(1, Math.floor(mnx - m + ox)), x1 = Math.min(bw - 2, Math.ceil(mxx + m + ox));
  const y0 = Math.max(1, Math.floor(mny - m + oy)), y1 = Math.min(buf.h - 2, Math.ceil(mxy + m + oy));
  if (x0 > x1 || y0 > y1) return;
  layerBox(buf, x0, y0, x1, y1);
  let tx = 0, ty = 0, tl = 1, half = (opts && opts.half) || 1;
  if (ax) { tx = ax[2] - ax[0]; ty = ax[3] - ax[1]; tl = tx * tx + ty * ty || 1; }
  for (let j = y0; j <= y1; j++) {
    const py = j - oy + 0.5;
    for (let i = x0; i <= x1; i++) {
      const px = i - ox + 0.5;
      let inside = false, best = 1e9;
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const xa = pts[a * 2], ya = pts[a * 2 + 1], xb = pts[b * 2], yb = pts[b * 2 + 1];
        if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) inside = !inside;
        const ex = xb - xa, ey = yb - ya;
        let u = ((px - xa) * ex + (py - ya) * ey) / (ex * ex + ey * ey || 1);
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        const qx = px - xa - ex * u, qy = py - ya - ey * u, dd = qx * qx + qy * qy;
        if (dd < best) best = dd;
      }
      const d = inside ? -Math.sqrt(best) : Math.sqrt(best);
      let t = 0, s = 0;
      if (ax) {
        const rx = px - ax[0], ry = py - ax[1];
        t = (rx * tx + ry * ty) / tl;
        s = (ry * tx - rx * ty) / Math.sqrt(tl) / half;
      }
      fieldPut(buf, j * bw + i, d, thick, t, s, id, k);
    }
  }
}

// Shade the finished layer field into material/tone buffers.
function layerFill(buf, layer, shader) {
  const { fd, fr, st, fp, ft, fs, lay, mat, tone } = buf;
  const stamp = buf.stamp, bw = buf.w, ox = buf.ox, oy = buf.oy;
  const Lx = SKIN_L[0], Ly = SKIN_L[1], Lz = SKIN_L[2];
  for (let j = buf.ly0; j <= buf.ly1; j++) {
    for (let i = buf.lx0; i <= buf.lx1; i++) {
      const p = j * bw + i;
      if (st[p] !== stamp || fd[p] >= 0) continue;
      const c = fd[p];
      const l = st[p - 1] === stamp ? fd[p - 1] : c + 1, r = st[p + 1] === stamp ? fd[p + 1] : c + 1;
      const u = st[p - bw] === stamp ? fd[p - bw] : c + 1, dn = st[p + bw] === stamp ? fd[p + bw] : c + 1;
      let gx = r - l, gy = dn - u;
      const gl = Math.sqrt(gx * gx + gy * gy) || 1;
      gx /= gl; gy /= gl;
      let ip = 1 + c / (fr[p] || 1);
      ip = ip < 0 ? 0 : ip > 1 ? 1 : IP_CURVE[(ip * 63) | 0];   // curve sooner: rounder form, smaller flat center
      const nz = Math.sqrt(1 - ip * ip);
      const lv = (gx * Lx + gy * Ly) * ip + nz * Lz;
      const res = shader(fp[p], ft[p], fs[p], lv, i - ox + 0.5, j - oy + 0.5, ip);
      if (res < 0) continue;
      lay[p] = layer; mat[p] = res >> 3; tone[p] = res & 7;
      if (i < buf.bx0) buf.bx0 = i; if (i > buf.bx1) buf.bx1 = i;
      if (j < buf.by0) buf.by0 = j; if (j > buf.by1) buf.by1 = j;
    }
  }
}

// Recolor / retone the pixels of one layer along a line (folds, seams, lapels).
// mat: new material index or -1 to keep; dt: tone change; only: restrict to this material (or -1)
function paintLine(buf, layer, x0, y0, x1, y1, mat, dt, only = -1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  const bw = buf.w, ox = buf.ox, oy = buf.oy;
  let last = -1;
  for (let q = 0; q <= n; q++) {
    const i = Math.floor(x0 + (x1 - x0) * q / n + ox), j = Math.floor(y0 + (y1 - y0) * q / n + oy);
    if (i < 0 || j < 0 || i >= bw || j >= buf.h) continue;
    const p = j * bw + i;
    if (p === last || buf.lay[p] !== layer || buf.mat[p] === 0 || buf.mat[p] === 255) continue;
    if (only >= 0 && buf.mat[p] !== only) continue;
    last = p;
    if (mat >= 0) buf.mat[p] = mat;
    if (dt) { const t = buf.tone[p] + dt; buf.tone[p] = t < 0 ? 0 : t > 4 ? 4 : t; }
  }
}
// Recolor the pixels of one layer inside a polygon (keeps their tone).
function paintPoly(buf, layer, pts, mat, only = -1) {
  const n = pts.length >> 1, bw = buf.w, ox = buf.ox, oy = buf.oy;
  let mnx = 1e9, mny = 1e9, mxx = -1e9, mxy = -1e9;
  for (let q = 0; q < n; q++) { const x = pts[q * 2], y = pts[q * 2 + 1]; if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
  const x0 = Math.max(0, Math.floor(mnx + ox)), x1 = Math.min(bw - 1, Math.ceil(mxx + ox));
  const y0 = Math.max(0, Math.floor(mny + oy)), y1 = Math.min(buf.h - 1, Math.ceil(mxy + oy));
  for (let j = y0; j <= y1; j++) {
    const py = j - oy + 0.5;
    for (let i = x0; i <= x1; i++) {
      const p = j * bw + i;
      if (buf.lay[p] !== layer || buf.mat[p] === 0 || buf.mat[p] === 255) continue;
      if (only >= 0 && buf.mat[p] !== only) continue;
      const px = i - ox + 0.5;
      let inside = false;
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const xa = pts[a * 2], ya = pts[a * 2 + 1], xb = pts[b * 2], yb = pts[b * 2 + 1];
        if ((ya > py) !== (yb > py) && px < (xb - xa) * (py - ya) / (yb - ya) + xa) inside = !inside;
      }
      if (inside) buf.mat[p] = mat;
    }
  }
}

// Turn material/tone buffers into pixels and draw the outlines.
// mats[i] = { t: [deep, shadow, mid, light, highlight] packed colors, out: outline color }
// info[layer] = { ax, ay, r2, joins } : a layer merges seamlessly (no interior line) with the
// layers in its `joins` bitmask within sqrt(r2) px of its attach point (ax, ay).
const _SHX = [1, 2], _SHY = [-1, -2];
function resolveLayers(buf, mats, info) {
  if (buf.bx1 < 0) return;
  const bw = buf.w, ox = buf.ox, oy = buf.oy;
  const { lay, mat, tone, data } = buf;
  const ov = buf.override;
  const x0 = Math.max(1, buf.bx0 - 2), x1 = Math.min(bw - 2, buf.bx1 + 2);
  const y0 = Math.max(1, buf.by0 - 2), y1 = Math.min(buf.h - 2, buf.by1 + 2);
  const joined = (A, B, x, y) => {
    const lb = info[B], la = info[A];
    if (lb && (lb.joins & (1 << A))) { const dx = x - lb.ax, dy = y - lb.ay; if (dx * dx + dy * dy < lb.r2) return true; }
    if (la && (la.joins & (1 << B))) { const dx = x - la.ax, dy = y - la.ay; if (dx * dx + dy * dy < la.r2) return true; }
    return false;
  };
  const NB = [-1, 1, -bw, bw];
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const p = j * bw + i, m = mat[p];
      if (m === 0 || m === 255) continue;
      const A = lay[p], x = i - ox + 0.5, y = j - oy + 0.5;
      let line = false;
      for (let q = 0; q < 4 && !line; q++) {
        const o = p + NB[q], mo = mat[o];
        if (mo === 0) continue;
        const B = lay[o];
        if (B > A && !joined(A, B, x, y)) line = true;
        else if (mo === 255 && B < A) line = true;   // in front of a sprite (painted head): outline ourselves
      }
      const M = mats[m];
      if (line) { data[p] = (ov && ov.out) || M.out; continue; }
      let t = tone[p];
      for (let q = 0; q < 2; q++) {   // cast shadow from parts in front, toward the light
        const ii = i + _SHX[q], jj = j + _SHY[q];
        const o = jj * bw + ii, B = lay[o];
        if (B > A && mat[o] !== 0 && !joined(A, B, x, y)) { t = t > 0 ? t - 1 : 0; break; }
      }
      data[p] = ov ? (t === 0 ? (ov.lo2 || ov.lo) : t === 1 ? ov.lo : t === 2 ? ov.mid : ov.hi) : M.t[t];
    }
  }
  // outer silhouette outline
  for (let j = y0; j <= y1; j++) {
    for (let i = x0; i <= x1; i++) {
      const p = j * bw + i;
      if (mat[p] !== 0 || data[p] !== 0) continue;
      for (let q = 0; q < 4; q++) {
        const mo = mat[p + NB[q]];
        if (mo !== 0 && mo !== 255) { data[p] = (ov && ov.out) || mats[mo].out; break; }
      }
    }
  }
}
