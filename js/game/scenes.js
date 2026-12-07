'use strict';
// ---------------------------------------------------------------------------
// Scenes (title, menus, character select, versus, fight, results) + main loop
// ---------------------------------------------------------------------------
const Game = {
  canvas: null, ctx: null, scene: null, demo: null,
  setScene(s) { this.scene = s; if (s.enter) s.enter(); },
};
const INK = () => THEME.ink;

// ---- shared background: a CPU vs CPU exhibition match ----------------------------
function ensureDemo() {
  if (!Game.demo || Game.demo.phase === 'matchEnd') {
    const pool = CHAR_LIST.filter(id => !CHARS[id].locked);
    const a = pick(pool), b = pick(pool);
    const c1 = new Controller(null, null), c2 = new Controller(null, null);
    const m = new Match({ p1: CHARS[a], p2: CHARS[b], p1Pal: 0, p2Pal: a === b ? 1 : 0, mode: 'demo', stage: pick(STAGE_LIST), ctrl1: c1, ctrl2: c2 });
    m.ai[0] = new AI(m.p[0], m, 2); m.ai[1] = new AI(m.p[1], m, 2);
    c1.ai = m.ai[0]; c2.ai = m.ai[1];
    Game.demo = m;
  }
  return Game.demo;
}
function stepDemo() {
  const m = ensureDemo();
  AudioSys.silent = true;
  try { m.step(); } finally { AudioSys.silent = false; }
}
function drawDemo(ctx, dim = 0.6) {
  ensureDemo().render(ctx, { noHud: true });
  ctx.fillStyle = `rgba(3,14,9,${dim})`;
  ctx.fillRect(0, 0, W, H);
}
// thin green frame + corner details used on menu screens
function drawFrame(ctx, t) {
  ctx.fillStyle = THEME.line;
  ctx.fillRect(8, 8, W - 16, 1); ctx.fillRect(8, H - 9, W - 16, 1);
  ctx.fillRect(8, 8, 1, H - 16); ctx.fillRect(W - 9, 8, 1, H - 16);
  ctx.fillStyle = THEME.mint;
  for (const [x, y, dx, dy] of [[8, 8, 1, 1], [W - 9, 8, -1, 1], [8, H - 9, 1, -1], [W - 9, H - 9, -1, -1]]) {
    ctx.fillRect(x, y, 14 * dx, 1); ctx.fillRect(x, y, 1, 14 * dy);
    ctx.fillRect(x + 3 * dx, y + 3 * dy, 4 * dx, 1); ctx.fillRect(x + 3 * dx, y + 3 * dy, 1, 4 * dy);
  }
  const sweep = (t * 2) % (W + 80) - 40;
  ctx.fillStyle = 'rgba(143,240,168,0.5)';
  ctx.fillRect(Math.round(sweep), 8, 24, 1);
  ctx.fillRect(Math.round(W - sweep - 24), H - 9, 24, 1);
}
// game logo (assets/logo_48.png, transparent background) with a dark pixel outline
const Logo = {
  img: null, cv: null,
  get() {
    if (this.cv) return this.cv;
    if (typeof Image === 'undefined') return null;
    if (!this.img) { this.img = new Image(); this.img.src = 'assets/logo_48.png'; }
    if (!this.img.complete || !this.img.naturalWidth) return null;
    const n = this.img.naturalWidth, o = 2, cv = makeCanvas(n + o * 2, n + o * 2), g = cv.getContext('2d');
    for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(this.img, o + dx, o + dy);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = THEME.ink; g.fillRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = 'source-over'; g.drawImage(this.img, o, o);
    return (this.cv = cv);
  },
};
function drawLogo(ctx, y, t) {
  const bob = Math.round(Math.sin(t * 0.04) * 1.5);
  const logo = Logo.get();
  if (logo) ctx.drawImage(logo, Math.round(W / 2 - logo.width / 2), y - 14 + bob);
  else Font.draw(ctx, 'CC', W / 2, y + bob, { color: GRAD.title, scale: 5, align: 'center', outline: INK(), outlineW: 3 });
  Font.draw(ctx, 'FIGHTER', W / 2, y + 40 + bob, { color: GRAD.title, scale: 6, align: 'center', outline: INK(), outlineW: 3 });
  const w = Font.width('CLASH OF CHAMPIONS', 1);
  ctx.fillStyle = THEME.line;
  ctx.fillRect(W / 2 - w / 2 - 34, y + 95, 26, 1); ctx.fillRect(W / 2 + w / 2 + 8, y + 95, 26, 1);
  Font.draw(ctx, 'CLASH OF CHAMPIONS', W / 2, y + 92, { color: THEME.blue, align: 'center', outline: INK() });
}
function menuList(ctx, items, sel, x, y, t, opts = {}) {
  items.forEach((label, i) => {
    const on = i === sel;
    const yy = y + i * (opts.gap || 16);
    if (on) {
      const w = Font.width(label, 1) + 26;
      ctx.fillStyle = 'rgba(63,191,127,0.18)';
      ctx.fillRect(Math.round(x - w / 2), yy - 4, w, 15);
      ctx.fillStyle = THEME.jade;
      ctx.fillRect(Math.round(x - w / 2), yy - 4, 2, 15);
      ctx.fillRect(Math.round(x + w / 2) - 2, yy - 4, 2, 15);
      if (t % 30 < 20) {
        Font.draw(ctx, '>', x - w / 2 + 5, yy, { color: THEME.mint });
        Font.draw(ctx, '<', x + w / 2 - 10, yy, { color: THEME.mint });
      }
    }
    Font.draw(ctx, label, x, yy, { color: on ? GRAD.green : THEME.mist, align: 'center', outline: INK() });
  });
}
function navigate(I, sel, n) {
  if (I.up) { Sfx.menuMove(); return (sel + n - 1) % n; }
  if (I.down) { Sfx.menuMove(); return (sel + 1) % n; }
  return sel;
}

