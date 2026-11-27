'use strict';
// ---------------------------------------------------------------------------
// Scenes (title, menus, character select, fight, results) and the main loop
// ---------------------------------------------------------------------------
const CHAR_LIST = ['kira', 'torvald'];
const TITLE_GRAD = ['#fff6c8', '#ffe27a', '#ffc94a', '#ff9a2a', '#ff6a3a', '#e8402a', '#b8202a'];

const Game = {
  canvas: null, ctx: null, scene: null, demo: null,
  setScene(s) { this.scene = s; if (s.enter) s.enter(); },
};

function keyLabels(mode, side) {
  if (mode === 'versus') return side === 0 ? { L: 'F', H: 'G', S: 'H', U: 'T', move: 'WASD' } : { L: 'K', H: 'L', S: ';', U: 'O', move: 'ARROWS' };
  return { L: 'J', H: 'K', S: 'L', U: 'I', move: 'WASD/ARROWS' };
}

// Shared animated background: a CPU vs CPU exhibition match
function ensureDemo() {
  if (!Game.demo || Game.demo.phase === 'matchEnd') {
    const a = pick(CHAR_LIST), b = pick(CHAR_LIST);
    const c1 = new Controller(null, null), c2 = new Controller(null, null);
    const m = new Match({ p1: CHARS[a], p2: CHARS[b], p1Pal: 0, p2Pal: a === b ? 1 : 0, mode: 'demo', stage: pick(['harbor', 'temple']), ctrl1: c1, ctrl2: c2 });
    m.ai[0] = new AI(m.p[0], m, 2); m.ai[1] = new AI(m.p[1], m, 2);
    c1.ai = m.ai[0]; c2.ai = m.ai[1];
    m.silent = true;
    Game.demo = m;
  }
  return Game.demo;
}
function drawDemo(ctx, dim = 0.55) {
  const m = ensureDemo();
  // render without HUD
  const hud = HUD.draw; HUD.draw = () => {};
  m.render(ctx);
  HUD.draw = hud;
  ctx.fillStyle = `rgba(12,6,30,${dim})`;
  ctx.fillRect(0, 0, W, H);
}
function stepDemo() {
  const m = ensureDemo();
  AudioSys.silent = true;
  try { m.step(); } finally { AudioSys.silent = false; }
}

function drawLogo(ctx, y, t) {
  const bob = Math.round(Math.sin(t * 0.05) * 2);
  Font.draw(ctx, 'CC', W / 2, y + bob, { color: TITLE_GRAD, scale: 5, align: 'center', outline: '#1a1033', outlineW: 3 });
  Font.draw(ctx, 'FIGHTER', W / 2, y + 40 + bob, { color: TITLE_GRAD, scale: 6, align: 'center', outline: '#1a1033', outlineW: 3 });
  Font.draw(ctx, 'CLASH OF CHAMPIONS', W / 2, y + 92, { color: '#8fe3ff', align: 'center', outline: '#1a1033', scale: 1 });
}

