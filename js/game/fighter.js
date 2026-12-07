'use strict';
// ---------------------------------------------------------------------------
// Fighter: state machine, command interpretation, frame-data driven moves,
// physics and rendering. Character differences come entirely from their data.
// ---------------------------------------------------------------------------
const NEUTRAL_STATES = new Set(['idle', 'walkF', 'walkB', 'crouch', 'guard']);
const FLASH_RAMP = { hi: packHex('#ffffff'), mid: packHex('#ffffff'), lo: packHex('#dff5e8'), out: 0 };
const SHADOW_RAMP = { hi: packHex('#0b1a14'), mid: packHex('#0b1a14'), lo: packHex('#0b1a14'), lo2: packHex('#0b1a14'), out: packHex('#3a4a6a') };  // locked fighters
const headPoint = (J, fx, ux) => [J.head[0] + J.hfwd[0] * fx + J.hup[0] * ux, J.head[1] + J.hfwd[1] * fx + J.hup[1] * ux];

class Fighter {
  constructor(def, side, palIdx, match) {
    this.def = def; this.side = side; this.match = match;
    this.palIdx = palIdx;
    this.look = def.looks[palIdx] || def.look;
    this.P = buildLookPalette(this.look);
    this.rig = def.rig; this.k = def.rig.k;
    this.anims = getAnims(def);
    this.moves = def.moves;
    this.buf = new SpriteBuffer(256, 210, 128, 192);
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
    this.airAttackUsed = false; this.runJump = false;
    this.projectile = null;
    this.landLen = 3;
    this.released = false;
    this.cine = null;
    this.spinVis = false;
    this.quickRise = false;
    this.after.length = 0;
    this.chains = this.def.chains.map(spec => ({ spec, pts: null, prev: null }));
    this.state = 'idle'; this.st = 0;
    this.anim = null; this.animName = '';
    this.pose = null;
    this.setAnim('idle', 0);
    this.computePose();
    this.updateChains(true);
  }

  // ---- animation helpers ------------------------------------------------------------
  setAnim(name, blend = 4, rate = 1) {
    const a = this.anims[name];
    if (!a) { console.warn('missing anim', this.def.id, name); return; }
    if (blend > 0 && this.pose) {
      const from = poseClone(this.pose);
      from.rot = ((from.rot % 360) + 540) % 360 - 180;
      this.blendFrom = from; this.blendN = blend; this.blendT = 0;
    } else this.blendN = 0;
    this.anim = a; this.animName = name; this.af = 0; this.arate = rate;
  }
  setState(st, anim, blend = 4, rate = 1) {
    this.state = st; this.st = 0;
    if (anim) this.setAnim(anim, blend, rate);
  }
  computePose() {
    let p = sampleAnim(this.anim, this.af, this);
    if (this.blendN > 0 && this.blendT < this.blendN) p = poseLerp(this.blendFrom, p, Ease.out((this.blendT + 1) / (this.blendN + 1)));
    this.pose = p;
    this.J = solvePose(this.rig, p);
  }

  get grounded() { return this.y >= 0 && this.vy === 0; }
  faceOpp() {
    const dx = this.opp.x - this.x;
    if (Math.abs(dx) > 1) this.facing = dx > 0 ? 1 : -1;
  }
  expression() {
    const s = this.state;
    if (this.dead || s === 'ko') return 'ko';
    if (s === 'hitstun' || s === 'airhit' || s === 'thrown' || s === 'ultheld' || s === 'knockdown') return 'pain';
    if (s === 'win') return 'happy';
    if (s === 'attack' || s === 'throw' || s === 'ultcine' || s === 'ultpose' || s === 'gpush' || s === 'run' || s === 'guard' || s === 'blockstun') return 'angry';
    return 'neutral';
  }

