'use strict';
// ---------------------------------------------------------------------------
// Ultimate behaviours. A character's `ult` move picks one with `behavior`:
//   rushCinematic : a rushing strike; on hit plays the scripted cinematic named
//                   by `cine` (hits, held-opponent path, spin, tornado fx...)
//   beam          : fires a long multi-hit beam described by `beam`
//   superProjectile: throws a big multi-hit projectile described by `superProj`
//                   (`pull` drags the opponent toward it: a black hole)
//   skyPillar     : a column of light falls on the opponent from the sky (`pillar`)
// New behaviours: add an entry with optional tick(match, fighter, move) and
// onHit(match, attacker, defender, move) -> true when it handled the hit.
// ---------------------------------------------------------------------------
const ULT_BEHAVIORS = {
  // sunlight pillar that falls on the opponent from the sky (tracks them, then locks)
  skyPillar: {
    tick(match, f, mv) { if (f.mf === mv.pillar.frame) { match.beams.push(new SkyPillar(f, mv.pillar)); match.flash(mv.pillar.color, 0.3); Sfx.element('sun', 2); } },
  },
  rushCinematic: {
    onHit(match, att, def, mv) { match.startCine(att, def, att.def.cine[mv.cine]); return true; },
  },
  beam: {
    tick(match, f, mv) { if (f.mf === mv.beam.frame) match.spawnBeam(f, mv.beam); },
  },
  superProjectile: {
    tick(match, f, mv) { if (f.mf === mv.superProj.frame) match.spawnProjectile(f, mv.superProj); },
  },
};

// A long, multi-hit energy beam (behavior: 'beam')
class Beam {
  constructor(owner, spec, x, y) {
    this.owner = owner; this.spec = spec;
    this.x0 = x; this.y = y; this.dir = owner.facing;
    this.t = 0; this.life = spec.life;
    this.hitsDone = 0; this.lastHit = -99;
    this.dead = false; this.fadeT = 0;
  }
  get x() { return this.x0; }
  curLen() { return this.spec.len * Ease.outCubic(Math.min(1, this.t / 7)); }
  thickness() {
    const grow = Ease.outBack(Math.min(1, this.t / 8));
    const fade = this.fadeT ? 1 - this.fadeT / 14 : 1;
    return this.spec.h * grow * fade;
  }
  box() {
    const L = this.curLen(), h = this.thickness() * 0.8;
    const xa = this.x0, xb = this.x0 + L * this.dir;
    return { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: this.y - h / 2, y1: this.y + h / 2 };
  }
  fade() { if (!this.fadeT) this.fadeT = 1; }
  update(fx) {
    this.t++;
    if (this.fadeT) { this.fadeT++; if (this.fadeT > 14) this.dead = true; }
    else if (this.t >= this.life) this.fade();
    const L = this.curLen();
    for (let i = 0; i < 3; i++) {
      const d = Math.random() * L;
      fx.parts.push({ x: this.x0 + d * this.dir, y: this.y + rand(-1, 1) * this.thickness() * 0.5, vx: this.dir * rand(1, 3), vy: -rand(0.3, 1.6),
        g: -0.02, drag: 0.95, life: randi(10, 22), max: 22, color: pick(this.palette().slice(1)), size: randi(1, 2) });
    }
    if (this.t % 4 === 0) fx.parts.push({ x: this.x0 + L * this.dir, y: this.y + rand(-8, 8), vx: this.dir * 0.6, vy: -0.6, g: -0.01, drag: 0.96,
      life: 30, max: 30, color: '#4a4a44', size: rand(3, 5), puff: true });
  }
  // dark edge -> core: derived from the beam color (fire, water, cosmic...)
  palette() {
    if (!this._pal) { const c = this.spec.color || '#ff8a2a'; this._pal = [shade(c, -0.45), c, shade(c, 0.3), shade(c, 0.62), '#ffffff']; }
    return this._pal;
  }
  draw(ctx, cam, frame) {
    const L = this.curLen(), dir = this.dir;
    const x0 = Math.round(this.x0 - cam.x), y = Math.round(GROUND_Y + this.y - cam.y);
    const H0 = this.thickness();
    const pal = this.palette();
    const layers = [[pal[0], 1.0, 0.9], [pal[1], 0.78, 1], [pal[2], 0.55, 1], [pal[3], 0.32, 1], [pal[4], 0.14, 1]];
    layers.forEach(([col, s, a], li) => {
      ctx.fillStyle = col; ctx.globalAlpha = a;
      for (let xx = 0; xx < L; xx += 2) {
        const wob = 0.86 + 0.14 * Math.sin(xx * 0.13 - this.t * 0.9 + li * 1.7) + 0.06 * Math.sin(xx * 0.41 + this.t * 1.3);
        const taper = Math.min(1, (xx + 6) / 18);
        const hh = Math.max(1, Math.round(H0 * s * wob * taper));
        const px = dir > 0 ? x0 + xx : x0 - xx - 2;
        ctx.fillRect(px, y - (hh >> 1), 2, hh);
      }
      // rolling fireball head
      const r = H0 * s * 0.62 * (1 + Math.sin(this.t * 0.7) * 0.08);
      if (r >= 1) pxCircle(ctx, x0 + L * dir, y, r, true);
      if (r >= 1 && li > 1) pxCircle(ctx, x0 + dir * 4, y, r * 0.42, true);
    });
    ctx.globalAlpha = 1;
  }
}