function menuList(ctx, items, sel, x, y, t, opts = {}) {
  items.forEach((it, i) => {
    const on = i === sel;
    const label = typeof it === 'string' ? it : it.label;
    const yy = y + i * (opts.gap || 16);
    if (on) {
      const w = Font.width(label, 1) + 24;
      ctx.fillStyle = 'rgba(255,200,80,0.18)';
      ctx.fillRect(Math.round(x - w / 2), yy - 4, w, 15);
      const blink = t % 30 < 20;
      if (blink) {
        Font.draw(ctx, '>', x - w / 2 + 4, yy, { color: '#ffe27a' });
        Font.draw(ctx, '<', x + w / 2 - 9, yy, { color: '#ffe27a' });
      }
    }
    Font.draw(ctx, label, x, yy, { color: on ? GOLD_GRAD : '#c8c0e8', align: 'center', outline: '#1a1033' });
  });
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
    drawDemo(ctx, 0.5);
    drawLogo(ctx, 40, this.t);
    if (this.t % 60 < 40) Font.draw(ctx, 'PRESS ENTER', W / 2, 190, { color: '#ffffff', align: 'center', outline: '#1a1033', scale: 2 });
    Font.draw(ctx, 'A BEST-OF-3 PIXEL FIGHTING GAME', W / 2, 250, { color: '#a89cd0', align: 'center', outline: '#1a1033' });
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
    if (I.up) { this.sel = (this.sel + this.items.length - 1) % this.items.length; Sfx.menuMove(); }
    if (I.down) { this.sel = (this.sel + 1) % this.items.length; Sfx.menuMove(); }
    if (I.back) { Sfx.menuBack(); Game.setScene(new TitleScene()); return; }
    if (I.confirm) {
      Sfx.menuSelect();
      const s = this.sel;
      if (s === 0) Game.setScene(new SelectScene('cpu'));
      else if (s === 1) Game.setScene(new SelectScene('versus'));
      else if (s === 2) Game.setScene(new SelectScene('training'));
      else if (s === 3) Game.setScene(new ControlsScene(this));
      else if (s === 4) Game.setScene(new OptionsScene(this));
    }
  }
  render(ctx) {
    drawDemo(ctx, 0.6);
    drawLogo(ctx, 22, this.t + 100);
    menuList(ctx, this.items, this.sel, W / 2, 150, this.t);
    Font.draw(ctx, 'W/S OR ARROWS: MOVE   ENTER: SELECT   M: MUTE', W / 2, 254, { color: '#8a80b0', align: 'center', outline: '#1a1033' });
  }
}

// ---------------------------------------------------------------------------
const PREVIEW_MATCH = { fx: new Effects(), projectiles: [], allowGetup: true, shake() {}, spawnProjectile() {} };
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
function drawPreview(ctx, f, sx, sy) {
  f.render(ctx, { x: f.x - sx, y: GROUND_Y - sy });
}

