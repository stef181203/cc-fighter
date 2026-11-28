'use strict';
// ---------------------------------------------------------------------------
// Painted heads.
// A character can provide `head`: a hand-painted pixel-art head (3/4 view,
// facing right) as rows of letters. Letters map to the character's palette, so
// alternate costumes recolor automatically. Expressions are painted patches.
//
//  .  transparent        o  outline
//  S s d D  skin  (light, mid, shadow, deep shadow)
//  H h k K  hair  (light, mid, dark, deepest)
//  B b v    headband / cloth (light, mid, dark)
//  R r q    beard (light, mid, dark)
//  w  eye white   e  iris/pupil   m  mouth (dark)   t  teeth   l  lips
//  _  (patches only) keep the underlying pixel
//
// head = { pivot: [x, y], rows: [...], patches: { pain: [{ x, y, rows }], ... },
//          anchors: { hair: [x, y], band: [x, y] } }   // chain attach points
// ---------------------------------------------------------------------------
const HEAD_OUTLINE = '#140d0b';

const HeadArt = {
  cache: new Map(),

  colorTable(look) {
    const P = buildLookPalette(look);
    const g = (name, tone) => (P[name] ? P[name][tone] : 0);
    return {
      o: packHex(HEAD_OUTLINE),
      S: g('skin', 'hi'), s: g('skin', 'mid'), d: g('skin', 'lo'), D: g('skin', 'lo2'),
      H: g('hair', 'hi'), h: g('hair', 'mid'), k: g('hair', 'lo'), K: g('hair', 'lo2'),
      B: g('band', 'hi'), b: g('band', 'mid'), v: g('band', 'lo'),
      R: g('beard', 'hi'), r: g('beard', 'mid'), q: g('beard', 'lo'),
      w: packHex(look.sclera || '#f2f2ea'), e: packHex(look.eyes || '#1c2a22'),
      m: packHex('#3a1214'), t: packHex('#efe9dc'), l: packHex(shade(look.skin, -0.42)),
    };
  },

  // base sprite for an expression (no rotation)
  build(art, look, expr) {
    const w = Math.max(...art.rows.map(r => r.length)), h = art.rows.length;
    const ct = this.colorTable(look);
    const grid = art.rows.map(r => r.padEnd(w, '.').split(''));
    for (const p of (art.patches && art.patches[expr]) || []) {
      p.rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
          const c = row[i];
          if (c === '_') continue;
          const y = p.y + j, x = p.x + i;
          if (y >= 0 && y < h && x >= 0 && x < w) grid[y][x] = c;
        }
      });
    }
    const data = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = grid[y][x];
      data[y * w + x] = c === '.' || c === ' ' ? 0 : (ct[c] || 0);
    }
    return { w, h, data, px: art.pivot[0], py: art.pivot[1], outCol: ct.o };
  },

  // RotSprite-style rotation: upscale 8x with Scale2x, rotate, sample back down
  rotate(spr, deg) {
    if (!deg) return spr;
    let s = { w: spr.w, h: spr.h, data: spr.data };
    for (let i = 0; i < 3; i++) s = scale2x(s);
    const a = deg * DEG, c = Math.cos(a), sn = Math.sin(a);
    const size = Math.ceil(Math.hypot(spr.w, spr.h)) + 4;
    const half = size / 2;
    const data = new Uint32Array(size * size);
    const pcx = (spr.px + 0.5) * 8, pcy = (spr.py + 0.5) * 8;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const dx = (i + 0.5 - half) * 8, dy = (j + 0.5 - half) * 8;
      const sx = Math.floor(pcx + dx * c + dy * sn), sy = Math.floor(pcy - dx * sn + dy * c);
      if (sx < 0 || sy < 0 || sx >= s.w || sy >= s.h) continue;
      data[j * size + i] = s.data[sy * s.w + sx];
    }
    return { w: size, h: size, data, px: Math.floor(half), py: Math.floor(half), outCol: spr.outCol };
  },

  // cached sprite for a fighter: expression + quantized head angle
  get(def, palIdx, look, expr, deg) {
    const art = def.head;
    const step = 22.5;
    let q = Math.round(deg / step) * step;
    if (Math.abs(deg) < 14) q = 0;
    q = ((q % 360) + 360) % 360;
    const key = def.id + '|' + palIdx + '|' + expr + '|' + q;
    let spr = this.cache.get(key);
    if (!spr) {
      const baseKey = def.id + '|' + palIdx + '|' + expr + '|0';
      let base = this.cache.get(baseKey);
      if (!base) {
        if (def.head3d) base = Head3D.render(def.head3d, look, expr, def.head3d.size || 20);
        else base = this.build(art, look, art.patches && art.patches[expr] ? expr : 'neutral');
        this.cache.set(baseKey, base);
      }
      spr = q ? this.rotate(base, q) : base;
      this.cache.set(key, spr);
    }
    return spr;
  },
};

// ---- pixel-art upscalers (keep crisp edges, smooth diagonals) ----------------------
function scale2x(s) {
  const { w, h, data } = s, W2 = w * 2;
  const out = new Uint32Array(W2 * h * 2);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const P = data[y * w + x];
    const A = y > 0 ? data[(y - 1) * w + x] : P, D = y < h - 1 ? data[(y + 1) * w + x] : P;
    const C = x > 0 ? data[y * w + x - 1] : P, B = x < w - 1 ? data[y * w + x + 1] : P;
    const o = (y * 2) * W2 + x * 2;
    out[o] = C === A && C !== D && A !== B ? A : P;
    out[o + 1] = A === B && A !== C && B !== D ? B : P;
    out[o + W2] = D === C && D !== B && C !== A ? C : P;
    out[o + W2 + 1] = B === D && B !== A && D !== C ? D : P;
  }
  return { w: W2, h: h * 2, data: out };
}
function scale3x(s) {
  const { w, h, data } = s, W3 = w * 3;
  const out = new Uint32Array(W3 * h * 3);
  const at = (x, y) => data[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const A = at(x - 1, y - 1), B = at(x, y - 1), C = at(x + 1, y - 1);
    const D = at(x - 1, y), E = at(x, y), F = at(x + 1, y);
    const G = at(x - 1, y + 1), Hh = at(x, y + 1), I = at(x + 1, y + 1);
    const e = [E, E, E, E, E, E, E, E, E];
    if (B !== Hh && D !== F) {
      e[0] = D === B ? D : E;
      e[1] = (D === B && E !== C) || (B === F && E !== A) ? B : E;
      e[2] = B === F ? F : E;
      e[3] = (D === B && E !== G) || (D === Hh && E !== A) ? D : E;
      e[5] = (B === F && E !== I) || (Hh === F && E !== C) ? F : E;
      e[6] = D === Hh ? D : E;
      e[7] = (D === Hh && E !== I) || (Hh === F && E !== G) ? Hh : E;
      e[8] = Hh === F ? F : E;
    }
    const o = y * 3 * W3 + x * 3;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) out[o + j * W3 + i] = e[j * 3 + i];
  }
  return { w: W3, h: h * 3, data: out };
}
