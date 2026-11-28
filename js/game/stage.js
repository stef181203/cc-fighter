'use strict';
// ---------------------------------------------------------------------------
// Stages: procedurally painted parallax pixel-art backgrounds (generated once).
// Each stage = layers (painted canvases with a parallax factor) + animated
// details (lights, fireflies, falling leaves) + a perspective floor.
// ---------------------------------------------------------------------------
const FLOOR_TOP = 206;
const STAGE_LIST = ['bamboo', 'temple', 'harbor'];
const STAGE_NAMES = { bamboo: 'BAMBOO GROVE', temple: 'JADE TEMPLE', harbor: 'NIGHT HARBOR' };

function ditherBand(c, x, y, w, h, colA, colB, t) {
  const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  c.fillStyle = colA; c.fillRect(x, y, w, h);
  c.fillStyle = colB;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (M[((y + j) & 3) * 4 + ((x + i) & 3)] / 16 < t) c.fillRect(x + i, y + j, 1, 1);
  }
}
function gradientSky(c, w, stops) {
  for (let s = 0; s < stops.length - 1; s++) {
    const [ya, ca] = stops[s], [yb, cb] = stops[s + 1];
    for (let y = ya; y < yb; y++) {
      const t = (y - ya) / (yb - ya);
      const q = Math.floor(t * 4) / 4, frac = t * 4 - Math.floor(t * 4);
      ditherBand(c, 0, y, w, 1, mixHex(ca, cb, q), mixHex(ca, cb, Math.min(1, q + 0.25)), frac);
    }
  }
}
function ridge(c, w, h, base, amp, col, seed) {
  c.fillStyle = col;
  for (let x = 0; x < w; x++) {
    const y = base - Math.abs(Math.sin(x * 0.011 + seed) * amp) - Math.abs(Math.sin(x * 0.037 + seed * 2)) * amp * 0.35;
    c.fillRect(x, Math.round(y), 1, h - Math.round(y));
  }
}
function bamboo(c, x, top, bot, wdt, col, R) {
  const hi = shade(col, 0.25), lo = shade(col, -0.35);
  c.fillStyle = col; c.fillRect(Math.round(x), top, wdt, bot - top);
  c.fillStyle = hi; c.fillRect(Math.round(x) + 1, top, Math.max(1, wdt >> 2), bot - top);
  c.fillStyle = lo; c.fillRect(Math.round(x) + wdt - Math.max(1, wdt >> 2), top, Math.max(1, wdt >> 2), bot - top);
  let y = bot - 10 - R() * 20;
  while (y > top) {
    c.fillStyle = lo; c.fillRect(Math.round(x) - 1, Math.round(y), wdt + 2, 2);
    c.fillStyle = hi; c.fillRect(Math.round(x), Math.round(y) - 1, wdt, 1);
    y -= 24 + R() * 16;
  }
}
function leafCluster(c, x, y, n, cols, R, size = 7) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = cols[i % cols.length];
    const lx = x + (R() - 0.5) * size * 4, ly = y + (R() - 0.5) * size * 2;
    const dir = R() < 0.5 ? -1 : 1;
    for (let k = 0; k < size; k++) c.fillRect(Math.round(lx + k * dir), Math.round(ly + k * 0.4), 2, 1 + (k < size / 2 ? 1 : 0));
  }
}

class Stage {
  constructor(kind) {
    this.kind = STAGE_LIST.includes(kind) ? kind : 'bamboo';
    this.t = 0;
    this.layers = [];
    this.lights = [];
    this.flies = null; this.leaves = null; this.stars = null;
    this.name = STAGE_NAMES[this.kind];
    this['build_' + this.kind]();
  }
  layer(factor, h, painter) {
    const w = Math.ceil(W + (STAGE_W - W) * factor) + 2;
    const cv = makeCanvas(w, h);
    painter(cv.getContext('2d'), w, h);
    this.layers.push({ cv, factor });
  }

