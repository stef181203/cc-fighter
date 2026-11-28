'use strict';
// ---------------------------------------------------------------------------
// Game-wide tuning & controls. Character-specific values live in /characters.
// ---------------------------------------------------------------------------
const TUNING = {
  jumpSquat: 3,          // frames before leaving the ground
  landLag: 2,            // landing recovery after a normal jump
  airSteer: 0.2,         // horizontal control while airborne (px/frame^2)
  walkAccel: 1.1,        // how fast walking reaches full speed
  runAccel: 0.7,
  dashWindow: 13,        // frames allowed between double-taps
  buffer: 6,             // input buffer for normals (frames)
  specialBuffer: 8,
  knockdownTime: 34,     // frames lying down (quick rise shortens it)
  quickRiseTime: 16,
  getupInvuln: 6,        // extra strike invulnerability after standing up
  guardPushCost: 25,     // ultra meter spent by a guard push
  comboScale: 0.12,      // damage reduction per hit after the 2nd hit
  minScale: 0.3,
  meterOnTakeDamage: 1 / 20,
  maxJuggle: 3,
};

// Keyboard bindings. Every action can have several keys. The 2-player layout fits on a laptop
// keyboard without a numpad (e.g. a MacBook): P1 uses the left half, P2 the right half + arrows.
const CONTROLS = {
  solo: {
    up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
    L: ['KeyJ', 'KeyF'], H: ['KeyK', 'KeyG'], S: ['KeyL', 'KeyH'], U: ['KeyI', 'KeyT'], B: ['Space', 'KeyU', 'KeyR'],
  },
  p1: {
    up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'],
    L: ['KeyF'], H: ['KeyG'], S: ['KeyH'], U: ['KeyT'], B: ['KeyR', 'ShiftLeft', 'Space'],
  },
  p2: {
    up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'],
    L: ['KeyK', 'Numpad1'], H: ['KeyL', 'Numpad2'], S: ['Semicolon', 'Numpad3'], U: ['KeyO', 'Numpad0'], B: ['KeyP', 'ShiftRight', 'Numpad4'],
  },
};
// Labels shown in menus / move lists
const CONTROL_LABELS = {
  solo: { L: 'J', H: 'K', S: 'L', U: 'I', B: 'SPACE', move: 'WASD/ARROWS' },
  p1: { L: 'F', H: 'G', S: 'H', U: 'T', B: 'R', move: 'WASD' },
  p2: { L: 'K', H: 'L', S: ';', U: 'O', B: 'P', move: 'ARROWS' },
  // all game keys, so the browser never reacts to them (scrolling, quick-find, back navigation)
};
const GAME_KEYS = new Set([...Object.values(CONTROLS).flatMap(m => Object.values(m).flat()), 'Enter', 'Escape', 'Backspace']);