// ---------------------------------------------------------------------------
class TitleScene {
  constructor() { this.t = 0; }
  update() {
    this.t++;
    stepDemo();
    const I = MenuInput.state.all;
    if (I.confirm || MenuInput.state.p1.confirm || I.pause) {
      AudioSys.init();
      Music.play('menu');
      Sfx.menuSelect();
      Game.setScene(new MainMenu());
    }
  }
  render(ctx) {
    drawDemo(ctx, 0.66);
    // vignette bands
    ctx.fillStyle = 'rgba(3,14,9,0.55)';
    ctx.fillRect(0, 0, W, 26); ctx.fillRect(0, H - 26, W, 26);
    drawFrame(ctx, this.t);
    drawLogo(ctx, 44, this.t);
    if (this.t % 70 < 48) Font.draw(ctx, 'PRESS ENTER', W / 2, 186, { color: THEME.white, align: 'center', outline: INK(), scale: 2 });
    Font.draw(ctx, 'BEST OF 3  -  VS CPU  -  2 PLAYERS  -  TRAINING', W / 2, 246, { color: THEME.dim, align: 'center', outline: INK() });
  }
}

class MainMenu {
  constructor(sel = 0) {
    this.t = 0; this.sel = sel;
    this.items = ['VS CPU', 'VS PLAYER 2', 'TRAINING', 'CONTROLS', 'OPTIONS'];
  }
  enter() { Music.play('menu'); }
  update() {
    this.t++;
    stepDemo();
    const I = MenuInput.state.all;
    this.sel = navigate(I, this.sel, this.items.length);
    if (I.back) { Sfx.menuBack(); Game.setScene(new TitleScene()); return; }
    if (I.confirm) {
      Sfx.menuSelect();
      const s = this.sel;
      if (s === 0) Game.setScene(new SelectScene('cpu'));
      else if (s === 1) Game.setScene(new SelectScene('versus'));
      else if (s === 2) Game.setScene(new SelectScene('training'));
      else if (s === 3) Game.setScene(new ControlsScene(this));
      else Game.setScene(new OptionsScene(this));
    }
  }
  render(ctx) {
    drawDemo(ctx, 0.72);
    drawFrame(ctx, this.t);
    drawLogo(ctx, 22, this.t + 100);
    menuList(ctx, this.items, this.sel, W / 2, 150, this.t);
    Font.draw(ctx, 'ARROWS/WASD: MOVE   ENTER: SELECT   ESC: BACK   M: MUTE', W / 2, 250, { color: THEME.dim, align: 'center', outline: INK() });
  }
}

// ---------------------------------------------------------------------------
const PREVIEW_MATCH = { fx: new Effects(), projectiles: [], allowGetup: true, freeze: 0, shake() {}, spawnProjectile() {}, spawnBeam() {} };
function makePreview(id, pal, side) {
  const f = new Fighter(CHARS[id], side, pal, PREVIEW_MATCH);
  f.opp = f;
  f.facing = side === 0 ? 1 : -1;
  return f;
}
function tickPreview(f) {
  f.af += 1; f.blendT++;
  f.computePose(); f.updateChains(); f.tickVisual();
}
function drawPreview(ctx, f, sx, sy) { f.render(ctx, { x: f.x - sx, y: GROUND_Y - sy }); }

// grid layout of the character select screen
const SEL = { cols: 4, box: 40, gap: 14, y0: 46, rowH: 58 };
function selCell(i) {
  const n = CHAR_LIST.length, cols = Math.min(SEL.cols, n);
  const row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols);
  const bx = Math.round(W / 2 - (inRow * (SEL.box + SEL.gap) - SEL.gap) / 2);
  return { x: bx + (i % cols) * (SEL.box + SEL.gap), y: SEL.y0 + row * SEL.rowH };
}
function drawPadlock(ctx, cx, cy, col) {
  ctx.fillStyle = INK(); ctx.fillRect(cx - 7, cy - 3, 14, 12); ctx.fillRect(cx - 5, cy - 9, 10, 8);
  ctx.fillStyle = col; ctx.fillRect(cx - 6, cy - 2, 12, 10);
  ctx.fillRect(cx - 4, cy - 8, 8, 2); ctx.fillRect(cx - 4, cy - 8, 2, 7); ctx.fillRect(cx + 2, cy - 8, 2, 7);
  ctx.fillStyle = INK(); ctx.fillRect(cx - 1, cy + 1, 2, 4);
}

