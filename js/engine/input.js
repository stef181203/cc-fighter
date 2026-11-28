'use strict';
// ---------------------------------------------------------------------------
// Input: keyboard + gamepads -> virtual controllers -> per-fighter input buffer
// ---------------------------------------------------------------------------
// Buttons: L light, H heavy, S special, U ultimate, B block
const BTN = ['L', 'H', 'S', 'U', 'B'];
// (key bindings live in js/game/config.js -> CONTROLS)

const Keyboard = {
  down: new Set(),
  pressedQ: new Set(),  // keys pressed since last poll (so very fast taps are never lost)
  init() {
    window.addEventListener('keydown', e => {
      // a text prompt (e.g. a password) takes the keyboard while it is open
      if (this.textSink) { e.preventDefault(); if (!e.repeat) this.textSink(e); return; }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code) || (typeof GAME_KEYS !== 'undefined' && GAME_KEYS.has(e.code))) e.preventDefault();
      if (!e.repeat) this.pressedQ.add(e.code);
      this.down.add(e.code);
    });
    window.addEventListener('keyup', e => { this.down.delete(e.code); });
    window.addEventListener('blur', () => { this.down.clear(); });
  },
  isDown(code) { return this.down.has(code); },
  textSink: null,
};

// Gamepads (standard mapping)
const Pads = {
  prev: [{}, {}, {}, {}],
  cur: [{}, {}, {}, {}],
  poll() {
    const list = (navigator.getGamepads && navigator.getGamepads()) || [];
    for (let i = 0; i < 4; i++) {
      this.prev[i] = this.cur[i];
      const g = list[i];
      const s = {};
      if (g && g.connected) {
        const b = n => !!(g.buttons[n] && g.buttons[n].pressed);
        const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
        s.connected = true;
        s.up = b(12) || ay < -0.5; s.down = b(13) || ay > 0.5;
        s.left = b(14) || ax < -0.5; s.right = b(15) || ax > 0.5;
        s.L = b(2) || b(0); s.H = b(3); s.S = b(1); s.U = b(5) || b(7); s.B = b(4) || b(6);
        s.start = b(9); s.confirm = b(0); s.back = b(1);
      }
      this.cur[i] = s;
    }
  },
  pressed(i, k) { return !!this.cur[i][k] && !this.prev[i][k]; },
};

// A virtual controller gathers held/pressed state from its sources each frame
class Controller {
  constructor(keymap, padIndex) {
    this.keymap = keymap;
    this.pad = padIndex;
    this.held = {}; this.pressed = {};
    this.ai = null;
  }
  poll() {
    const held = {}, pressed = {};
    if (this.ai) {
      Object.assign(held, this.ai.held);
      for (const b of BTN) pressed[b] = !!this.ai.pressed[b];
      this.ai.pressed = {};
    } else {
      const km = this.keymap;
      if (km) {
        for (const k in km) {
          held[k] = km[k].some(c => Keyboard.down.has(c));
          if (BTN.includes(k)) pressed[k] = km[k].some(c => Keyboard.pressedQ.has(c));
        }
      }
      if (this.pad !== null && this.pad !== undefined) {
        const s = Pads.cur[this.pad];
        if (s && s.connected) {
          for (const k of ['up', 'down', 'left', 'right', ...BTN]) held[k] = held[k] || !!s[k];
          for (const b of BTN) pressed[b] = pressed[b] || Pads.pressed(this.pad, b);
        }
      }
    }
    this.held = held; this.pressed = pressed;
  }
}

