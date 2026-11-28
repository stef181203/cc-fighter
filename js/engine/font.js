'use strict';
// ---------------------------------------------------------------------------
// 5x7 bitmap font, rendered via cached glyph atlases (crisp at any integer scale)
// ---------------------------------------------------------------------------
const GLYPHS = {
  'A': [14, 17, 17, 31, 17, 17, 17], 'B': [30, 17, 17, 30, 17, 17, 30], 'C': [14, 17, 16, 16, 16, 17, 14],
  'D': [30, 17, 17, 17, 17, 17, 30], 'E': [31, 16, 16, 30, 16, 16, 31], 'F': [31, 16, 16, 30, 16, 16, 16],
  'G': [14, 17, 16, 23, 17, 17, 15], 'H': [17, 17, 17, 31, 17, 17, 17], 'I': [14, 4, 4, 4, 4, 4, 14],
  'J': [7, 2, 2, 2, 2, 18, 12], 'K': [17, 18, 20, 24, 20, 18, 17], 'L': [16, 16, 16, 16, 16, 16, 31],
  'M': [17, 27, 21, 21, 17, 17, 17], 'N': [17, 25, 21, 19, 17, 17, 17], 'O': [14, 17, 17, 17, 17, 17, 14],
  'P': [30, 17, 17, 30, 16, 16, 16], 'Q': [14, 17, 17, 17, 21, 18, 13], 'R': [30, 17, 17, 30, 20, 18, 17],
  'S': [15, 16, 16, 14, 1, 1, 30], 'T': [31, 4, 4, 4, 4, 4, 4], 'U': [17, 17, 17, 17, 17, 17, 14],
  'V': [17, 17, 17, 17, 17, 10, 4], 'W': [17, 17, 17, 21, 21, 21, 10], 'X': [17, 17, 10, 4, 10, 17, 17],
  'Y': [17, 17, 10, 4, 4, 4, 4], 'Z': [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 2, 4, 8, 31],
  '3': [31, 2, 4, 2, 1, 17, 14], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [6, 8, 16, 30, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0],
  '-': [0, 0, 0, 14, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '/': [1, 1, 2, 4, 8, 16, 16],
  "'": [4, 4, 8, 0, 0, 0, 0], '"': [10, 10, 0, 0, 0, 0, 0], '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8], '%': [24, 25, 2, 4, 8, 19, 3], '*': [0, 4, 21, 14, 21, 4, 0],
  '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2], '=': [0, 0, 31, 0, 31, 0, 0],
  '_': [0, 0, 0, 0, 0, 0, 31], '#': [10, 10, 31, 10, 31, 10, 10], '&': [12, 18, 20, 8, 21, 18, 13],
  '[': [14, 8, 8, 8, 8, 8, 14], ']': [14, 2, 2, 2, 2, 2, 14],
  // direction arrows (used in move lists)
  '→': [0, 4, 2, 31, 2, 4, 0], '←': [0, 4, 8, 31, 8, 4, 0], '↑': [4, 14, 21, 4, 4, 4, 0],
  '↓': [0, 4, 4, 4, 21, 14, 4], '↘': [0, 16, 9, 5, 3, 15, 0], '↙': [0, 1, 18, 20, 24, 30, 0],
  '↗': [0, 15, 3, 5, 9, 16, 0], '↖': [0, 30, 24, 20, 18, 1, 0], '•': [0, 0, 14, 14, 14, 0, 0],
};
const GLYPH_ORDER = Object.keys(GLYPHS);
const GLYPH_INDEX = {};
GLYPH_ORDER.forEach((c, i) => { GLYPH_INDEX[c] = i; });

const Font = {
  cache: new Map(),
  atlas(colors) {
    const key = Array.isArray(colors) ? colors.join('|') : colors;
    let a = this.cache.get(key);
    if (a) return a;
    const cv = makeCanvas(GLYPH_ORDER.length * 6, 7);
    const c = cv.getContext('2d');
    GLYPH_ORDER.forEach((ch, i) => {
      const rows = GLYPHS[ch];
      for (let y = 0; y < 7; y++) {
        c.fillStyle = Array.isArray(colors) ? colors[Math.min(y, colors.length - 1)] : colors;
        for (let x = 0; x < 5; x++) if (rows[y] & (16 >> x)) c.fillRect(i * 6 + x, y, 1, 1);
      }
    });
    this.cache.set(key, cv);
    return cv;
  },
  width(str, scale = 1) { return str.length * 6 * scale - scale; },
  raw(ctx, str, x, y, colors, scale) {
    const at = this.atlas(colors);
    for (let i = 0; i < str.length; i++) {
      let ch = str[i];
      let gi = GLYPH_INDEX[ch];
      if (gi === undefined) { ch = ch.toUpperCase(); gi = GLYPH_INDEX[ch]; }
      if (gi === undefined || ch === ' ') continue;
      ctx.drawImage(at, gi * 6, 0, 5, 7, x + i * 6 * scale, y, 5 * scale, 7 * scale);
    }
  },
  // opts: { color, scale, align: 'left'|'center'|'right', outline, shadow }
  draw(ctx, str, x, y, opts = {}) {
    str = String(str);
    const scale = opts.scale || 1;
    const color = opts.color || '#ffffff';
    const w = this.width(str, scale);
    if (opts.align === 'center') x -= Math.floor(w / 2);
    else if (opts.align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    if (opts.outline) {
      const o = opts.outlineW || Math.max(1, Math.floor(scale / 2));
      for (let dy = -o; dy <= o; dy++)
        for (let dx = -o; dx <= o; dx++)
          if (dx || dy) this.raw(ctx, str, x + dx, y + dy, opts.outline, scale);
    }
    if (opts.shadow) this.raw(ctx, str, x + scale, y + scale, opts.shadow, scale);
    this.raw(ctx, str, x, y, color, scale);
    return w;
  },
};