  // ---------------- BAMBOO GROVE (dusk) ----------------
  build_bamboo() {
    const R = seeded(21);
    this.floorCols = ['#3c4a35', '#34412e', '#4a5a40', '#2a3524'];
    this.floorLine = '#232d1e';
    this.layer(0.04, FLOOR_TOP, (c, w, h) => {
      gradientSky(c, w, [[0, '#0b1f1a'], [60, '#1d4636'], [120, '#4f7d5c'], [170, '#a9c48a'], [h, '#dfe6b0']]);
      c.fillStyle = '#f2f4d8'; pxCircle(c, w * 0.66, 128, 18, true);
      c.fillStyle = 'rgba(242,244,216,0.18)'; pxCircle(c, w * 0.66, 128, 30, true);
    });
    this.layer(0.12, FLOOR_TOP, (c, w, h) => {
      ridge(c, w, h, 150, 50, '#3c6a52', 1.7);
      ridge(c, w, h, 170, 30, '#30594a', 3.3);
      c.fillStyle = 'rgba(214,230,190,0.22)'; c.fillRect(0, 150, w, 26);
    });
    this.layer(0.3, FLOOR_TOP, (c, w, h) => {
      for (let i = 0; i < 40; i++) bamboo(c, R() * w, 0, h, 3, '#2a5040', R);
      for (let i = 0; i < 50; i++) leafCluster(c, R() * w, R() * 120, 6, ['#244636', '#2f5a44'], R, 6);
      c.fillStyle = 'rgba(190,214,170,0.16)'; c.fillRect(0, 0, w, h);
    });
    this.layer(0.55, FLOOR_TOP, (c, w, h) => {
      for (let i = 0; i < 26; i++) bamboo(c, R() * w, 0, h, 6, '#3b7350', R);
      for (let i = 0; i < 60; i++) leafCluster(c, R() * w, R() * 140, 7, ['#2f6a45', '#418a58', '#2a5a3c'], R, 8);
      // shrine gate in the grove
      const gx = Math.round(w * 0.5);
      c.fillStyle = '#2a1f18'; c.fillRect(gx, 120, 6, 86); c.fillRect(gx + 70, 120, 6, 86);
      c.fillStyle = '#3a2a1e'; c.fillRect(gx - 10, 114, 96, 6); c.fillRect(gx - 4, 128, 84, 4);
      c.fillStyle = '#e8e2c8'; c.fillRect(gx + 33, 132, 10, 14);
    });
    this.layer(0.9, FLOOR_TOP, (c, w, h) => {
      for (let x = 10; x < w; x += 90 + R() * 70) {
        bamboo(c, x, 0, h, 12, '#4c9058', R);
        if (R() < 0.6) bamboo(c, x + 16, 0, h, 9, '#3f7c4c', R);
        leafCluster(c, x + 6, 20 + R() * 60, 10, ['#5aa45c', '#3f8a4c', '#77bf68'], R, 10);
      }
      // stone lantern & grass
      for (let x = 60; x < w; x += 240) {
        c.fillStyle = '#5a6458'; c.fillRect(x, 180, 12, 26); c.fillRect(x - 4, 170, 20, 6); c.fillRect(x + 1, 162, 10, 8); c.fillRect(x - 3, 158, 18, 4);
      }
      for (let i = 0; i < 160; i++) {
        c.fillStyle = pick(['#5aa45c', '#3f8a4c', '#2f6a3c']);
        const x = Math.round(R() * w); c.fillRect(x, h - 2 - Math.round(R() * 5), 1, 6);
      }
    });
    for (let x = 60; x < STAGE_W * 1.3; x += 240) this.lights.push({ x: x + 6, y: 166, f: 0.9, c: '#ffd27a', lantern: true });
    this.flies = [];
    for (let i = 0; i < 28; i++) this.flies.push({ x: Math.random() * STAGE_W, y: 60 + Math.random() * 150, p: Math.random() * 6.28, s: rand(0.2, 0.6) });
    this.leaves = [];
    for (let i = 0; i < 16; i++) this.leaves.push({ x: Math.random() * W, y: Math.random() * H, vx: rand(-0.6, -0.2), vy: rand(0.25, 0.6), p: Math.random() * 6, cols: ['#77bf68', '#4c9058'] });
  }

