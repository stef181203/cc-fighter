'use strict';
// ---------------------------------------------------------------------------
// HUD: portraits, health, timer, rounds, ultra meter, combos, announcements
// ---------------------------------------------------------------------------
const HUD = {
  draw(ctx, m) {
    const [p1, p2] = m.p;
    const t = m.frame;
    const ink = THEME.ink;
    // portraits
    Portraits.draw(ctx, p1.def, p1.palIdx, 6, 5, 26, { expr: p1.expression() === 'pain' ? 'pain' : 'neutral', border: p1.def.team.color });
    Portraits.draw(ctx, p2.def, p2.palIdx, W - 32, 5, 26, { flip: true, expr: p2.expression() === 'pain' ? 'pain' : 'neutral', border: p2.def.team.color });
    // health bars
    const by = 8, bh = 9, bw = 176;
    this.healthBar(ctx, 38, by, bw, bh, p1, true, t);
    this.healthBar(ctx, W - 38 - bw, by, bw, bh, p2, false, t);
    Font.draw(ctx, p1.def.name, 38, by + bh + 4, { color: p1.def.team.color, outline: ink });
    Font.draw(ctx, p2.def.name, W - 38, by + bh + 4, { color: p2.def.team.color, outline: ink, align: 'right' });
    // timer
    ctx.fillStyle = ink; ctx.fillRect(W / 2 - 15, 3, 30, 22);
    ctx.fillStyle = THEME.panel; ctx.fillRect(W / 2 - 14, 4, 28, 20);
    ctx.fillStyle = THEME.line; ctx.fillRect(W / 2 - 14, 4, 28, 1);
    const tstr = m.maxTime > 0 ? String(Math.max(0, m.timer)).padStart(2, '0') : '--';
    const low = m.maxTime > 0 && m.timer <= 10 && t % 30 < 15;
    Font.draw(ctx, tstr, W / 2, 8, { color: low ? GRAD.red : GRAD.white, scale: 2, align: 'center', outline: ink });
    if (m.mode !== 'training') {
      for (let i = 0; i < 2; i++) {
        this.marker(ctx, W / 2 - 26 - i * 10, by + bh + 5, p1.wins > i, t);
        this.marker(ctx, W / 2 + 20 + i * 10, by + bh + 5, p2.wins > i, t);
      }
    }
    // ultra meters
    this.meter(ctx, 24, H - 13, 112, p1, true, t);
    this.meter(ctx, W - 24 - 112, H - 13, 112, p2, false, t);
    // combo counters
    for (let i = 0; i < 2; i++) {
      const c = m.comboShow[i];
      if (c.t > 0 && c.n >= 2 && (c.t > 8 || t % 2)) {
        const x = i === 0 ? 10 : W - 10, align = i === 0 ? 'left' : 'right';
        Font.draw(ctx, c.n + ' HITS', x, 46 - (c.t > 64 ? 1 : 0), { color: GRAD.green, scale: 2, align, outline: ink });
        Font.draw(ctx, c.dmg + ' DMG', x, 64, { color: THEME.white, align, outline: ink });
      }
    }
    if (m.cutin) this.cutin(ctx, m.cutin);
    for (const b of m.banners) this.banner(ctx, b);
    if (m.phase === 'announce') {
      const pt = m.phaseT;
      if (pt < 66) {
        const final = p1.wins === 1 && p2.wins === 1;
        const str = final ? 'FINAL ROUND' : 'ROUND ' + m.round;
        const x = W / 2 + (1 - Ease.outCubic(Math.min(1, pt / 14))) * -200;
        if (pt < 58 || pt % 2) this.bigText(ctx, str, x, 104, 4, GRAD.title);
      } else {
        const ft = pt - 66;
        const sc = ft < 4 ? 9 - ft : 6;
        if (ft < 40 || ft % 2) this.bigText(ctx, 'FIGHT!', W / 2, 108 - (sc - 6) * 4, sc, GRAD.lime);
      }
    }
    if (m.mode === 'training') {
      Font.draw(ctx, 'TRAINING', W / 2, 30, { color: THEME.mint, align: 'center', outline: ink });
      Font.draw(ctx, 'DUMMY: ' + m.trainingDummy.toUpperCase(), W / 2, 40, { color: THEME.white, align: 'center', outline: ink });
    }
  },

  bigText(ctx, str, x, y, scale, grad) {
    Font.draw(ctx, str, x, y, { color: grad, scale, align: 'center', outline: THEME.ink, outlineW: Math.max(2, Math.floor(scale / 2)) });
  },

  healthBar(ctx, x, y, w, h, f, left, t) {
    ctx.fillStyle = THEME.ink; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = THEME.line; ctx.fillRect(x - 1, y - 1, w + 2, 1); ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillStyle = '#16261e'; ctx.fillRect(x, y, w, h);
    const r = clamp(f.hp / f.maxHp, 0, 1), rt = clamp(f.hpTrail / f.maxHp, 0, 1);
    const fw = Math.round(w * r), tw = Math.round(w * rt);
    const fx = left ? x + w - fw : x, tx = left ? x + w - tw : x;   // anchored at the center
    ctx.fillStyle = '#e8463a'; ctx.fillRect(tx, y, tw, h);
    const pulse = r < 0.25 && t % 20 < 10;
    ctx.fillStyle = pulse ? '#ffd75e' : '#86dc56'; ctx.fillRect(fx, y, fw, h);
    ctx.fillStyle = pulse ? '#fff1b0' : '#d4ffb0'; ctx.fillRect(fx, y, fw, 2);
    ctx.fillStyle = pulse ? '#d89a2a' : '#3f9a3a'; ctx.fillRect(fx, y + h - 2, fw, 2);
    ctx.fillStyle = 'rgba(3,16,10,0.35)';
    for (let i = 1; i < 10; i++) ctx.fillRect(x + Math.round(w * i / 10), y + 2, 1, h - 4);
  },

  marker(ctx, x, y, on, t) {
    ctx.fillStyle = THEME.ink; ctx.fillRect(x - 1, y - 1, 8, 8);
    ctx.fillStyle = on ? (t % 40 < 20 ? '#a6f2b9' : '#79e096') : '#1c3a2c';
    ctx.fillRect(x, y, 6, 6);
    if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 1, 2, 2); }
  },

  meter(ctx, x, y, w, f, left, t) {
    const h = 6, full = f.meter >= 100;
    ctx.fillStyle = THEME.ink; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#10241c'; ctx.fillRect(x, y, w, h);
    for (let i = 1; i < 4; i++) { ctx.fillStyle = THEME.panel2; ctx.fillRect(x + Math.round(w * i / 4), y, 1, h); }
    const fw = Math.round(w * f.meter / 100);
    const fx = left ? x : x + w - fw;
    ctx.fillStyle = full ? (t % 10 < 5 ? '#ffffff' : THEME.blue) : THEME.blueDeep;
    ctx.fillRect(fx, y, fw, h);
    ctx.fillStyle = full ? '#ffffff' : THEME.blue;
    ctx.fillRect(fx, y, fw, 2);
    const label = full ? 'ULTRA MAX!' : 'ULTRA';
    if (!full || t % 20 < 14) Font.draw(ctx, label, left ? x : x + w, y - 10, { color: full ? GRAD.blue : THEME.mist, align: left ? 'left' : 'right', outline: THEME.ink });
  },

  // ultimate cut-in: portrait + move name sweeping across
  cutin(ctx, c) {
    const f = c.f, left = f.side === 0;
    const u = Ease.outCubic(Math.min(1, c.t / 10));
    const out = c.t > 44 ? Ease.in(Math.min(1, (c.t - 44) / 8)) : 0;
    const y = 64, h = 74;
    const slide = (1 - u) * W * (left ? -1 : 1) + out * W * (left ? 1 : -1);
    ctx.save();
    ctx.translate(Math.round(slide), 0);
    ctx.fillStyle = 'rgba(3,16,10,0.88)'; ctx.fillRect(0, y, W, h);
    ctx.fillStyle = f.def.aura; ctx.fillRect(0, y, W, 2); ctx.fillRect(0, y + h - 2, W, 2);
    ctx.fillStyle = rgba(f.def.aura, 0.15);
    for (let i = 0; i < 8; i++) ctx.fillRect(((i * 70 + c.t * 14) % (W + 60)) - 60, y + 6 + i * 8, 50, 2);
    const px = left ? 26 : W - 26 - 64;
    Portraits.draw(ctx, f.def, f.palIdx, px, y + 5, 64, { flip: !left, expr: 'angry', bg: shade(f.def.team.color, -0.78), border: f.def.team.color });
    const tx = left ? 104 : W - 104, al = left ? 'left' : 'right';
    Font.draw(ctx, f.def.name, tx, y + 14, { color: THEME.mist, align: al, outline: THEME.ink, scale: 1 });
    const grad = ['#ffffff', '#ffffff', shade(f.def.aura, 0.4), f.def.aura, f.def.aura, shade(f.def.aura, -0.25), shade(f.def.aura, -0.45)];
    Font.draw(ctx, f.moves.ult.name, tx, y + 30, { color: grad, align: al, outline: THEME.ink, scale: 3, outlineW: 2 });
    ctx.restore();
  },

  banner(ctx, b) {
    const u = b.t, sc = b.scale;
    const pop = u < 6 ? sc + (6 - u) : sc;
    const grad = b.style === 'red' ? GRAD.red : b.style === 'white' ? GRAD.white : b.style === 'gold' ? GRAD.lime : GRAD.title;
    if (b.text === 'PERFECT') { this.bigText(ctx, b.text, W / 2, 150, Math.round(pop), GRAD.lime); return; }
    this.bigText(ctx, b.text, W / 2, 100 - Math.round((pop - sc) * 3), Math.round(pop), grad);
  },
};
