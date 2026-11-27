'use strict';
// ---------------------------------------------------------------------------
// Match: rounds, combat resolution, camera, HUD, cinematic moments
// ---------------------------------------------------------------------------
const EMPTY_CTRL = { held: {}, pressed: {} };
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

class Match {
  constructor(opts) {
    this.opts = opts;
    this.mode = opts.mode;              // 'cpu' | 'versus' | 'training' | 'demo'
    this.fx = new Effects();
    this.stage = new Stage(opts.stage);
    this.projectiles = [];
    this.cam = { x: (STAGE_W - W) / 2, y: 0 };
    this.shakeAmt = 0; this.shakeT = 0;
    this.frame = 0;
    const p1 = new Fighter(opts.p1, 0, opts.p1Pal || 0, this);
    const p2 = new Fighter(opts.p2, 1, opts.p2Pal || 0, this);
    p1.opp = p2; p2.opp = p1;
    p1.ctrl = opts.ctrl1; p2.ctrl = opts.ctrl2;
    this.p = [p1, p2];
    this.ai = [opts.ai1 || null, opts.ai2 || null];
    this.round = 1;
    this.maxTime = this.mode === 'training' ? 0 : (Settings.data.time || 0);
    this.freeze = 0; this.freezeWho = null;
    this.slowmo = 0;
    this.flashA = 0; this.flashCol = '#ffffff';
    this.banners = [];
    this.top = p1;
    this.allowGetup = true;
    this.comboShow = [{ n: 0, dmg: 0, t: 0 }, { n: 0, dmg: 0, t: 0 }];
    this.msgs = [];
    this.result = null;
    this.trainingDummy = 'stand';
    if (this.mode === 'training') { p1.meter = 100; p2.meter = 100; }
    this.startRound(true);
  }

  startRound(first) {
    const [p1, p2] = this.p;
    p1.resetRound(STAGE_W / 2 - 75, 1);
    p2.resetRound(STAGE_W / 2 + 75, -1);
    this.projectiles.length = 0;
    this.fx.clear();
    this.cam.x = (STAGE_W - W) / 2;
    this.timer = this.maxTime;
    this.timerFrames = 0;
    this.koT = 0; this.endT = 0; this.winner = null;
    this.slowmo = 0; this.freeze = 0;
    this.roundOver = false;
    if (this.mode === 'training') {
      this.phase = 'fight'; this.phaseT = 100;
      return;
    }
    this.phase = first ? 'intro' : 'announce';
    this.phaseT = 0;
    if (first) { p1.setState('intro', 'intro', 0); p2.setState('intro', 'intro', 0); }
  }

  get controlsLocked() {
    if (this.mode === 'training') return false;
    return !(this.phase === 'fight' || (this.phase === 'announce' && this.phaseT >= 70));
  }

  // ---- frame update -----------------------------------------------------------
  step() {
    this.frame++;
    this.phaseT++;
    this.stage.update();
    const [p1, p2] = this.p;

    // inputs (AI decides first, then everyone polls)
    for (let i = 0; i < 2; i++) {
      const f = this.p[i];
      if (this.ai[i] && !this.controlsLocked) this.ai[i].update();
      f.ctrl.poll();
      f.inp.update(this.controlsLocked ? EMPTY_CTRL : f.ctrl, f.facing);
      if (f.hitstop > 0 || this.freeze > 0) f.inp.hold();
    }

    this.updatePhase();

    // super freeze: everything pauses except the activator's pose
    if (this.freeze > 0) {
      this.freeze--;
      const a = this.freezeWho;
      a.af += 1; a.blendT++;
      a.computePose(); a.updateChains();
      if (this.freeze % 2 === 0) this.fx.motes(a.x, a.y - 10, a.def.aura, 3, 20);
      this.fx.update();
      for (const f of this.p) f.tickVisual();
      this.updateBanners();
      if (this.freeze === 0) { a.startMove('U'); }
      return;
    }
    if (this.slowmo > 0) {
      this.slowmo--;
      if (this.slowmo % 3 !== 0) { this.fx.update(); this.updateBanners(); return; }
    }

    for (const f of this.p) {
      if (f.hitstop > 0) f.hitstop--;
      else f.tick();
    }
    for (const f of this.p) {
      f.computePose();
      if (f.hitstop <= 0) f.updateChains();
      f.tickVisual();
      if (f.pose.glow && this.frame % 2 === 0) this.fx.motes(f.x, f.y - 8, f.def.aura, 1, 16);
    }
    this.resolvePush();
    this.clampStage();

    for (const pr of this.projectiles) pr.update(this.fx);
    this.collide();
    this.projectiles = this.projectiles.filter(pr => !pr.dead);
    for (const f of this.p) if (f.projectile && f.projectile.dead) f.projectile = null;

    this.fx.update();
    this.updateCamera();
    this.updateBanners();
    if (this.shakeT > 0) this.shakeT--;
    if (this.flashA > 0) this.flashA = Math.max(0, this.flashA - 0.08);
    for (const c of this.comboShow) if (c.t > 0) c.t--;
    for (let i = 0; i < 2; i++) {
      const d = this.p[1 - i];
      if (d.comboHits > 0 && !['hitstun', 'airhit', 'ultheld', 'thrown', 'knockdown'].includes(d.state)) d.comboHits = 0;
    }
    if (this.mode === 'training') this.trainingUpdate();
  }

