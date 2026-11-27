'use strict';
// ---------------------------------------------------------------------------
// Stages: procedurally painted parallax pixel-art backgrounds (generated once)
// ---------------------------------------------------------------------------
const FLOOR_TOP = 206;   // screen y where the floor plane begins

function ditherBand(c, x, y, w, h, colA, colB, t) {
  // ordered 4x4 dither between two colors at ratio t
  const M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  c.fillStyle = colA; c.fillRect(x, y, w, h);
  c.fillStyle = colB;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (M[((y + j) & 3) * 4 + ((x + i) & 3)] / 16 < t) c.fillRect(x + i, y + j, 1, 1);
  }
}
function gradientSky(c, w, h0, h1, stops) {
  // stops: [[y, color], ...] with dithered transitions
  for (let s = 0; s < stops.length - 1; s++) {
    const [ya, ca] = stops[s], [yb, cb] = stops[s + 1];
    const span = yb - ya;
    for (let y = ya; y < yb; y++) {
      const t = (y - ya) / span;
      // 4 dithered sub-bands per gradient segment
      const q = Math.floor(t * 4) / 4;
      const frac = t * 4 - Math.floor(t * 4);
      const colA = mixHex(ca, cb, q), colB = mixHex(ca, cb, Math.min(1, q + 0.25));
      ditherBand(c, 0, y, w, 1, colA, colB, frac);
    }
  }
}

class Stage {
  constructor(kind) {
    this.kind = kind;
    this.t = 0;
    this.layers = [];
    this.name = kind === 'harbor' ? 'SUNSET HARBOR' : 'MOONLIT TEMPLE';
    if (kind === 'harbor') this.buildHarbor(); else this.buildTemple();
  }
  layer(factor, h, painter) {
    const w = Math.ceil(W + (STAGE_W - W) * factor) + 2;
    const cv = makeCanvas(w, h);
    const c = cv.getContext('2d');
    painter(c, w, h);
    this.layers.push({ cv, factor });
  }

