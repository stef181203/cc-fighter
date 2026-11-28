'use strict';
// ---------------------------------------------------------------------------
// CPU opponent. Plays through a virtual controller (same rules as a human),
// reacts with human-like delays, blocks, anti-airs, punishes and hit-confirms.
// ---------------------------------------------------------------------------
const AI_LEVELS = [
  { name: 'EASY', react: 19, block: 0.42, aa: 0.3, punish: 0.38, confirm: 0.5, read: 0.6, aggro: 0.48, ult: 0.55, idle: 0.24, tech: 0.15, think: 12 },
  { name: 'NORMAL', react: 11, block: 0.72, aa: 0.62, punish: 0.72, confirm: 0.84, read: 0.8, aggro: 0.6, ult: 0.85, idle: 0.08, tech: 0.3, think: 9 },
  { name: 'HARD', react: 6, block: 0.92, aa: 0.88, punish: 0.95, confirm: 1.0, read: 0.93, aggro: 0.7, ult: 1.0, idle: 0.02, tech: 0.5, think: 6 },
];

const DIRS = {
  n: {}, f: { f: 1 }, b: { b: 1 }, d: { d: 1 }, u: { u: 1 },
  df: { d: 1, f: 1 }, db: { d: 1, b: 1 }, uf: { u: 1, f: 1 }, ub: { u: 1, b: 1 },
};

class AI {
  constructor(fighter, match, level, mode = 'cpu') {
    this.f = fighter; this.m = match;
    this.L = AI_LEVELS[level];
    this.mode = mode;   // 'cpu' | 'stand' | 'crouch' | 'jump' | 'block'
    this.held = {}; this.pressed = {};
    this.plan = []; this.stepT = 0;
    this.t = 0; this.cool = 30;
    this.reaction = null;
    this.lastOppMove = null; this.lastOppState = 'idle'; this.lastProj = null;
  }

  // translate relative dir to controller state
  setDir(d) {
    const D = DIRS[d] || {};
    const fc = this.f.facing;
    this.held = {
      up: !!D.u, down: !!D.d,
      right: (D.f && fc > 0) || (D.b && fc < 0) || false,
      left: (D.f && fc < 0) || (D.b && fc > 0) || false,
    };
  }
  press(btns) { for (const b of btns) this.pressed[b] = true; }

  update() {
    this.t++;
    const f = this.f;
    if (this.mode !== 'cpu') return this.dummy();
    this.observe();
    if (f.state === 'thrown' && f.st < 6 && chance(this.L.tech / 4)) this.press('LH');
    const helpless = ['hitstun', 'airhit', 'knockdown', 'thrown', 'ultheld', 'tech'].includes(f.state);
    if (helpless) {
      this.plan = []; this.reaction = null;
      if (f.state === 'knockdown') {
        if (f.st === 2) this.wakeChoice = Math.random();
        const c = this.wakeChoice || 0;
        if (c < 0.25 * (1 - this.L.idle)) this.setDir('b');                      // back roll
        else { this.setDir('n'); if (c < 0.5 && f.st > 6) this.press('B'); }      // quick rise
      } else this.setDir('n');
      if (f.state === 'knockdown' || f.state === 'airhit') this.wakeup = true;
      return;
    }
    // guard push out of pressure
    if (f.state === 'blockstun' && f.meter >= TUNING.guardPushCost && f.st === 2 && chance(this.L.read * 0.25)) this.press('S');
    if (this.wakeup && (f.state === 'getup' || NEUTRAL_STATES.has(f.state))) {
      this.wakeup = false;
      this.onWakeup();
    }
    if (this.reaction && this.t >= this.reaction.at) {
      const r = this.reaction; this.reaction = null;
      this.react(r);
    }
    if (this.plan.length) this.execPlan();
    else {
      this.setDir('n');
      if (--this.cool <= 0) this.decide();
    }
  }

  dummy() {
    const f = this.f, o = f.opp;
    const mode = this.mode;
    if (mode === 'stand') this.setDir('n');
    else if (mode === 'crouch') this.setDir('d');
    else if (mode === 'jump') this.setDir('u');
    else if (mode === 'block') {
      let d = 'b';
      if (o.state === 'attack' && o.move) {
        if (o.move.level === 'low') d = 'db';
        else if (o.move.level === 'high') d = 'b';
        else d = f.state === 'blockstun' && f.inp.v < 0 ? 'db' : 'b';
      } else if (f.state === 'blockstun') d = f.inp.v < 0 ? 'db' : 'b';
      this.setDir(d);
    }
  }