  updatePhase() {
    const [p1, p2] = this.p;
    switch (this.phase) {
      case 'intro':
        if (this.phaseT >= 70) { this.phase = 'announce'; this.phaseT = 0; }
        break;
      case 'announce':
        if (this.phaseT === 1) {
          Sfx.sting('round');
          for (const f of this.p) if (f.state === 'intro') f.setState('idle', 'idle', 8);
        }
        if (this.phaseT === 70) Sfx.sting('fight');
        if (this.phaseT >= 110) { this.phase = 'fight'; this.phaseT = 0; }
        break;
      case 'fight':
        if (this.maxTime > 0 && !this.roundOver) {
          if (++this.timerFrames >= 60) {
            this.timerFrames = 0;
            this.timer--;
            if (this.timer <= 0) { this.timer = 0; this.timeUp(); }
          }
        }
        break;
      case 'ko': {
        this.koT++;
        const loser = this.p.find(f => f.dead);
        const settled = this.p.every(f => !f.dead || f.state === 'ko') && this.p.every(f => f.dead || ['idle', 'crouch', 'walkF', 'walkB', 'guard', 'land', 'stand', 'blockstun', 'hitstun'].includes(f.state) || this.koT > 200);
        if (this.koT > 70 && settled) {
          this.phase = 'roundEnd'; this.phaseT = 0;
          for (const f of this.p) {
            if (!f.dead) {
              f.move = null; f.vx = 0;
              if (f.y >= 0) f.setState(this.winner === f ? 'win' : 'stand', this.winner === f ? 'victory' : 'idle', 8);
            }
          }
          if (this.p.every(f => !f.dead) && this.winner === null) { /* time-over draw */ }
          if (this.winner && this.winner.hp === this.winner.maxHp) this.banner('PERFECT', '#ffe04a', 90, 4);
          if (loser) { /* stays down */ }
        }
        break;
      }
      case 'roundEnd':
        for (const f of this.p) if (!f.dead && f.state !== 'win' && f.state !== 'stand' && f.grounded) {
          f.setState(this.winner === f ? 'win' : 'stand', this.winner === f ? 'victory' : 'idle', 8);
        }
        if (this.phaseT === 50) this.announceResult();
        if (this.phaseT >= 170) this.nextRound();
        break;
      case 'matchEnd':
        break;
    }
  }

  announceResult() {
    const [p1, p2] = this.p;
    if (this.matchWinner()) {
      const w = this.matchWinner();
      this.banner(w.def.name + ' WINS', '#ffffff', 999, 3);
      Sfx.sting('win');
    } else if (!this.winner) this.banner('DRAW', '#ffffff', 100, 4);
  }
  matchWinner() {
    const [p1, p2] = this.p;
    if (p1.wins >= 2 && p2.wins < 2) return p1;
    if (p2.wins >= 2 && p1.wins < 2) return p2;
    return null;
  }
  nextRound() {
    const mw = this.matchWinner();
    if (mw) {
      this.phase = 'matchEnd'; this.phaseT = 0;
      this.result = { winner: mw };
      return;
    }
    this.round++;
    this.banners.length = 0;
    this.startRound(false);
  }

  timeUp() {
    if (this.roundOver) return;
    const [p1, p2] = this.p;
    this.roundOver = true;
    const r1 = p1.hp / p1.maxHp, r2 = p2.hp / p2.maxHp;
    this.banner('TIME', '#ff5a5a', 80, 6);
    Sfx.ko();
    if (Math.abs(r1 - r2) < 0.001) this.awardRound(null);
    else this.awardRound(r1 > r2 ? p1 : p2);
    this.phase = 'ko'; this.koT = 40;
  }

