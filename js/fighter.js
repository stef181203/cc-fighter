'use strict';
// ---------------------------------------------------------------------------
// Fighter: state machine, frame-data driven moves, physics, rendering
// ---------------------------------------------------------------------------
const NEUTRAL_STATES = new Set(['idle', 'walkF', 'walkB', 'crouch', 'guard']);
const FLASH_RAMP = { hi: packHex('#ffffff'), mid: packHex('#ffffff'), lo: packHex('#d8e4ff'), out: 0 };
const SUPER_RAMP_CACHE = {};

function buildPalette(pal) {
  const P = {};
  for (const k in pal) {
    P[k] = makeRamp(pal[k]);
    P[k + 'D'] = makeRamp(shade(pal[k], -0.2));
  }
  return P;
}
function getAnims(def) {
  if (!def._anims) {
    const A = buildCommonAnims(def.stance, def.crouchStance);
    def.buildAnims(A);
    def._anims = A;
    def.moves.throwWhiff = { name: 'THROW', startup: 3, active: 2, recovery: 20, meter: 0 };
    for (const id in def.moves) def.moves[id].id = id;
  }
  return def._anims;
}
const headPoint = (J, fx, ux) => [J.head[0] + J.hfwd[0] * fx + J.hup[0] * ux, J.head[1] + J.hfwd[1] * fx + J.hup[1] * ux];

class Fighter {
  constructor(def, side, palIdx, match) {
    this.def = def; this.side = side; this.match = match;
    this.palIdx = palIdx;
    this.P = buildPalette(def.palettes[palIdx]);
    this.rig = def.rig; this.k = def.rig.k;
    this.anims = getAnims(def);
    this.moves = def.moves;
    this.buf = new SpriteBuffer(240, 196, 120, 182);
    this.inp = new InputState();
    this.ctrl = null;
    this.wins = 0;
    this.meter = 0;
    this.after = [];
    this.opp = null;
    this.resetRound(side === 0 ? STAGE_W / 2 - 70 : STAGE_W / 2 + 70, side === 0 ? 1 : -1);
  }

