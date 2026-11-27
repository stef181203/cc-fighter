'use strict';
// ---------------------------------------------------------------------------
// HUD: health, timer, rounds, ultra meter, combo counter, announcements
// ---------------------------------------------------------------------------
const GOLD_GRAD = ['#fff6c8', '#ffe27a', '#ffd04a', '#ffb52e', '#ff9a2a', '#f07a22', '#d85a1a'];
const RED_GRAD = ['#ffd0c0', '#ff9a8a', '#ff6a5a', '#ff3b3b', '#e02a3a', '#b81a3a', '#8a0f30'];
const ICE_GRAD = ['#ffffff', '#e0f8ff', '#b8ecff', '#8adcff', '#5cc4ff', '#3a9cf0', '#2a70d0'];

const HUD = {
  draw(ctx, m) {
    const [p1, p2] = m.p;
    const t = m.frame;
    // --- health bars
    const by = 10, bh = 8, bw = 188;
    this.healthBar(ctx, 24, by, bw, bh, p1, true, t);
    this.healthBar(ctx, W - 24 - bw, by, bw, bh, p2, false, t);
    // names
    Font.draw(ctx, p1.def.name, 24, by + bh + 4, { color: '#ffffff', outline: '#1a1033' });
    Font.draw(ctx, p2.def.name, W - 24, by + bh + 4, { color: '#ffffff', outline: '#1a1033', align: 'right' });
    // timer box
    ctx.fillStyle = '#1a1033';
    ctx.fillRect(W / 2 - 15, 4, 30, 21);
    ctx.fillStyle = '#3a2a5a';
    ctx.fillRect(W / 2 - 14, 5, 28, 19);
    const tstr = m.maxTime > 0 ? String(Math.max(0, m.timer)).padStart(2, '0') : '--';
    const low = m.maxTime > 0 && m.timer <= 10 && t % 30 < 15;
    Font.draw(ctx, tstr, W / 2, 8, { color: low ? RED_GRAD : GOLD_GRAD, scale: 2, align: 'center', outline: '#1a1033' });
    // round markers
    if (m.mode !== 'training') {
      for (let i = 0; i < 2; i++) {
        this.marker(ctx, W / 2 - 26 - i * 10, by + bh + 5, p1.wins > i, t);
        this.marker(ctx, W / 2 + 20 + i * 10, by + bh + 5, p2.wins > i, t);
      }
    }
    // --- ultra meters
    this.meter(ctx, 24, H - 13, 112, p1, true, t);
    this.meter(ctx, W - 24 - 112, H - 13, 112, p2, false, t);
    // --- combo counters
    for (let i = 0; i < 2; i++) {
      const c = m.comboShow[i];
      if (c.t > 0 && c.n >= 2) {
        const x = i === 0 ? 24 : W - 24;
        const pop = c.t > 64 ? 1 : 0;
        const align = i === 0 ? 'left' : 'right';
        if (c.t > 8 || t % 2) {
          Font.draw(ctx, c.n + ' HITS', x, 46 - pop, { color: GOLD_GRAD, scale: 2, align, outline: '#1a1033' });
          Font.draw(ctx, c.dmg + ' DMG', x, 64, { color: '#ffffff', align, outline: '#1a1033' });
        }
      }
    }
    // --- banners
    for (const b of m.banners) this.banner(ctx, b, m);
    // --- phase announcements
    if (m.phase === 'announce') {
      const pt = m.phaseT;
      if (pt < 66) {
        const final = p1.wins === 1 && p2.wins === 1;
        const str = final ? 'FINAL ROUND' : 'ROUND ' + m.round;
        const slide = Ease.outCubic(Math.min(1, pt / 14));
        const x = W / 2 + (1 - slide) * -200;
        if (pt < 58 || pt % 2) this.bigText(ctx, str, x, 104, 4, GOLD_GRAD);
      } else {
        const ft = pt - 66;
        const sc = ft < 4 ? 9 - ft : 6;
        if (ft < 40 || ft % 2) this.bigText(ctx, 'FIGHT!', W / 2, 108 - (sc - 6) * 4, sc, RED_GRAD);
      }
    }
    if (m.mode === 'training') {
      Font.draw(ctx, 'TRAINING', W / 2, 30, { color: '#8fe3ff', align: 'center', outline: '#1a1033' });
      Font.draw(ctx, 'DUMMY: ' + m.trainingDummy.toUpperCase(), W / 2, 40, { color: '#ffffff', align: 'center', outline: '#1a1033' });
    }
  },

  bigText(ctx, str, x, y, scale, grad) {
    Font.draw(ctx, str, x, y, { color: grad, scale, align: 'center', outline: '#1a1033', outlineW: Math.max(2, Math.floor(scale / 2)) });
  },

  healthBar(ctx, x, y, w, h, f, left, t) {
    ctx.fillStyle = '#1a1033';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#c9a65a';
    ctx.fillRect(x - 1, y - 1, w + 2, 1); ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillStyle = '#3b1838';
    ctx.fillRect(x, y, w, h);
    const r = clamp(f.hp / f.maxHp, 0, 1), rt = clamp(f.hpTrail / f.maxHp, 0, 1);
    const fw = Math.round(w * r), tw = Math.round(w * rt);
    // bars are anchored at the center (near the timer)
    const fx = left ? x + w - fw : x, tx = left ? x + w - tw : x;
    ctx.fillStyle = '#ff3b3b';
    ctx.fillRect(tx, y, tw, h);
    const danger = r < 0.25;
    const pulse = danger && (t % 20 < 10);
    ctx.fillStyle = pulse ? '#ff8a3a' : '#ffcf3a';
    ctx.fillRect(fx, y, fw, h);
    ctx.fillStyle = pulse ? '#ffc08a' : '#fff1a0';
    ctx.fillRect(fx, y, fw, 2);
    ctx.fillStyle = pulse ? '#d0541a' : '#e09a1a';
    ctx.fillRect(fx, y + h - 2, fw, 2);
    // segment ticks
    ctx.fillStyle = 'rgba(26,16,51,0.35)';
    for (let i = 1; i < 10; i++) ctx.fillRect(x + Math.round(w * i / 10), y + 2, 1, h - 4);
  },

  marker(ctx, x, y, on, t) {
    ctx.fillStyle = '#1a1033';
    ctx.fillRect(x - 1, y - 1, 8, 8);
    ctx.fillStyle = on ? (t % 40 < 20 ? '#ffe27a' : '#ffcf3a') : '#3b2a55';
    ctx.fillRect(x, y, 6, 6);
    if (on) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(x + 1, y + 1, 2, 2); }
  },

  meter(ctx, x, y, w, f, left, t) {
    const h = 6;
    const full = f.meter >= 100;
    ctx.fillStyle = '#1a1033';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#251a40';
    ctx.fillRect(x, y, w, h);
    const fw = Math.round(w * f.meter / 100);
    const col = f.def.aura;
    const fx = left ? x : x + w - fw;
    ctx.fillStyle = full ? (t % 10 < 5 ? '#ffffff' : col) : shade(col, -0.25);
    ctx.fillRect(fx, y, fw, h);
    ctx.fillStyle = full ? '#ffffff' : col;
    ctx.fillRect(fx, y, fw, 2);
    // label
    const label = full ? 'ULTRA MAX!' : 'ULTRA';
    const lx = left ? x : x + w;
    if (!full || t % 20 < 14) Font.draw(ctx, label, lx, y - 10, { color: full ? GOLD_GRAD : '#c8c0e8', align: left ? 'left' : 'right', outline: '#1a1033' });
    if (full && t % 6 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(fx + ((t * 7) % Math.max(1, fw)), y - 1, 2, 1);
    }
  },

  banner(ctx, b, m) {
    const u = b.t;
    if (b.side !== undefined) {
      // super move name: slides in on the user's side
      const slide = Ease.outCubic(Math.min(1, u / 10));
      const left = b.side === 0;
      const y = 78;
      const bw = Font.width(b.text, 2) + 30;
      const x = left ? -bw + slide * (bw + 10) : W - slide * (bw + 10);
      ctx.fillStyle = 'rgba(10,5,30,0.8)';
      ctx.fillRect(Math.round(x), y - 6, bw, 26);
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(x), y - 6, bw, 2); ctx.fillRect(Math.round(x), y + 18, bw, 2);
      Font.draw(ctx, b.text, Math.round(x + 15), y + 1, { color: ['#ffffff', '#ffffff', b.color, b.color, shade(b.color, -0.2), shade(b.color, -0.3), shade(b.color, -0.4)], scale: 2, outline: '#1a1033' });
      return;
    }
    const sc = b.scale;
    const pop = u < 6 ? sc + (6 - u) : sc;
    const grad = b.color === '#ff3b3b' ? RED_GRAD : b.color === '#ffffff' ? ICE_GRAD : GOLD_GRAD;
    if (b.text === 'PERFECT') { this.bigText(ctx, b.text, W / 2, 150, Math.round(pop), GOLD_GRAD); return; }
    this.bigText(ctx, b.text, W / 2, 100 - Math.round((pop - sc) * 3), Math.round(pop), grad);
  },
};