class SelectScene {
  constructor(mode) {
    this.mode = mode; this.t = 0;
    this.cur = [0, Math.min(1, CHAR_LIST.length - 1)];
    this.done = [false, false];
    this.picking = 0;
    this.prev = [null, null];
    this.prompt = null;      // password entry for locked fighters
    Unlock.relock();         // unlocks only last for one visit of this screen
    this.refresh(0); this.refresh(1);
  }
  palFor(side) { return side === 1 && this.cur[0] === this.cur[1] ? 1 : 0; }
  refresh(side) {
    const id = CHAR_LIST[this.cur[side]];
    const pal = this.palFor(side);
    const p = this.prev[side];
    if (!p || p.def.id !== id || p.palIdx !== pal) {
      this.prev[side] = makePreview(id, pal, side);
      this.prev[side].setAnim('intro', 0);
    }
    this.prev[side].shadowed = !Unlock.available(id);
  }
  openPrompt(side) {
    this.prompt = { side, id: CHAR_LIST[this.cur[side]], text: '', err: 0, ok: 0 };
    Sfx.menuSelect();
    Keyboard.textSink = e => {
      const P = this.prompt;
      if (!P || P.ok) return;
      if (e.code === 'Escape') { this.closePrompt(); Sfx.menuBack(); }
      else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (Unlock.tryPassword(P.text, P.id)) { P.ok = 50; Sfx.unlock(); this.refresh(0); this.refresh(1); }
        else { P.err = 50; P.text = ''; Sfx.menuBack(); }
      } else if (e.code === 'Backspace') P.text = P.text.slice(0, -1);
      else if (e.key && e.key.length === 1 && P.text.length < 20) { P.text += e.key; Sfx.menuMove(); }
    };
  }
  closePrompt() { this.prompt = null; Keyboard.textSink = null; }
  update() {
    this.t++;
    stepDemo();
    for (const p of this.prev) tickPreview(p);
    if (this.prompt) {
      if (this.prompt.err > 0) this.prompt.err--;
      if (this.prompt.ok > 0 && --this.prompt.ok === 0) this.closePrompt();
      return;
    }
    const S = MenuInput.state;
    const solo = this.mode !== 'versus';
    const n = CHAR_LIST.length, cols = Math.min(SEL.cols, n);
    const handle = (side, I) => {
      if (this.done[side]) {
        if (I.back) { this.done[side] = false; Sfx.menuBack(); if (solo) this.picking = side; }
        return;
      }
      const d = I.right ? 1 : I.left ? -1 : I.down ? cols : I.up ? -cols : 0;
      if (d) {
        this.cur[side] = (this.cur[side] + n + d) % n; Sfx.menuMove();
        this.refresh(side); if (side === 0) this.refresh(1);
      }
      if (I.confirm) {
        if (!Unlock.available(CHAR_LIST[this.cur[side]])) { this.openPrompt(side); return; }
        this.done[side] = true; Sfx.menuSelect();
        this.prev[side].setAnim('victory', 3);
        if (solo && side === 0) this.picking = 1;
      } else if (I.back) {
        if (solo && side === 1) { this.picking = 0; this.done[0] = false; Sfx.menuBack(); }
        else { Sfx.menuBack(); Game.setScene(new MainMenu(this.mode === 'cpu' ? 0 : this.mode === 'versus' ? 1 : 2)); }
      }
    };
    if (solo) handle(this.picking, S.all);
    else {
      handle(0, S.p1); if (!this.prompt) handle(1, S.p2);
      if (S.all.esc && !this.done[0] && !this.done[1] && !this.prompt) Game.setScene(new MainMenu(1));
    }
    if (this.done[0] && this.done[1]) {
      this.readyT = (this.readyT || 0) + 1;
      if (this.readyT > 40) {
        const p1 = CHAR_LIST[this.cur[0]], p2 = CHAR_LIST[this.cur[1]];
        Game.setScene(new VsScene({ mode: this.mode, p1, p2, p2Pal: p1 === p2 ? 1 : 0 }));
      }
    } else this.readyT = 0;
  }
  render(ctx) {
    drawDemo(ctx, 0.84);
    drawFrame(ctx, this.t);
    const title = this.mode === 'cpu' ? 'VS CPU' : this.mode === 'versus' ? 'VS PLAYER 2' : 'TRAINING';
    Font.draw(ctx, 'SELECT YOUR FIGHTER', W / 2, 14, { color: GRAD.title, scale: 2, align: 'center', outline: INK() });
    Font.draw(ctx, title, 18, 18, { color: THEME.blue, outline: INK() });
    const box = SEL.box;
    CHAR_LIST.forEach((id, i) => {
      const { x, y } = selCell(i);
      const def = CHARS[id], team = def.team, open = Unlock.available(id);
      Portraits.draw(ctx, def, 0, x, y, box, { bg: shade(team.color, -0.78), border: open ? team.color : shade(team.color, -0.45) });
      if (!open) {
        ctx.fillStyle = 'rgba(4,8,14,0.82)'; ctx.fillRect(x, y, box, box);
        drawPadlock(ctx, x + box / 2, y + box / 2 + 1, team.color);
      }
      Font.draw(ctx, def.name, x + box / 2, y + box + 4, { color: open ? team.color : shade(team.color, -0.35), align: 'center', outline: INK() });
      for (let s = 0; s < 2; s++) {
        if (this.cur[s] !== i) continue;
        const show = this.done[s] || this.t % 20 < 14 || (this.mode !== 'versus' && this.picking !== s);
        if (!show) continue;
        ctx.fillStyle = s === 0 ? THEME.mint : THEME.blue;
        const o = s === 0 ? 3 : 5;
        ctx.fillRect(x - o, y - o, box + o * 2, 2); ctx.fillRect(x - o, y + box + o - 2, box + o * 2, 2);
        ctx.fillRect(x - o, y - o, 2, box + o * 2); ctx.fillRect(x + box + o - 2, y - o, 2, box + o * 2);
        const tag = this.mode === 'versus' ? (s === 0 ? '1P' : '2P') : (s === 0 ? '1P' : (this.mode === 'training' ? 'DUMMY' : 'CPU'));
        Font.draw(ctx, tag, s === 0 ? x - 4 : x + box + 4, y - 12, { color: s === 0 ? THEME.mint : THEME.blue, align: s === 0 ? 'left' : 'right', outline: INK() });
      }
    });
    for (let s = 0; s < 2; s++) {
      const p = this.prev[s];
      const sx = s === 0 ? 70 : W - 70;
      ctx.fillStyle = 'rgba(3,14,9,0.6)'; ctx.fillRect(sx - 44, 238, 88, 6);
      drawPreview(ctx, p, sx, 240);
      const def = p.def, open = Unlock.available(def.id);
      const tx = s === 0 ? 18 : W - 18, al = s === 0 ? 'left' : 'right';
      Font.draw(ctx, 'TEAM ' + def.team.name, tx, 110, { color: def.team.color, align: al, outline: INK() });
      Font.draw(ctx, def.name, tx, 120, { color: def.team.color, scale: 2, align: al, outline: INK() });
      Font.draw(ctx, open ? def.title : 'LOCKED', tx, 138, { color: open ? THEME.mist : THEME.dim, align: al, outline: INK() });
      [['POWER', def.stats.power], ['SPEED', def.stats.speed], ['RANGE', def.stats.range]].forEach(([nm, v], k) => {
        const yy = 150 + k * 10, lx = s === 0 ? tx : tx - 80;
        Font.draw(ctx, nm, lx, yy, { color: THEME.dim, outline: INK() });
        for (let q = 0; q < 5; q++) {
          ctx.fillStyle = INK(); ctx.fillRect(lx + 38 + q * 8, yy, 7, 7);
          ctx.fillStyle = open && q < v ? def.team.color : '#1c3a2c'; ctx.fillRect(lx + 39 + q * 8, yy + 1, 5, 5);
        }
      });
      if (this.done[s]) Font.draw(ctx, 'READY!', sx, 250, { color: GRAD.lime, align: 'center', outline: INK() });
    }
    const focus = this.mode === 'versus' ? 0 : this.picking;
    const fd = CHARS[CHAR_LIST[this.cur[focus]]];
    const lines = Unlock.available(fd.id) ? fd.blurb : ['LOCKED FIGHTER.', 'SELECT IT TO ENTER', 'THE PASSWORD.'];
    lines.forEach((line, i) => Font.draw(ctx, line, W / 2, 166 + i * 10, { color: THEME.white, align: 'center', outline: INK() }));
    const hint = this.mode === 'versus' ? 'P1: WASD + F (G BACK)    P2: ARROWS + K (L BACK)' : (this.picking === 0 ? 'CHOOSE YOUR FIGHTER' : (this.mode === 'training' ? 'CHOOSE THE DUMMY' : 'CHOOSE YOUR OPPONENT'));
    Font.draw(ctx, hint, W / 2, 202, { color: THEME.mint, align: 'center', outline: INK() });
    if (this.mode === 'cpu') Font.draw(ctx, 'CPU LEVEL: ' + AI_LEVELS[Settings.data.difficulty].name, W / 2, 214, { color: THEME.dim, align: 'center', outline: INK() });
    if (this.prompt) this.renderPrompt(ctx);
  }
  renderPrompt(ctx) {
    const P = this.prompt, w = 220, h = 78, x = Math.round(W / 2 - w / 2), y = 92;
    ctx.fillStyle = 'rgba(2,6,10,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK(); ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#0b1220'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#5a4fe0'; ctx.fillRect(x, y, w, 2); ctx.fillRect(x, y + h - 2, w, 2);
    drawPadlock(ctx, x + 18, y + 18, P.ok ? '#8ff0a8' : '#8a80ff');
    if (P.ok) {
      Font.draw(ctx, 'UNLOCKED!', W / 2 + 10, y + 16, { color: GRAD.lime, scale: 2, align: 'center', outline: INK() });
      Font.draw(ctx, CHARS[P.id].name + ' JOINS THE FIGHT', W / 2, y + 48, { color: THEME.white, align: 'center', outline: INK() });
      return;
    }
    Font.draw(ctx, 'ENTER PASSWORD', W / 2 + 10, y + 12, { color: '#a59cff', align: 'center', outline: INK() });
    // masked field
    ctx.fillStyle = INK(); ctx.fillRect(x + 40, y + 28, w - 60, 16);
    const mask = '*'.repeat(P.text.length) + (this.t % 30 < 16 ? '_' : ' ');
    Font.draw(ctx, mask, x + 46, y + 33, { color: THEME.white });
    if (P.err) Font.draw(ctx, 'WRONG PASSWORD', W / 2, y + 52, { color: GRAD.red, align: 'center', outline: INK() });
    Font.draw(ctx, 'ENTER: OK    ESC: CANCEL', W / 2, y + 64, { color: THEME.dim, align: 'center', outline: INK() });
  }
}