  // ---------------- JADE TEMPLE (night) ----------------
  build_temple() {
    const R = seeded(11);
    this.floorCols = ['#3a4844', '#323f3b', '#46564f', '#2a3531'];
    this.floorLine = '#1f2a27';
    this.stars = [];
    for (let i = 0; i < 90; i++) this.stars.push({ x: R() * (W + 60), y: R() * 120, p: R() * 6.28, b: R() < 0.2 });
    this.layer(0.03, FLOOR_TOP, (c, w, h) => {
      gradientSky(c, w, [[0, '#020c09'], [70, '#08231c'], [140, '#163f32'], [h, '#2f5e4a']]);
      c.fillStyle = '#eef6e6'; pxCircle(c, w * 0.3, 52, 20, true);
      c.fillStyle = '#d5e4d0'; pxCircle(c, w * 0.3 - 6, 46, 4, true); pxCircle(c, w * 0.3 + 6, 57, 3, true);
      c.fillStyle = 'rgba(238,246,230,0.08)'; pxCircle(c, w * 0.3, 52, 34, true);
    });
    this.layer(0.15, FLOOR_TOP, (c, w, h) => {
      ridge(c, w, h, 150, 60, '#12352a', 1.3);
      ridge(c, w, h, 172, 40, '#1a4234', 4.1);
      c.fillStyle = 'rgba(150,200,170,0.12)'; c.fillRect(0, 160, w, 20);
    });
    this.layer(0.45, FLOOR_TOP, (c, w, h) => {
      const px = Math.round(w * 0.55);
      c.fillStyle = '#0a1d17'; c.fillRect(px - 26, 80, 52, 126);
      for (let i = 0; i < 4; i++) {
        const y = 80 + i * 28, rw = 80 - i * 10;
        c.fillStyle = '#2c6a50'; c.fillRect(px - rw / 2, y - 8, rw, 6);
        c.fillStyle = '#4c9a74'; c.fillRect(px - rw / 2, y - 8, rw, 1);
        c.fillRect(px - rw / 2 - 6, y - 10, 6, 3); c.fillRect(px + rw / 2, y - 10, 6, 3);
        c.fillStyle = '#ffc46a';
        for (let k = 0; k < 3; k++) c.fillRect(px - 14 + k * 12, y + 4, 5, 6);
      }
      c.fillStyle = '#2c6a50'; c.fillRect(px - 2, 40, 4, 34);
      c.fillStyle = '#132a22'; c.fillRect(0, 176, w, 30);
      c.fillStyle = '#1d3a2f';
      for (let x = 0; x < w; x += 16) c.fillRect(x, 174, 14, 3);
      for (let i = 0; i < 7; i++) {
        const tx = R() * w;
        c.fillStyle = '#10221a'; c.fillRect(Math.round(tx), 130, 4, 76);
        for (let k = 0; k < 4; k++) {
          c.fillStyle = pick(['#1e4a36', '#28583f', '#173d2c']);
          const tw = 44 - k * 9;
          c.fillRect(Math.round(tx - tw / 2 + 2), 118 + k * 10, tw, 8);
        }
      }
    });
    this.layer(0.85, FLOOR_TOP, (c, w, h) => {
      for (let x = 30; x < w; x += 220) {
        c.fillStyle = '#6e2a24';
        c.fillRect(x, 96, 8, 110); c.fillRect(x + 76, 96, 8, 110);
        c.fillRect(x - 12, 90, 108, 7); c.fillRect(x - 4, 106, 92, 5);
        c.fillStyle = '#4a1a18'; c.fillRect(x - 12, 96, 108, 2);
      }
      for (let x = 120; x < w; x += 220) {
        c.fillStyle = '#4a5752';
        c.fillRect(x, 176, 14, 30); c.fillRect(x - 4, 166, 22, 6); c.fillRect(x + 2, 158, 10, 8); c.fillRect(x - 2, 154, 18, 4);
      }
    });
    for (let x = 120; x < STAGE_W * 1.2; x += 220) this.lights.push({ x: x + 7, y: 162, f: 0.85, c: '#ffb85a', lantern: true });
    this.leaves = [];
    for (let i = 0; i < 22; i++) this.leaves.push({ x: Math.random() * W, y: Math.random() * H, vx: rand(-0.6, -0.2), vy: rand(0.2, 0.6), p: Math.random() * 6, cols: ['#8fe0a0', '#5fb47a'] });
  }

