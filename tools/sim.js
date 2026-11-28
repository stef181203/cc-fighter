// Headless simulation: runs CPU vs CPU matches (logic + rendering into stub canvases)
// Usage: node tools/sim.js [matches] [level] [id,id,...]
const vm = require('vm');
const ctx = require('./load.js');
const N = +(process.argv[2] || 6), LEVEL = +(process.argv[3] || 2), IDS = process.argv[4] ? process.argv[4].split(',') : null;
const out = vm.runInContext(`
(function(N, LEVEL, IDS){
  const stats = { matches: 0, rounds: 0, frames: 0, hits: 0, blocks: 0, ults: 0, cines: 0, throws: 0, techs: 0, projs: 0, kd: 0, timeouts: 0, wins: {}, moveUse: {}, maxCombo: 0, states: {} };
  const render = makeCanvas(480, 270).getContext('2d');
  const ids = IDS || CHAR_LIST;
  for (let i = 0; i < N; i++) {
    const a = ids[i % ids.length], b = ids[Math.floor(i / ids.length) % ids.length];
    const c1 = new Controller(null, null), c2 = new Controller(null, null);
    const m = new Match({ p1: CHARS[a], p2: CHARS[b], p1Pal: 0, p2Pal: a === b ? 1 : 0, mode: 'cpu', stage: i % 2 ? 'harbor' : 'temple', ctrl1: c1, ctrl2: c2 });
    m.ai[0] = new AI(m.p[0], m, LEVEL); m.ai[1] = new AI(m.p[1], m, LEVEL);
    c1.ai = m.ai[0]; c2.ai = m.ai[1];
    let lastRound = 0, f = 0;
    const prevState = ['', ''];
    while (m.phase !== 'matchEnd' && f < 60 * 60 * 8) {
      m.step(); f++;
      if (f % 7 === 0) m.render(render);
      m.p.forEach((p, k) => {
        if (p.state !== prevState[k]) {
          stats.states[p.state] = (stats.states[p.state] || 0) + 1;
          if (p.state === 'attack') stats.moveUse[p.mvId] = (stats.moveUse[p.mvId] || 0) + 1;
          if (p.state === 'ultpose') stats.ults++;
          if (p.state === 'ultcine') stats.cines++;
          if (p.state === 'throw') stats.throws++;
          if (p.state === 'tech') stats.techs++;
          if (p.state === 'blockstun') stats.blocks++;
          if (p.state === 'hitstun' || p.state === 'airhit') stats.hits++;
          if (p.state === 'knockdown') stats.kd++;
          prevState[k] = p.state;
        }
        if (!isFinite(p.x) || !isFinite(p.y)) throw new Error('NaN position ' + p.state);
        if (p.x < 0 || p.x > STAGE_W) throw new Error('out of stage ' + p.x);
        stats.maxCombo = Math.max(stats.maxCombo, p.comboHits);
        if (p.state === 'attack' && !p.move) throw new Error('attack without move');
      });
      if (m.projectiles.length) stats.projs++;
    }
    if (m.phase !== 'matchEnd') throw new Error('match did not finish: phase ' + m.phase + ' states ' + m.p.map(p => p.state));
    stats.matches++; stats.rounds += m.round; stats.frames += f;
    const w = m.result.winner.def.id; stats.wins[a + '>' + b + ':' + w] = (stats.wins[a + '>' + b + ':' + w] || 0) + 1;
  }
  stats.avgRoundSec = (stats.frames / stats.rounds / 60).toFixed(1);
  return JSON.stringify(stats, null, 1);
})(${N}, ${LEVEL}, ${JSON.stringify(IDS)})`, ctx);
console.log(out);