  // ---- perception -----------------------------------------------------------
  schedule(type, extra) {
    const delay = this.L.react + randi(0, Math.ceil(this.L.react * 0.5));
    if (this.reaction && this.reaction.at <= this.t + delay) return;
    this.reaction = { type, at: this.t + delay, ...extra };
  }
  observe() {
    const o = this.f.opp;
    if (o.state === 'attack' && o.move && o.move !== this.lastOppMove) { this.lastOppMove = o.move; this.schedule('attack'); }
    if (o.state !== 'attack') this.lastOppMove = null;
    if ((o.state === 'air' || (o.state === 'attack' && o.move && o.move.air)) && this.lastOppState === 'jumpsquat') this.schedule('jump');
    if (o.state === 'ultpose' && this.lastOppState !== 'ultpose') this.reaction = { type: 'super', at: this.t + 1 };
    const pr = this.m.projectiles.find(p => p.owner === o && !p.dead);
    if (pr && pr !== this.lastProj) { this.lastProj = pr; this.schedule('proj'); }
    this.lastOppState = o.state;
  }

  // ---- plans -----------------------------------------------------------------
  setPlan(steps) { this.plan = steps; this.stepT = 0; }
  execPlan() {
    const s = this.plan[0];
    if (!s) return;
    if (this.stepT === 0) {
      if (s.cond && !s.cond()) { this.plan = []; this.setDir('n'); return; }
      if (s.btn) this.press(s.btn);
    }
    this.setDir(typeof s.dir === 'function' ? s.dir() : (s.dir || 'n'));
    this.stepT++;
    let done = this.stepT >= (s.f || 1);
    if (s.until) done = s.until() || this.stepT >= (s.max || 60);
    if (done) { this.plan.shift(); this.stepT = 0; }
  }

  dist() { return Math.abs(this.f.opp.x - this.f.x); }
  // how close this fighter has to be for its close-range attacks to connect
  reach() { return this.f.def.ai.reach; }
  canAct() { const s = this.f.state; return NEUTRAL_STATES.has(s) || s === 'land' || s === 'dash'; }

  // block with a guess of high/low
  blockPlan(frames, level) {
    let low;
    if (level === 'low') low = chance(this.L.read);
    else if (level === 'high') low = !chance(this.L.read);
    else low = chance(0.5);
    const o = this.f.opp;
    return [{ dir: low ? 'db' : 'b', until: () => !(o.state === 'attack' || this.m.projectiles.some(p => p.owner === o && !p.dead && Math.abs(p.x - this.f.x) < 120)) && this.f.state !== 'blockstun', max: frames }];
  }

  // a confirmable attack string; continues only on contact
  comboPlan(kind) {
    const f = this.f, L = this.L;
    const contact = () => f.contact;
    const hit = () => f.contactHit;
    const waitContact = { until: () => f.contact || f.state !== 'attack', max: 26 };
    const ender = () => {
      if (f.meter >= 100 && chance(L.ult)) return [{ btn: 'U', cond: hit }];
      const c = f.def.ai.confirm;
      if (chance(L.confirm)) return [{ btn: 'S', dir: c === 'f' || (c === 'mix' && chance(0.5)) ? 'f' : 'd', cond: hit }];
      return [];
    };
    switch (kind) {
      case 'chain':
        return [{ btn: 'L' }, waitContact, { btn: 'L', cond: contact }, { until: () => f.mvId !== 'L1' || f.state !== 'attack', max: 20 },
          { until: () => f.contact || f.state !== 'attack', max: 26 }, { btn: 'L', cond: contact },
          { until: () => f.mvId !== 'L2' || f.state !== 'attack', max: 20 }, { until: () => f.contact || f.state !== 'attack', max: 26 }, ...ender()];
      case 'low':
        return [{ btn: 'L', dir: 'd', f: 2 }, { dir: 'd', until: () => f.contact || f.state !== 'attack', max: 20 }, { btn: 'L', dir: 'd', cond: contact, f: 2 },
          { dir: 'd', until: () => f.contact || f.state !== 'attack', max: 20 }, ...ender()];
      case 'heavy':
        return [{ btn: 'H' }, waitContact, ...ender()];
      case 'sweep':
        return [{ btn: 'H', dir: 'd', f: 3 }, { dir: 'd', f: 6 }];
      case 'overhead':
        return [{ btn: 'H', dir: 'f', f: 2 }, { f: 30 }];
      case 'throw':
        return [{ dir: 'f', until: () => this.dist() < f.def.throwRange + 4, max: 30 }, { btn: 'LH', dir: 'f' }];
    }
    return [];
  }