class VsScene {
  constructor(cfg) {
    this.cfg = cfg; this.t = 0;
    this.a = makePreview(cfg.p1, 0, 0); this.b = makePreview(cfg.p2, cfg.p2Pal, 1);
    this.a.setAnim('ultPose', 0); this.b.setAnim('ultPose', 0);
    Sfx.sting('round');
    // Prepare the selected artwork before admitting either fighter to the match.
    this.jobs = [];
    for (const [id, pal] of [[cfg.p1, 0], [cfg.p2, cfg.p2Pal]]) {
      const def = CHARS[id];
      const fighter = id === cfg.p1 && pal === 0 ? this.a : this.b;
      if (FighterSprites.assets[id]) FighterSprites.queuePreload(fighter, this.jobs);
      else for (const e of ['neutral', 'angry', 'pain', 'ko', 'happy']) this.jobs.push(() => HeadArt.get(def, pal, def.looks[pal], e, 0));
      for (const e of ['neutral', 'pain']) this.jobs.push(() => Portraits.get(def, pal, 26, e));
    }
  }
  update() {
    this.t++;
    if (this.t > 2) {
      const deadline = performance.now() + 3;
      while (this.jobs.length && performance.now() < deadline) this.jobs.shift()();
    }
    tickPreview(this.a); tickPreview(this.b);
    if (this.t === 30) Sfx.hit(2);
    if (this.t > 30 && MenuInput.state.all.confirm) this.readyRequested = true;
    if (!this.jobs.length && (this.t > 110 || this.readyRequested)) Game.setScene(new FightScene(this.cfg));
  }
  render(ctx) {
    ctx.fillStyle = THEME.bg0; ctx.fillRect(0, 0, W, H);
    const s = Ease.outCubic(Math.min(1, this.t / 18));
    const ca = this.a.def.team.color, cb = this.b.def.team.color;
    ctx.fillStyle = shade(ca, -0.68);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2 + 30 - (1 - s) * 300, 0); ctx.lineTo(W / 2 - 30 - (1 - s) * 300, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = shade(cb, this.a.def === this.b.def ? -0.82 : -0.68);
    ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W / 2 + 30 + (1 - s) * 300, 0); ctx.lineTo(W / 2 - 30 + (1 - s) * 300, H); ctx.lineTo(W, H); ctx.fill();
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = 'rgba(200,255,220,0.08)';
      ctx.fillRect(((i * 53 + this.t * 9) % (W + 80)) - 40, (i * 29) % H, 50, 1);
    }
    const off = (1 - s) * 200;
    Portraits.draw(ctx, this.a.def, 0, 26 - off, 26, 72, { expr: 'angry', border: ca, bg: shade(ca, -0.78) });
    Portraits.draw(ctx, this.b.def, this.cfg.p2Pal, W - 98 + off, 26, 72, { expr: 'angry', border: cb, bg: shade(cb, -0.78), flip: true });
    Font.draw(ctx, 'TEAM ' + this.a.def.team.name, 62 - off, 104, { color: ca, align: 'center', outline: INK() });
    Font.draw(ctx, 'TEAM ' + this.b.def.team.name, W - 62 + off, 104, { color: cb, align: 'center', outline: INK() });
    drawPreview(ctx, this.a, 150 - off, 212);
    drawPreview(ctx, this.b, W - 150 + off, 212);
    Font.draw(ctx, this.a.def.name, 120, 224, { color: ca, scale: 3, align: 'center', outline: INK(), outlineW: 2 });
    Font.draw(ctx, this.b.def.name, W - 120, 224, { color: cb, scale: 3, align: 'center', outline: INK(), outlineW: 2 });
    if (this.t > 26) {
      const sc = this.t < 32 ? 12 - (this.t - 26) : 7;
      Font.draw(ctx, 'VS', W / 2, 96 - (sc - 7) * 3, { color: GRAD.white, scale: sc, align: 'center', outline: INK(), outlineW: 3 });
    }
  }
}