  // ---------------- NIGHT HARBOR ----------------
  build_harbor() {
    const R = seeded(7);
    this.floorCols = ['#3a3128', '#312921', '#463b30', '#28211b'];
    this.floorLine = '#1d1813';
    this.stars = [];
    for (let i = 0; i < 50; i++) this.stars.push({ x: R() * (W + 60), y: R() * 90, p: R() * 6.28, b: R() < 0.15 });
    this.layer(0.05, FLOOR_TOP, (c, w, h) => {
      gradientSky(c, w, [[0, '#030a10'], [70, '#0a1f2b'], [140, '#123c44'], [h, '#2a5e58']]);
      c.fillStyle = '#e6f2ec'; pxCircle(c, w * 0.7, 46, 12, true);
    });
    this.layer(0.2, FLOOR_TOP, (c, w, h) => {
      // far skyline with lit windows
      for (let x = 0; x < w;) {
        const bw = 14 + R() * 26, bh = 30 + R() * 60;
        c.fillStyle = '#081820'; c.fillRect(Math.round(x), Math.round(172 - bh), Math.round(bw), Math.round(bh));
        for (let k = 0; k < bh / 6; k++) if (R() < 0.35) { c.fillStyle = pick(['#d8f0e8', '#7ad6ff', '#8ff0a8', '#ffd27a']); c.fillRect(Math.round(x + 2 + R() * (bw - 4)), Math.round(172 - bh + 3 + k * 6), 2, 2); }
        x += bw + 2;
      }
      c.fillStyle = '#0d2a30'; c.fillRect(0, 172, w, h - 172);
      for (let i = 0; i < 180; i++) {
        c.fillStyle = pick(['#2f6a6a', '#7ad6ff', '#8ff0a8', '#e6f2ec', '#174048']);
        c.fillRect(Math.round(R() * w), 174 + Math.round(R() * 30), 2 + Math.round(R() * 8), 1);
      }
    });
    this.layer(0.5, FLOOR_TOP, (c, w, h) => {
      const sil = '#06141a';
      for (let i = 0; i < 4; i++) {
        const x = 60 + i * (w / 4) + R() * 40;
        c.fillStyle = sil;
        c.fillRect(Math.round(x), 70, 5, 136); c.fillRect(Math.round(x - 30), 70, 80, 5);
        c.fillRect(Math.round(x + 40), 75, 2, 30); c.fillRect(Math.round(x + 36), 104, 10, 6);
        c.fillStyle = i % 2 ? '#ff5a4a' : '#8ff0a8'; c.fillRect(Math.round(x + 1), 66, 3, 3);
      }
      for (let i = 0; i < 6; i++) {
        const x = i * (w / 6) + R() * 20, bw = 60 + R() * 50, bh = 30 + R() * 25;
        c.fillStyle = i % 2 ? '#0b1e22' : '#0e252a';
        c.fillRect(Math.round(x), Math.round(h - bh - 12), Math.round(bw), Math.round(bh + 12));
        for (let k = 0; k < 4; k++) if (R() < 0.6) { c.fillStyle = pick(['#d8f0e8', '#8ff0a8', '#7ad6ff']); c.fillRect(Math.round(x + 8 + k * 14), Math.round(h - bh - 2), 6, 3); }
      }
    });
    this.layer(0.85, FLOOR_TOP, (c, w, h) => {
      c.fillStyle = '#0f1a18';
      for (let x = 0; x < w; x += 70) { c.fillRect(x + 10, 120, 6, h - 120); c.fillRect(x + 8, 118, 10, 4); }
      for (let i = 0; i < 7; i++) {
        const x = Math.round(R() * w);
        c.fillStyle = '#3a2e24'; c.fillRect(x, h - 22, 22, 22);
        c.fillStyle = '#2a211a'; c.fillRect(x, h - 22, 22, 2); c.fillRect(x + 10, h - 22, 2, 22);
        c.fillStyle = '#2f6a45'; c.fillRect(x + 3, h - 14, 6, 3);
      }
      c.fillStyle = '#1c2a26';
      for (let x = 0; x < w; x++) c.fillRect(x, Math.round(128 + Math.sin(((x % 70) / 70) * Math.PI) * 10), 1, 1);
    });
    for (let x = 0; x < STAGE_W; x += 70) for (let k = 1; k < 7; k++)
      this.lights.push({ x: x + k * 10 + 13, y: 128 + Math.sin((k / 7) * Math.PI) * 10 + 2, f: 0.85, c: pick(['#8ff0a8', '#e6f2ec', '#7ad6ff']) });
  }