class SelectScene {
  constructor(mode) {
    this.mode = mode; this.t = 0;
    this.cur = [0, 1];
    this.done = [false, false];
    this.picking = 0;   // in cpu/training: which side P1 is currently choosing for
    this.prev = [null, null];
    this.refresh(0); this.refresh(1);
  }
  refresh(side) {
    const id = CHAR_LIST[this.cur[side]];
    const pal = side === 1 && this.cur[0] === this.cur[1] ? 1 : 0;
    const p = this.prev[side];
    if (!p || p.def.id !== id || p.palIdx !== pal) {
      this.prev[side] = makePreview(id, pal, side);
      this.prev[side].setAnim('intro', 0);
    }
  }
  update() {
    this.t++;
    stepDemo();
    const S = MenuInput.state;
    const solo = this.mode !== 'versus';
    const handle = (side, I) => {
      if (this.done[side]) {
        if (I.back) { this.done[side] = false; Sfx.menuBack(); if (solo) this.picking = side; }
        return;
      }
      if (I.left || I.right || I.up || I.down) {
        this.cur[side] = (this.cur[side] + 1) % CHAR_LIST.length; Sfx.menuMove();
        this.refresh(side);
        if (side === 0) this.refresh(1);
      }
      if (I.confirm) {
        this.done[side] = true; Sfx.menuSelect();
        this.prev[side].setAnim('victory', 3);
        if (solo && side === 0) this.picking = 1;
      } else if (I.back) {
        if (solo && side === 1) { this.picking = 0; this.done[0] = false; Sfx.menuBack(); }
        else { Sfx.menuBack(); Game.setScene(new MainMenu(this.mode === 'cpu' ? 0 : this.mode === 'versus' ? 1 : 2)); }
      }
    };
    if (solo) handle(this.picking, S.all);
    else { handle(0, S.p1); handle(1, S.p2); if (S.all.back && !this.done[0] && !this.done[1] && !S.p1.back && !S.p2.back) Game.setScene(new MainMenu(1)); }
    for (const p of this.prev) tickPreview(p);
    if (this.done[0] && this.done[1]) {
      this.readyT = (this.readyT || 0) + 1;
      if (this.readyT > 40) {
        const p1 = CHAR_LIST[this.cur[0]], p2 = CHAR_LIST[this.cur[1]];
        Game.setScene(new VsScene({ mode: this.mode, p1, p2, p2Pal: p1 === p2 ? 1 : 0 }));
      }
    } else this.readyT = 0;
  }
  render(ctx) {
    drawDemo(ctx, 0.78);
    const title = this.mode === 'cpu' ? 'VS CPU' : this.mode === 'versus' ? 'VS PLAYER 2' : 'TRAINING';
    Font.draw(ctx, 'SELECT YOUR FIGHTER', W / 2, 10, { color: GOLD_GRAD, scale: 2, align: 'center', outline: '#1a1033' });
    Font.draw(ctx, title, W / 2, 30, { color: '#8fe3ff', align: 'center', outline: '#1a1033' });
    // portrait boxes
    const bx = W / 2 - 52;
    CHAR_LIST.forEach((id, i) => {
      const x = bx + i * 56, y = 46;
      ctx.fillStyle = '#1a1033'; ctx.fillRect(x - 2, y - 2, 52, 52);
      ctx.fillStyle = i === 0 ? '#1f4f5a' : '#5a2f1f'; ctx.fillRect(x, y, 48, 48);
      const def = CHARS[id];
      // head close-up from a preview sprite
      const pv = this.portraits || (this.portraits = CHAR_LIST.map((cid, k) => makePreview(cid, 0, 0)));
      const pf = pv[i];
      pf.computePose(); pf.renderSprite();
      const J = pf.J;
      const hx = Math.round(J.head[0] + pf.buf.ox), hy = Math.round(J.head[1] + pf.buf.oy);
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, 48, 48); ctx.clip();
      ctx.drawImage(pf.buf.canvas, hx - 12, hy - 10, 24, 30, x, y + 2, 48, 60);
      ctx.restore();
      Font.draw(ctx, def.name, x + 24, y + 52, { color: '#ffffff', align: 'center', outline: '#1a1033' });
      // cursors
      for (let s = 0; s < 2; s++) {
        if (this.cur[s] !== i) continue;
        const show = this.done[s] || (this.t % 20 < 14) || (this.mode !== 'versus' && this.picking !== s);
        if (!show) continue;
        ctx.fillStyle = s === 0 ? '#ff4a4a' : '#4aa8ff';
        const o = s === 0 ? 0 : 2;
        ctx.fillRect(x - 3 - o, y - 3 - o, 54 + o * 2, 2); ctx.fillRect(x - 3 - o, y + 49 + o, 54 + o * 2, 2);
        ctx.fillRect(x - 3 - o, y - 3 - o, 2, 54 + o * 2); ctx.fillRect(x + 49 + o, y - 3 - o, 2, 54 + o * 2);
        const tag = this.mode === 'versus' ? (s === 0 ? '1P' : '2P') : (s === 0 ? '1P' : (this.mode === 'training' ? 'DUMMY' : 'CPU'));
        Font.draw(ctx, tag, s === 0 ? x - 4 : x + 52, y - 12, { color: s === 0 ? '#ff6a6a' : '#6ab8ff', align: s === 0 ? 'left' : 'right', outline: '#1a1033' });
      }
    });
    // big previews and info
    for (let s = 0; s < 2; s++) {
      const p = this.prev[s];
      const sx = s === 0 ? 90 : W - 90;
      ctx.fillStyle = 'rgba(10,6,30,0.6)';
      ctx.fillRect(sx - 44, 236, 88, 6);
      drawPreview(ctx, p, sx, 238);
      const def = p.def;
      const tx = s === 0 ? 14 : W - 14, al = s === 0 ? 'left' : 'right';
      Font.draw(ctx, def.name, tx, 120, { color: s === 0 ? RED_GRAD : ICE_GRAD, scale: 2, align: al, outline: '#1a1033' });
      Font.draw(ctx, def.title, tx, 138, { color: '#ffe27a', align: al, outline: '#1a1033' });
      const stats = [['POWER', def.stats.power], ['SPEED', def.stats.speed], ['RANGE', def.stats.range]];
      stats.forEach(([n, v], k) => {
        const yy = 150 + k * 10;
        const lx = s === 0 ? tx : tx - 80;
        Font.draw(ctx, n, lx, yy, { color: '#c8c0e8', outline: '#1a1033' });
        for (let q = 0; q < 5; q++) {
          ctx.fillStyle = '#1a1033'; ctx.fillRect(lx + 38 + q * 8, yy, 7, 7);
          ctx.fillStyle = q < v ? '#ffcf3a' : '#3b2a55'; ctx.fillRect(lx + 39 + q * 8, yy + 1, 5, 5);
        }
      });
      if (this.done[s]) Font.draw(ctx, 'READY!', sx, 248, { color: GOLD_GRAD, align: 'center', outline: '#1a1033', scale: 1 });
    }
    // center blurb for the focused character
    const focus = this.mode === 'versus' ? 0 : this.picking;
    const d = CHARS[CHAR_LIST[this.cur[focus]]];
    d.blurb.forEach((line, i) => Font.draw(ctx, line, W / 2, 120 + i * 10, { color: '#ffffff', align: 'center', outline: '#1a1033' }));
    let hint = this.mode === 'versus' ? 'P1: A/D + F    P2: ARROWS + ENTER' : (this.picking === 0 ? 'CHOOSE YOUR FIGHTER' : (this.mode === 'training' ? 'CHOOSE THE DUMMY' : 'CHOOSE YOUR OPPONENT'));
    Font.draw(ctx, hint, W / 2, 196, { color: '#8fe3ff', align: 'center', outline: '#1a1033' });
    if (this.mode === 'cpu') Font.draw(ctx, 'CPU LEVEL: ' + AI_LEVELS[Settings.data.difficulty].name + ' (CHANGE IN OPTIONS)', W / 2, 208, { color: '#8a80b0', align: 'center', outline: '#1a1033' });
  }
}

