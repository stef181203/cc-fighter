'use strict';
// ---------------------------------------------------------------------------
// Visual effects: hit sparks, dust, particles, shockwaves, popups
// All coordinates are world space (y: 0 = floor, negative = up).
// ---------------------------------------------------------------------------
const SPARK_PAL = {
  light: ['#ffffff', '#fff2a8', '#ffc94a', '#ff8a3a'],
  heavy: ['#ffffff', '#ffe98a', '#ffad33', '#ff5a2a'],
  block: ['#ffffff', '#c8f0ff', '#6cc8ff', '#3a6cff'],
  super: ['#ffffff', '#fff6c8', '#ffd14a', '#ff6a3a'],
};

class Effects {
  constructor() { this.list = []; this.parts = []; }
  clear() { this.list.length = 0; this.parts.length = 0; }

  spark(x, y, kind, dir, color) {
    const big = kind === 'heavy' ? 1.45 : kind === 'super' ? 2.1 : kind === 'block' ? 1.1 : 1;
    this.list.push({ type: 'spark', kind, x, y, t: 0, life: kind === 'super' ? 20 : kind === 'heavy' ? 14 : 10, big, dir, rot: Math.random() * 6.28, color });
    const pal = color ? [ '#ffffff', color, color, shade(color, -0.3) ] : SPARK_PAL[kind] || SPARK_PAL.light;
    const n = kind === 'super' ? 22 : kind === 'heavy' ? 12 : kind === 'block' ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const a = (dir > 0 ? 0 : Math.PI) + rand(-1.1, 1.1);
      const sp = rand(2, kind === 'super' ? 7.5 : 5) * (kind === 'block' ? 0.7 : 1);
      this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, g: 0.18, drag: 0.9, life: randi(8, 18), max: 18,
        color: pick(pal.slice(0, 3)), size: kind === 'super' ? 2 : 1, streak: true });
    }
  }
  dust(x, y, scale = 1) {
    const n = Math.round(4 * scale) + 2;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.parts.push({ x: x + rand(-6, 6) * scale, y: y - rand(0, 3), vx: s * rand(0.4, 1.8) * scale, vy: -rand(0.1, 0.9), g: -0.01, drag: 0.92,
        life: randi(16, 28), max: 28, color: pick(['#d8cbb5', '#bfae95', '#a8977f']), size: rand(2, 4.5) * Math.min(1.4, scale), puff: true });
    }
  }
  debris(x, y, n = 10, color = '#8a7a66') {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x: x + rand(-20, 20), y, vx: rand(-2.5, 2.5), vy: -rand(2.5, 7), g: 0.32, drag: 0.98, life: randi(26, 44), max: 44,
        color: pick([color, shade(color, -0.3), shade(color, 0.25)]), size: randi(1, 3), bounce: true });
    }
  }
  sweat(x, y, dir) {
    for (let i = 0; i < 4; i++) {
      this.parts.push({ x, y, vx: dir * rand(0.8, 2.6), vy: -rand(1.2, 3.4), g: 0.22, drag: 0.98, life: randi(14, 24), max: 24, color: '#e8f6ff', size: 1 });
    }
  }
  motes(x, y, color, n = 2, spread = 18) {
    for (let i = 0; i < n; i++) {
      this.parts.push({ x: x + rand(-spread, spread), y: y + rand(-spread * 2.5, 0), vx: rand(-0.3, 0.3), vy: -rand(0.6, 1.8), g: 0, drag: 0.97,
        life: randi(14, 26), max: 26, color: pick([color, '#ffffff', shade(color, 0.3)]), size: randi(1, 2) });
    }
  }
  ring(x, y, color, r = 30, life = 14, flat = false) {
    this.list.push({ type: 'ring', x, y, t: 0, life, r, color, flat });
  }
  shock(x, y, color) {  // ground shockwave
    this.list.push({ type: 'ring', x, y, t: 0, life: 18, r: 80, color, flat: true });
    this.debris(x, 0, 16);
    this.dust(x - 30, 0, 1.6); this.dust(x + 30, 0, 1.6);
  }
  shield(x, y, facing) {
    this.list.push({ type: 'shield', x, y, t: 0, life: 12, facing });
  }
  text(x, y, str, color, life = 50, scale = 1) {
    this.list.push({ type: 'text', x, y, str, color, t: 0, life, scale });
  }

  update() {
    for (const e of this.list) e.t++;
    this.list = this.list.filter(e => e.t < e.life);
    for (const p of this.parts) {
      p.vx *= p.drag; p.vy *= p.drag; p.vy += p.g;
      p.x += p.vx; p.y += p.vy;
      if (p.bounce && p.y > 0) { p.y = 0; p.vy *= -0.4; p.vx *= 0.7; }
      p.life--;
    }
    this.parts = this.parts.filter(p => p.life > 0);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
  }

  draw(ctx, cam) {
    const ox = -cam.x, oy = GROUND_Y - cam.y;
    for (const p of this.parts) {
      const x = Math.round(p.x + ox), y = Math.round(p.y + oy);
      const f = p.life / p.max;
      if (p.puff) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.min(1, f * 1.4) * 0.8;
        pxCircle(ctx, x, y, p.size * (1.4 - f * 0.6), true);
        ctx.globalAlpha = 1;
      } else if (p.streak) {
        ctx.fillStyle = p.color;
        pxLine(ctx, x, y, Math.round(x - p.vx * 1.5), Math.round(y - p.vy * 1.5));
        if (p.size > 1) pxLine(ctx, x, y + 1, Math.round(x - p.vx * 1.5), Math.round(y + 1 - p.vy * 1.5));
      } else {
        ctx.fillStyle = p.color;
        ctx.fillRect(x, y, p.size, p.size);
      }
    }
    for (const e of this.list) {
      const x = Math.round(e.x + ox), y = Math.round(e.y + oy);
      const u = e.t / e.life;
      if (e.type === 'spark') this.drawSpark(ctx, e, x, y, u);
      else if (e.type === 'ring') {
        ctx.fillStyle = e.color;
        ctx.globalAlpha = 1 - u;
        const r = e.r * Ease.outCubic(u) + 4;
        if (e.flat) {
          for (let a = 0; a < 64; a++) {
            const ang = (a / 64) * Math.PI * 2;
            ctx.fillRect(Math.round(x + Math.cos(ang) * r), Math.round(y + Math.sin(ang) * r * 0.22), 2, 1);
          }
        } else {
          pxCircle(ctx, x, y, r, false);
          if (u < 0.5) pxCircle(ctx, x, y, r - 1, false);
        }
        ctx.globalAlpha = 1;
      } else if (e.type === 'shield') {
        ctx.globalAlpha = 1 - u;
        for (let i = -6; i <= 6; i++) {
          const a = i / 6 * 1.2;
          const r = 22 + u * 10;
          ctx.fillStyle = i % 2 ? '#5cc8ff' : '#e8fbff';
          ctx.fillRect(Math.round(x + Math.cos(a) * r * e.facing * 0.45), Math.round(y + Math.sin(a) * r), 2, 2);
        }
        ctx.globalAlpha = 1;
      } else if (e.type === 'text') {
        const rise = Ease.outCubic(Math.min(1, e.t / 12)) * 10;
        if (e.t > e.life - 10 && (e.t % 2)) continue;
        Font.draw(ctx, e.str, x, y - rise, { color: e.color, scale: e.scale, align: 'center', outline: THEME.ink });
      }
    }
  }

  drawSpark(ctx, e, x, y, u) {
    const pal = e.color ? ['#ffffff', e.color, e.color, shade(e.color, -0.3)] : (SPARK_PAL[e.kind] || SPARK_PAL.light);
    const big = e.big;
    const ci = Math.min(3, Math.floor(u * 4));
    // core flash
    if (u < 0.45) {
      ctx.fillStyle = pal[Math.min(1, ci)];
      pxCircle(ctx, x, y, (1 - u / 0.45) * 7 * big + 1, true);
      ctx.fillStyle = '#ffffff';
      pxCircle(ctx, x, y, (1 - u / 0.45) * 4 * big, true);
    }
    // rays
    const n = e.kind === 'block' ? 5 : e.kind === 'super' ? 12 : 8;
    ctx.fillStyle = pal[ci];
    for (let i = 0; i < n; i++) {
      let a = e.rot + (i / n) * Math.PI * 2;
      if (e.kind === 'block') a = (e.dir > 0 ? Math.PI : 0) + (i / (n - 1) - 0.5) * 2.2;
      const len = (i % 2 ? 0.6 : 1) * big * (e.kind === 'block' ? 13 : 17);
      const r0 = Ease.outCubic(u) * len * 0.9, r1 = r0 + len * (1 - u) * 0.8 + 2;
      const c = Math.cos(a), s = Math.sin(a);
      pxLine(ctx, x + c * r0, y + s * r0, x + c * r1, y + s * r1);
      if (big > 1.2 && u < 0.6) pxLine(ctx, x + c * r0 + 1, y + s * r0, x + c * r1 + 1, y + s * r1);
    }
    if (e.kind !== 'light') {
      ctx.globalAlpha = 1 - u;
      ctx.fillStyle = pal[1];
      pxCircle(ctx, x, y, Ease.outCubic(u) * 22 * big, false);
      ctx.globalAlpha = 1;
    }
  }
}