  awardRound(w) {
    const [p1, p2] = this.p;
    this.winner = w;
    if (w) w.wins++;
    else if (p1.wins < 1 || p2.wins < 1) { p1.wins++; p2.wins++; }
    if (p1.wins >= 2 && p2.wins >= 2) { p1.wins = 1; p2.wins = 1; }
  }

  onKO(loser, att) {
    if (this.roundOver) return;
    this.roundOver = true;
    if (this.mode === 'training') return;
    const other = loser.opp;
    const double = other.hp <= 0;
    this.awardRound(double ? null : other);
    this.phase = 'ko'; this.koT = 0;
    this.slowmo = 75;
    this.flash('#ffffff', 0.9);
    this.shake(8, 24);
    this.banner('K.O.', '#ff3b3b', 120, 8);
    Sfx.ko();
  }

  // ---- super / cinematic -----------------------------------------------------------
  startSuperFreeze(f, frames) {
    this.freeze = frames; this.freezeWho = f;
    this.flash(f.def.aura, 0.6);
    this.fx.ring(f.x, f.y - 50, '#ffffff', 60, 22);
    this.fx.ring(f.x, f.y - 50, f.def.aura, 90, 30);
    Sfx.superStart();
    this.banner(f.moves.U.name, f.def.aura, 60, 2, f.side);
    this.top = f;
  }
  startCine(att, def) {
    const name = att.move.cine;
    const c = att.def.cine[name];
    att.state = 'ultcine'; att.st = 0; att.cine = c; att.vx = 0; att.released = false;
    att.move = null;
    att.setAnim(name, 1);
    def.state = 'ultheld'; def.st = 0; def.vx = 0; def.vy = 0; def.pushV = 0; def.move = null;
    if (def.y < 0) def.y = 0;
    def.setAnim('hitBody', 0);
    att.hitstop = def.hitstop = 10;
    this.flash('#ffffff', 0.7);
    this.shake(5, 12);
    Sfx.hit(2);
    this.fx.spark(def.x - att.facing * 6, def.y - 50, 'super', att.facing, att.def.aura);
    this.top = att;
  }
  // scripted hits (throws & cinematics)
  scriptHit(att, def, h, name, cine) {
    if (def.state !== 'thrown' && def.state !== 'ultheld') return;
    const final = h.release || h.final;
    const dmg = h.dmg;
    if (final) def.hp -= dmg; else def.hp = Math.max(1, def.hp - dmg);
    if (def.comboHits === 0) def.comboDmg = 0;
    def.comboHits++; def.comboDmg += dmg;
    this.registerCombo(att, def);
    def.flash = 4;
    att.gainMeter(cine ? 0 : 6); def.gainMeter(cine ? 0 : 4);
    const cy = def.y - 50 * def.k;
    const kind = h.spark || (dmg >= 60 ? 'heavy' : 'light');
    this.fx.spark(def.x - att.facing * 4, cy, kind, att.facing, kind === 'super' ? att.def.aura : null);
    this.fx.sweat(def.x, cy - 10, att.facing);
    Sfx.hit(kind === 'super' ? 2 : kind === 'heavy' ? 1 : 0);
    this.shake(kind === 'light' ? 2 : 5, kind === 'light' ? 5 : 12);
    if (h.quake) { this.fx.shock(def.x, 0, att.def.aura); this.shake(9, 22); this.flash('#ffffff', 0.5); }
    att.hitstop = def.hitstop = kind === 'super' ? 16 : kind === 'heavy' ? 9 : 5;
    if (h.react && !final) def.setAnim(h.react, 0);
    if (final) {
      att.released = true;
      const L = h.launch || [h.release.vx, h.release.vy];
      def.state = 'airhit'; def.st = 0;
      def.vx = L[0] * att.facing; def.vy = L[1];
      if (def.y >= 0) def.y = -1;
      def.kdOnLand = true; def.juggle = 3;
      def.setAnim(h.react === 'lie' ? 'lie' : 'airHit', 0);
      if (def.hp <= 0) { def.hp = 0; def.dead = true; this.onKO(def, att); }
      if (cine) this.flash(att.def.aura, 0.8);
    }
  }
  throwTech(att, def) {
    att.state = 'tech'; att.st = 0; att.setAnim('techBreak', 1); att.vx = 0;
    def.state = 'tech'; def.st = 0; def.setAnim('techBreak', 1); def.vx = 0; def.y = 0;
    def.x = att.x + att.facing * 34;
    att.pushV = -att.facing * 5; def.pushV = att.facing * 5;
    att.hitstop = def.hitstop = 8;
    this.fx.spark((att.x + def.x) / 2, -55, 'block', att.facing);
    this.fx.text((att.x + def.x) / 2, -100, 'TECH', '#8fe3ff', 40, 1);
    Sfx.tech();
  }