// ---------------------------------------------------------------------------
class FightScene {
  constructor(cfg) {
    this.cfg = cfg;
    this.t = 0;
    this.paused = false; this.pauseSel = 0;
    this.moveList = null;
    this.build();
  }
  build() {
    const cfg = this.cfg;
    let c1, c2, ai2 = null;
    if (cfg.mode === 'versus') { c1 = new Controller(CONTROLS.p1, 0); c2 = new Controller(CONTROLS.p2, 1); }
    else { c1 = new Controller(CONTROLS.solo, 0); c2 = new Controller(null, null); }
    const pref = Settings.data.stage;
    const stage = cfg.stage || (STAGE_LIST.includes(pref) ? pref : pick(STAGE_LIST));
    const m = new Match({ p1: CHARS[cfg.p1], p2: CHARS[cfg.p2], p1Pal: 0, p2Pal: cfg.p2Pal, mode: cfg.mode, stage, ctrl1: c1, ctrl2: c2 });
    if (cfg.mode === 'cpu') ai2 = new AI(m.p[1], m, Settings.data.difficulty);
    if (cfg.mode === 'training') ai2 = new AI(m.p[1], m, 1, 'stand');
    if (ai2) { m.ai[1] = ai2; c2.ai = ai2; }
    this.m = m;
    this.endSel = 0;
    Music.play(STAGE_MUSIC[stage] || 'battle');
  }
  pauseItems() {
    const it = ['RESUME', 'MOVE LIST'];
    if (this.cfg.mode === 'training') it.push('DUMMY: ' + this.m.trainingDummy.toUpperCase());
    it.push('CHARACTER SELECT', 'MAIN MENU');
    return it;
  }
  update() {
    this.t++;
    const I = MenuInput.state.all;
    if (this.moveList) {
      if (I.left || I.right) { this.moveList.side = 1 - this.moveList.side; Sfx.menuMove(); }
      if (I.back || I.confirm || I.pause) { this.moveList = null; Sfx.menuBack(); }
      return;
    }
    const m = this.m;
    if (m.phase === 'matchEnd' && m.phaseT > 50) {
      m.step();
      this.endSel = navigate(I, this.endSel, 3);
      if (I.confirm) {
        Sfx.menuSelect();
        if (this.endSel === 0) this.build();
        else if (this.endSel === 1) Game.setScene(new SelectScene(this.cfg.mode));
        else Game.setScene(new MainMenu());
      }
      return;
    }
    if (this.paused) {
      const items = this.pauseItems();
      this.pauseSel = navigate(I, this.pauseSel, items.length);
      if (I.pause && !I.confirm) { this.paused = false; return; }
      if (I.confirm) {
        const it = items[this.pauseSel];
        Sfx.menuSelect();
        if (it === 'RESUME') this.paused = false;
        else if (it === 'MOVE LIST') this.moveList = { side: 0 };
        else if (it.startsWith('DUMMY')) {
          const modes = ['stand', 'crouch', 'jump', 'block', 'cpu'];
          const i = (modes.indexOf(m.trainingDummy) + 1) % modes.length;
          m.trainingDummy = modes[i]; m.ai[1].mode = modes[i]; m.ai[1].plan = [];
        }
        else if (it === 'CHARACTER SELECT') Game.setScene(new SelectScene(this.cfg.mode));
        else if (it === 'MAIN MENU') Game.setScene(new MainMenu());
      }
      return;
    }
    if (I.pause) { this.paused = true; this.pauseSel = 0; Sfx.menuMove(); return; }
    m.step();
  }
  render(ctx) {
    const m = this.m;
    m.render(ctx);
    if (m.phase === 'matchEnd' && m.phaseT > 50 && !this.moveList) {
      ctx.fillStyle = 'rgba(3,14,9,0.6)'; ctx.fillRect(W / 2 - 90, 140, 180, 70);
      menuList(ctx, ['REMATCH', 'CHARACTER SELECT', 'MAIN MENU'], this.endSel, W / 2, 150, this.t);
    }
    if (this.paused && !this.moveList) {
      ctx.fillStyle = 'rgba(3,14,9,0.78)'; ctx.fillRect(0, 0, W, H);
      drawFrame(ctx, this.t);
      Font.draw(ctx, 'PAUSED', W / 2, 60, { color: GRAD.title, scale: 3, align: 'center', outline: INK() });
      menuList(ctx, this.pauseItems(), this.pauseSel, W / 2, 110, this.t);
    }
    if (this.moveList) {
      const side = this.moveList.side;
      const mode = this.cfg.mode === 'versus' ? (side === 0 ? 'p1' : 'p2') : 'solo';
      drawMoveList(ctx, m.p[side].def, CONTROL_LABELS[mode], this.t);
    }
  }
}

