// Export the actual gameplay renderer's animation loops and guide comparisons.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ctx = require('./load');
const { compose, writePNG } = require('./preview');
const [id, dir] = process.argv.slice(2);
if (!dir || !vm.runInContext('CHAR_LIST', ctx).includes(id)) throw Error('Expected a fighter id and output directory');
ctx.spriteFighterId = id;
fs.mkdirSync(dir, { recursive: true });
const { fighter, body, clips } = vm.runInContext(
  "({ fighter: makePreview(spriteFighterId,0,0), body: Body, clips: FighterSprites.assets[spriteFighterId].clips })", ctx);
const w = 160, h = 152;
function cell() {
  const b = fighter.buf, data = new Uint32Array(w*h);
  for (let y = 0; y < h; y++) {
    const start = (b.oy - 132 + y)*b.w + b.ox - 80;
    data.set(b.data.subarray(start,start+w),y*w);
    if (y===132) for (let x=0; x<w; x++) data[y*w+x] ||= 0xff777777;
  }
  return { w,h,data };
}
function save(cells, cols, name) {
  const { W,H,out } = compose(cells,cols,1);
  writePNG(path.join(dir,name+'.png'),W,H,out);
}
const cards=[];
for (const [name,clip] of Object.entries(clips)) {
  const frames=[], pairs=[];
  fighter.setAnim(name,0);
  for (let t=0; t<clip.frames.length; t++) {
    fighter.af=t;
    fighter.computePose();
    fighter.updateChains(true);
    fighter.renderSprite();
    const result=cell();
    frames.push(result);
    if (t && clip.frames[t]===clip.frames[t-1] && !fighter.pose.rot) continue;
    fighter.buf.clear();
    body.draw(fighter.buf,fighter.J,fighter.look,fighter.P,fighter,{headless:true});
    pairs.push(cell(),result);
  }
  const cols=Math.min(frames.length,10);
  save(frames,cols,name);
  save(pairs,Math.min(pairs.length,8),name+'-guides');
  cards.push({name,title:fighter.moves[name]?.name || name,cols,ticks:frames.length});
}
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${fighter.def.name} animation review</title><style>
*{box-sizing:border-box}body{margin:24px auto;padding:0 16px;max-width:1350px;background:#192026;color:#eee;font:16px system-ui}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px}article{background:#293139;padding:10px}
canvas{width:100%;image-rendering:pixelated}button,a{color:#ffda76}button{background:#313841;padding:8px 14px;border:1px solid #888}h2{font-size:16px;margin:4px 0}p{line-height:1.5}
</style><h1>${fighter.def.name} animation review</h1><p><button id="play">Pause</button> <button id="step">Advance one tick</button></p><main></main>
<script>
const clips=${JSON.stringify(cards)};
const panels=clips.map(c=>{
 const el=document.createElement('article');
 el.innerHTML='<h2>'+c.title+'</h2><canvas width="160" height="152"></canvas><a href="'+c.name+'-guides.png">Compare pose guides</a>';
 document.querySelector('main').append(el);
 const image=new Image();image.src=c.name+'.png';
 return {...c,image,g:el.querySelector('canvas').getContext('2d')};
});
let playing=true, tick=0, last=0;
play.onclick=()=>{playing=!playing;play.textContent=playing?'Pause':'Play'};
step.onclick=()=>{playing=false;play.textContent='Play';tick=Math.floor(tick)+1};
function draw(now){
 if(playing && last)tick+=(now-last)*0.06;
 last=now;
 for(const p of panels){if(!p.image.naturalWidth)continue;
 const t=Math.floor(tick)%p.ticks;
 p.g.drawImage(p.image,(t%p.cols)*162+1,Math.floor(t/p.cols)*154+1,160,152,0,0,160,152);}
 requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
</script></html>`;
fs.writeFileSync(path.join(dir,'index.html'),html);
console.log('Review clips:', cards.length);