  // ---- main per-frame logic ---------------------------------------------------------------
  tick() {
    this.st++;
    if (this.invuln > 0) this.invuln--;
    if (this.throwInv > 0) this.throwInv--;
    const I = this.inp;
    switch (this.state) {
      case 'idle': case 'walkF': case 'walkB': case 'crouch': case 'guard':
        this.neutral(); break;
      case 'land':
        if (!this.tryActions('ground')) { this.vx *= 0.6; if (this.st >= this.landLen) this.neutral(); }
        break;
      case 'skid':
        this.vx *= 0.82;
        if (!this.tryActions('ground') && this.st >= 8) this.neutral();
        break;
      case 'run': this.runTick(); break;
      case 'jumpsquat':
        if (I.h !== 0) this.jumpDir = I.h;
        if (this.st >= TUNING.jumpSquat) this.liftOff();
        break;
      case 'air': this.airControl(); break;
      case 'dash': this.dashTick(); break;
      case 'roll':
        this.vx = -this.facing * 3.4 * (1 - this.st / 30);
        if (this.st >= 24) { this.invuln = TUNING.getupInvuln; this.recoverNeutral(); }
        break;
      case 'attack': this.attackTick(); break;
      case 'hitstun':
        if (--this.stun <= 0) this.recoverNeutral();
        break;
      case 'blockstun': {
        const want = I.v < 0 ? 'crouchBlock' : 'block';
        if (this.animName !== want) this.setAnim(want, 2);
        if (I.pressed('S', 6) && this.meter >= TUNING.guardPushCost) { I.consume('S'); this.guardPush(); break; }
        if (--this.stun <= 0) this.recoverNeutral();
        break;
      }
      case 'gpush':
        if (this.st >= 16) this.recoverNeutral();
        break;
      case 'knockdown':
        if (!this.dead) {
          if (['L', 'H', 'S', 'B'].some(b => I.pressed(b, 2))) this.quickRise = true;
          const T = this.quickRise ? TUNING.quickRiseTime : TUNING.knockdownTime;
          if (this.st >= T && this.match.allowGetup) {
            if (I.back) { this.setState('roll', 'backRoll', 2); this.invuln = 99; this.match.fx.dust(this.x, 0, 1); }
            else this.setState('getup', 'getup', 0, this.quickRise ? 1.5 : 1);
            this.quickRise = false;
          }
        }
        break;
      case 'getup':
        if (this.af >= 24) { this.throwInv = 8; this.invuln = TUNING.getupInvuln; this.recoverNeutral(); }
        break;
      case 'throw': this.throwTick(); break;
      case 'ultcine': this.cineTick(); break;
      case 'tech':
        if (this.st >= 16) this.recoverNeutral();
        break;
      case 'ultpose':
        if (!this.match.freeze || this.match.freezeWho !== this) this.startMove('ult');
        break;
      case 'thrown': case 'ultheld':
        // failsafe: if the opponent's throw/cinematic was interrupted, fall free
        if (this.opp.state !== 'throw' && this.opp.state !== 'ultcine') {
          this.state = 'airhit'; this.st = 0; this.vx = -this.facing * 1.5; this.vy = -3; this.y = Math.min(this.y, -1);
          this.kdOnLand = true; this.setAnim('airHit', 0);
        }
        break;
      default: break;  // win, intro, airhit, ko, stand
    }
    if (this.state !== 'thrown' && this.state !== 'ultheld') this.physics();
    if (this.state === 'roll') this.invuln = Math.max(this.invuln, 2);
    this.af += this.arate;
    this.blendT++;
    this.updateSpin();
    if (this.hpTrail > this.hp) this.hpTrail = Math.max(this.hp, this.hpTrail - (this.state === 'hitstun' || this.state === 'airhit' ? 0 : 6));
  }

