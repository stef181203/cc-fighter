// Export six-pose drawing guides and the playback manifest for one fighter.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ctx = require('./load');
const { compose, writePNG } = require('./preview');
const [id, dir] = process.argv.slice(2);
if (!dir || !vm.runInContext('CHAR_LIST', ctx).includes(id)) throw Error('Expected a fighter id and output directory');
ctx.spriteFighterId = id;
fs.mkdirSync(dir, { recursive: true });
const { fighter, solve, body } = vm.runInContext("({ fighter: makePreview(spriteFighterId,0,0), solve: solvePose, body: Body })", ctx);
// Upright drawings for tumbling poses can extend below the gameplay floor.
fighter.buf = vm.runInContext('new SpriteBuffer(256, 320, 128, 192)', ctx);
const joints = ['neck','head','hip','elN','haN','elF','haF','knN','anN','toN','knF','anF','toF'];
const periods = { run: 16, walkF: 22, walkB: 26 };
const columns = Number(process.argv[4] || 3), rows = Number(process.argv[5] || 2);
if (![columns, rows].every(n => Number.isInteger(n) && n >= 1 && n <= 8)) throw Error('Invalid sheet dimensions');
const capacity = columns * rows;
const drawings = [], clips = {}, cells = [];
function distance(a, b) {
  return Math.max(...a.map(([x,y], i) => Math.hypot(x-b[i][0], y-b[i][1])));
}
for (const [name, anim] of Object.entries(fighter.anims)) {
  if (!anim.keys && !anim.fn) continue;
  const end = periods[name] || anim.len;
  const timeline = [];
  let previous;
  for (let tick = 0; tick <= end; tick++) {
    fighter.setAnim(name,0);
    fighter.af = tick;
    fighter.computePose();
    // Draw spins upright. Playback rotates the complete drawing about the hip.
    const J = solve(fighter.rig, { ...fighter.pose, rot: 0 });
    const points = joints.map(j => J[j]);
    const gesture = [J.pose.openF, J.pose.openN, J.pose.face].join('/');
    const key = anim.keys?.some(k => k.t === tick);
    if (previous && !key && tick < end && distance(points, previous.points) < 10 && gesture === previous.gesture) continue;
    let celId = drawings.findIndex(d => d.gesture === gesture && distance(points,d.points) < 2.5);
    if (celId < 0) {
      celId = drawings.length;
      fighter.J = J;
      fighter.updateChains(true);
      for (let i = 0; i < 40; i++) fighter.updateChains();
      const b = fighter.buf;
      b.clear();
      body.draw(b,J,fighter.look,fighter.P,fighter,{headless:true});
      // Anonymous head marker gives the artist the angle and scale.
      for (let y = -10; y <= 10; y++) for (let x = -8; x <= 8; x++) {
        if ((x/8)**2+(y/10)**2 > 1) continue;
        const i = (Math.round(J.head[1])+b.oy+y)*b.w + Math.round(J.head[0])+b.ox+x;
        if (!b.data[i]) b.data[i] = 0xff8eaccd;
      }
      const w = 152, h = 152;
      const ox = Math.round(Math.min(74, w - 6 - Math.max(...points.map(p => p[0]))));
      const oy = Math.round(Math.min(Math.max(116, 8 - Math.min(...points.map(p => p[1]))), h - 7 - Math.max(...points.map(p => p[1]))));
      const data = new Uint32Array(w*h);
      let left=w, top=h, right=-1, bottom=-1;
      for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
        const v=b.data[(y+b.oy-oy)*b.w+x+b.ox-ox];
        data[y*w+x]=v;
        if (!v) continue;
        left=Math.min(left,x); top=Math.min(top,y);
        right=Math.max(right,x); bottom=Math.max(bottom,y);
      }
      drawings.push({ name, tick, points, gesture, x:left-ox, y:top-oy, w:right-left+1, h:bottom-top+1 });
      cells.push({ w,h,data });
    }
    timeline.push([tick,celId]);
    previous = {points,gesture};
  }
  const frames = [];
  for (let tick = 0; tick <= end; tick++) {
    fighter.af = tick;
    fighter.computePose();
    const J = solve(fighter.rig, { ...fighter.pose, rot: 0 });
    const points = joints.map(j => J[j]);
    const after = timeline.findIndex(([t]) => t >= tick);
    const next = timeline[after], last = timeline[Math.max(0,after-1)];
    const nearest = next[0] === tick || distance(points,drawings[next[1]].points) < distance(points,drawings[last[1]].points) ? next : last;
    frames.push(nearest[1]);
    // Register the contact end of a striking limb in the cel's upright space.
    const move = fighter.moves[name];
    if (move?.hit && tick >= move.startup && tick < move.startup + move.active) {
      const drawing = drawings[nearest[1]], point = J[move.hit.b];
      const target = point.map((v, axis) => v - J.hip[axis] + drawing.points[2][axis]);
      drawing.contactJoint = move.hit.b;
      (drawing.contacts ||= []).push(target);
    }
  }
  clips[name] = { period: anim.loop ? end : 0, frames };
}
for (let i=0; i<cells.length; i+=capacity) {
  const group=cells.slice(i,i+capacity);
  while(group.length<capacity) group.push(group[group.length-1]);
  const {W,H,out}=compose(group,columns,3);
  writePNG(path.join(dir,'guide-'+i+'.png'),W,H,out);
}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify({id,columns,rows,drawings,clips}));
console.log(drawings.length,'drawings for',Object.keys(clips).length,'animations');