  spawnProjectile(f, spec) {
    const J = f.J;
    const hand = J[spec.from];
    let x = f.x + hand[0] * f.facing + f.facing * 10, y = f.y + hand[1];
    if (spec.ground) { x = f.x + f.facing * 34; y = -12; this.fx.shock(x, 0, spec.color); this.shake(3, 8); }
    const p = new Projectile(f, spec, x, y);
    this.projectiles.push(p);
    f.projectile = p;
    Sfx.proj(spec.kind);
  }

  // ---- collisions -------------------------------------------------------------------
  collide() {
    const hits = [];
    for (const a of this.p) {
      const d = a.opp;
      if (a.hitstop > 0 || !a.isActive()) continue;
      const hb = a.hitbox();
      for (const h of d.hurtboxes()) {
        if (overlap(hb, h)) {
          hits.push({ a, d, mv: a.move, cx: (Math.max(hb.x0, h.x0) + Math.min(hb.x1, h.x1)) / 2, cy: (Math.max(hb.y0, h.y0) + Math.min(hb.y1, h.y1)) / 2 });
          break;
        }
      }
    }
    for (const h of hits) this.resolveHit(h.a, h.d, h.mv, h.cx, h.cy, h.a.facing, h.a);

    // projectiles
    for (const pr of this.projectiles) {
      if (pr.dead || pr.dying) continue;
      for (const q of this.projectiles) {
        if (q === pr || q.dead || q.dying || q.owner === pr.owner) continue;
        if (overlap(pr.box(), q.box())) { pr.kill(this.fx); q.kill(this.fx); Sfx.hit(1); }
      }
      if (pr.dying) continue;
      const d = pr.owner.opp;
      const b = pr.box();
      for (const h of d.hurtboxes()) {
        if (overlap(b, h)) {
          const s = pr.spec;
          const mv = { dmg: s.dmg, chip: s.chip, stun: s.stun, bstun: s.bstun, stop: s.stop, push: s.push, meter: 6, level: s.ground ? 'mid' : 'mid', react: 'body', type: 'special', sfx: 'heavy' };
          this.resolveHit(pr.owner, d, mv, pr.x, pr.y, pr.facing, pr);
          pr.kill(this.fx);
          break;
        }
      }
    }
  }