  neutral() {
    const I = this.inp;
    this.faceOpp();
    if (this.tryActions('ground')) return;
    if (I.held.B) {
      const want = I.downHeld ? 'crouchBlock' : 'block';
      if (this.state !== 'guard' || this.animName !== want) { this.state = 'guard'; this.st = 0; this.setAnim(want, 3); }
      this.vx = approach(this.vx, 0, 1.4);
      return;
    }
    if (I.upHeld) { this.setState('jumpsquat', 'jumpSquat', 2); this.jumpDir = I.h; this.runJump = false; return; }
    if (I.dash > 0) { this.startRun(); return; }
    if (I.dash < 0) { this.startBackdash(); return; }
    if (I.downHeld) {
      if (this.state !== 'crouch') this.setState('crouch', 'crouch', 4);
      this.vx = approach(this.vx, 0, 1.6);
      return;
    }
    let target = 0;
    if (I.fwd) target = this.def.walkF * this.facing;
    else if (I.back) target = -this.def.walkB * this.facing;
    this.vx = approach(this.vx, target, TUNING.walkAccel);
    const rel = this.vx * this.facing;
    if (I.fwd && rel > 0.2) { if (this.state !== 'walkF') this.setState('walkF', 'walkF', 5); this.arate = Math.max(0.5, rel / this.def.walkF) * 1.15; }
    else if (I.back && rel < -0.2) { if (this.state !== 'walkB') this.setState('walkB', 'walkB', 5); this.arate = Math.max(0.5, -rel / this.def.walkB) * 1.1; }
    else if (!I.fwd && !I.back) { if (this.state !== 'idle') this.setState('idle', 'idle', 6); }
  }

  // ---- command interpretation ----------------------------------------------------------------
  slotFor(btn, ctx) {
    const m = this.moves;
    if (ctx === 'run' && m['run' + btn]) return 'run' + btn;
    const d = this.inp.dir;
    const base = btn === 'L' ? 'L1' : 'H';
    const slot = d <= 3 ? '2' + btn : d === 6 ? '6' + btn : d === 4 ? '4' + btn : base;
    return m[slot] ? slot : base;
  }
  tryActions(ctx) {
    const I = this.inp;
    if (I.pressed('U', 8) && this.meter >= 100 && !this.match.freeze && this.moves.ult) { I.consume('U'); this.startUlt(); return true; }
    const sp = this.detectSpecial();
    if (sp) { this.startMove(sp); return true; }
    if (I.pressed('L', 4) && I.pressed('H', 4) && Math.abs(I.btn.L - I.btn.H) <= 3) { I.consume('L', 'H'); this.tryThrow(); return true; }
    if (I.pressed('H', TUNING.buffer)) { I.consume('H'); this.startMove(this.slotFor('H', ctx)); return true; }
    if (I.pressed('L', TUNING.buffer)) { I.consume('L'); this.startMove(this.slotFor('L', ctx)); return true; }
    return false;
  }
  detectSpecial() {
    const I = this.inp;
    const sPress = I.pressed('S', TUNING.specialBuffer - 1);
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
    if (!id || !this.moves[id]) return null;
    if (id === 'proj' && this.projectile && !this.projectile.dead) { if (sPress) I.consume('S'); return null; }
    I.consume('S', 'L', 'H');
    I.clearMotions();
    return id;
  }

  startMove(id) {
    const mv = this.moves[id];
    if (!mv) return;
    this.move = mv; this.mvId = id; this.mf = 0;
    this.hitDone = false; this.hitCount = 0; this.contact = false; this.contactHit = false; this.lastHitMf = 0;
    this.armorLeft = mv.armor ? 1 : 0;
    this.state = 'attack'; this.st = 0;
    if (!mv.air) {
      this.faceOpp();
      if (!mv.vel) this.vx = 0;
    }
    this.setAnim(this.anims[id] ? id : 'L1', mv.air ? 2 : 1);
    if (mv.type === 'special') this.gainMeter(2);
  }