  resetRound(x, facing) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0; this.pushV = 0;
    this.facing = facing;
    this.hp = this.def.hp; this.maxHp = this.def.hp;
    this.hpTrail = this.hp;
    this.dead = false;
    this.move = null; this.mvId = null; this.mf = 0;
    this.stun = 0; this.hitstop = 0; this.invuln = 0; this.throwInv = 0; this.flash = 0;
    this.juggle = 0; this.kdOnLand = false;
    this.comboHits = 0; this.comboDmg = 0;
    this.airAttackUsed = false;
    this.projectile = null;
    this.landLen = 3;
    this.released = false;
    this.cine = null;
    this.after.length = 0;
    this.chains = this.def.chains.map(spec => ({ spec, pts: null, prev: null }));
    this.state = 'idle'; this.st = 0;
    this.anim = null; this.animName = '';
    this.pose = null;
    this.setAnim('idle', 0);
    this.computePose();
    this.updateChains(true);
  }

  // ---- animation helpers ----------------------------------------------------
  setAnim(name, blend = 4, rate = 1) {
    const a = this.anims[name];
    if (!a) { console.warn('missing anim', name); return; }
    if (blend > 0 && this.pose) {
      const from = poseClone(this.pose);
      from.rot = ((from.rot % 360) + 540) % 360 - 180;
      this.blendFrom = from; this.blendN = blend; this.blendT = 0;
    } else this.blendN = 0;
    this.anim = a; this.animName = name; this.af = 0; this.arate = rate;
  }
  setState(st, anim, blend = 4, rate = 1) {
    this.state = st; this.st = 0;
    if (anim && (anim !== this.animName || blend >= 0)) this.setAnim(anim, blend, rate);
  }
  computePose() {
    let p = sampleAnim(this.anim, this.af, this);
    if (this.blendN > 0 && this.blendT < this.blendN) {
      p = poseLerp(this.blendFrom, p, Ease.out((this.blendT + 1) / (this.blendN + 1)));
    }
    this.pose = p;
    this.J = solvePose(this.rig, p);
  }

  get grounded() { return this.y >= 0 && this.vy === 0; }
  faceOpp() {
    const dx = this.opp.x - this.x;
    if (Math.abs(dx) > 1) this.facing = dx > 0 ? 1 : -1;
  }

  // ---- main per-frame logic -----------------------------------------------------
  tick() {
    this.st++;
    if (this.invuln > 0) this.invuln--;
    if (this.throwInv > 0) this.throwInv--;
    const I = this.inp;
    switch (this.state) {
      case 'idle': case 'walkF': case 'walkB': case 'crouch': case 'guard':
        this.neutral(); break;
      case 'land':
        if (!this.tryActions()) { if (this.st >= this.landLen) this.neutral(); }
        break;
      case 'jumpsquat':
        if (I.h !== 0) this.jumpDir = I.h;
        if (this.st >= 4) this.liftOff();
        break;
      case 'air':
        this.airControl(); break;
      case 'dash':
        this.dashTick(); break;
      case 'attack':
        this.attackTick(); break;
      case 'hitstun': case 'blockstun':
        if (this.state === 'blockstun') {
          const crouch = I.downHeld;
          const want = crouch ? 'crouchBlock' : 'block';
          if (this.animName !== want) this.setAnim(want, 2);
        }
        if (--this.stun <= 0) this.recoverNeutral();
        break;
      case 'knockdown':
        if (this.st >= 36 && !this.dead && this.match.allowGetup) this.setState('getup', 'getup', 0);
        break;
      case 'getup':
        if (this.st >= 24) { this.throwInv = 6; this.recoverNeutral(); }
        break;
      case 'throw': this.throwTick(); break;
      case 'ultcine': this.cineTick(); break;
      case 'tech':
        if (this.st >= 16) this.recoverNeutral();
        break;
      case 'thrown': case 'ultheld':
        // failsafe: if the opponent's throw/cinematic was interrupted, fall free
        if (this.opp.state !== 'throw' && this.opp.state !== 'ultcine') {
          this.state = 'airhit'; this.st = 0; this.vx = -this.facing * 1.5; this.vy = -3; this.y = Math.min(this.y, -1);
          this.kdOnLand = true; this.setAnim('airHit', 0);
        }
        break;
      case 'ultpose':
        if (!this.match.freeze || this.match.freezeWho !== this) this.startMove('U');
        break;
      case 'win': case 'intro': case 'airhit': case 'ko': case 'stand':
        break;
    }
    if (this.state !== 'thrown' && this.state !== 'ultheld') this.physics();
    this.af += this.arate;
    this.blendT++;
    if (this.hpTrail > this.hp) this.hpTrail = Math.max(this.hp, this.hpTrail - (this.comboHits > 0 && this.state === 'hitstun' ? 0 : 6));
  }

  neutral() {
    const I = this.inp;
    this.faceOpp();
    if (this.tryActions()) return;
    if (I.upHeld) { this.setState('jumpsquat', 'jumpSquat', 2); this.vx = 0; this.jumpDir = I.h; return; }
    if (I.dash) { this.startDash(I.dash); return; }
    if (I.downHeld) {
      if (this.state !== 'crouch') this.setState('crouch', 'crouch', 4);
      this.vx = 0; return;
    }
    if (I.fwd) {
      if (this.state !== 'walkF') this.setState('walkF', 'walkF', 5);
      this.vx = this.def.walkF * this.facing;
    } else if (I.back) {
      if (this.threatened()) {
        if (this.state !== 'guard') this.setState('guard', 'block', 3);
        this.vx = 0;
      } else {
        if (this.state !== 'walkB') this.setState('walkB', 'walkB', 5);
        this.vx = -this.def.walkB * this.facing;
      }
    } else {
      if (this.state !== 'idle') this.setState('idle', 'idle', 6);
      this.vx = 0;
    }
  }

  threatened() {
    const o = this.opp, d = Math.abs(o.x - this.x);
    if (o.state === 'attack' && o.move && o.mf < o.move.startup + o.move.active && d < 150) return true;
    if (o.state === 'ultpose') return true;
    for (const p of this.match.projectiles) {
      if (p.owner === o && !p.dead && Math.abs(p.x - this.x) < 130 && Math.sign(this.x - p.x) === Math.sign(p.vx)) return true;
    }
    return false;
  }

  tryActions() {
    const I = this.inp;
    if (I.pressed('U', 8) && this.meter >= 100 && !this.match.freeze) { I.consume('U'); this.startUlt(); return true; }
    const sp = this.detectSpecial();
    if (sp) { this.startMove(sp); return true; }
    if (I.pressed('L', 4) && I.pressed('H', 4) && Math.abs(I.btn.L - I.btn.H) <= 3) {
      I.consume('L', 'H'); this.tryThrow(); return true;
    }
    if (I.pressed('H', 6)) {
      I.consume('H');
      this.startMove(I.downHeld ? 'cH' : (I.fwd ? 'fH' : 'sH'));
      return true;
    }
    if (I.pressed('L', 6)) {
      I.consume('L');
      this.startMove(I.downHeld ? 'cL' : 'L1');
      return true;
    }
    return false;
  }

  detectSpecial() {
    const I = this.inp;
    const sPress = I.pressed('S', 7);
    const atk = I.pressed('L', 3) || I.pressed('H', 3);
    if (!sPress && !atk) return null;
    const win = sPress ? 18 : 14;
    let id = null;
    if (I.motion([6, 2, 3], win)) id = 'rise';
    else if (I.motion([2, 3, 6], win, sPress ? [3] : null)) id = 'proj';
    else if (I.motion([2, 1, 4], win, sPress ? [1] : null)) id = 'rush';
    else if (sPress) {
      const d = I.dir;
      id = d <= 3 ? 'rise' : (d === 6 || d === 9) ? 'rush' : 'proj';
    }
    if (!id) return null;
    if (id === 'proj' && this.projectile && !this.projectile.dead) {
      if (sPress) I.consume('S');
      return null;
    }
    I.consume('S', 'L', 'H');
    I.clearMotions();
    return id;
  }

  startMove(id) {
    const mv = this.moves[id];
    this.move = mv; this.mvId = id; this.mf = 0;
    this.hitDone = false; this.hitCount = 0; this.contact = false; this.contactHit = false; this.lastHitMf = 0;
    this.armorLeft = mv.armor ? 1 : 0;
    this.state = 'attack'; this.st = 0;
    if (!mv.air) { this.faceOpp(); this.vx = 0; }
    this.setAnim(id, mv.air ? 2 : 1);
    if (mv.type === 'special') this.gainMeter(2);
  }

  attackTick() {
    const mv = this.move, I = this.inp;
    this.mf++;
    this.af = this.mf - 1;
    // kara-throw: pressing L+H almost together turns the first normal into a throw
    if ((this.mvId === 'L1' || this.mvId === 'sH' || this.mvId === 'cL') && this.mf <= 3 &&
      I.pressed('L', 5) && I.pressed('H', 5) && Math.abs(I.btn.L - I.btn.H) <= 3) {
      I.consume('L', 'H'); this.tryThrow(); return;
    }
    if (mv.vel) {
      let v = 0;
      for (const seg of mv.vel) if (this.mf >= seg[0] && this.mf < seg[1]) v = seg[2];
      if (this.grounded) this.vx = v * this.facing;
    } else if (!mv.air && this.grounded) this.vx = 0;
    if (mv.jump && this.mf === mv.jump.frame) {
      this.vy = mv.jump.vy; this.vx = mv.jump.vx * this.facing; this.y = -0.5;
      this.match.fx.dust(this.x, 0, 1.2);
    }
    if (mv.proj && this.mf === mv.proj.frame) this.match.spawnProjectile(this, mv.proj);
    if (this.mf === mv.startup) Sfx.whoosh(mv.sfx === 'heavy' || mv.type === 'super' ? 1 : 0);
    if (mv.after && this.mf % 2 === 0 && this.mf < mv.startup + mv.active + 4) this.spawnAfterimage();
    if (mv.quake && this.mf === mv.startup) { this.match.fx.dust(this.x + 30 * this.facing, 0, 1.5); this.match.shake(3, 8); }
    if (mv.multi && this.hitDone && this.hitCount < mv.multi.count && this.mf - this.lastHitMf >= mv.multi.gap) this.hitDone = false;
    if (this.contact && this.mf <= mv.startup + mv.active + (mv.cancelWin || 14)) {
      if (this.tryCancel()) return;
    }
    const total = mv.startup + mv.active + mv.recovery;
    if (this.mf >= total) {
      if (this.y < 0) {
        this.state = 'air'; this.st = 30; this.move = null;
        this.setAnim('fall', 6);
      } else this.recoverNeutral();
    }
  }

  tryCancel() {
    const I = this.inp, mv = this.move, c = mv.cancel || [];
    if (c.includes('U') && I.pressed('U', 10) && this.meter >= 100 && !this.match.freeze) { I.consume('U'); this.startUlt(); return true; }
    if (c.includes('S')) { const sp = this.detectSpecial(); if (sp) { this.startMove(sp); return true; } }
    if (mv.chain && I.pressed('L', 10)) {
      I.consume('L');
      this.startMove(mv.chain === 'cL' ? (I.downHeld ? 'cL' : 'L1') : mv.chain);
      return true;
    }
    if (c.includes('H') && I.pressed('H', 10)) {
      I.consume('H');
      this.startMove(I.downHeld ? 'cH' : 'sH');
      return true;
    }
    return false;
  }

  recoverNeutral() {
    this.move = null; this.mvId = null;
    this.vx = 0;
    if (this.y < 0) { this.state = 'air'; this.st = 30; this.setAnim('fall', 6); return; }
    this.faceOpp();
    if (this.inp.downHeld) this.setState('crouch', 'crouch', 5);
    else this.setState('idle', 'idle', 6);
  }

  liftOff() {
    const h = this.inp.h || this.jumpDir || 0;
    this.vy = this.def.jumpV;
    this.vx = h * this.def.jumpX;
    this.y = -0.5;
    this.airAttackUsed = false;
    const rel = h * this.facing;
    this.setState('air', rel > 0 ? 'jumpF' : rel < 0 ? 'jumpB' : 'jumpN', 2);
    this.match.fx.dust(this.x, 0, 0.8);
    Sfx.jump();
  }

  airControl() {
    const I = this.inp;
    if (!this.airAttackUsed) {
      if (I.pressed('H', 6)) { I.consume('H'); this.airAttackUsed = true; this.startMove('jH'); return; }
      if (I.pressed('L', 6)) { I.consume('L'); this.airAttackUsed = true; this.startMove('jL'); return; }
    }
  }

  startDash(dir) {
    this.dashDir = dir;
    this.setState('dash', dir > 0 ? 'dashF' : 'dashB', 2);
    if (dir < 0) this.invuln = 6;
    this.match.fx.dust(this.x, 0, 0.9);
    Sfx.dash();
  }
  dashTick() {
    const fwd = this.dashDir > 0;
    const len = fwd ? 18 : 21;
    const sp = fwd ? this.def.dashF : this.def.dashB;
    const t = this.st / len;
    this.vx = this.dashDir * this.facing * sp * Math.max(0, 1 - t * t) * (t < 0.1 ? 0.7 : 1);
    if (fwd && this.st % 3 === 0 && this.st < 12) this.spawnAfterimage(0.35);
    if (this.st >= len) { this.vx = 0; this.recoverNeutral(); }
    else if (this.st > len - 5) this.tryActions();
  }

  startUlt() {
    this.meter -= 100;
    this.move = null;
    this.state = 'ultpose'; this.st = 0; this.vx = 0;
    this.faceOpp();
    this.setAnim('ultPose', 3);
    this.match.startSuperFreeze(this, 50);
  }

  // ---- throws ---------------------------------------------------------------------
  throwable() {
    if (this.y < 0 || this.invuln > 0 || this.throwInv > 0 || this.dead) return false;
    if (['hitstun', 'blockstun', 'knockdown', 'getup', 'thrown', 'throw', 'ultheld', 'ultcine', 'ultpose', 'airhit', 'ko', 'tech'].includes(this.state)) return false;
    if (this.state === 'attack' && this.move && this.move.invuln && this.mf >= this.move.invuln[0] && this.mf <= this.move.invuln[1]) return false;
    return true;
  }
  tryThrow() {
    const o = this.opp;
    this.faceOpp();
    const range = this.def.throwRange + o.def.pushW - 12;
    if (this.grounded && o.throwable() && Math.abs(o.x - this.x) <= range) {
      this.state = 'throw'; this.st = 0; this.move = null; this.vx = 0;
      this.released = false;
      this.setAnim('throw', 1);
      o.state = 'thrown'; o.st = 0; o.vx = 0; o.vy = 0; o.move = null; o.pushV = 0;
      o.facing = -this.facing;
      o.setAnim(this.def.throwScript.def[0].anim, 1);
      Sfx.grab();
    } else {
      this.startMove('throwWhiff');
      this.setAnim('throwWhiff', 1);
    }
  }
  throwTick() {
    const sc = this.def.throwScript, t = this.st, o = this.opp;
    this.af = t;
    if (t <= 9 && o.state === 'thrown' && o.inp.pressed('L', 10) && o.inp.pressed('H', 10)) {
      o.inp.consume('L', 'H');
      this.match.throwTech(this, o);
      return;
    }
    if (!this.released && o.state === 'thrown') {
      const k = interpKeys(sc.def, t);
      o.x = this.x + k.dx * this.k * this.facing;
      o.y = k.dy * this.k;
      if (k.anim && o.animName !== k.anim) o.setAnim(k.anim, 3);
    }
    for (const h of sc.hits) if (h.t === t) this.match.scriptHit(this, o, h, sc.name);
    if (t >= sc.len) this.recoverNeutral();
  }

  // ---- ultimate cinematic ------------------------------------------------------------
  cineTick() {
    const c = this.cine, t = this.st, o = this.opp;
    this.af = t;
    if (!this.released && o.state === 'ultheld') {
      let dx = c.hold[0], dy = c.hold[1], anim = null;
      if (c.holdKeys) { const k = interpKeys(c.holdKeys, t); dx = k.dx; dy = k.dy; anim = k.anim; }
      const extra = Math.abs(dy) < 20 ? (o.def.pushW + this.def.pushW - 24) : 0;
      o.x = this.x + (dx * this.k + extra) * this.facing;
      o.y = Math.min(0, this.y + dy * this.k);
      if (anim && o.animName !== anim) o.setAnim(anim, 4);
    }
    for (const h of c.hits) if (h.t === t) this.match.scriptHit(this, o, h, null, true);
    if (c.jump && t === c.jump.t) { this.vy = c.jump.vy; this.vx = c.jump.vx * this.facing; this.y = -0.5; }
    if (t % 3 === 0 && t < c.len - 20) this.spawnAfterimage(0.3);
    if (t >= c.len && this.grounded) { this.cine = null; this.recoverNeutral(); }
  }

  // ---- physics -------------------------------------------------------------------------
  physics() {
    if (this.y < 0 || this.vy !== 0) {
      this.vy += GRAVITY * (this.state === 'airhit' ? 0.82 : 1);
      this.x += this.vx;
      this.y += this.vy;
      if (this.y >= 0) { this.y = 0; this.vy = 0; this.onLand(); }
    } else {
      this.x += this.vx;
    }
    if (this.pushV) {
      this.x += this.pushV;
      this.pushV *= 0.8;
      if (Math.abs(this.pushV) < 0.08) this.pushV = 0;
    }
  }

  onLand() {
    const fx = this.match.fx;
    switch (this.state) {
      case 'air':
        this.vx = 0; this.landLen = 3;
        this.state = 'land'; this.st = 0; this.setAnim('land', 1);
        this.faceOpp();
        fx.dust(this.x, 0, 0.7); Sfx.land();
        break;
      case 'attack': {
        const mv = this.move;
        this.vx = 0;
        this.landLen = mv && mv.landRec ? mv.landRec : 4;
        this.move = null; this.mvId = null;
        this.state = 'land'; this.st = 0; this.setAnim('land', 1);
        if (this.landLen > 6) this.arate = 5 / this.landLen;
        this.faceOpp();
        fx.dust(this.x, 0, 0.8); Sfx.land();
        break;
      }
      case 'airhit':
        this.vx = 0;
        this.juggle = 0;
        if (this.kdOnLand || this.dead) {
          this.state = this.dead ? 'ko' : 'knockdown'; this.st = 0;
          this.setAnim('knockdown', 0);
          fx.dust(this.x, 0, 1.6); fx.dust(this.x - 20 * this.facing, 0, 1.2);
          this.match.shake(this.dead ? 6 : 3, 10);
          Sfx.fall();
          this.comboHits = 0;
        } else {
          this.landLen = 6;
          this.state = 'land'; this.st = 0; this.setAnim('land', 1);
          this.faceOpp();
          this.comboHits = 0;
          fx.dust(this.x, 0, 0.7);
        }
        break;
      case 'ultcine':
        this.vx = 0;
        fx.dust(this.x, 0, 1);
        break;
      default:
        this.vx = 0;
    }
  }

  // ---- combat geometry ----------------------------------------------------------------
  toWorld(x0, y0, x1, y1) {
    if (this.facing > 0) return { x0: this.x + x0, x1: this.x + x1, y0: this.y + y0, y1: this.y + y1 };
    return { x0: this.x - x1, x1: this.x - x0, y0: this.y + y0, y1: this.y + y1 };
  }
  isActive() {
    const mv = this.move;
    return this.state === 'attack' && mv && mv.hit && !this.hitDone &&
      this.mf >= mv.startup && this.mf < mv.startup + mv.active;
  }
  hitbox() {
    const h = this.move.hit, J = this.J;
    const a = J[h.a], b = J[h.b], r = h.r * (this.k > 1 ? 1.06 : 1);
    return this.toWorld(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r);
  }
  invulnerable() {
    if (this.invuln > 0) return true;
    if (this.state === 'knockdown' || this.state === 'getup' || this.state === 'ko' || this.state === 'thrown' ||
      this.state === 'ultheld' || this.state === 'ultpose' || this.state === 'tech' || this.state === 'win' ||
      this.state === 'ultcine' || this.state === 'throw') return true;
    const mv = this.move;
    if (this.state === 'attack' && mv && mv.invuln && this.mf >= mv.invuln[0] && this.mf <= mv.invuln[1]) return true;
    if (this.state === 'airhit' && this.juggle >= 3) return true;
    return false;
  }
  hurtboxes() {
    if (this.invulnerable()) return [];
    const J = this.J, k = this.k;
    const b1 = jointBounds(J, ['head', 'neck', 'chest', 'hip'], 7.5 * k);
    const b2 = jointBounds(J, ['hip', 'knN', 'knF', 'anN', 'anF'], 4 * k);
    const boxes = [
      this.toWorld(b1.x, b1.y, b1.x + b1.w + 8 * k, b1.y + b1.h),
      this.toWorld(b2.x, b2.y, b2.x + b2.w, b2.y + b2.h),
    ];
    const mv = this.move;
    if (this.state === 'attack' && mv && mv.hit && this.mf >= mv.startup - 1 && mv.type !== 'super') {
      const a = J[mv.hit.a], b = J[mv.hit.b], r = mv.hit.r * 0.5;
      boxes.push(this.toWorld(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + r));
    }
    return boxes;
  }
  pushHalf() { return this.def.pushW * (this.state === 'knockdown' || this.state === 'ko' ? 0.6 : 1); }

  // Can this fighter block an attack coming from attacker `att` at the given level?
  blockCheck(att, level) {
    const okStates = ['idle', 'walkB', 'walkF', 'crouch', 'guard', 'blockstun', 'land'];
    if (!okStates.includes(this.state) || this.y < 0) return false;
    const I = this.inp;
    const away = att.x > this.x ? -1 : att.x < this.x ? 1 : -this.facing;
    if (I.h !== away) return false;
    const crouching = I.v < 0;
    if (level === 'low' && !crouching) return false;
    if (level === 'high' && crouching) return false;
    return true;
  }

  gainMeter(n) { this.meter = Math.min(100, this.meter + n); }

  // ---- secondary motion (hair, sash) ------------------------------------------------------
  updateChains(reset) {
    const J = this.J;
    const hp = (fx, ux) => headPoint(J, fx, ux);
    for (const c of this.chains) {
      const s = c.spec;
      const loc = s.anchor(J, hp);
      const ax = this.x + loc[0] * this.facing, ay = this.y + loc[1];
      if (reset || !c.pts) {
        c.pts = []; c.prev = [];
        for (let i = 0; i < s.n; i++) {
          c.pts.push([ax - this.facing * i * s.seg * 0.7, ay + i * s.seg * 0.7]);
          c.prev.push([ax - this.facing * i * s.seg * 0.7, ay + i * s.seg * 0.7]);
        }
      }
      const P = c.pts, Q = c.prev;
      P[0][0] = ax; P[0][1] = ay;
      for (let i = 1; i < P.length; i++) {
        const vx = (P[i][0] - Q[i][0]) * s.damp, vy = (P[i][1] - Q[i][1]) * s.damp;
        Q[i][0] = P[i][0]; Q[i][1] = P[i][1];
        P[i][0] += vx - this.facing * (s.drift || 0.06);
        P[i][1] += vy + s.grav;
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 1; i < P.length; i++) {
          const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1];
          const d = Math.hypot(dx, dy) || 0.001;
          const f = s.seg / d;
          P[i][0] = P[i - 1][0] + dx * f; P[i][1] = P[i - 1][1] + dy * f;
          if (P[i][1] > -1) P[i][1] = -1;
        }
      }
    }
  }
  chainLocal(i) {
    const c = this.chains[i];
    if (!c || !c.pts) return null;
    return c.pts.map(p => [(p[0] - this.x) * this.facing, p[1] - this.y]);
  }

  // ---- rendering ------------------------------------------------------------------------------
  spawnAfterimage(alpha = 0.45) {
    this.renderSprite();
    const col = this.def.aura;
    this.after.push({ cv: this.buf.silhouette(col, 1), x: this.x, y: this.y, facing: this.facing, life: 12, max: 12, alpha });
    if (this.after.length > 8) this.after.shift();
  }
  renderSprite() {
    const buf = this.buf;
    buf.clear();
    buf.override = this.flash > 0 ? FLASH_RAMP : null;
    this.def.draw(buf, this.J, this.P, this);
    buf.override = null;
    buf.commit();
  }
  tickVisual() {
    if (this.flash > 0) this.flash--;
    for (const a of this.after) a.life--;
    while (this.after.length && this.after[0].life <= 0) this.after.shift();
  }
  blit(ctx, cv, x, y, facing) {
    const sx = Math.round(x), sy = Math.round(y);
    if (facing > 0) ctx.drawImage(cv, sx - this.buf.ox, sy - this.buf.oy);
    else {
      ctx.save();
      ctx.translate(sx, 0); ctx.scale(-1, 1);
      ctx.drawImage(cv, -this.buf.ox, sy - this.buf.oy);
      ctx.restore();
    }
  }
  render(ctx, cam) {
    for (const a of this.after) {
      ctx.globalAlpha = (a.life / a.max) * a.alpha;
      this.blit(ctx, a.cv, a.x - cam.x, GROUND_Y + a.y - cam.y, a.facing);
    }
    ctx.globalAlpha = 1;
    this.renderSprite();
    let shx = 0;
    if (this.hitstop > 0 && (this.state === 'hitstun' || this.state === 'airhit' || this.state === 'blockstun' || this.state === 'ultheld' || this.state === 'thrown'))
      shx = (this.hitstop % 2 ? 1.5 : -1.5);
    this.blit(ctx, this.buf.canvas, this.x - cam.x + shx, GROUND_Y + this.y - cam.y, this.facing);
  }
}

// Interpolate {t, dx, dy, anim} keyframes
function interpKeys(keys, t) {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i];
      const u = Ease.inOut((t - a.t) / Math.max(1, b.t - a.t));
      return { dx: lerp(a.dx, b.dx, u), dy: lerp(a.dy, b.dy, u), anim: u < 0.5 ? a.anim : b.anim };
    }
  }
  return keys[keys.length - 1];
}