  // ---------------- SUNSET HARBOR ----------------
  buildHarbor() {
    const R = seeded(7);
    this.floorCols = ['#6b4a3a', '#5a3d31', '#7a5643', '#4a3129'];
    this.floorLine = '#3a241f';
    this.layer(0.05, FLOOR_TOP, (c, w, h) => {
      gradientSky(c, w, 0, h, [[0, '#2a1b4a'], [50, '#6b2f63'], [100, '#d4566a'], [150, '#ff9a5a'], [h, '#ffd27a']]);
      // sun
      c.fillStyle = '#ffe9a8'; pxCircle(c, w * 0.62, 150, 30, true);
      c.fillStyle = '#fff6d6'; pxCircle(c, w * 0.62, 150, 24, true);
      // sun stripes (retro)
      c.fillStyle = '#ff9a5a';
      for (let i = 0; i < 6; i++) c.fillRect(Math.round(w * 0.62 - 32), 158 + i * 4, 64, 1 + (i >> 1));
      // clouds
      for (let i = 0; i < 9; i++) {
        const cx = R() * w, cy = 30 + R() * 80, cw = 30 + R() * 60;
        c.fillStyle = i % 2 ? '#8c3f6e' : '#b24a6a';
        for (let k = 0; k < 5; k++) c.fillRect(Math.round(cx + k * cw / 6), Math.round(cy - k % 3), Math.round(cw / 3), 3 + (k % 2));
        c.fillStyle = '#ffb07a';
        c.fillRect(Math.round(cx + cw / 6), Math.round(cy + 3), Math.round(cw / 2), 1);
      }
    });
    this.layer(0.2, FLOOR_TOP, (c, w, h) => {
      // far mountains + sea
      c.fillStyle = '#7c3a64';
      let y = 150;
      for (let x = 0; x < w; x++) {
        y += (R() - 0.5) * 3; y = clamp(y, 128, 165);
        c.fillRect(x, Math.round(y), 1, h - Math.round(y));
      }
      c.fillStyle = '#3d4f8a';
      c.fillRect(0, 172, w, h - 172);
      for (let i = 0; i < 160; i++) {
        c.fillStyle = R() < 0.5 ? '#ffd27a' : '#6f7fc0';
        c.fillRect(Math.round(R() * w), 174 + Math.round(R() * 30), 2 + Math.round(R() * 8), 1);
      }
      // sun reflection
      c.fillStyle = '#ffe9a8';
      for (let i = 0; i < 12; i++) c.fillRect(Math.round(w * 0.62 * 0.98 - 12 + R() * 24 - 10), 175 + i * 2.5, Math.round(10 + R() * 18), 1);
    });
    this.layer(0.5, FLOOR_TOP, (c, w, h) => {
      // harbor: cranes, warehouses, ship
      const sil = '#2a1838', sil2 = '#3b2148';
      for (let i = 0; i < 4; i++) {
        const x = 60 + i * (w / 4) + R() * 40;
        c.fillStyle = sil;
        c.fillRect(Math.round(x), 70, 5, 136);
        c.fillRect(Math.round(x - 30), 70, 80, 5);
        c.fillRect(Math.round(x + 40), 75, 2, 30);
        c.fillRect(Math.round(x + 36), 104, 10, 6);
        for (let k = 0; k < 8; k++) c.fillRect(Math.round(x + 1), 80 + k * 15, 3, 1);
        c.fillStyle = '#ff5a5a'; c.fillRect(Math.round(x + 1), 66, 3, 3);
      }
      // ship
      c.fillStyle = sil2;
      c.fillRect(Math.round(w * 0.55), 160, 150, 30);
      c.fillRect(Math.round(w * 0.55 + 20), 140, 60, 20);
      c.fillRect(Math.round(w * 0.55 + 90), 120, 10, 40);
      c.fillStyle = '#ffd27a';
      for (let k = 0; k < 6; k++) c.fillRect(Math.round(w * 0.55 + 26 + k * 9), 146, 4, 3);
      // warehouses
      for (let i = 0; i < 6; i++) {
        const x = i * (w / 6) + R() * 20, bw = 60 + R() * 50, bh = 30 + R() * 25;
        c.fillStyle = i % 2 ? sil : sil2;
        c.fillRect(Math.round(x), Math.round(h - bh - 12), Math.round(bw), Math.round(bh + 12));
        c.fillStyle = '#ffcf6a';
        for (let k = 0; k < 4; k++) if (R() < 0.6) c.fillRect(Math.round(x + 8 + k * 14), Math.round(h - bh - 2), 6, 4);
      }
    });
    this.layer(0.85, FLOOR_TOP, (c, w, h) => {
      // near: pier posts, crates, string lights anchors
      c.fillStyle = '#24142c';
      for (let x = 0; x < w; x += 70) {
        c.fillRect(x + 10, 120, 6, h - 120);
        c.fillRect(x + 8, 118, 10, 4);
      }
      for (let i = 0; i < 7; i++) {
        const x = Math.round(R() * w);
        c.fillStyle = '#5a3a2a'; c.fillRect(x, h - 22, 22, 22);
        c.fillStyle = '#3e281f'; c.fillRect(x, h - 22, 22, 2); c.fillRect(x + 10, h - 22, 2, 22);
        c.fillStyle = '#7a5440'; c.fillRect(x + 1, h - 20, 1, 18);
      }
      // rope rail
      c.fillStyle = '#3a2430';
      for (let x = 0; x < w; x++) {
        const k = x % 70;
        c.fillRect(x, Math.round(128 + Math.sin((k / 70) * Math.PI) * 10), 1, 1);
      }
    });
    this.lights = [];
    for (let x = 0; x < STAGE_W; x += 70) for (let k = 1; k < 7; k++) this.lights.push({ x: x + k * 10 + 13, y: 128 + Math.sin((k / 7) * Math.PI) * 10 + 2, f: 0.85, c: pick(['#ffd27a', '#ff7aa8', '#7ae0ff']) });
    this.crowdY = 196;
  }