  attackTick() {
    const mv = this.move, I = this.inp;
    this.mf++;
    this.af = this.mf - 1;
    // kara-throw: L+H pressed almost together turns the first normal into a throw
    if ((this.mvId === 'L1' || this.mvId === 'H' || this.mvId === '2L') && this.mf <= 3 &&
      I.pressed('L', 5) && I.pressed('H', 5) && Math.abs(I.btn.L - I.btn.H) <= 3) {
      I.consume('L', 'H'); this.tryThrow(); return;
    }
    if (mv.vel) {
      let v = 0;
      for (const seg of mv.vel) if (this.mf >= seg[0] && this.mf < seg[1]) v = seg[2];
      if (this.grounded) this.vx = v * this.facing;
    } else if (!mv.air && this.grounded) this.vx = approach(this.vx, 0, 1.5);
    if (mv.air && this.y < 0 && this.inp.h) this.vx = clamp(this.vx + this.inp.h * TUNING.airSteer * 0.5, -5, 5);
    if (mv.jump && this.mf === mv.jump.frame) {
      this.vy = mv.jump.vy; this.vx = mv.jump.vx * this.facing; this.y = -0.5;
      this.match.fx.dust(this.x, 0, 1.2);
    }
    if (mv.dive && this.mf === mv.dive.frame && this.y < 0) { this.vx = mv.dive.vx * this.facing; this.vy = mv.dive.vy; }
    if (mv.proj && this.mf === mv.proj.frame) this.match.spawnProjectile(this, mv.proj);
    const B = mv.behavior && ULT_BEHAVIORS[mv.behavior];
    if (B && B.tick) B.tick(this.match, this, mv);
    if (this.mf === mv.startup) Sfx.whoosh(mv.sfx === 'heavy' || mv.type === 'super' ? 1 : 0, mv.fx === 'tornado' ? 'wind' : mv.fx);
    if (mv.after && this.mf % 2 === 0 && this.mf < mv.startup + mv.active + 4) this.spawnAfterimage();
    if (mv.dust && this.mf % 3 === 0 && this.mf < mv.startup + mv.active) this.match.fx.dust(this.x + this.facing * 10, 0, 0.6);
    if (mv.quake && this.mf === mv.startup) { this.match.fx.dust(this.x + 30 * this.facing, 0, 1.5); this.match.shake(3, 8); }
    if (mv.multi && this.hitDone && this.hitCount < mv.multi.count && this.mf - this.lastHitMf >= mv.multi.gap) this.hitDone = false;
    if (this.contact && this.mf <= mv.startup + mv.active + (mv.cancelWin || 14)) {
      if (this.tryCancel()) return;
    }
    const total = mv.startup + mv.active + mv.recovery;
    if (this.mf >= total) {
      if (this.y < 0) { this.state = 'air'; this.st = 30; this.move = null; this.mvId = null; this.setAnim('fall', 6); }
      else this.recoverNeutral();
    }
  }

  // Chains need contact (hit or block). Specials / ultimate cancels need a HIT,
  // so blocked strings end with the attacker at a disadvantage.
  tryCancel() {
    const I = this.inp, mv = this.move, c = mv.cancel || [];
    const hitOk = this.contactHit || mv.type !== 'normal';
    if (hitOk && c.includes('U') && I.pressed('U', 10) && this.meter >= 100 && !this.match.freeze && this.moves.ult) { I.consume('U'); this.startUlt(); return true; }
    if (hitOk && c.includes('S')) { const sp = this.detectSpecial(); if (sp) { this.startMove(sp); return true; } }
    if (mv.chain && I.pressed('L', 10)) {
      I.consume('L');
      this.startMove(mv.chain === '2L' ? (I.downHeld ? '2L' : 'L1') : mv.chain);
      return true;
    }
    if (c.includes('H') && I.pressed('H', 10)) {
      I.consume('H');
      this.startMove(I.downHeld && this.moves['2H'] ? '2H' : 'H');
      return true;
    }
    return false;
  }

