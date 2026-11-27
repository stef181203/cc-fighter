// Mechanics tests: drives fighters with scripted inputs and checks results.
// Usage: node tools/test.js
const vm = require('vm');
const ctx = require('./load.js');

const code = `
(function () {
  const results = [];
  function setup(a, b, gap = 60) {
    const s1 = { held: {}, pressed: {} }, s2 = { held: {}, pressed: {} };
    const c1 = new Controller(null, null), c2 = new Controller(null, null);
    c1.ai = s1; c2.ai = s2;
    const m = new Match({ p1: CHARS[a], p2: CHARS[b], mode: 'training', stage: 'temple', ctrl1: c1, ctrl2: c2 });
    m.p[0].x = 400; m.p[1].x = 400 + gap;
    m.p[0].meter = 0; m.p[1].meter = 0;
    m.trainingUpdate = () => {};
    return { m, s1, s2, p1: m.p[0], p2: m.p[1] };
  }
  // press buttons on given frame, hold dirs (world-space: left/right/up/down)
  function run(T, script, frames) {
    const log = [];
    for (let f = 0; f < frames; f++) {
      const ev = script[f];
      if (ev) {
        if (ev.h1) T.s1.held = ev.h1;
        if (ev.p1) for (const b of ev.p1) T.s1.pressed[b] = true;
        if (ev.h2) T.s2.held = ev.h2;
        if (ev.p2) for (const b of ev.p2) T.s2.pressed[b] = true;
      }
      T.m.step();
      log.push(T.p1.state + ':' + (T.p1.mvId || '') + '|' + T.p2.state);
    }
    return log;
  }
  function check(name, cond, info) { results.push((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  -> ' + info)); }
  const moves = log => [...new Set(log.map(l => l.split('|')[0]).filter(s => s.startsWith('attack:')).map(s => s.slice(7)))];

  for (const ch of ['kira', 'torvald']) {
    // 1. light chain x3 then special cancel, with mashing every 5 frames
    let T = setup(ch, 'kira', 55);
    const sc = {};
    for (let i = 0; i < 8; i++) sc[i * 5] = { p1: ['L'] };
    for (let i = 0; i < 6; i++) sc[40 + i * 4] = { p1: ['S'], h1: { right: true } };
    let maxC = 0; const st0 = T.m.step.bind(T.m); T.m.step = () => { st0(); maxC = Math.max(maxC, T.m.comboShow[0].n); };
    let log = run(T, sc, 160);
    check(ch + ' chain L1>L2>L3', ['L1', 'L2', 'L3'].every(x => moves(log).includes(x)), moves(log));
    check(ch + ' chain combo >= 4 hits', maxC >= 4, 'combo ' + maxC);

    // 2. jab -> special cancel on hit
    T = setup(ch, 'kira', 50);
    log = run(T, { 0: { p1: ['L'] }, 8: { p1: ['S'], h1: { right: true } } }, 120);
    check(ch + ' jab -> rush cancel', moves(log).includes('rush') && T.m.comboShow[0].n >= 2, moves(log) + ' combo ' + T.m.comboShow[0].n);

    // 3. specials from neutral
    for (const [held, id] of [[{}, 'proj'], [{ right: true }, 'rush'], [{ down: true }, 'rise']]) {
      T = setup(ch, 'kira', 150);
      log = run(T, { 0: { h1: held, p1: ['S'] }, 3: { h1: {} } }, 90);
      check(ch + ' S special ' + id, moves(log).includes(id), moves(log));
    }
    // 4. motion input fireball: down, down-forward, forward + L
    T = setup(ch, 'kira', 200);
    log = run(T, { 0: { h1: { down: true } }, 3: { h1: { down: true, right: true } }, 6: { h1: { right: true } }, 7: { p1: ['L'] }, 9: { h1: {} } }, 60);
    check(ch + ' motion 236+L = proj', moves(log).includes('proj'), moves(log));
    T = setup(ch, 'kira', 200);
    log = run(T, { 0: { h1: { right: true } }, 3: { h1: { down: true } }, 6: { h1: { down: true, right: true } }, 8: { p1: ['H'] }, 10: { h1: {} } }, 60);
    check(ch + ' motion 623+H = rise', moves(log).includes('rise'), moves(log));

    // 5. throw
    T = setup(ch, 'kira', 40);
    log = run(T, { 0: { p1: ['L', 'H'] } }, 90);
    check(ch + ' throw connects', log.some(l => l.startsWith('throw')), log.slice(0, 5));
    check(ch + ' throw damages', T.p2.hp < T.p2.maxHp, T.p2.hp);
    // 6. throw tech
    T = setup(ch, 'kira', 40);
    log = run(T, { 0: { p1: ['L', 'H'] }, 3: { p2: ['L', 'H'] } }, 40);
    check(ch + ' throw tech', log.some(l => l.startsWith('tech')), log.slice(0, 8));

    // 7. blocking: P2 holds back (right, since P2 faces left) while P1 attacks
    T = setup(ch, 'kira', 50);
    T.s2.held = { right: true };
    log = run(T, { 0: { p1: ['H'] } }, 40);
    check(ch + ' standing block sH', log.some(l => l.endsWith('blockstun')) && T.p2.hp === T.p2.maxHp, log.filter((l, i) => i % 4 === 0).slice(0, 8));
    T = setup(ch, 'kira', 50);
    T.s2.held = { right: true };
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] } }, 40);
    check(ch + ' standing guard loses to sweep', T.p2.hp < T.p2.maxHp, T.p2.hp);
    T = setup(ch, 'kira', 50);
    T.s2.held = { right: true, down: true };
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] } }, 40);
    check(ch + ' crouch block sweep', T.p2.hp === T.p2.maxHp, T.p2.hp);
    T = setup(ch, 'kira', 50);
    T.s2.held = { right: true, down: true };
    log = run(T, { 0: { h1: { right: true }, p1: ['H'] } }, 60);
    check(ch + ' overhead beats crouch block', T.p2.hp < T.p2.maxHp, T.p2.hp + ' ' + moves(log));

    // 8. ultimate
    T = setup(ch, 'kira', 70);
    T.p1.meter = 100;
    log = run(T, { 0: { p1: ['U'] } }, 260);
    check(ch + ' ultimate cinematic', log.some(l => l.startsWith('ultcine')), [...new Set(log.map(l => l.split('|')[0]))]);
    check(ch + ' ultimate damage', T.p2.maxHp - T.p2.hp >= 300, T.p2.maxHp - T.p2.hp);
    check(ch + ' ultimate recovers', T.p1.state === 'idle', T.p1.state);
    // ultimate as combo ender
    T = setup(ch, 'kira', 50);
    T.p1.meter = 100;
    log = run(T, { 0: { p1: ['L'] }, 7: { p1: ['U'] } }, 260);
    check(ch + ' jab -> ultimate cancel', log.some(l => l.startsWith('ultcine')), [...new Set(log.map(l => l.split('|')[0]))]);

    // 9. jump-in attack hits standing opponent
    T = setup(ch, 'kira', 120);
    log = run(T, { 0: { h1: { up: true, right: true } }, 4: { h1: {} }, 22: { p1: ['H'] } }, 80);
    check(ch + ' jump-in hits', T.p2.hp < T.p2.maxHp, T.p2.hp + ' ' + moves(log));
    // 10. dash
    T = setup(ch, 'kira', 200);
    const x0 = T.p1.x;
    log = run(T, { 0: { h1: { right: true } }, 2: { h1: {} }, 4: { h1: { right: true } }, 6: { h1: {} } }, 30);
    check(ch + ' forward dash', log.some(l => l.startsWith('dash')) && T.p1.x - x0 > 40, T.p1.x - x0);
    // 11. anti-air rise beats jump-in
    T = setup(ch, 'kira', 110);
    log = run(T, { 0: { h2: { up: true, left: true } }, 4: { h2: {} }, 24: { h1: { down: true }, p1: ['S'] }, 26: { h1: {} } }, 80);
    check(ch + ' anti-air rise', T.p2.hp < T.p2.maxHp, T.p2.hp);
  }

  // 12. fuzz: random mashing by both players, no stuck states / NaN
  let worst = 0, worstState = '';
  for (let r = 0; r < 4; r++) {
    const T = setup(r % 2 ? 'kira' : 'torvald', r < 2 ? 'kira' : 'torvald', 80);
    T.m.trainingUpdate = Match.prototype.trainingUpdate;
    const dirs = [{}, { left: true }, { right: true }, { up: true }, { down: true }, { down: true, right: true }, { down: true, left: true }, { up: true, right: true }];
    const stuck = [0, 0];
    for (let f = 0; f < 20000; f++) {
      if (Math.random() < 0.15) T.s1.held = pick(dirs);
      if (Math.random() < 0.15) T.s2.held = pick(dirs);
      for (const b of BTN) { if (Math.random() < 0.05) T.s1.pressed[b] = true; if (Math.random() < 0.05) T.s2.pressed[b] = true; }
      T.m.step();
      T.m.p.forEach((p, k) => {
        if (!isFinite(p.x + p.y)) throw new Error('NaN');
        if (p.st > worst && !['idle', 'crouch', 'walkF', 'walkB', 'guard'].includes(p.state)) { worst = p.st; worstState = p.state + ':' + p.mvId; }
      });
    }
  }
  check('fuzz: no state stuck > 240 frames', worst < 240, worst + ' ' + worstState);
  return results.join('\\n');
})()`;
const out = vm.runInContext(code, ctx);
console.log(out);
const fails = out.split('\n').filter(l => l.startsWith('FAIL')).length;
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
