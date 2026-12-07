// Mechanics tests: drives fighters with scripted inputs and checks results.
// Usage: node tools/test.js
const vm = require('vm');
const ctx = require('./load.js');

const code = `
(function (UNLOCK_PW) {
  const results = [];
  function setup(a, b, gap = 60, wall = false) {
    const s1 = { held: {}, pressed: {} }, s2 = { held: {}, pressed: {} };
    const c1 = new Controller(null, null), c2 = new Controller(null, null);
    c1.ai = s1; c2.ai = s2;
    const m = new Match({ p1: CHARS[a], p2: CHARS[b], mode: 'training', stage: 'temple', ctrl1: c1, ctrl2: c2 });
    m.p[0].x = wall ? 858 - gap : 400; m.p[1].x = wall ? 858 : 400 + gap;
    if (wall) m.cam.x = STAGE_W - W;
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

  for (const ch of CHAR_LIST) {
    // 1. light chain x3 then special cancel, with mashing every 5 frames
    let T = setup(ch, 'sheva', 55);
    const sc = {};
    for (let i = 0; i < 8; i++) sc[i * 5] = { p1: ['L'] };
    for (let i = 0; i < 6; i++) sc[40 + i * 4] = { p1: ['S'], h1: { right: true } };
    let maxC = 0; const st0 = T.m.step.bind(T.m); T.m.step = () => { st0(); maxC = Math.max(maxC, T.m.comboShow[0].n); };
    let log = run(T, sc, 160);
    check(ch + ' chain L1>L2>L3', ['L1', 'L2', 'L3'].every(x => moves(log).includes(x)), moves(log));
    check(ch + ' chain combo >= 4 hits', maxC >= 4, 'combo ' + maxC);

    // 2. jab -> special cancel on hit
    T = setup(ch, 'sheva', 50);
    log = run(T, { 0: { p1: ['L'] }, 8: { p1: ['S'], h1: { right: true } } }, 120);
    check(ch + ' jab -> rush cancel', moves(log).includes('rush') && T.m.comboShow[0].n >= 2, moves(log) + ' combo ' + T.m.comboShow[0].n);

    // 3. specials from neutral
    for (const [held, id] of [[{}, 'proj'], [{ right: true }, 'rush'], [{ down: true }, 'rise']]) {
      T = setup(ch, 'sheva', 150);
      log = run(T, { 0: { h1: held, p1: ['S'] }, 3: { h1: {} } }, 90);
      check(ch + ' S special ' + id, moves(log).includes(id), moves(log));
    }
    // 4. motion input fireball: down, down-forward, forward + L
    T = setup(ch, 'sheva', 200);
    log = run(T, { 0: { h1: { down: true } }, 3: { h1: { down: true, right: true } }, 6: { h1: { right: true } }, 7: { p1: ['L'] }, 9: { h1: {} } }, 60);
    check(ch + ' motion 236+L = proj', moves(log).includes('proj'), moves(log));
    T = setup(ch, 'sheva', 200);
    log = run(T, { 0: { h1: { right: true } }, 3: { h1: { down: true } }, 6: { h1: { down: true, right: true } }, 8: { p1: ['H'] }, 10: { h1: {} } }, 60);
    check(ch + ' motion 623+H = rise', moves(log).includes('rise'), moves(log));

    // 5. throw
    T = setup(ch, 'sheva', 40);
    log = run(T, { 0: { p1: ['L', 'H'] } }, 90);
    check(ch + ' throw connects', log.some(l => l.startsWith('throw')), log.slice(0, 5));
    check(ch + ' throw damages', T.p2.hp < T.p2.maxHp, T.p2.hp);
    // 6. throw tech
    T = setup(ch, 'sheva', 40);
    log = run(T, { 0: { p1: ['L', 'H'] }, 3: { p2: ['L', 'H'] } }, 40);
    check(ch + ' throw tech', log.some(l => l.startsWith('tech')), log.slice(0, 8));

    // 7. blocking: P2 holds back (right, since P2 faces left) while P1 attacks
    T = setup(ch, 'sheva', 50, true);
    T.s2.held = { right: true };
    log = run(T, { 0: { p1: ['H'] } }, 40);
    check(ch + ' standing block sH', log.some(l => l.endsWith('blockstun')) && T.p2.hp === T.p2.maxHp, log.filter((l, i) => i % 4 === 0).slice(0, 8));
    T = setup(ch, 'sheva', 50, true);
    T.s2.held = { right: true };
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] } }, 40);
    check(ch + ' standing guard loses to sweep', T.p2.hp < T.p2.maxHp, T.p2.hp);
    T = setup(ch, 'sheva', 50);
    T.s2.held = { right: true, down: true };
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] } }, 40);
    check(ch + ' crouch block sweep', T.p2.hp === T.p2.maxHp, T.p2.hp);
    T = setup(ch, 'sheva', 50);
    T.s2.held = { right: true, down: true };
    log = run(T, { 0: { h1: { right: true }, p1: ['H'] } }, 60);
    check(ch + ' overhead beats crouch block', T.p2.hp < T.p2.maxHp, T.p2.hp + ' ' + moves(log));

    // 8. ultimate
    T = setup(ch, 'sheva', 70);
    T.p1.meter = 100;
    log = run(T, { 0: { p1: ['U'] } }, 300);
    check(ch + ' ultimate connects', log.some(l => l.startsWith('ultcine')) || log.some(l => l.endsWith('hitstun')), [...new Set(log.map(l => l.split('|')[0]))]);
    check(ch + ' ultimate damage', T.p2.maxHp - T.p2.hp >= 300, T.p2.maxHp - T.p2.hp);
    check(ch + ' ultimate recovers', T.p1.state === 'idle', T.p1.state);
    // ultimate as combo ender
    T = setup(ch, 'sheva', 50);
    T.p1.meter = 100;
    log = run(T, { 0: { p1: ['L'] }, 7: { p1: ['U'] } }, 300);
    check(ch + ' jab -> ultimate cancel', log.some(l => l.startsWith('attack:ult')), [...new Set(log.map(l => l.split('|')[0]))]);

    // 9. jump-in attack hits standing opponent
    // (press timing depends on each fighter's jump arc, so try a few)
    let jin = false;
    for (const pf of [20, 24, 28, 32, 36]) for (const gap of [160, 200]) {
      if (jin) break;
      T = setup(ch, 'sheva', gap);
      log = run(T, { 0: { h1: { up: true, right: true } }, 4: { h1: {} }, [pf]: { p1: ['H'] } }, 80);
      if (T.p2.hp < T.p2.maxHp) jin = true;
    }
    check(ch + ' jump-in hits', jin, T.p2.hp + ' ' + moves(log));
    // 10. dash
    T = setup(ch, 'sheva', 200);
    const x0 = T.p1.x;
    log = run(T, { 0: { h1: { right: true } }, 2: { h1: {} }, 4: { h1: { right: true } }, 6: { h1: {} } }, 30);
    check(ch + ' double-tap run', log.some(l => l.startsWith('run')) && T.p1.x - x0 > 30, T.p1.x - x0);
    // 11. anti-air rise beats jump-in
    let aa = false;
    for (const pf of [20, 24, 28, 32]) {
      T = setup(ch, 'sheva', 110);
      log = run(T, { 0: { h2: { up: true, left: true } }, 4: { h2: {} }, [pf]: { h1: { down: true }, p1: ['S'] }, [pf + 2]: { h1: {} } }, 80);
      if (T.p2.hp < T.p2.maxHp) { aa = true; break; }
    }
    check(ch + ' anti-air rise', aa, T.p2.hp);
  }

  for (const ch of CHAR_LIST) {
    // 13. directional normals exist and come out
    for (const [held, id] of [[{ right: true }, '6L'], [{ left: true }, '4L'], [{ down: true }, '2L']]) {
      const T = setup(ch, 'sheva', 70);
      const log = run(T, { 0: { h1: held }, 2: { p1: ['L'] } }, 30);
      check(ch + ' ' + id, moves(log).includes(id), moves(log));
    }
    for (const [held, id] of [[{ right: true }, '6H'], [{ left: true }, '4H'], [{ down: true }, '2H']]) {
      const T = setup(ch, 'sheva', 70);
      const log = run(T, { 0: { h1: held }, 2: { p1: ['H'] } }, 30);
      check(ch + ' ' + id, moves(log).includes(id), moves(log));
    }
    // 14. run + attacks
    for (const b of ['L', 'H']) {
      const T = setup(ch, 'sheva', 250);
      const log = run(T, { 0: { h1: { right: true } }, 2: { h1: {} }, 4: { h1: { right: true } }, 16: { p1: [b] } }, 60);
      check(ch + ' run' + b, log.some(l => l.startsWith('run')) && moves(log).includes('run' + b), moves(log));
    }
    // 15. dive kick
    let T = setup(ch, 'sheva', 150);
    let log = run(T, { 0: { h1: { up: true, right: true } }, 4: { h1: {} }, 14: { h1: { down: true }, p1: ['H'] }, 16: { h1: {} } }, 70);
    check(ch + ' dive j2H', moves(log).includes('j2H'), moves(log));
    // 16. block button guards both sides, no movement while held
    T = setup(ch, 'sheva', 50);
    T.s2.held = { B: true };
    log = run(T, { 0: { p1: ['H'] } }, 40);
    check(ch + ' block button', log.some(l => l.endsWith('blockstun')) && T.p2.hp === T.p2.maxHp, T.p2.hp);
    // 17. guard push
    T = setup(ch, 'sheva', 50);
    T.s2.held = { B: true }; T.p2.meter = 100;
    log = run(T, { 0: { p1: ['H'] }, 14: { p2: ['S'] } }, 40);
    check(ch + ' guard push', log.some(l => l.endsWith('gpush')) && T.p2.meter === 75, T.p2.meter);
    // 18. blocked chain cannot special-cancel
    T = setup(ch, 'sheva', 50);
    T.s2.held = { right: true };
    log = run(T, { 0: { p1: ['L'] }, 7: { p1: ['S'], h1: { right: true } } }, 60);
    check(ch + ' no special cancel on block', !moves(log).includes('rush'), moves(log));
    // 19. quick rise & back roll
    T = setup(ch, 'sheva', 50);
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] }, 3: { h1: {} }, 40: { p2: ['L'] } }, 120);
    const kd = log.findIndex(l => l.endsWith('knockdown')), gu = log.findIndex(l => l.endsWith('getup'));
    check(ch + ' quick rise', kd >= 0 && gu - kd < 26, kd + ' ' + gu);
    T = setup(ch, 'sheva', 50);
    log = run(T, { 0: { h1: { down: true }, p1: ['H'] }, 3: { h1: {} }, 40: { h2: { right: true } } }, 120);
    check(ch + ' back roll', log.some(l => l.endsWith('roll')), [...new Set(log.map(l => l.split('|')[1]))]);
  }

  // locked fighters: the password opens only the chosen fighter, only until the select screen is left
  Unlock.relock();
  check('locked fighters start locked', !Unlock.available('costa') && !Unlock.available('dare') && Unlock.available('sheva'), CHAR_LIST.filter(id => !Unlock.available(id)));
  check('wrong password rejected', !Unlock.tryPassword('password', 'costa') && !Unlock.available('costa'), [...Unlock.open]);
  // the real password is not kept in the repo: run with UNLOCK_PW=... to test it
  if (UNLOCK_PW) {
    check('right password unlocks only that fighter', Unlock.tryPassword(UNLOCK_PW, 'costa') && Unlock.available('costa') && !Unlock.available('dare'), [...Unlock.open]);
    new SelectScene('cpu');
    check('leaving the select screen locks again', !Unlock.available('costa'), [...Unlock.open]);
  }
  Unlock.relock();

  // 12. fuzz: random mashing by both players, no stuck states / NaN
  let worst = 0, worstState = '';
  for (let r = 0; r < 8; r++) {
    const T = setup(CHAR_LIST[r % CHAR_LIST.length], CHAR_LIST[(r * 3 + 1) % CHAR_LIST.length], 80);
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
  // The trial used to switch Sheva back to the rig halfway through a combo.
  // Exercise the same rendering entry point as a match, including loop wrap.
  for (const [id, bank] of Object.entries(FighterSprites.assets)) {
    const fighter = setup(id, 'sheva').p1;
    const jobs = [];
    FighterSprites.queuePreload(fighter, jobs);
    jobs.forEach(decode => decode());
    const decodeBase64 = atob;
    let coldDecodes = 0;
    atob = data => { coldDecodes++; return decodeBase64(data); };
    const drawBody = Body.draw;
    let rigCalls = 0;
    Body.draw = function (...args) { rigCalls++; return drawBody.apply(this, args); };
    try {
      for (const [name, anim] of Object.entries(fighter.anims)) {
        if (!anim.keys && !anim.fn) continue;
        const clip = bank.clips[name];
        let complete = !!clip && clip.frames.length === (clip.period || anim.len) + 1;
        fighter.setAnim(name, 0);
        rigCalls = 0;
        for (let tick = 0; complete && tick <= clip.frames.length; tick++) {
          fighter.af = tick;
          fighter.computePose();
          fighter.renderSprite();
          complete = rigCalls === 0 && fighter.buf.data.some(c => c !== 0);
        }
        check(fighter.def.name + ' drawn animation ' + name, complete, name);
      }
      check(fighter.def.name + ' no first-use decoding after preload', coldDecodes === 0, coldDecodes);
    } finally {
      atob = decodeBase64;
      Body.draw = drawBody;
    }
  }

  return results.join('\\n');
})(${JSON.stringify(process.env.UNLOCK_PW || '')})`;
const out = vm.runInContext(code, ctx);
console.log(out);
const fails = out.split('\n').filter(l => l.startsWith('FAIL')).length;
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