  recoverNeutral() {
    this.move = null; this.mvId = null;
    if (this.y < 0) { this.state = 'air'; this.st = 30; this.setAnim('fall', 6); return; }
    this.vx = 0;
    this.faceOpp();
    if (this.inp.held.B) { this.state = 'guard'; this.st = 0; this.setAnim(this.inp.downHeld ? 'crouchBlock' : 'block', 4); }
    else if (this.inp.downHeld) this.setState('crouch', 'crouch', 5);
    else this.setState('idle', 'idle', 6);
  }

  // ---- movement ------------------------------------------------------------------------------
  startRun() {
    this.setState('run', 'run', 4);
    this.vx = this.facing * Math.max(Math.abs(this.vx), this.def.walkF + 1);
    this.match.fx.dust(this.x - this.facing * 6, 0, 0.9);
    Sfx.dash();
  }
  runTick() {
    const I = this.inp;
    if (this.tryActions('run')) return;
    if (I.upHeld) { this.setState('jumpsquat', 'jumpSquat', 2); this.jumpDir = this.facing; this.runJump = true; return; }
    if (!I.fwd || I.held.B) {
      this.setState('skid', 'runStop', 3);
      this.match.fx.dust(this.x + this.facing * 8, 0, 0.8);
      return;
    }
    this.vx = approach(this.vx, this.def.run * this.facing, TUNING.runAccel);
    this.arate = Math.abs(this.vx) / this.def.run * 1.1;
    if (this.st % 6 === 0) this.match.fx.dust(this.x - this.facing * 8, 0, 0.45);
  }
  startBackdash() {
    this.dashDir = -1;
    this.setState('dash', 'dashB', 2);
    this.invuln = 6;
    this.match.fx.dust(this.x, 0, 0.9);
    Sfx.dash();
  }
  dashTick() {
    const len = 19;
    const t = this.st / len;
    this.vx = -this.facing * this.def.backdash * Math.max(0, 1 - t * t);
    if (this.st >= len) { this.vx = 0; this.recoverNeutral(); }
    else if (this.st > len - 5) this.tryActions('ground');
  }
  liftOff() {
    const h = this.inp.h || this.jumpDir || 0;
    this.vy = this.def.jumpV;
    this.vx = this.runJump ? this.facing * (this.def.jumpX + 1.6) : h * this.def.jumpX;
    this.y = -0.5;
    this.airAttackUsed = false;
    const rel = Math.sign(this.vx) * this.facing;
    this.setState('air', rel > 0 ? 'jumpF' : rel < 0 ? 'jumpB' : 'jumpN', 2);
    this.match.fx.dust(this.x, 0, 0.8);
    Sfx.jump();
  }
  airControl() {
    const I = this.inp;
    if (!this.airAttackUsed) {
      if (I.pressed('H', TUNING.buffer)) {
        I.consume('H'); this.airAttackUsed = true;
        this.startMove(I.downHeld && this.moves.j2H ? 'j2H' : 'jH'); return;
      }
      if (I.pressed('L', TUNING.buffer)) { I.consume('L'); this.airAttackUsed = true; this.startMove('jL'); return; }
    }
    if (I.h) {
      const lim = Math.max(this.def.jumpX + 0.6, Math.abs(this.vx));
      this.vx = clamp(this.vx + I.h * TUNING.airSteer, -lim, lim);
    }
  }

  // ---- defense --------------------------------------------------------------------------------
  guardPush() {
    this.meter -= TUNING.guardPushCost;
    this.stun = 0;
    this.setState('gpush', 'guardPush', 1);
    this.invuln = 8;
    const o = this.opp;
    if (Math.abs(o.x - this.x) < 120) { o.pushV = this.facing * 9; if (o.state === 'attack' && o.grounded) o.vx = 0; }
    this.match.fx.ring(this.x + this.facing * 16, this.y - 48 * this.k, THEME.mint, 46, 16);
    this.match.fx.text(this.x, this.y - 112, 'GUARD PUSH', THEME.mint, 40);
    Sfx.tech();
  }