  // ---------------- MOONLIT TEMPLE ----------------
  buildTemple() {
    const R = seeded(11);
    this.floorCols = ['#4a4f6b', '#3e425c', '#555b7a', '#33374d'];
    this.floorLine = '#262839';
    this.stars = [];
    for (let i = 0; i < 90; i++) this.stars.push({ x: R() * (W + 60), y: R() * 120, p: R() * 6.28, b: R() < 0.2 });
    this.layer(0.03, FLOOR_TOP, (c, w, h) => {
      gradientSky(c, w, 0, h, [[0, '#0b0a22'], [70, '#1b1a4a'], [140, '#3a2e6e'], [h, '#6a4a8a']]);
      // moon
      c.fillStyle = '#fff6dc'; pxCircle(c, w * 0.3, 52, 22, true);
      c.fillStyle = '#e9dcc0';
      pxCircle(c, w * 0.3 - 7, 46, 4, true); pxCircle(c, w * 0.3 + 6, 58, 3, true); pxCircle(c, w * 0.3 + 3, 42, 2, true);
      c.fillStyle = 'rgba(255,246,220,0.08)'; pxCircle(c, w * 0.3, 52, 34, true);
    });
    this.layer(0.15, FLOOR_TOP, (c, w, h) => {
      // misty far mountains
      const ridge = (base, amp, col, seedOff) => {
        c.fillStyle = col;
        for (let x = 0; x < w; x++) {
          const y = base - Math.abs(Math.sin(x * 0.011 + seedOff) * amp) - Math.abs(Math.sin(x * 0.037 + seedOff * 2)) * amp * 0.35;
          c.fillRect(x, Math.round(y), 1, h - Math.round(y));
        }
      };
      ridge(150, 60, '#2c2a5a', 1.3);
      ridge(170, 40, '#3a3468', 4.1);
      c.fillStyle = 'rgba(160,140,210,0.18)';
      c.fillRect(0, 160, w, 20);
    });
    this.layer(0.45, FLOOR_TOP, (c, w, h) => {
      // pagoda + walls
      const px = Math.round(w * 0.55);
      const sil = '#1c1838', roof = '#2b2450', glow = '#ffb85a';
      c.fillStyle = sil;
      c.fillRect(px - 26, 80, 52, 126);
      for (let i = 0; i < 4; i++) {
        const y = 80 + i * 28, rw = 80 - i * 10;
        c.fillStyle = roof;
        c.fillRect(px - rw / 2, y - 8 - (3 - i) * 0, rw, 6);
        c.fillRect(px - rw / 2 - 6, y - 10, 6, 3); c.fillRect(px + rw / 2, y - 10, 6, 3);
        c.fillStyle = glow;
        for (let k = 0; k < 3; k++) c.fillRect(px - 14 + k * 12, y + 4, 5, 6);
      }
      c.fillStyle = roof; c.fillRect(px - 2, 40, 4, 34);
      // walls
      c.fillStyle = '#25213f';
      c.fillRect(0, 176, w, 30);
      c.fillStyle = '#332c55';
      for (let x = 0; x < w; x += 16) c.fillRect(x, 174, 14, 3);
      // trees (blossom)
      for (let i = 0; i < 6; i++) {
        const tx = R() * w;
        c.fillStyle = '#20182e';
        c.fillRect(Math.round(tx), 140, 4, 66);
        for (let k = 0; k < 14; k++) {
          c.fillStyle = pick(['#c46a9a', '#e08ab8', '#a85283']);
          pxCircle(c, tx + R() * 50 - 25, 130 + R() * 26, 4 + R() * 6, true);
        }
      }
    });
    this.layer(0.85, FLOOR_TOP, (c, w, h) => {
      // torii gates & stone lanterns
      for (let x = 30; x < w; x += 220) {
        c.fillStyle = '#7a1f2a';
        c.fillRect(x, 96, 8, 110); c.fillRect(x + 76, 96, 8, 110);
        c.fillRect(x - 12, 90, 108, 7);
        c.fillRect(x - 4, 106, 92, 5);
        c.fillStyle = '#5a1420';
        c.fillRect(x - 12, 96, 108, 2);
      }
      for (let x = 120; x < w; x += 220) {
        c.fillStyle = '#4a4a62';
        c.fillRect(x, 176, 14, 30); c.fillRect(x - 4, 166, 22, 6); c.fillRect(x + 2, 158, 10, 8); c.fillRect(x - 2, 154, 18, 4);
      }
    });
    this.lights = [];
    for (let x = 120; x < STAGE_W * 1.2; x += 220) this.lights.push({ x: x + 7, y: 162, f: 0.85, c: '#ffb85a', lantern: true });
    this.petals = [];
    for (let i = 0; i < 26; i++) this.petals.push({ x: Math.random() * W, y: Math.random() * H, vx: rand(-0.6, -0.2), vy: rand(0.2, 0.6), p: Math.random() * 6 });
  }