// Swirling wind funnel drawn around a point (cine fx kind 'tornado')
function drawTornado(ctx, x, y, h, t, color, alpha = 1) {
  const rings = Math.max(6, Math.round(h / 6));
  for (let i = 0; i < rings; i++) {
    const yy = y - (i / rings) * h;
    const w = 7 + i * (h / rings) * 0.55;
    const ph = t * 0.42 + i * 0.55;
    for (let a = 0; a < 20; a++) {
      const ang = ph + (a / 20) * Math.PI * 2;
      const front = Math.sin(ang) > 0;
      if (!front && a % 2) continue;
      ctx.globalAlpha = alpha * (front ? 0.8 : 0.3);
      ctx.fillStyle = front ? (a % 3 ? '#ffffff' : color) : color;
      ctx.fillRect(Math.round(x + Math.cos(ang) * w), Math.round(yy + Math.sin(ang) * w * 0.22), front ? 2 : 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

// Jagged lightning bolt between two screen points. `seed` keeps the shape stable for a few frames.
function drawBolt(ctx, x0, y0, x1, y1, seed, color, width = 1, short = false) {
  const n = short ? 4 : Math.max(5, Math.round(Math.abs(y1 - y0) / 14));
  const rnd = i => { const h = Math.sin((seed >> 1) * 12.9898 + i * 78.233) * 43758.5453; return h - Math.floor(h) - 0.5; };
  const pts = [[x0, y0]];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push([lerp(x0, x1, t) + rnd(i) * (short ? 10 : 26), lerp(y0, y1, t) + rnd(i + 50) * (short ? 6 : 4)]);
  }
  pts.push([x1, y1]);
  const seg = (w, col, a) => {
    ctx.globalAlpha = a; ctx.fillStyle = col;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const m = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))));
      for (let k = 0; k <= m; k++) ctx.fillRect(Math.round(lerp(ax, bx, k / m) - w / 2), Math.round(lerp(ay, by, k / m) - w / 2), Math.ceil(w), Math.ceil(w));
    }
  };
  seg(width * 3 + 2, color, 0.35);
  seg(width + 1, color, 0.9);
  seg(Math.max(1, width - 0.5), '#ffffff', 1);
  ctx.globalAlpha = 1;
}