// Move list generated from the character's data
function drawMoveList(ctx, def, K, t) {
  ctx.fillStyle = 'rgba(3,14,9,0.94)'; ctx.fillRect(0, 0, W, H);
  drawFrame(ctx, t);
  Font.draw(ctx, def.name + ' - MOVE LIST', W / 2, 14, { color: GRAD.title, scale: 2, align: 'center', outline: INK() });
  const m = def.moves;
  const left = [
    ['MOVEMENT', ''],
    ['WALK / JUMP / CROUCH', K.move],
    ['RUN (HOLD)', '→→'],
    ['BACK DASH', '←←'],
    ['DEFENSE', ''],
    ['BLOCK', K.B + ' / HOLD ←'],
    ['BLOCK LOW', 'BLOCK + ↓'],
    ['GUARD PUSH (METER)', K.S + ' IN BLOCK'],
    ['THROW / BREAK', K.L + '+' + K.H],
    ['QUICK RISE', 'BTN WHEN DOWN'],
    ['BACK ROLL', '← WHEN DOWN'],
    ['SPECIALS', ''],
  ];
  if (m.proj) left.push([m.proj.name, K.S + ' / ↓↘→+' + K.L]);
  if (m.rush) left.push([m.rush.name, '→+' + K.S + ' / ↓↙←+' + K.L]);
  if (m.rise) left.push([m.rise.name, '↓+' + K.S + ' / →↓↘+' + K.L]);
  if (m.ult) { left.push(['ULTIMATE (FULL METER)', '']); left.push([m.ult.name, K.U]); }
  const slots = [
    ['L1', K.L + ' ' + K.L + ' ' + K.L, () => [m.L1, m.L2, m.L3].filter(Boolean).map(x => x.name).join('>')],
    ['6L', '→+' + K.L], ['4L', '←+' + K.L], ['2L', '↓+' + K.L],
    ['H', K.H], ['6H', '→+' + K.H], ['4H', '←+' + K.H], ['2H', '↓+' + K.H],
    ['runL', 'RUN+' + K.L], ['runH', 'RUN+' + K.H],
    ['jL', 'AIR ' + K.L], ['jH', 'AIR ' + K.H], ['j2H', 'AIR ↓+' + K.H],
  ];
  const right = [['ATTACKS', '']];
  for (const [id, inp, nameFn] of slots) {
    if (!m[id]) continue;
    const mv = m[id];
    const tag = mv.level === 'low' ? ' (LOW)' : mv.level === 'high' && !mv.air ? ' (OVERHEAD)' : '';
    right.push([(nameFn ? nameFn() : mv.name) + tag, inp]);
  }
  const col = (rows, x0, x1) => {
    let y = 34;
    for (const [a, b] of rows) {
      if (!b) { Font.draw(ctx, a, x0, y + 3, { color: THEME.blue, outline: INK() }); y += 14; continue; }
      const maxCh = Math.floor((x1 - x0 - 10 - Font.width(b, 1)) / 6);
      Font.draw(ctx, a.length > maxCh ? a.slice(0, maxCh) : a, x0 + 4, y, { color: THEME.white, outline: INK() });
      Font.draw(ctx, b, x1, y, { color: THEME.mint, align: 'right', outline: INK() });
      y += 12;
    }
  };
  col(left, 18, 232);
  col(right, 248, W - 18);
  Font.draw(ctx, 'LEFT/RIGHT: OTHER PLAYER   ENTER: CLOSE', W / 2, H - 20, { color: THEME.dim, align: 'center', outline: INK() });
}