class VsScene {
  constructor(cfg) {
    this.cfg = cfg; this.t = 0;
    this.a = makePreview(cfg.p1, 0, 0); this.b = makePreview(cfg.p2, cfg.p2Pal, 1);
    this.a.setAnim('ultPose', 0); this.b.setAnim('ultPose', 0);
    Sfx.sting('round');
  }
  update() {
    this.t++;
    tickPreview(this.a); tickPreview(this.b);
    if (this.t === 30) Sfx.hit(2);
    if (this.t > 110 || (this.t > 30 && MenuInput.state.all.confirm)) Game.setScene(new FightScene(this.cfg));
  }
  render(ctx) {
    ctx.fillStyle = '#120a28'; ctx.fillRect(0, 0, W, H);
    const s = Ease.outCubic(Math.min(1, this.t / 18));
    ctx.fillStyle = '#5a1a2a';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W / 2 + 30 - (1 - s) * 300, 0); ctx.lineTo(W / 2 - 30 - (1 - s) * 300, H); ctx.lineTo(0, H); ctx.fill();
    ctx.fillStyle = '#1a2a5a';
    ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W / 2 + 30 + (1 - s) * 300, 0); ctx.lineTo(W / 2 - 30 + (1 - s) * 300, H); ctx.lineTo(W, H); ctx.fill();
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(((i * 53 + this.t * 9) % (W + 80)) - 40, (i * 29) % H, 50, 1);
    }
    drawPreview(ctx, this.a, 120 - (1 - s) * 200, 210);
    drawPreview(ctx, this.b, W - 120 + (1 - s) * 200, 210);
    Font.draw(ctx, this.a.def.name, 120, 222, { color: RED_GRAD, scale: 3, align: 'center', outline: '#1a1033', outlineW: 2 });
    Font.draw(ctx, this.b.def.name, W - 120, 222, { color: ICE_GRAD, scale: 3, align: 'center', outline: '#1a1033', outlineW: 2 });
    if (this.t > 26) {
      const sc = this.t < 32 ? 12 - (this.t - 26) : 7;
      Font.draw(ctx, 'VS', W / 2, 100 - (sc - 7) * 3, { color: TITLE_GRAD, scale: sc, align: 'center', outline: '#1a1033', outlineW: 3 });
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
    if (cfg.mode === 'versus') {
      c1 = new Controller(KEYMAPS.p1, 0);
      c2 = new Controller(KEYMAPS.p2, 1);
    } else {
      c1 = new Controller(KEYMAPS.solo, 0);
      c2 = new Controller(null, null);
    }
    const stage = cfg.stage || pick(['harbor', 'temple']);
    this.cfg.stage = stage;
    const m = new Match({ p1: CHARS[cfg.p1], p2: CHARS[cfg.p2], p1Pal: 0, p2Pal: cfg.p2Pal, mode: cfg.mode, stage, ctrl1: c1, ctrl2: c2 });
    if (cfg.mode === 'cpu') { ai2 = new AI(m.p[1], m, Settings.data.difficulty); }
    if (cfg.mode === 'training') { ai2 = new AI(m.p[1], m, 1, 'stand'); }
    if (ai2) { m.ai[1] = ai2; c2.ai = ai2; }
    this.m = m;
    this.endSel = 0;
    Music.play('battle');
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
      if (I.back || I.confirm || I.pause) { this.moveList = null; Sfx.menuBack(); }
      return;
    }
    const m = this.m;
    if (m.phase === 'matchEnd' && m.phaseT > 50) {
      m.step();
      const items = ['REMATCH', 'CHARACTER SELECT', 'MAIN MENU'];
      if (I.up) { this.endSel = (this.endSel + 2) % 3; Sfx.menuMove(); }
      if (I.down) { this.endSel = (this.endSel + 1) % 3; Sfx.menuMove(); }
      if (I.confirm) {
        Sfx.menuSelect();
        if (this.endSel === 0) { this.cfg.stage = null; this.build(); }
        else if (this.endSel === 1) Game.setScene(new SelectScene(this.cfg.mode));
        else Game.setScene(new MainMenu());
      }
      return;
    }
    if (this.paused) {
      const items = this.pauseItems();
      if (I.up) { this.pauseSel = (this.pauseSel + items.length - 1) % items.length; Sfx.menuMove(); }
      if (I.down) { this.pauseSel = (this.pauseSel + 1) % items.length; Sfx.menuMove(); }
      if (I.pause && !I.confirm) { this.paused = false; return; }
      if (I.confirm) {
        const it = items[this.pauseSel];
        Sfx.menuSelect();
        if (it === 'RESUME') this.paused = false;
        else if (it === 'MOVE LIST') this.moveList = { t: 0 };
        else if (it.startsWith('DUMMY')) {
          const modes = ['stand', 'crouch', 'jump', 'block', 'cpu'];
          const i = (modes.indexOf(m.trainingDummy) + 1) % modes.length;
          m.trainingDummy = modes[i];
          m.ai[1].mode = modes[i];
          m.ai[1].plan = [];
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
    this.m.render(ctx);
    const m = this.m;
    if (m.phase === 'matchEnd' && m.phaseT > 50 && !this.moveList) {
      ctx.fillStyle = 'rgba(10,6,30,0.55)';
      ctx.fillRect(W / 2 - 90, 140, 180, 70);
      menuList(ctx, ['REMATCH', 'CHARACTER SELECT', 'MAIN MENU'], this.endSel, W / 2, 150, this.t);
    }
    if (this.paused && !this.moveList) {
      ctx.fillStyle = 'rgba(10,6,30,0.75)';
      ctx.fillRect(0, 0, W, H);
      Font.draw(ctx, 'PAUSED', W / 2, 60, { color: GOLD_GRAD, scale: 3, align: 'center', outline: '#1a1033' });
      menuList(ctx, this.pauseItems(), this.pauseSel, W / 2, 110, this.t);
    }
    if (this.moveList) drawMoveList(ctx, this.m.p[0].def, keyLabels(this.cfg.mode, 0), this.cfg.mode === 'versus' ? this.m.p[1].def : null);
  }
}

function drawMoveList(ctx, def, keys, def2) {
  ctx.fillStyle = 'rgba(10,6,30,0.92)';
  ctx.fillRect(0, 0, W, H);
  Font.draw(ctx, def.name + ' - MOVE LIST', W / 2, 10, { color: GOLD_GRAD, scale: 2, align: 'center', outline: '#1a1033' });
  const m = def.moves;
  const K = keys;
  const rows = [
    ['BASICS', ''],
    ['WALK / JUMP / CROUCH', K.move],
    ['BLOCK', 'HOLD ← (↙ FOR LOWS)'],
    ['DASH', '→→  OR  ←←'],
    ['THROW (CLOSE)', K.L + ' + ' + K.H],
    ['NORMALS', ''],
    [m.L1.name + ' > ' + m.L2.name + ' > ' + m.L3.name, K.L + ' ' + K.L + ' ' + K.L],
    [m.cL.name, '↓ + ' + K.L],
    [m.sH.name, K.H],
    [m.cH.name + ' (LOW)', '↓ + ' + K.H],
    [m.fH.name + ' (OVERHEAD)', '→ + ' + K.H],
    ['AIR ATTACKS', 'IN AIR: ' + K.L + ' / ' + K.H],
    ['SPECIALS', ''],
    [m.proj.name, K.S + '  OR  ↓↘→ + ' + K.L],
    [m.rush.name, '→ + ' + K.S + '  OR  ↓↙← + ' + K.L],
    [m.rise.name + ' (ANTI-AIR)', '↓ + ' + K.S + '  OR  →↓↘ + ' + K.L],
    ['ULTIMATE (FULL METER)', ''],
    [m.U.name, K.U],
  ];
  let y = 32;
  for (const [a, b] of rows) {
    if (!b) { Font.draw(ctx, a, 30, y + 2, { color: '#8fe3ff', outline: '#1a1033' }); y += 12; continue; }
    Font.draw(ctx, a, 40, y, { color: '#ffffff', outline: '#1a1033' });
    Font.draw(ctx, b, W - 30, y, { color: '#ffe27a', align: 'right', outline: '#1a1033' });
    y += 11;
  }
  Font.draw(ctx, 'TIP: CANCEL NORMALS INTO SPECIALS OR THE ULTIMATE ON HIT', W / 2, H - 22, { color: '#a89cd0', align: 'center', outline: '#1a1033' });
  Font.draw(ctx, 'PRESS ENTER TO CLOSE', W / 2, H - 11, { color: '#8a80b0', align: 'center', outline: '#1a1033' });
}

class ControlsScene {
  constructor(back) { this.back = back; this.t = 0; }
  update() {
    this.t++; stepDemo();
    const I = MenuInput.state.all;
    if (I.back || I.confirm) { Sfx.menuBack(); Game.setScene(this.back); }
  }
  render(ctx) {
    drawDemo(ctx, 0.85);
    Font.draw(ctx, 'CONTROLS', W / 2, 10, { color: GOLD_GRAD, scale: 2, align: 'center', outline: '#1a1033' });
    const col = (x, title, rows) => {
      Font.draw(ctx, title, x, 34, { color: '#8fe3ff', align: 'center', outline: '#1a1033' });
      rows.forEach(([a, b], i) => {
        Font.draw(ctx, a, x - 66, 50 + i * 12, { color: '#c8c0e8', outline: '#1a1033' });
        Font.draw(ctx, b, x + 66, 50 + i * 12, { color: '#ffe27a', align: 'right', outline: '#1a1033' });
      });
    };
    col(84, 'SOLO (VS CPU)', [['MOVE', 'WASD/ARROWS'], ['LIGHT', 'J (OR F)'], ['HEAVY', 'K (OR G)'], ['SPECIAL', 'L (OR H)'], ['ULTIMATE', 'I (OR T)']]);
    col(240, '2P: PLAYER 1', [['MOVE', 'W A S D'], ['LIGHT', 'F'], ['HEAVY', 'G'], ['SPECIAL', 'H'], ['ULTIMATE', 'T']]);
    col(396, '2P: PLAYER 2', [['MOVE', 'ARROWS'], ['LIGHT', 'K / NUM1'], ['HEAVY', 'L / NUM2'], ['SPECIAL', '; / NUM3'], ['ULTIMATE', 'O / NUM0']]);
    const tips = [
      'HOLD AWAY FROM YOUR OPPONENT TO BLOCK. CROUCH-BLOCK LOW ATTACKS,',
      'STAND-BLOCK OVERHEADS AND JUMP-INS.',
      'TAP LIGHT REPEATEDLY FOR A 3-HIT CHAIN. ON HIT, CANCEL INTO A SPECIAL.',
      'SPECIAL ALONE = PROJECTILE, FORWARD+SPECIAL = RUSH, DOWN+SPECIAL = ANTI-AIR.',
      'CLASSIC MOTIONS (↓↘→ ETC.) + LIGHT/HEAVY ALSO WORK.',
      'LIGHT + HEAVY TOGETHER UP CLOSE = THROW. PRESS IT WHEN GRABBED TO TECH.',
      'DOUBLE-TAP FORWARD/BACK TO DASH. FILL THE ULTRA METER, THEN UNLEASH IT!',
      'GAMEPADS: X/□ LIGHT, Y/△ HEAVY, B/○ SPECIAL, RB/R1 ULTIMATE.',
      'ESC/P: PAUSE + MOVE LIST.    M: MUTE.',
    ];
    tips.forEach((s, i) => Font.draw(ctx, s, W / 2, 128 + i * 12, { color: i === 8 ? '#8fe3ff' : '#ffffff', align: 'center', outline: '#1a1033' }));
    Font.draw(ctx, 'PRESS ENTER TO GO BACK', W / 2, H - 12, { color: '#8a80b0', align: 'center', outline: '#1a1033' });
  }
}

class OptionsScene {
  constructor(back) { this.back = back; this.t = 0; this.sel = 0; }
  items() {
    const d = Settings.data;
    return [
      'CPU LEVEL: ' + AI_LEVELS[d.difficulty].name,
      'ROUND TIME: ' + (d.time ? d.time : 'INFINITE'),
      'MUSIC: ' + Math.round(d.music * 10),
      'SOUND FX: ' + Math.round(d.sfx * 10),
      'BACK',
    ];
  }
  update() {
    this.t++; stepDemo();
    const I = MenuInput.state.all, d = Settings.data;
    const n = 5;
    if (I.up) { this.sel = (this.sel + n - 1) % n; Sfx.menuMove(); }
    if (I.down) { this.sel = (this.sel + 1) % n; Sfx.menuMove(); }
    const dx = (I.right || (I.confirm && this.sel < 4)) ? 1 : I.left ? -1 : 0;
    if (dx) {
      if (this.sel === 0) d.difficulty = (d.difficulty + 3 + dx) % 3;
      if (this.sel === 1) { const opts = [60, 99, 0]; d.time = opts[(opts.indexOf(d.time) + 3 + dx) % 3]; }
      if (this.sel === 2) d.music = clamp(Math.round(d.music * 10 + dx) / 10, 0, 1);
      if (this.sel === 3) d.sfx = clamp(Math.round(d.sfx * 10 + dx) / 10, 0, 1);
      if (this.sel < 4) { Settings.save(); AudioSys.applyVolumes(); Sfx.menuMove(); }
    }
    if (I.back || (I.confirm && this.sel === 4)) { Sfx.menuBack(); Game.setScene(this.back); }
  }
  render(ctx) {
    drawDemo(ctx, 0.8);
    Font.draw(ctx, 'OPTIONS', W / 2, 30, { color: GOLD_GRAD, scale: 2, align: 'center', outline: '#1a1033' });
    menuList(ctx, this.items(), this.sel, W / 2, 80, this.t, { gap: 20 });
    Font.draw(ctx, 'LEFT / RIGHT TO CHANGE', W / 2, H - 20, { color: '#8a80b0', align: 'center', outline: '#1a1033' });
  }
}

// ---------------------------------------------------------------------------
// Boot & main loop
// ---------------------------------------------------------------------------
function fitCanvas() {
  const c = Game.canvas;
  const sw = window.innerWidth, sh = window.innerHeight;
  let s = Math.min(sw / W, sh / H);
  if (s >= 2) s = Math.floor(s * 2) / 2;  // prefer clean scales for crisp pixels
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
  Game.setScene(new TitleScene());
  let acc = 0, last = performance.now();
  const frame = now => {
    let dt = now - last; last = now;
    if (dt > 250) dt = STEP_MS;
    acc += dt;
    // snap tiny timing jitter so 60Hz displays get exactly one update per frame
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

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !window.__NO_BOOT__) {
  window.addEventListener('load', boot);
}