  // ---- ultimate ------------------------------------------------------------------------------------
  startUlt() {
    this.meter -= 100;
    this.move = null;
    this.state = 'ultpose'; this.st = 0; this.vx = 0;
    this.faceOpp();
    this.setAnim('ultPose', 3);
    this.match.startSuperFreeze(this, 54);
  }

  // ---- throws -----------------------------------------------------------------------------------------
  throwable() {
    if (this.y < 0 || this.invuln > 0 || this.throwInv > 0 || this.dead) return false;
    if (['hitstun', 'blockstun', 'knockdown', 'getup', 'thrown', 'throw', 'ultheld', 'ultcine', 'ultpose', 'airhit', 'ko', 'tech', 'roll'].includes(this.state)) return false;
    if (this.state === 'attack' && this.move && this.move.invuln && this.mf >= this.move.invuln[0] && this.mf <= this.move.invuln[1]) return false;
    return true;
  }
  tryThrow() {
    const o = this.opp;
    this.faceOpp();
    const range = this.def.throwRange + o.def.pushW - 12;
    if (this.grounded && o.throwable() && Math.abs(o.x - this.x) <= range && this.def.throwScript) {
      this.state = 'throw'; this.st = 0; this.move = null; this.mvId = null; this.vx = 0;
      this.released = false;
      this.setAnim('throw', 1);
      o.state = 'thrown'; o.st = 0; o.vx = 0; o.vy = 0; o.move = null; o.mvId = null; o.pushV = 0;
      o.facing = -this.facing;
      o.setAnim(this.def.throwScript.def[0].anim, 1);
      Sfx.grab();
    } else {
      this.startMove('throwWhiff');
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
    for (const h of sc.hits) if (h.t === t) this.match.scriptHit(this, o, h);
    if (t >= sc.len) this.recoverNeutral();
  }

  // ---- ultimate cinematic ----------------------------------------------------------------------------------
  cineTick() {
    const c = this.cine, t = this.st, o = this.opp;
    this.af = t;
    const selfActive = c.self && t <= c.self[c.self.length - 1].t;
    if (selfActive) {
      const k = interpKeys(c.self, t);
      this.y = Math.min(0, k.dy); this.vy = 0; this.vx = 0;
      if (c.moveX) {   // dashing back and forth through the opponent (Dare)
        this.x = clamp(this.cineX0 + k.dx * this.cineF, 16, STAGE_W - 16);
        this.facing = this.x <= o.x ? 1 : -1;
      }
    }
    if (!this.released && o.state === 'ultheld' && c.holdFixed) {
      const k = interpKeys(c.hold, t);
      o.x = o.cineOX + k.dx * this.cineF; o.y = Math.min(0, k.dy);
      if (k.anim && o.animName !== k.anim) o.setAnim(k.anim, 4);
    } else if (!this.released && o.state === 'ultheld') {
      const k = interpKeys(c.hold, t);
      const extra = Math.abs(k.dy) < 20 ? (o.def.pushW + this.def.pushW - 24) : 0;
      o.x = this.x + (k.dx * this.k + extra) * this.facing;
      o.y = Math.min(0, this.y + k.dy * this.k);
      if (k.anim && o.animName !== k.anim) o.setAnim(k.anim, 4);
    }
    for (const h of c.hits) if (h.t === t) this.match.scriptHit(this, o, h, true);
    if (c.jump && t === c.jump.t) { this.vy = c.jump.vy; this.vx = c.jump.vx * this.facing; this.y = -0.5; }
    if (t % 3 === 0 && t < c.len - 20) this.spawnAfterimage(0.3);
    if (t >= c.len && this.grounded) { this.cine = null; this.recoverNeutral(); }
  }
  updateSpin() {
    let on = false;
    const mv = this.move;
    if (this.state === 'attack' && mv && mv.spin && this.mf >= mv.spin[0] && this.mf < mv.spin[1]) on = true;
    else if (this.state === 'ultcine' && this.cine && this.cine.spin && this.st >= this.cine.spin[0] && this.st < this.cine.spin[1]) on = true;
    else if (this.state === 'ultheld' && this.opp.cine && this.opp.cine.oppSpin) {
      const s = this.opp.cine.oppSpin, t = this.opp.st;
      on = t >= s[0] && t < s[1];
    }
    this.spinVis = on && ((this.st >> 2) & 1) === 1;
  }

  // ---- physics ----------------------------------------------------------------------------------------------
  physics() {
    const pinned = this.state === 'ultcine' && this.cine && this.cine.self && this.st <= this.cine.self[this.cine.self.length - 1].t;
    if (!pinned && (this.y < 0 || this.vy !== 0)) {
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
        this.vx = 0; this.landLen = TUNING.landLag;
        this.state = 'land'; this.st = 0; this.setAnim('land', 1);
        this.faceOpp();
        fx.dust(this.x, 0, 0.7); Sfx.land();
        break;
      case 'attack': {
        const mv = this.move;
        this.vx = 0;
        this.landLen = mv && mv.landRec ? mv.landRec : 4;
        if (mv && mv.quakeLand) { fx.shock(this.x, 0, '#9be15d'); this.match.shake(4, 10); }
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
          this.quickRise = false;
          this.setAnim('knockdown', 0);
          fx.dust(this.x, 0, 1.6); fx.dust(this.x - 20 * this.facing, 0, 1.2);
          this.match.shake(this.dead ? 6 : 3, 10);
          Sfx.fall();
        } else {
          this.landLen = 6;
          this.state = 'land'; this.st = 0; this.setAnim('land', 1);
          this.faceOpp();
          fx.dust(this.x, 0, 0.7);
        }
        this.comboHits = 0;
        break;
      case 'ultcine':
        this.vx = 0;
        fx.dust(this.x, 0, 1);
        break;
      default:
        this.vx = 0;
    }
  }

  // ---- combat geometry -----------------------------------------------------------------------------------------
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
    const s = this.state;
    if (s === 'knockdown' || s === 'getup' || s === 'ko' || s === 'thrown' || s === 'ultheld' || s === 'ultpose' || s === 'tech' ||
      s === 'win' || s === 'ultcine' || s === 'throw' || s === 'roll') return true;
    const mv = this.move;
    if (s === 'attack' && mv && mv.invuln && this.mf >= mv.invuln[0] && this.mf <= mv.invuln[1]) return true;
    if (s === 'airhit' && this.juggle >= TUNING.maxJuggle) return true;
    return false;
  }
  hurtboxes() {
    if (this.invulnerable()) return [];
    const J = this.J, k = this.k;
    const pad = Math.max(7.5 * k, J.R);
    const b1 = jointBounds(J, ['head', 'neck', 'chest', 'hip'], pad);
    const b2 = jointBounds(J, ['hip', 'knN', 'knF', 'anN', 'anF'], 4 * k);
    const boxes = [
      this.toWorld(b1.x, b1.y, b1.x + b1.w + 6 * k, b1.y + b1.h),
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

  // Can this fighter block an attack coming from `src` (fighter or projectile) at `level`?
  blockCheck(src, level) {
    const okStates = ['idle', 'walkB', 'walkF', 'crouch', 'guard', 'blockstun', 'land', 'gpush'];
    if (!okStates.includes(this.state) || this.y < 0) return false;
    const I = this.inp;
    if (I.held.B) {
      // block button: guards both sides
    } else {
      if (this.state === 'walkF') return false;
      const away = src.x > this.x ? -1 : src.x < this.x ? 1 : -this.facing;
      if (I.h !== away) return false;
    }
    const crouching = I.v < 0;
    if (level === 'low' && !crouching) return false;
    if (level === 'high' && crouching) return false;
    return true;
  }

  gainMeter(n) { this.meter = Math.min(100, this.meter + n); }

  // ---- secondary motion (hair, headband, belt tails, jacket hem) ---------------------------------------------------------------
  updateChains(reset) {
    const J = this.J;
    const hp = (a, b) => headPoint(J, a * J.R, b * J.R);
    const tl = Math.hypot(J.neck[0] - J.hip[0], J.neck[1] - J.hip[1]) || 1;
    const td = [(J.neck[0] - J.hip[0]) / tl, (J.neck[1] - J.hip[1]) / tl], pr = [-td[1], td[0]];
    const at = (p, a, b) => [p[0] + pr[0] * a + td[0] * b, p[1] + pr[1] * a + td[1] * b];
    const vis = this.facing * (this.spinVis ? -1 : 1);
    for (const c of this.chains) {
      const s = c.spec;
      const loc = s.anchor(J, hp, at);
      const ax = this.x + loc[0] * vis, ay = this.y + loc[1];
      if (reset || !c.pts) {
        c.pts = []; c.prev = [];
        for (let i = 0; i < s.n; i++) {
          c.pts.push([ax - vis * i * s.seg * 0.6, ay + i * s.seg * 0.8]);
          c.prev.push([ax - vis * i * s.seg * 0.6, ay + i * s.seg * 0.8]);
        }
      }
      const P = c.pts, Q = c.prev;
      P[0][0] = ax; P[0][1] = ay;
      for (let i = 1; i < P.length; i++) {
        const vx = (P[i][0] - Q[i][0]) * s.damp, vy = (P[i][1] - Q[i][1]) * s.damp;
        Q[i][0] = P[i][0]; Q[i][1] = P[i][1];
        P[i][0] += vx - vis * (s.drift || 0.06);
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
  chainsLocal() {
    const vis = this.facing * (this.spinVis ? -1 : 1);
    return this.chains.map(c => ({ spec: c.spec, pts: c.pts ? c.pts.map(p => [(p[0] - this.x) * vis, p[1] - this.y]) : null }));
  }

  // ---- rendering ------------------------------------------------------------------------------------------------
  spawnAfterimage(alpha = 0.45) {
    this.renderSprite();
    this.after.push({ cv: this.buf.silhouette(this.def.aura, 1), x: this.x, y: this.y, facing: this.facing * (this.spinVis ? -1 : 1), life: 12, max: 12, alpha });
    if (this.after.length > 8) this.after.shift();
  }
  renderSprite() {
    const buf = this.buf;
    buf.clear();
    buf.override = this.flash > 0 ? FLASH_RAMP : this.shadowed ? SHADOW_RAMP : null;
    if (!FighterSprites.draw(this)) Body.draw(buf, this.J, this.look, this.P, this);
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
    this.blit(ctx, this.buf.canvas, this.x - cam.x + shx, GROUND_Y + this.y - cam.y, this.facing * (this.spinVis ? -1 : 1));
  }
}

// Interpolate {t, dx, dy, anim} keyframes (missing dx/dy default to 0)
function interpKeys(keys, t) {
  const g = (k, f) => (k[f] === undefined ? 0 : k[f]);
  if (t <= keys[0].t) return { dx: g(keys[0], 'dx'), dy: g(keys[0], 'dy'), anim: keys[0].anim };
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i];
      const u = Ease.inOut((t - a.t) / Math.max(1, b.t - a.t));
      return { dx: lerp(g(a, 'dx'), g(b, 'dx'), u), dy: lerp(g(a, 'dy'), g(b, 'dy'), u), anim: u < 0.5 ? a.anim : (b.anim || a.anim) };
    }
  }
  const l = keys[keys.length - 1];
  return { dx: g(l, 'dx'), dy: g(l, 'dy'), anim: l.anim };
}