// Fire pillars and lava bursting from the ground (cine fx kind 'eruption')
function drawEruption(ctx, x, gy, t, len, color, fx, worldX) {
  const grow = Ease.outCubic(Math.min(1, t / 8)), fade = t > len - 14 ? (len - t) / 14 : 1;
  const cols = [shade(color, -0.45), color, '#ff9a3a', '#ffd75e', '#fff6d0'];
  const pillars = [[0, 1], [-26, 0.6], [24, 0.7], [-46, 0.38], [44, 0.42]];
  for (const [dx, hgt] of pillars) {
    const H0 = 150 * hgt * grow;
    cols.forEach((c, li) => {
      ctx.globalAlpha = fade * (li === 0 ? 0.7 : 0.9);
      ctx.fillStyle = c;
      const w0 = (16 - li * 3) * (0.6 + hgt * 0.5);
      for (let yy = 0; yy < H0 * (1 - li * 0.12); yy += 2) {
        const u = yy / H0;
        const wob = Math.sin(yy * 0.21 - t * 0.9 + dx) * 2.5;
        const w = Math.max(1, w0 * (1 - u * 0.75));
        ctx.fillRect(Math.round(x + dx + wob - w / 2), gy - yy - 2, Math.round(w), 2);
      }
    });
  }
  ctx.globalAlpha = 1;
  if (t % 2 === 0) for (let i = 0; i < 3; i++) fx.parts.push({ x: worldX + rand(-50, 50), y: -rand(0, 30), vx: rand(-2.5, 2.5), vy: -rand(3, 8), g: 0.25, drag: 0.98,
    life: randi(20, 40), max: 40, color: pick(['#ffd75e', '#ff9a3a', color, '#3a1a14']), size: randi(1, 3) });
}

// ---------------------------------------------------------------------------
// Elements. Every fighter owns one element; its particles, projectiles,
// ultimate effects and sounds are not shared with anybody else.
// ---------------------------------------------------------------------------
const ELEMENTS = {
  lightning: { colors: ['#fff6a0', '#ffe14a', '#ffffff'] },                      // Sheva
  flame: { colors: ['#ff4a2e', '#ff9a3a', '#ffd75e', '#ffffff'], rise: 1.4 },      // Bato Bole
  void: { colors: ['#14061f', '#3a1260', '#8a4ae0', '#c9a0ff'], swirl: true },     // Dule
  water: { colors: ['#2f7de1', '#6cc4ff', '#c8f0ff', '#ffffff'], drip: true },    // Ficho
  wind: { colors: ['#c8f7cc', '#6fe07a', '#ffffff'], streak: true },              // Nikolaj
  sun: { colors: ['#fff3a0', '#ffc040', '#ff9a1e', '#ffffff'], burst: true },      // Boshko
  stars: { colors: ['#ffffff', '#c9c4ff', '#8a80ff', '#5a4fe0'], twinkle: true },  // Costa
  moon: { colors: ['#f0f2ff', '#b8bcff', '#7f86d8', '#ffffff'], float: true },     // Dare
};
// a few element particles around a point (used for move fx and projectile trails)
function elementParticles(fx, kind, x, y, n = 1, spread = 4) {
  const E = ELEMENTS[kind]; if (!E) return;
  for (let i = 0; i < n; i++) {
    const p = { x: x + rand(-spread, spread), y: y + rand(-spread, spread), vx: rand(-0.6, 0.6), vy: -rand(0.4, 1.4), g: -0.02, drag: 0.94,
      life: randi(10, 20), max: 20, color: pick(E.colors), size: randi(1, 2) };
    if (E.rise) { p.vy = -rand(0.8, 1.8) * E.rise; p.g = -0.03; p.size = 2; }
    if (E.swirl) { const a = rand(0, 6.28); p.x = x + Math.cos(a) * 9; p.y = y + Math.sin(a) * 9; p.vx = -Math.cos(a) * 0.7; p.vy = -Math.sin(a) * 0.7; p.g = 0; p.drag = 0.97; }
    if (E.drip) { p.vy = -rand(0.5, 2); p.g = 0.16; p.drag = 0.98; }
    if (E.streak) { p.vx = rand(-2.6, 2.6); p.vy = rand(-0.6, 0.6); p.g = 0; p.streak = true; p.size = 1; }
    if (E.burst) { const a = rand(0, 6.28); p.vx = Math.cos(a) * 1.6; p.vy = Math.sin(a) * 1.6; p.g = 0; p.drag = 0.9; }
    if (E.twinkle) { p.vx *= 0.3; p.vy = -rand(0.1, 0.5); p.g = 0; p.life = randi(14, 26); p.max = 26; }
    if (E.float) { p.vx = rand(-0.3, 0.3); p.vy = -rand(0.2, 0.7); p.g = 0; }
    fx.parts.push(p);
  }
}