  resolveHit(att, def, mv, cx, cy, dir, src) {
    const isProj = src !== att;
    if (!isProj) {
      att.hitDone = true; att.hitCount++; att.lastHitMf = att.mf; att.contact = true;
    }
    this.top = att;
    // super armor absorbs one hit
    if (def.state === 'attack' && def.move && def.move.armor && def.armorLeft > 0 &&
      def.mf >= def.move.armor[0] && def.mf <= def.move.armor[1] && mv.type !== 'super') {
      def.armorLeft--;
      def.hp = Math.max(1, def.hp - Math.round((mv.dmg || 0) * 0.5));
      def.flash = 6;
      if (!isProj) att.hitstop = 10;
      def.hitstop = 10;
      this.fx.spark(cx, cy, 'heavy', dir, def.def.aura);
      this.fx.text(def.x, def.y - 110, 'ARMOR', def.def.aura, 40);
      Sfx.hit(1);
      return;
    }
    const level = mv.level || 'mid';
    if (def.blockCheck(src, level)) {
      const crouch = def.inp.v < 0;
      def.state = 'blockstun'; def.st = 0; def.stun = mv.bstun || 10; def.vx = 0; def.move = null;
      def.setAnim(crouch ? 'crouchBlock' : 'block', 1);
      if (mv.chip) {
        def.hp -= mv.chip;
        if (def.hp <= 0) { def.hp = 0; def.dead = true; def.state = 'airhit'; def.vy = -6; def.vx = dir * 3; def.y = -1; def.kdOnLand = true; def.setAnim('airHit', 0); this.onKO(def, att); }
      }
      def.pushV = (mv.push || 3) * 1.15 * dir;
      const hs = Math.max(4, (mv.stop || 8) - 3);
      if (!isProj) att.hitstop = hs;
      def.hitstop = hs;
      att.gainMeter(Math.round((mv.meter || 4) * 0.4)); def.gainMeter(2);
      this.fx.spark(cx, cy, 'block', dir);
      Sfx.block();
      this.pushFromWall(att, def, dir, mv.push || 3);
      return;
    }
    if (!isProj) att.contactHit = true;
    if (mv.cine && !isProj) { this.startCine(att, def); return; }

    const counter = def.state === 'attack' && def.move && def.mf < def.move.startup + def.move.active && def.move.type !== 'super';
    const n = def.comboHits;
    const scale = mv.type === 'super' ? 1 : Math.max(0.3, n < 2 ? 1 : 1 - 0.12 * (n - 1));
    const dmg = Math.max(1, Math.round((mv.dmg || 0) * scale * (counter ? 1.2 : 1)));
    def.hp -= dmg;
    if (def.comboHits === 0) def.comboDmg = 0;
    def.comboHits++; def.comboDmg += dmg;
    this.registerCombo(att, def);
    att.gainMeter(mv.meter || 4);
    def.gainMeter(Math.round(dmg / 24));
    const wasCrouch = def.state === 'crouch' || (def.state === 'attack' && def.move && def.move.crouch) || def.animName === 'crouchBlock' || def.animName === 'hitCrouch';
    const airborne = def.y < 0;
    def.move = null; def.vx = 0;
    def.flash = 3;
    if (def.hp <= 0) {
      def.hp = 0; def.dead = true;
      def.state = 'airhit'; def.st = 0; def.vx = dir * 3.2; def.vy = -7; def.y = Math.min(def.y, -1);
      def.kdOnLand = true; def.setAnim('airHit', 0);
      this.onKO(def, att);
    } else if (mv.launch || airborne) {
      const L = mv.launch || [2.4, -4.6];
      def.state = 'airhit'; def.st = 0;
      def.vx = L[0] * dir; def.vy = L[1];
      if (def.y >= 0) def.y = -1;
      def.kdOnLand = !!(mv.kd || mv.launch || (mv.dmg || 0) >= 60 || def.juggle > 0);
      def.juggle++;
      def.setAnim('airHit', 0);
    } else {
      def.state = 'hitstun'; def.st = 0;
      def.stun = (mv.stun || 14) + (counter ? 6 : 0);
      const anim = wasCrouch ? 'hitCrouch' : (mv.react === 'body' ? 'hitBody' : 'hitHigh');
      def.setAnim(anim, 0, 20 / Math.max(8, def.stun));
      def.pushV = (mv.push || 3) * dir;
      this.pushFromWall(att, def, dir, mv.push || 3);
    }
    const hs = (mv.stop || 8) + (counter ? 3 : 0);
    if (!isProj) att.hitstop = hs;
    def.hitstop = hs;
    const heavy = (mv.dmg || 0) >= 60 || mv.type === 'special';
    this.fx.spark(cx, cy, heavy ? 'heavy' : 'light', dir, isProj ? src.spec.color : null);
    this.fx.sweat(cx, cy, dir);
    Sfx.hit(heavy ? 1 : 0);
    if (heavy) this.shake(3, 8);
    if (counter) {
      this.fx.text(att.x, att.y - 120, 'COUNTER', '#ffd14a', 45);
      this.flash('#ffffff', 0.25);
    }
  }

  // when the defender is cornered, the attacker gets pushed back instead
  pushFromWall(att, def, dir, push) {
    const L = Math.max(20, this.cam.x + 18), R = Math.min(STAGE_W - 20, this.cam.x + W - 18);
    if ((dir > 0 && def.x >= R - 4) || (dir < 0 && def.x <= L + 4)) {
      if (att.state === 'attack' && att.grounded) att.pushV = -dir * push * 1.1;
    }
  }

  registerCombo(att, def) {
    const c = this.comboShow[att.side];
    c.n = def.comboHits; c.dmg = def.comboDmg; c.t = 70;
  }