  // ---- reactions ---------------------------------------------------------------
  react(r) {
    const f = this.f, o = f.opp, L = this.L;
    if (!this.canAct() && f.state !== 'blockstun') return;
    const d = this.dist();
    if (r.type === 'super') {
      if (chance(L.block)) this.setPlan([{ dir: 'b', f: 70 }]);
      return;
    }
    if (r.type === 'attack') {
      if (!(o.state === 'attack' && o.move)) return;
      const mv = o.move;
      const remaining = mv.startup + mv.active - o.mf;
      if (d < 150 && remaining > -2 && chance(L.block)) {
        this.setPlan([...this.blockPlan(60, mv.level), ...this.punishPlan()]);
      }
      return;
    }
    if (r.type === 'jump') {
      const toward = Math.sign(o.vx) === Math.sign(f.x - o.x) || Math.abs(o.vx) < 0.1;
      if (!toward || d > 190) return;
      if (chance(L.aa)) {
        this.setPlan([
          { dir: 'n', until: () => (o.vy > -1.5 && Math.abs(o.x - f.x) < 78) || o.y >= 0, max: 50 },
          { dir: 'd', btn: 'S', cond: () => o.y < -20 },
        ]);
      } else if (chance(L.block)) {
        this.setPlan([{ dir: 'b', until: () => o.y >= 0, max: 60 }, { dir: 'b', f: 12 }]);
      }
      return;
    }
    if (r.type === 'proj') {
      const pr = this.m.projectiles.find(p => p.owner === o && !p.dead);
      if (!pr) return;
      const pd = Math.abs(pr.x - f.x);
      const roll = Math.random();
      if (d > 200 && roll < 0.4 && !f.projectile) this.setPlan([{ btn: 'S', dir: 'n' }, { f: 20 }]);
      else if (roll < 0.7 * L.read && pd > 50) {
        this.setPlan([
          { dir: 'n', until: () => pr.dead || Math.abs(pr.x - f.x) < 82, max: 60 },
          { dir: 'uf', f: 2, cond: () => !pr.dead },
          { until: () => f.y < 0 && f.vy > -1, max: 30 },
          { btn: 'H', until: () => f.y >= 0, max: 40 },
          ...this.comboPlan('chain'),
        ]);
      } else this.setPlan([{ dir: 'b', until: () => pr.dead, max: 80 }]);
    }
  }

  punishPlan() {
    const f = this.f, o = f.opp, L = this.L;
    return [{
      dir: 'n', cond: () => chance(L.punish),
      until: () => !(o.state === 'attack' && o.move && o.mf < o.move.startup + o.move.active),
      max: 30,
    }, {
      cond: () => {
        const unsafe = (o.state === 'attack' && o.move && (o.move.startup + o.move.active + o.move.recovery - o.mf) > 9) || (o.state === 'land' && o.landLen > 8);
        if (!unsafe) return false;
        const dd = this.dist();
        if (f.meter >= 100 && chance(L.ult) && dd < f.def.ai.ultRange) this.plan.splice(1, 0, { btn: 'U' });
        else if (dd < this.reach()) this.plan.splice(1, 0, ...this.comboPlan(chance(0.5) ? 'heavy' : 'chain'));
        else if (dd < 140) this.plan.splice(1, 0, { btn: 'S', dir: 'f' });
        return true;
      },
    }];
  }

  onWakeup() {
    const L = this.L;
    const r = Math.random();
    if (this.dist() < 70 && r < L.aggro * 0.3 && L.react < 15) this.setPlan([{ dir: 'd', btn: 'S', until: () => this.f.state !== 'getup', max: 30 }]);
    else if (r < L.block) this.setPlan([{ dir: chance(0.5) ? 'db' : 'b', until: () => this.f.state !== 'getup', max: 30 }, { dir: 'db', f: randi(6, 16) }]);
  }