// Boshko: a pillar of sunlight that tracks the opponent, locks on and crashes down
class SkyPillar {
  constructor(owner, spec) {
    this.owner = owner; this.spec = spec; this.dir = owner.facing;
    this.x0 = owner.opp.x; this.y = 0; this.t = 0; this.life = spec.warn + spec.life;
    this.hitsDone = 0; this.lastHit = -99; this.dead = false; this.fadeT = 0;
  }
  get x() { return this.x0; }
  get open() { return this.t >= this.spec.warn && !this.fadeT; }
  width() { const g = Ease.outBack(Math.min(1, (this.t - this.spec.warn) / 6)); return this.spec.w * Math.max(0, g) * (this.fadeT ? 1 - this.fadeT / 14 : 1); }
  box() {
    if (!this.open) return { x0: 0, x1: -1, y0: 0, y1: -1 };
    const w = this.width() * 0.8;
    return { x0: this.x0 - w / 2, x1: this.x0 + w / 2, y0: -400, y1: 0 };
  }
  fade() { if (!this.fadeT) this.fadeT = 1; }
  update(fx) {
    this.t++;
    if (this.t < this.spec.warn) this.x0 = lerp(this.x0, this.owner.opp.x, 0.18);   // tracking
    if (this.t === this.spec.warn) { fx.shock(this.x0, 0, this.spec.color); fx.ring(this.x0, -40, '#ffffff', 50, 16); }
    if (this.fadeT) { this.fadeT++; if (this.fadeT > 14) this.dead = true; }
    else if (this.t >= this.life) this.fade();
    if (this.open && this.t % 2 === 0) elementParticles(fx, 'sun', this.x0 + rand(-14, 14), -rand(0, 120), 2, 4);
  }
  draw(ctx, cam) {
    const x = Math.round(this.x0 - cam.x), gy = Math.round(GROUND_Y - cam.y), c = this.spec.color;
    if (!this.open && !this.fadeT) {
      // target marker on the ground + thin guide light
      const p = 0.5 + 0.5 * Math.sin(this.t * 0.6);
      ctx.globalAlpha = 0.5 + p * 0.4; ctx.fillStyle = c;
      ctx.fillRect(x - 16, gy - 1, 32, 2); ctx.fillRect(x - 1, gy - 8, 2, 8);
      ctx.globalAlpha = 0.18 + p * 0.12; ctx.fillRect(x - 2, 0, 4, gy);
      ctx.globalAlpha = 1; return;
    }
    const w = this.width();
    const layers = [[shade(c, -0.3), 1, 0.55], [c, 0.75, 0.85], [shade(c, 0.5), 0.45, 1], ['#ffffff', 0.2, 1]];
    for (const [col, s, a] of layers) {
      ctx.globalAlpha = a; ctx.fillStyle = col;
      for (let yy = 0; yy < gy; yy += 3) {
        const ww = Math.max(1, Math.round(w * s * (0.9 + 0.1 * Math.sin(yy * 0.08 + this.t * 0.7))));
        ctx.fillRect(x - (ww >> 1), yy, ww, 3);
      }
    }
    // rays at the impact point
    ctx.globalAlpha = 0.8; ctx.fillStyle = '#fff3a0';
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI + this.t * 0.05, L = w * (0.9 + 0.3 * Math.sin(this.t * 0.4 + i));
      for (let k = 6; k < L; k += 2) ctx.fillRect(Math.round(x + Math.cos(a) * k), Math.round(gy - Math.sin(a) * k * 0.5), 2, 1);
    }
    ctx.globalAlpha = 1;
  }
}