  // ---- spacing ---------------------------------------------------------------------------
  resolvePush() {
    const [a, b] = this.p;
    const skip = s => s === 'thrown' || s === 'ultheld' || s === 'ultcine' || s === 'throw';
    if (skip(a.state) || skip(b.state)) return;
    const aTop = a.y - 72 * a.k, bTop = b.y - 72 * b.k;
    if (a.y < bTop + 18 || b.y < aTop + 18) return;
    const minD = a.pushHalf() + b.pushHalf();
    const dx = b.x - a.x;
    if (Math.abs(dx) >= minD) return;
    let s = Math.sign(dx);
    if (s === 0) s = a.facing;
    const over = minD - Math.abs(dx);
    const aAir = a.y < 0, bAir = b.y < 0;
    const wa = aAir && !bAir ? 0.8 : !aAir && bAir ? 0.2 : 0.5;
    a.x -= s * over * wa; b.x += s * over * (1 - wa);
  }
  clampStage() {
    const [a, b] = this.p;
    const mid = (a.x + b.x) / 2;
    const cx = clamp(mid - W / 2, 0, STAGE_W - W);
    const L = Math.max(20, cx + 18), R = Math.min(STAGE_W - 20, cx + W - 18);
    for (const f of this.p) {
      if (f.x < L) f.x = L;
      if (f.x > R) f.x = R;
    }
  }
  updateCamera() {
    const [a, b] = this.p;
    const mid = (a.x + b.x) / 2;
    const tx = clamp(mid - W / 2, 0, STAGE_W - W);
    this.cam.x += (tx - this.cam.x) * 0.5;
    if (Math.abs(tx - this.cam.x) < 0.05) this.cam.x = tx;
  }
  shake(amt, t) { if (amt >= this.shakeAmt || this.shakeT <= 0) { this.shakeAmt = amt; this.shakeT = t; } }
  flash(col, a) { this.flashCol = col; this.flashA = Math.max(this.flashA, a); }
  banner(text, color, life, scale, side) {
    this.banners.push({ text, color, life, t: 0, scale, side });
  }
  updateBanners() {
    for (const b of this.banners) b.t++;
    this.banners = this.banners.filter(b => b.t < b.life);
  }

  // ---- training --------------------------------------------------------------------------
  trainingUpdate() {
    for (const f of this.p) {
      f.meter = 100;
      if (f.comboHits === 0 && NEUTRAL_STATES.has(f.state) && f.hp < f.maxHp) {
        f.idleT = (f.idleT || 0) + 1;
        if (f.idleT > 50) { f.hp = f.maxHp; f.hpTrail = f.maxHp; f.idleT = 0; }
      } else f.idleT = 0;
      if (f.hp <= 0) { f.hp = 1; }
      if (f.dead) { f.dead = false; }
    }
    this.roundOver = false;
  }

  // ---- rendering ---------------------------------------------------------------------------
  render(ctx) {
    const cam = { x: Math.round(this.cam.x), y: 0 };
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      const a = this.shakeAmt * (this.shakeT / 24 + 0.3);
      sx = Math.round(rand(-a, a)); sy = Math.round(rand(-a, a) * 0.6);
    }
    ctx.save();
    ctx.translate(sx, sy);
    this.stage.draw(ctx, cam);
    const dark = this.freeze > 0 || this.p.some(f => f.state === 'ultcine');
    if (dark) {
      ctx.fillStyle = 'rgba(8,4,24,0.72)';
      ctx.fillRect(-10, -10, W + 20, H + 20);
      // speed streaks
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 14; i++) {
        const y = (i * 37 + this.frame * 7) % H;
        ctx.fillRect(((i * 91 + this.frame * 23) % (W + 120)) - 60, y, 60 + (i % 3) * 30, 1);
      }
    }
    // shadows
    for (const f of this.p) {
      const h = Math.min(1, -f.y / 120);
      const w = Math.round((26 - h * 10) * f.k);
      ctx.fillStyle = 'rgba(10,5,25,0.45)';
      const x = Math.round(f.x - cam.x), y = GROUND_Y + 1;
      ctx.fillRect(x - w / 2, y - 1, w, 3);
      ctx.fillRect(x - w / 2 + 3, y - 2, w - 6, 5);
    }
    const order = this.top === this.p[0] ? [this.p[1], this.p[0]] : [this.p[0], this.p[1]];
    for (const f of order) f.render(ctx, cam);
    for (const pr of this.projectiles) pr.draw(ctx, cam);
    this.fx.draw(ctx, cam);
    this.stage.drawFront(ctx, cam);
    ctx.restore();
    if (this.flashA > 0) {
      ctx.globalAlpha = this.flashA;
      ctx.fillStyle = this.flashCol;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    HUD.draw(ctx, this);
  }
}