class ControlsScene {
  constructor(back) { this.back = back; this.t = 0; }
  update() {
    this.t++; stepDemo();
    const I = MenuInput.state.all;
    if (I.back || I.confirm) { Sfx.menuBack(); Game.setScene(this.back); }
  }
  render(ctx) {
    drawDemo(ctx, 0.88);
    drawFrame(ctx, this.t);
    Font.draw(ctx, 'CONTROLS', W / 2, 16, { color: GRAD.title, scale: 2, align: 'center', outline: INK() });
    const col = (x, title, K, alt) => {
      Font.draw(ctx, title, x, 38, { color: THEME.blue, align: 'center', outline: INK() });
      [['MOVE', K.move], ['LIGHT', K.L + alt[0]], ['HEAVY', K.H + alt[1]], ['SPECIAL', K.S + alt[2]], ['ULTIMATE', K.U + alt[3]], ['BLOCK', K.B + alt[4]]].forEach(([a, b], i) => {
        Font.draw(ctx, a, x - 68, 52 + i * 11, { color: THEME.mist, outline: INK() });
        Font.draw(ctx, b, x + 68, 52 + i * 11, { color: THEME.mint, align: 'right', outline: INK() });
      });
    };
    col(86, 'SOLO / VS CPU', CONTROL_LABELS.solo, [' (F)', ' (G)', ' (H)', ' (T)', ' (U)']);
    col(240, '2P: PLAYER 1', CONTROL_LABELS.p1, ['', '', '', '', '/L.SHIFT']);
    col(394, '2P: PLAYER 2', CONTROL_LABELS.p2, ['', '', '', '', '/R.SHIFT']);
    const tips = [
      'EVERY MOVE HAS ATTACKS: FORWARD, BACK, CROUCH, RUN, JUMP AND AIR-DOWN',
      'VARIATIONS OF LIGHT AND HEAVY. DOUBLE-TAP FORWARD AND HOLD TO RUN.',
      'BLOCK WITH THE BLOCK BUTTON OR BY HOLDING BACK. CROUCH TO BLOCK LOWS.',
      'UNDER PRESSURE? PRESS SPECIAL WHILE BLOCKING TO GUARD PUSH.',
      'KNOCKED DOWN? PRESS A BUTTON TO RISE FAST OR HOLD BACK TO ROLL AWAY.',
      'SPECIAL = PROJECTILE, FORWARD+SPECIAL = RUSH, DOWN+SPECIAL = ANTI-AIR.',
      'FILL THE ULTRA METER, THEN PRESS ULTIMATE.',
      'NO NUMPAD NEEDED. ESC PAUSES. GAMEPAD: X/Y/B/RB/LB.',
    ];
    tips.forEach((s, i) => Font.draw(ctx, s, W / 2, 128 + i * 13, { color: i === 7 ? THEME.blue : THEME.white, align: 'center', outline: INK() }));
    Font.draw(ctx, 'PRESS ENTER TO GO BACK', W / 2, H - 22, { color: THEME.dim, align: 'center', outline: INK() });
  }
}

