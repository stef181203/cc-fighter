'use strict';
// ---------------------------------------------------------------------------
// Core constants & helpers
// ---------------------------------------------------------------------------
const W = 480, H = 270;          // internal (pixel art) resolution
const GROUND_Y = 246;            // screen y where feet touch the floor
const STAGE_W = 880;             // world width
const GRAVITY = 0.46;
const DEG = Math.PI / 180;
const STEP_MS = 1000 / 60;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[(Math.random() * arr.length) | 0];
const approach = (v, target, amt) => (v < target ? Math.min(v + amt, target) : Math.max(v - amt, target));

const Ease = {
  linear: t => t,
  in: t => t * t,
  out: t => t * (2 - t),
  inOut: t => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  snap: t => 1 - Math.pow(1 - t, 4),
  outBack: t => { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; },
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// ---------------------------------------------------------------------------
// Color helpers (hue-shifted shading: shadows lean cool/purple, lights lean warm)
// ---------------------------------------------------------------------------
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(r, g, b) {
  const h = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return '#' + h(r) + h(g) + h(b);
}
function mixHex(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
const SHADOW_TINT = '#06170f';   // shadows lean deep green-blue
const LIGHT_TINT = '#f6ffe9';    // lights lean pale mint
function shade(hex, amt) {
  return amt < 0 ? mixHex(hex, SHADOW_TINT, -amt) : mixHex(hex, LIGHT_TINT, amt);
}
function packHex(hex, a = 255) {
  const [r, g, b] = hexToRgb(hex);
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}
// A ramp is the 4-color set used to render one material
function makeRamp(hex, outlineAmt = 0.74) {
  return {
    hex,
    hi: packHex(shade(hex, 0.32)),
    mid: packHex(hex),
    lo: packHex(shade(hex, -0.34)),
    lo2: packHex(shade(hex, -0.56)),
    out: packHex(shade(hex, -outlineAmt)),
  };
}
function darkerRamp(hex, amt) { return makeRamp(shade(hex, -amt)); }

function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// UI theme: dark greens with white, black and blue accents
const THEME = {
  ink: '#03100a', bg0: '#051510', bg1: '#0a2219', panel: '#0f2f22', panel2: '#164331', line: '#2f8a5e',
  mint: '#8ff0a8', jade: '#3fbf7f', emerald: '#1f8a5a', lime: '#c4f26a',
  white: '#effff3', mist: '#a7cbb6', dim: '#5f8a74',
  blue: '#5cc8ff', blueDeep: '#2a6fd6', red: '#ff5a4a', gold: '#ffd75e',
};
const GRAD = {
  title: ['#ffffff', '#e4ffe9', '#b4f5c4', '#7ee39a', '#45c477', '#23965a', '#146b40'],
  green: ['#f4fff6', '#d2ffdc', '#a6f2b9', '#79e096', '#4cc477', '#2e9e5c', '#1c7444'],
  white: ['#ffffff', '#ffffff', '#eefcf2', '#dff5e6', '#cbe8d6', '#b2d6c1', '#94bfa7'],
  blue: ['#ffffff', '#e2f6ff', '#b5e6ff', '#84d2ff', '#55b6f5', '#3690e0', '#2468c0'],
  red: ['#fff0e8', '#ffc4b0', '#ff9a80', '#ff6a55', '#f04a3c', '#c8303a', '#901c2c'],
  lime: ['#fbffe8', '#efffc0', '#dcfb94', '#c4f26a', '#a2dc46', '#7cba2e', '#58901e'],
};

// Seeded RNG for deterministic stage generation
function seeded(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pixel-perfect primitives for the 2D canvas (effects / backgrounds)
function pxLine(ctx, x0, y0, x1, y1) {
  x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, guard = 0;
  while (guard++ < 2000) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function pxCircle(ctx, cx, cy, r, filled) {
  cx = Math.round(cx); cy = Math.round(cy);
  const R = Math.max(0, Math.round(r));
  if (filled) {
    for (let y = -R; y <= R; y++) {
      const w = Math.floor(Math.sqrt(R * R - y * y + R * 0.8));
      ctx.fillRect(cx - w, cy + y, w * 2 + 1, 1);
    }
    return;
  }
  let x = R, y = 0, err = 1 - R;
  while (x >= y) {
    ctx.fillRect(cx + x, cy + y, 1, 1); ctx.fillRect(cx + y, cy + x, 1, 1);
    ctx.fillRect(cx - y, cy + x, 1, 1); ctx.fillRect(cx - x, cy + y, 1, 1);
    ctx.fillRect(cx - x, cy - y, 1, 1); ctx.fillRect(cx - y, cy - x, 1, 1);
    ctx.fillRect(cx + y, cy - x, 1, 1); ctx.fillRect(cx + x, cy - y, 1, 1);
    y++;
    if (err < 0) err += 2 * y + 1; else { x--; err += 2 * (y - x) + 1; }
  }
}

// Persistent settings
const Settings = {
  data: { difficulty: 1, music: 0.55, sfx: 0.8, time: 99, stage: 'random', portraits: 'photo' },
  load() {
    try {
      const s = JSON.parse(localStorage.getItem('ccfighter.settings') || 'null');
      if (s) { Object.assign(this.data, s); delete this.data.unlocked; }
    } catch (e) { /* storage unavailable */ }
  },
  save() {
    try { localStorage.setItem('ccfighter.settings', JSON.stringify(this.data)); } catch (e) { /* ignore */ }
  },
};