// ---------------------------------------------------------------------------
// Projectiles
// ---------------------------------------------------------------------------
class Projectile {
  constructor(owner, spec, x, y) {
    this.owner = owner; this.spec = spec;
    this.x = x; this.y = y;
    this.vx = spec.speed * owner.facing;
    this.facing = owner.facing;
    this.t = 0; this.dead = false; this.dying = 0;
    this.w = spec.w; this.h = spec.h;
    this.hitsDone = 0; this.cool = 0;
  }
  // multi-hit projectiles (spec.hits > 1) keep going after a hit
  multiHit() {
    if (!this.spec.hits || this.spec.hits <= 1) return false;
    this.hitsDone++;
    this.cool = this.spec.interval || 6;
    return this.hitsDone < this.spec.hits;
  }
  box() {
    const hw = this.w / 2, hh = this.h / 2;
    if (this.cool > 0) return { x0: 0, x1: -1, y0: 0, y1: -1 };
    return { x0: this.x - hw, x1: this.x + hw, y0: this.y - hh, y1: this.y + hh };
  }
  update(fx) {
    this.t++;
    if (this.cool > 0) this.cool--;
    if (this.dying) { this.dying--; if (this.dying <= 0) this.dead = true; return; }
    this.x += this.vx;
    this.travel = (this.travel || 0) + Math.abs(this.vx);
    if (this.spec.range && this.travel > this.spec.range) { this.dying = 8; return; }
    const elem = { void: 'void', crescent: 'water', leaf: 'wind', sun: 'sun', star: 'stars', moon: 'moon' }[this.spec.kind];
    if (elem && this.t % 2 === 0) elementParticles(fx, elem, this.x - this.facing * 6, this.y, this.spec.super ? 3 : 1, this.w * 0.3);
    if (this.spec.kind === 'flame' && this.t % 2 === 0) {
      const r = this.w * 0.35;
      for (let i = 0; i < (this.spec.super ? 3 : 1); i++) fx.parts.push({ x: this.x - this.facing * rand(0, r), y: this.y + rand(-r, r), vx: -this.facing * rand(0.3, 1.5), vy: -rand(0.4, 1.6),
        g: -0.03, drag: 0.94, life: randi(10, 22), max: 22, color: pick([this.spec.color, '#ffffff', shade(this.spec.color, -0.3), shade(this.spec.color, 0.4)]), size: randi(1, 3) });
    }
    if (this.spec.kind === 'quake') {
      if (this.t % 4 === 0) fx.debris(this.x, 0, 2, '#9a8468');
      if (this.t % 3 === 0) fx.dust(this.x - this.facing * 6, 0, 0.5);
    } else if (this.t % 2 === 0) {
      fx.parts.push({ x: this.x - this.facing * 8, y: this.y + rand(-8, 8), vx: -this.facing * rand(0.2, 1), vy: rand(-0.4, 0.4), g: 0, drag: 0.94,
        life: randi(8, 16), max: 16, color: pick([this.spec.color, '#ffffff']), size: 1 });
    }
    if (this.x < -40 || this.x > STAGE_W + 40) this.dead = true;
  }
  kill(fx) {
    if (this.dying) return;
    this.dying = 8;
    fx.spark(this.x, this.y, 'heavy', this.facing, this.spec.color);
  }
  draw(ctx, cam) {
    const x = Math.round(this.x - cam.x), y = Math.round(this.y + GROUND_Y - cam.y);
    const c = this.spec.color;
    const f = this.facing;
    if (this.dying) {
      ctx.globalAlpha = this.dying / 8;
    }
    const K = this.spec.kind;
    if (K === 'void') {
      // dark orb with a violet rim; the super one is a black hole with a spinning accretion disc
      const R = this.w * 0.5, base = ctx.globalAlpha;
      if (this.spec.super) {
        for (let i = 0; i < 40; i++) {
          const a = i / 40 * Math.PI * 2 + this.t * 0.18, rr = R * (1.25 + 0.15 * Math.sin(i * 1.7 + this.t * 0.3));
          ctx.fillStyle = i % 3 ? c : '#e6d0ff';
          ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + Math.sin(a) * rr * 0.35), 2, 2);
        }
      }
      ctx.fillStyle = shade(c, 0.3); pxCircle(ctx, x, y, R * 0.78 + 1 + Math.sin(this.t * 0.5), true);
      ctx.fillStyle = c; pxCircle(ctx, x, y, R * 0.7, true);
      ctx.fillStyle = '#05010a'; pxCircle(ctx, x, y, R * 0.56, true);
      ctx.globalAlpha = base * 0.5; ctx.fillStyle = '#c9a0ff'; pxCircle(ctx, x, y, R * 0.92, false);
      ctx.globalAlpha = base;
    } else if (K === 'leaf') {
      // whirling gust carrying leaves
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#c8f7cc', '#ffffff', c][i];
        const r = 9 - i * 2;
        for (let a = 0; a < 18; a++) { const ang = a / 18 * Math.PI * 2 + this.t * 0.5 * (i % 2 ? -1 : 1); if (a % 3 === 0) continue; ctx.fillRect(Math.round(x + Math.cos(ang) * r), Math.round(y + Math.sin(ang) * r * 0.9), 1, 1); }
      }
      for (let i = 0; i < 4; i++) {
        const ang = this.t * 0.4 + i * 1.57, lx = x + Math.cos(ang) * 7, ly = y + Math.sin(ang) * 7;
        ctx.fillStyle = i % 2 ? '#3fbf4a' : '#9be15d'; ctx.fillRect(Math.round(lx) - 1, Math.round(ly), 3, 2); ctx.fillRect(Math.round(lx), Math.round(ly) - 1, 1, 1);
      }
    } else if (K === 'sun') {
      // radiant disc with turning rays
      const R = this.w * 0.42;
      ctx.fillStyle = shade(c, -0.2);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + this.t * 0.12; for (let k = R; k < R + 6 + (i % 2) * 3; k++) ctx.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 2, 2); }
      ctx.fillStyle = c; pxCircle(ctx, x, y, R, true);
      ctx.fillStyle = '#fff3a0'; pxCircle(ctx, x, y, R * 0.68, true);
      ctx.fillStyle = '#ffffff'; pxCircle(ctx, x - 1, y - 1, R * 0.3, true);
    } else if (K === 'star') {
      // comet: a five-point star with a glittering tail
      for (let k = 1; k < 9; k++) { ctx.globalAlpha = 1 - k / 9; ctx.fillStyle = k < 3 ? '#ffffff' : c; ctx.fillRect(Math.round(x - f * k * 4), Math.round(y + Math.sin(this.t * 0.4 + k) * 2), 3, 2); }
      ctx.globalAlpha = 1;
      const R = 8 + Math.sin(this.t * 0.6);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i / 5 * Math.PI * 2 + this.t * 0.15;
        for (let k = 0; k < R; k++) { ctx.fillStyle = k < R * 0.5 ? '#ffffff' : c; ctx.fillRect(Math.round(x + Math.cos(a) * k), Math.round(y + Math.sin(a) * k), 2, 2); }
      }
      ctx.fillStyle = '#ffffff'; pxCircle(ctx, x, y, 3, true);
    } else if (K === 'moon') {
      // spinning crescent-moon blade
      const R = this.w * 0.5, rot = this.t * 0.35 * f;
      for (const [col, rr] of [['#7f86d8', R + 1], ['#e0e4ff', R], ['#ffffff', R - 2]]) {
        ctx.fillStyle = col;
        for (let i = 0; i <= 20; i++) {
          const a = rot + (i / 20) * Math.PI * 1.1, th = 3 * Math.sin(i / 20 * Math.PI) + 1;
          for (let k = 0; k < th; k++) ctx.fillRect(Math.round(x + Math.cos(a) * (rr - k)), Math.round(y + Math.sin(a) * (rr - k)), 1, 1);
        }
      }
    } else if (K === 'bolt') {
      // crackling lightning arrow
      const L = this.w;
      drawBolt(ctx, x - f * L, y + Math.sin(this.t) * 2, x + f * 4, y, this.t * 5, c, 1.5, true);
      drawBolt(ctx, x - f * L * 0.8, y - 3, x + f * 2, y + 2, this.t * 9 + 3, '#ffffff', 1, true);
      ctx.fillStyle = '#ffffff'; pxCircle(ctx, x + f * 3, y, 3, true);
      ctx.fillStyle = c; ctx.globalAlpha *= 0.5; pxCircle(ctx, x + f * 3, y, 5, false);
    } else if (this.spec.kind === 'flame') {
      // roiling fireball: dark rim, colored body, hot white core, flickering tongues trailing back
      const R = this.w * 0.5;
      const layers = [[shade(c, -0.5), 1.0], [shade(c, -0.2), 0.86], [c, 0.7], [shade(c, 0.45), 0.46], ['#ffffff', 0.24]];
      const base = ctx.globalAlpha;
      layers.forEach(([col, s], li) => {
        ctx.fillStyle = col; ctx.globalAlpha = base * (li === 0 ? 0.8 : 1);
        const r = R * s * (1 + Math.sin(this.t * 0.8 + li) * 0.06);
        pxCircle(ctx, x, y, r, true);
        for (let k = 0; k < 4; k++) {
          const ph = this.t * 0.5 + k * 1.7 + li;
          const tl = R * s * (0.9 + 0.5 * Math.abs(Math.sin(ph)));
          pxCircle(ctx, x - f * tl * 0.9, y + Math.sin(ph * 1.3) * R * 0.35 * s, r * 0.55, true);
        }
      });
      ctx.globalAlpha = base;
    } else if (this.spec.kind === 'crescent') {
      // crashing crescent of water
      const wob = Math.sin(this.t * 0.6) * 1.5;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = [shade(c, -0.35), c, '#ffffff'][i];
        const r = 11 - i * 2.5;
        for (let a = -70; a <= 70; a += 6) {
          const ang = a * DEG;
          const px = x + f * (Math.cos(ang) * r - 4 + i * 1.5), py = y + Math.sin(ang) * (r + 2 + wob);
          ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
        }
      }
      ctx.fillStyle = rgba(c, 0.35);
      for (let i = 1; i < 5; i++) ctx.fillRect(Math.round(x - f * (i * 5 + 4)), y - 6 + i, 3, 12 - i * 2);
    } else {
      // rolling quake wave: jagged rock spikes
      const n = 5;
      for (let i = 0; i < n; i++) {
        const ph = (this.t * 0.5 + i * 1.3);
        const hgt = 6 + Math.abs(Math.sin(ph)) * 12 * (1 - Math.abs(i - 2) / 3);
        const px = x + (i - 2) * 5 * f;
        ctx.fillStyle = shade('#8a7258', -0.2);
        ctx.fillRect(Math.round(px) - 2, Math.round(y + 10 - hgt), 5, Math.round(hgt));
        ctx.fillStyle = '#b39a78';
        ctx.fillRect(Math.round(px) - 1, Math.round(y + 10 - hgt), 2, Math.round(hgt) - 1);
      }
      ctx.fillStyle = c;
      ctx.globalAlpha *= 0.7;
      ctx.fillRect(x - 12, y + 8, 24, 2);
      // molten glow between the rocks
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x + (i - 1.5) * 5 * f), Math.round(y + 6 - Math.abs(Math.sin(this.t * 0.5 + i)) * 8), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}