  update() {
    this.t++;
    if (this.leaves) for (const p of this.leaves) {
      p.x += p.vx + Math.sin(this.t * 0.03 + p.p) * 0.3; p.y += p.vy;
      if (p.y > H) { p.y = -4; p.x = Math.random() * W + 40; }
      if (p.x < -4) p.x = W + 4;
    }
    if (this.flies) for (const f of this.flies) {
      f.x += Math.sin(this.t * 0.02 * f.s + f.p) * 0.4; f.y += Math.cos(this.t * 0.017 * f.s + f.p * 2) * 0.25;
    }
  }

  draw(ctx, cam) {
    for (const L of this.layers) ctx.drawImage(L.cv, -Math.round(cam.x * L.factor), 0);
    if (this.stars) for (const s of this.stars) {
      const tw = Math.sin(this.t * 0.05 + s.p);
      if (tw < -0.6) continue;
      ctx.fillStyle = tw > 0.7 && s.b ? '#ffffff' : '#bfe8d0';
      const x = Math.round(s.x - cam.x * 0.03) % (W + 60);
      ctx.fillRect(x, Math.round(s.y), 1, 1);
      if (s.b && tw > 0.8) { ctx.fillRect(x - 1, Math.round(s.y), 3, 1); ctx.fillRect(x, Math.round(s.y) - 1, 1, 3); }
    }
    for (const l of this.lights) {
      const x = Math.round(l.x - cam.x * l.f), y = Math.round(l.y);
      if (x < -10 || x > W + 10) continue;
      const fl = 0.75 + Math.sin(this.t * 0.13 + l.x) * 0.15 + (Math.random() < 0.03 ? -0.3 : 0);
      ctx.globalAlpha = 0.25 * fl; ctx.fillStyle = l.c;
      pxCircle(ctx, x, y, l.lantern ? 9 : 4, true);
      ctx.globalAlpha = 1;
      ctx.fillStyle = l.lantern ? '#ffe2a0' : l.c;
      ctx.fillRect(x - 1, y - 1, l.lantern ? 4 : 2, l.lantern ? 4 : 2);
    }
    if (this.flies) for (const f of this.flies) {
      const x = Math.round(f.x - cam.x * 0.7), y = Math.round(f.y);
      const glow = Math.sin(this.t * 0.08 + f.p * 3);
      if (glow < 0 || x < 0 || x > W) continue;
      ctx.globalAlpha = glow * 0.35; ctx.fillStyle = '#d8ff8a'; ctx.fillRect(x - 1, y - 1, 3, 3);
      ctx.globalAlpha = glow; ctx.fillStyle = '#f4ffc8'; ctx.fillRect(x, y, 1, 1);
      ctx.globalAlpha = 1;
    }
    this.drawFloor(ctx, cam);
  }

  drawFloor(ctx, cam) {
    const top = FLOOR_TOP, bot = H, cols = this.floorCols;
    let y = top, i = 0;
    while (y < bot) {
      const hgt = Math.max(2, Math.round(2 + (y - top) * 0.18));
      ctx.fillStyle = cols[i % 2 === 0 ? 0 : 1]; ctx.fillRect(0, y, W, hgt);
      ctx.fillStyle = cols[2]; ctx.fillRect(0, y, W, 1);
      y += hgt; i++;
    }
    ctx.fillStyle = this.floorLine;
    const spacing = 40;
    const start = Math.floor((cam.x - 200) / spacing) * spacing;
    for (let wx = start; wx < cam.x + W + 200; wx += spacing) {
      const rel = wx - cam.x - W / 2;
      pxLine(ctx, Math.round(W / 2 + rel * 0.7), top, Math.round(W / 2 + rel * 1.18), bot);
    }
    ctx.fillStyle = 'rgba(2,10,6,0.35)'; ctx.fillRect(0, top, W, 3);
    ctx.fillStyle = 'rgba(2,10,6,0.18)'; ctx.fillRect(0, top + 3, W, 4);
  }

  drawFront(ctx) {
    if (!this.leaves) return;
    for (const p of this.leaves) {
      ctx.fillStyle = p.p > 3 ? p.cols[0] : p.cols[1];
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
      if (Math.sin(this.t * 0.1 + p.p) > 0) ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 1, 1, 1);
    }
  }
}