class OptionsScene {
  constructor(back) { this.back = back; this.t = 0; this.sel = 0; }
  items() {
    const d = Settings.data;
    return [
      'CPU LEVEL: ' + AI_LEVELS[d.difficulty].name,
      'ROUND TIME: ' + (d.time ? d.time : 'INFINITE'),
      'STAGE: ' + (STAGE_LIST.includes(d.stage) ? STAGE_NAMES[d.stage] : 'RANDOM'),
      'MUSIC: ' + Math.round(d.music * 10),
      'SOUND FX: ' + Math.round(d.sfx * 10),
      'PORTRAITS: ' + (d.portraits === 'pixel' ? 'PIXEL ART' : 'PHOTO'),
      'BACK',
    ];
  }
  update() {
    this.t++; stepDemo();
    const I = MenuInput.state.all, d = Settings.data;
    const n = 7;
    this.sel = navigate(I, this.sel, n);
    const dx = (I.right || (I.confirm && this.sel < 6)) ? 1 : I.left ? -1 : 0;
    if (dx) {
      if (this.sel === 0) d.difficulty = (d.difficulty + 3 + dx) % 3;
      if (this.sel === 1) { const o = [60, 99, 0]; d.time = o[(o.indexOf(d.time) + 3 + dx) % 3]; }
      if (this.sel === 2) { const o = ['random', ...STAGE_LIST]; d.stage = o[(Math.max(0, o.indexOf(d.stage)) + o.length + dx) % o.length]; }
      if (this.sel === 3) d.music = clamp(Math.round(d.music * 10 + dx) / 10, 0, 1);
      if (this.sel === 4) d.sfx = clamp(Math.round(d.sfx * 10 + dx) / 10, 0, 1);
      if (this.sel === 5) d.portraits = d.portraits === 'pixel' ? 'photo' : 'pixel';
      if (this.sel < 6) { Settings.save(); AudioSys.applyVolumes(); Sfx.menuMove(); }
    }
    if (I.back || (I.confirm && this.sel === 6)) { Sfx.menuBack(); Game.setScene(this.back); }
  }
  render(ctx) {
    drawDemo(ctx, 0.84);
    drawFrame(ctx, this.t);
    Font.draw(ctx, 'OPTIONS', W / 2, 30, { color: GRAD.title, scale: 2, align: 'center', outline: INK() });
    menuList(ctx, this.items(), this.sel, W / 2, 74, this.t, { gap: 20 });
    Font.draw(ctx, 'LEFT / RIGHT TO CHANGE', W / 2, H - 22, { color: THEME.dim, align: 'center', outline: INK() });
  }
}

// ---------------------------------------------------------------------------
// Boot & main loop (fixed 60 Hz simulation, render every display frame)
// ---------------------------------------------------------------------------
function fitCanvas() {
  const c = Game.canvas;
  let s = Math.min(window.innerWidth / W, window.innerHeight / H);
  if (s >= 2) s = Math.floor(s * 2) / 2;
  c.style.width = Math.floor(W * s) + 'px';
  c.style.height = Math.floor(H * s) + 'px';
}
function boot() {
  Settings.load();
  Keyboard.init();
  const c = Game.canvas = document.getElementById('game');
  c.width = W; c.height = H;
  const ctx = Game.ctx = c.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  window.addEventListener('pointerdown', () => AudioSys.init());
  for (const id of CHAR_LIST) { const f = CHARS[id].look.face; if (f) FaceLib.entry(f); if (CHARS[id].photo) FaceLib.entry(CHARS[id].photo); }
  Game.setScene(new TitleScene());
  let acc = 0, last = performance.now();
  const frame = now => {
    let dt = now - last; last = now;
    if (dt > 250) dt = STEP_MS;
    acc += dt;
    if (Math.abs(acc - STEP_MS) < 1.5) acc = STEP_MS;
    let steps = 0;
    while (acc >= STEP_MS - 0.01 && steps < 4) {
      Pads.poll();
      MenuInput.poll();
      if (MenuInput.state.all.mute) AudioSys.toggleMute();
      try { Game.scene.update(); } catch (e) { console.error(e); }
      Keyboard.pressedQ.clear();
      acc -= STEP_MS; steps++;
    }
    if (steps >= 4) acc = 0;
    try { Game.scene.render(ctx); } catch (e) { console.error(e); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__NO_BOOT__) window.addEventListener('load', boot);