  update() {
    this.t++;
    if (this.petals) for (const p of this.petals) {
      p.x += p.vx + Math.sin(this.t * 0.03 + p.p) * 0.3; p.y += p.vy;
      if (p.y > H) { p.y = -4; p.x = Math.random() * W + 40; }
      if (p.x < -4) p.x = W + 4;
    }
  }

  draw(ctx, cam) {
    // sky & parallax layers
    for (const L of this.layers) {
      const x = -Math.round(cam.x * L.factor);
      ctx.drawImage(L.cv, x, Math.round(-cam.y * 0.3));
    }
    if (this.stars) {
      for (const s of this.stars) {
        const tw = Math.sin(this.t * 0.05 + s.p);
        if (tw < -0.6) continue;
        ctx.fillStyle = tw > 0.7 && s.b ? '#ffffff' : '#bfb8ff';
        const x = Math.round(s.x - cam.x * 0.03) % (W + 60);
        ctx.fillRect(x, Math.round(s.y), 1, 1);
        if (s.b && tw > 0.8) { ctx.fillRect(x - 1, Math.round(s.y), 3, 1); ctx.fillRect(x, Math.round(s.y) - 1, 1, 3); }
      }
    }
    // animated lights
    for (const l of this.lights) {
      const x = Math.round(l.x - cam.x * l.f), y = Math.round(l.y);
      if (x < -10 || x > W + 10) continue;
      const fl = 0.75 + Math.sin(this.t * 0.13 + l.x) * 0.15 + (Math.random() < 0.03 ? -0.3 : 0);
      ctx.globalAlpha = 0.25 * fl;
      ctx.fillStyle = l.c;
      pxCircle(ctx, x, y, l.lantern ? 9 : 4, true);
      ctx.globalAlpha = 1;
      ctx.fillStyle = l.lantern ? '#ffe2a0' : l.c;
      ctx.fillRect(x - 1, y - 1, l.lantern ? 4 : 2, l.lantern ? 4 : 2);
    }
    this.drawFloor(ctx, cam);
  }

  drawFloor(ctx, cam) {
    const top = FLOOR_TOP, bot = H;
    const cols = this.floorCols;
    // horizontal bands (perspective spacing)
    let y = top, i = 0;
    while (y < bot) {
      const hgt = Math.max(2, Math.round(2 + (y - top) * 0.18));
      ctx.fillStyle = cols[i % 2 === 0 ? 0 : 1];
      ctx.fillRect(0, y, W, hgt);
      ctx.fillStyle = cols[2];
      ctx.fillRect(0, y, W, 1);
      y += hgt; i++;
    }
    // converging boards: x at bottom moves with camera 1:1, at top with 0.5
    ctx.fillStyle = this.floorLine;
    const spacing = 40;
    const start = Math.floor((cam.x - 200) / spacing) * spacing;
    for (let wx = start; wx < cam.x + W + 200; wx += spacing) {
      const rel = wx - cam.x - W / 2;
      pxLine(ctx, Math.round(W / 2 + rel * 0.7), top, Math.round(W / 2 + rel * 1.18), bot);
    }
    // floor shading at far edge
    ctx.fillStyle = 'rgba(10,6,30,0.35)';
    ctx.fillRect(0, top, W, 3);
    ctx.fillStyle = 'rgba(10,6,30,0.18)';
    ctx.fillRect(0, top + 3, W, 4);
  }

  drawFront(ctx, cam) {
    if (this.petals) {
      for (const p of this.petals) {
        ctx.fillStyle = (p.p > 3) ? '#f2a8cf' : '#e07fb0';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
        if (Math.sin(this.t * 0.1 + p.p) > 0) ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y) + 1, 1, 1);
      }
    }
  }
}