  // ---- neutral decision making ------------------------------------------------------
  decide() {
    const f = this.f, o = f.opp, L = this.L;
    if (!this.canAct()) { this.cool = 2; return; }
    const d = this.dist();
    this.cool = randi(2, this.L.think);
    if (chance(L.idle)) { this.setPlan([{ dir: 'n', f: randi(10, 40) }]); return; }
    // punish visible recovery
    if (o.state === 'attack' && o.move && o.mf >= o.move.startup + o.move.active && (o.move.startup + o.move.active + o.move.recovery - o.mf) > 10 && chance(L.punish * 0.6)) {
      if (d < this.reach()) { this.setPlan(this.comboPlan('heavy')); return; }
      if (d < 150) { this.setPlan([{ btn: 'S', dir: 'f' }]); return; }
    }
    if (o.state === 'knockdown' || o.state === 'getup') {
      if (d > this.reach()) this.setPlan([{ dir: 'f', until: () => this.dist() < this.reach() - 6 || !(o.state === 'knockdown' || o.state === 'getup'), max: 50 }]);
      else this.setPlan([{ dir: chance(0.5) ? 'n' : 'b', until: () => o.state !== 'getup' && o.state !== 'knockdown', max: 60 }, ...this.closeOption(true)]);
      return;
    }
    const r = Math.random();
    // ranged ultimate (beam-type supers reach far)
    const ult = f.moves.ult;
    const AIp = f.def.ai;
    if (ult && f.meter >= 100 && AIp.ultRange > 150 && d < AIp.ultRange && o.grounded && chance(L.ult * 0.25)) { this.setPlan([{ btn: 'U' }, { f: 30 }]); return; }
    if (d > 120 && d < 260 && chance(0.12 + L.aggro * 0.12)) { this.setPlan(this.runIn()); return; }
    if (d > 220) {
      if (r < AIp.projBias + 0.05 && !f.projectile) this.setPlan([{ btn: 'S', dir: 'n' }, { f: randi(10, 30) }]);
      else if (r < 0.5) this.setPlan([{ dir: 'f', f: 2 }, { dir: 'n', f: 2 }, { dir: 'f', f: 2 }, { f: 18 }]);
      else this.setPlan([{ dir: 'f', f: randi(20, 50) }]);
    } else if (d > this.reach() + 24) {
      if (r < AIp.projBias * 0.6 && !f.projectile) this.setPlan([{ btn: 'S', dir: 'n' }, { f: 16 }]);
      else if (r < 0.2 + L.aggro * 0.3) this.setPlan(this.jumpIn());
      else if (r < 0.55) this.setPlan([{ dir: 'f', until: () => this.dist() < this.reach() + 12, max: randi(20, 45) }, ...this.closeOption()]);
      else if (r < 0.7) this.setPlan([{ dir: 'f', f: 2 }, { dir: 'n', f: 2 }, { dir: 'f', f: 2 }, { f: 12 }, ...this.closeOption()]);
      else if (r < 0.82) this.setPlan([{ dir: 'b', f: randi(10, 30) }]);
      else this.setPlan([{ dir: 'db', f: randi(15, 35) }]);
    } else {
      this.setPlan(this.closeOption());
    }
  }

  closeOption(meaty) {
    const f = this.f, L = this.L, d = this.dist(), R = this.reach();
    const r = Math.random();
    if (d > R + 14) return [{ dir: 'f', until: () => this.dist() < R, max: 20 }];
    // grapplers go for the throw (or the grab ultimate) more often
    const tb = f.def.ai.throwBias;
    if (f.meter >= 100 && f.def.ai.ultRange < 100 && d < f.def.ai.ultRange && chance(L.ult * 0.3)) return [{ btn: 'U' }];
    if (d < f.def.throwRange + 2 && chance(tb)) return this.comboPlan('throw');
    if (r < 0.28) return this.comboPlan('chain');
    if (r < 0.45) return this.comboPlan('low');
    if (r < 0.55) return this.comboPlan('heavy');
    if (r < 0.63 && d < f.def.throwRange + 2) return this.comboPlan('throw');
    if (r < 0.7) return this.comboPlan('sweep');
    if (r < 0.76) return this.comboPlan('overhead');
    if (r < 0.88 && !meaty) return [{ dir: chance(0.5) ? 'b' : 'db', f: randi(12, 30) }];
    return [{ dir: 'b', f: randi(8, 20) }, { dir: 'n', f: 4 }];
  }

  jumpIn() {
    const f = this.f, o = f.opp;
    return [
      { dir: 'uf', f: 3 },
      { dir: 'n', until: () => f.y < 0 && f.vy > 0.5 && (Math.abs(o.x - f.x) < 70 || f.vy > 4), max: 40 },
      { btn: 'H', dir: chance(0.35) ? 'd' : 'n', until: () => f.y >= 0, max: 40 },
      { dir: 'n', f: 1 },
      ...this.comboPlan(chance(0.5) ? 'chain' : 'low'),
    ];
  }

  runIn() {
    const f = this.f;
    return [
      { dir: 'f', f: 2 }, { dir: 'n', f: 2 },
      { dir: 'f', until: () => this.dist() < this.reach() || f.state !== 'run' && f.st > 4, max: 40 },
      { dir: 'f', btn: chance(0.5) ? 'H' : 'L', cond: () => f.state === 'run' },
      { f: 20 },
    ];
  }
}