// Costa: meteors streaking down onto the held opponent (hits marked meteor: true)
function drawStarfall(ctx, ox, oy, hits, t, color) {
  for (const h of hits) {
    if (!h.meteor || t < h.t - 7 || t > h.t + 3) continue;
    const u = Math.min(1, (t - (h.t - 7)) / 7), sx = ox + 120 - (h.t % 3) * 30, sy = -20;
    const mx = lerp(sx, ox, u), my = lerp(sy, oy, u);
    for (let k = 0; k < 14; k++) {
      const tx = lerp(mx, sx, k / 30), ty = lerp(my, sy, k / 30);
      ctx.globalAlpha = 1 - k / 14; ctx.fillStyle = k < 3 ? '#ffffff' : k < 7 ? shade(color, 0.4) : color;
      ctx.fillRect(Math.round(tx) - 2, Math.round(ty) - 2, 4 - (k >> 2), 4 - (k >> 2));
    }
    if (t >= h.t) { ctx.globalAlpha = 1 - (t - h.t) / 4; ctx.fillStyle = '#ffffff'; pxCircle(ctx, ox, oy, 6 + (t - h.t) * 4, false); }
  }
  ctx.globalAlpha = 1;
}
// Costa: supernova burst (expanding star with rays)
function drawSupernova(ctx, x, y, t, len, color) {
  const u = t / len, R = Ease.outCubic(Math.min(1, t / 14)) * 120;
  ctx.globalAlpha = Math.max(0, 1 - u * 1.1);
  for (const [col, s] of [[color, 1], [shade(color, 0.5), 0.7], ['#ffffff', 0.4]]) { ctx.fillStyle = col; pxCircle(ctx, x, y, R * s, false); pxCircle(ctx, x, y, R * s - 2, false); }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 + t * 0.03, L = R * (i % 2 ? 0.8 : 1.25);
    for (let k = 4; k < L; k += 3) ctx.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 2, 2);
  }
  if (t < 6) { ctx.globalAlpha = 1 - t / 6; pxCircle(ctx, x, y, 18 + t * 4, true); }
  ctx.globalAlpha = 1;
}
// Dare: the eclipse backdrop (darkened sky, moon) drawn behind the fighters
function drawEclipse(ctx, t, len, color) {
  const a = Math.min(1, t / 10) * Math.min(1, (len - t) / 10);
  ctx.globalAlpha = 0.62 * a; ctx.fillStyle = '#05061a'; ctx.fillRect(0, 0, W, H);
  const mx = W - 110, my = 56, r = 30;
  ctx.globalAlpha = a; ctx.fillStyle = shade(color, 0.3); pxCircle(ctx, mx, my, r + 4, true);
  ctx.fillStyle = '#f0f2ff'; pxCircle(ctx, mx, my, r, true);
  ctx.fillStyle = '#05061a'; pxCircle(ctx, mx - Math.min(r * 2, t * 1.2) + r * 0.2, my - 4, r - 1, true);   // the eclipse shadow slides in
  ctx.globalAlpha = 1;
}
// Dare: a crescent slash arc over the target
function drawCrescentSlash(ctx, x, y, age, flip, big) {
  const R = big ? 46 : 26, a0 = flip ? -0.2 : Math.PI + 0.2;
  ctx.globalAlpha = Math.max(0, 1 - age / 8);
  for (const [col, dr, wdt] of [['#7f86d8', 3, 3], ['#e0e4ff', 0, 2], ['#ffffff', -2, 1]]) {
    ctx.fillStyle = col;
    for (let i = 0; i <= 24; i++) {
      const a = a0 + (flip ? 1 : -1) * (i / 24) * Math.PI * 0.95;
      const rr = R + dr - Math.abs(i - 12) * 0.5;
      ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.75), wdt, wdt);
    }
  }
  ctx.globalAlpha = 1;
}