// Menu navigation helper: unified across keyboards & pads
const MenuInput = {
  state: {},
  poll() {
    const kq = Keyboard.pressedQ;
    const any = (...codes) => codes.some(c => kq.has(c));
    // 2-player menus (character select): each player confirms with Light and backs with Heavy
    const p1 = {
      up: any('KeyW'), down: any('KeyS'), left: any('KeyA'), right: any('KeyD'),
      confirm: any('KeyF', 'Space'), back: any('KeyG'),
    };
    const p2 = {
      up: any('ArrowUp'), down: any('ArrowDown'), left: any('ArrowLeft'), right: any('ArrowRight'),
      confirm: any('KeyK', 'Enter', 'NumpadEnter', 'Numpad1'), back: any('KeyL', 'Numpad2'),
    };
    for (let i = 0; i < 2; i++) {
      const t = i === 0 ? p1 : p2;
      if (Pads.cur[i].connected) {
        for (const k of ['up', 'down', 'left', 'right']) t[k] = t[k] || Pads.pressed(i, k);
        t.confirm = t.confirm || Pads.pressed(i, 'confirm') || Pads.pressed(i, 'start');
        t.back = t.back || Pads.pressed(i, 'back');
      }
    }
    // single-player menus: arrows/WASD, confirm with Enter/Space/Light, back with Esc/Backspace/Heavy
    const all = {};
    for (const k of ['up', 'down', 'left', 'right']) all[k] = p1[k] || p2[k];
    all.confirm = any('Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyF') || Pads.pressed(0, 'confirm') || Pads.pressed(1, 'confirm') || Pads.pressed(0, 'start');
    all.back = any('Escape', 'Backspace', 'KeyG') || Pads.pressed(0, 'back') || Pads.pressed(1, 'back');
    all.esc = any('Escape', 'Backspace');
    // pause: Esc only (P is Player 2's block button)
    all.pause = any('Escape') || Pads.pressed(0, 'start') || Pads.pressed(1, 'start');
    all.mute = any('KeyM');
    this.state = { p1, p2, all };
  },
};

// ---------------------------------------------------------------------------
// Per-fighter input state: direction history (for motions), button buffer, dashes
// Directions use numpad notation relative to facing: 6 = forward, 4 = back,
// 2 = down, 8 = up, 3 = down-forward, etc.
// ---------------------------------------------------------------------------
class InputState {
  constructor() {
    this.frame = 0;
    this.hist = [{ d: 5, f: 0 }];
    this.btn = { L: -999, H: -999, S: -999, U: -999, B: -999 };
    this.dir = 5; this.h = 0; this.v = 0;
    this.lastTap = { 1: -999, '-1': -999 };
    this.prevH = 0;
    this.dash = 0;
    this.held = {};
  }
  update(ctrl, facing) {
    this.frame++;
    const c = ctrl.held;
    this.held = c;
    const h = (c.right ? 1 : 0) - (c.left ? 1 : 0);
    const v = (c.up ? 1 : 0) - (c.down ? 1 : 0);
    this.h = h; this.v = v;
    const fwd = h * facing;
    const d = 5 + fwd + v * 3;
    this.dir = d;
    if (this.hist[this.hist.length - 1].d !== d) {
      this.hist.push({ d, f: this.frame });
      if (this.hist.length > 32) this.hist.shift();
    }
    // double-tap dash detection (world-space horizontal taps)
    this.dash = 0;
    if (h !== 0 && h !== this.prevH && v === 0) {
      if (this.frame - this.lastTap[h] <= 13) { this.dash = h * facing; this.lastTap[h] = -999; }
      else this.lastTap[h] = this.frame;
    }
    if (h !== 0 && v !== 0) this.lastTap[h] = -999;
    this.prevH = h;
    for (const b of BTN) if (ctrl.pressed[b]) this.btn[b] = this.frame;
  }
  pressed(b, win = 6) { return this.frame - this.btn[b] <= win; }
  age(b) { return this.frame - this.btn[b]; }
  consume(...bs) { for (const b of bs) this.btn[b] = -999; }
  get fwd() { return this.dir === 6 || this.dir === 9 || this.dir === 3; }
  get back() { return this.dir === 4 || this.dir === 7 || this.dir === 1; }
  get downHeld() { return this.dir <= 3; }
  get upHeld() { return this.dir >= 7; }
  // Motion detection: seq must appear in order within `win` frames
  motion(seq, win = 16, optional = null) {
    const start = this.frame - win;
    let idx = seq.length - 1;
    for (let i = this.hist.length - 1; i >= 0 && idx >= 0; i--) {
      const e = this.hist[i];
      if (e.f < start && i < this.hist.length - 1) break;
      if (e.d === seq[idx]) idx--;
      else if (optional && optional.includes(seq[idx]) && idx > 0 && e.d === seq[idx - 1]) idx -= 2;
    }
    return idx < 0;
  }
  // pause buffer aging (used during hitstop so cancels can be buffered)
  hold() {
    for (const b of BTN) if (this.frame - this.btn[b] < 30) this.btn[b]++;
    for (const e of this.hist) e.f++;
  }
  clearMotions() { this.hist = [{ d: this.dir, f: this.frame }]; }
}
