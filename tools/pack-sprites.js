// Pack approved animation sheets into an embedded sprite bank.
// node tools/pack-sprites.js <fighter-id> <guide-and-art-directory> <output.js>
const fs = require('fs');
const path = require('path');
const readPNG = require('./sprite-png');
const vm = require('vm');
const ctx = require('./load');

function fighterPalette(id) {
  const look = vm.runInContext('CHARS', ctx)[id]?.look;
  if (!look) throw Error('Unknown fighter ' + id);
  const shade = vm.runInContext('shade', ctx);
  const ramp = (color, tones) => tones.map(t => shade(color, t).slice(1));
  const cloth = [-0.44, -0.2, 0, 0.30];
  return ['000000', '282128', ...ramp(look.gi.color, cloth), ...ramp(look.gi.trim, cloth),
    ...ramp(look.skin, [-0.4, -0.18, 0, 0.32]), ...ramp(look.hair.color, [0, 0.22]),
    ...ramp(look.belt.color, cloth), ...(look.wraps ? ramp(look.wraps, cloth) : [])];
}

// Keep the largest connected cutout in each grid cell. Alpha noise and
// isolated pixels from adjacent cells must not change the registration.
function cutouts(png, columns, rows) {
  const {w,h,data} = png;
  // Some exports carry an opaque studio matte despite requesting alpha.
  // Strip neutral light backgrounds or a uniform chroma backdrop.
  if (data[3] >= 128 && data[(w-1)*4+3] >= 128) {
    const [r,g,b] = data;
    const light = Math.min(r,g,b) > 140;
    for (let i=0; i<data.length; i+=4) {
      const nearCorner = Math.max(Math.abs(r-data[i]), Math.abs(g-data[i+1]), Math.abs(b-data[i+2])) < 32;
      const grey = Math.max(data[i],data[i+1],data[i+2]) - Math.min(data[i],data[i+1],data[i+2]) < 20;
      if (nearCorner || (light && grey && data[i]>165)) data[i+3]=0;
    }
  }
  const seen = new Uint8Array(w*h);
  const queue = new Int32Array(w*h);
  const best = Array(columns * rows).fill(null);
  for (let p=0; p<seen.length; p++) {
    if (seen[p] || data[4*p+3]<128) continue;
    let end=1, sumX=0, sumY=0, left=w, right=0, top=h, bottom=0;
    seen[p]=1; queue[0]=p;
    for (let k=0; k<end; k++) {
      const i=queue[k], x=i%w, y=Math.floor(i/w);
      sumX+=x; sumY+=y;
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
      for (const j of [i-w,i+w,x>0?i-1:-1,x<w-1?i+1:-1]) {
        if (j<0 || j>=seen.length || seen[j] || data[4*j+3]<128) continue;
        seen[j]=1;
        queue[end++]=j;
      }
    }
    if (end<500) continue;
    const slot=Math.floor(sumX/end*columns/w)+columns*Math.floor(sumY/end*rows/h);
    if (best[slot] && best[slot].count>=end) continue;
    const width=right-left+1,height=bottom-top+1;
    const pixels=Buffer.alloc(width*height*4);
    for (let k=0;k<end;k++) {
      const i=queue[k], dest=((Math.floor(i/w)-top)*width+i%w-left)*4;
      data.copy(pixels,dest,i*4,i*4+4);
    }
    best[slot]={w:width,h:height,data:pixels,count:end};
  }
  return best;
}

function paletteIndex(r, g, b, rgb, x, y, points) {
  const near = ([px,py], rx, ry) => Math.abs(x-px)<rx && Math.abs(y-py)<ry;
  const head = near(points[1], 13, 15);
  const belt = near(points[2], 18, 22);
  const wrist = near(points[4], 12, 12) || near(points[6], 12, 12);
  // The paintings use warmer shadows than the display palette. Separate
  // skin and hair before matching tones so a gi swap cannot dye the face.
  const warmSkin = r > g * 1.10 && g > b * 1.18 && g > r * 0.32 && g < r * 0.87;
  const [gr,gg,gb] = rgb[4];
  const orangeGi = gr > gg*1.5 && gg > gb*2.5;
  const orangePaint = r > g*1.35 && g > b*2.7;
  const isCloth = orangeGi && orangePaint && !near(points[1], 9, 10);
  const brownCloth = orangeGi && !isCloth && !head && r >= 42 && r < 130 &&
    g < r*0.66 && g > r*0.31 && b < g*0.81 &&
    (belt || near(points[0], 14, 22)) && !near(points[4], 7, 6) && !near(points[6], 7, 6);
  // Indigo shadows overlap the dark end of the lapel ramp. The
  // trousers and jacket share the gi ramp in both costumes.
  const indigo = gb > gr*1.45 && gb > gg*1.6;
  const violetPaint = b > r*1.21 && b > g*1.35;
  const lapels = near(points[0], 16, 23);
  const violetGi = indigo && violetPaint && !wrist && (!lapels || b<115);
  // Dark green trouser folds and lapels can have the same painted hue.
  // Reserve the trim ramp for the narrow strip between neck and belt.
  const greenGi = gg > gr*1.6 && gg > gb*1.6 && g > r*1.2 && g > b*1.15;
  const torsoY = points[2][1] - points[0][1];
  const along = torsoY ? (y-points[0][1])/torsoY : -1;
  const lapelX = points[0][0] + along*(points[2][0]-points[0][0]);
  const greenLapel = along >= 0 && along < 0.94 && Math.abs(x-lapelX) < 6 && g < 103;
  const face = head && warmSkin;
  const skin = warmSkin && (face || wrist || near(points[3], 14, 13) ||
    near(points[5], 14, 13) || near(points[9], 15, 10) || near(points[12], 15, 10));
  if (Math.max(r,g,b) < 27) return 1;
  let best=1,distance=Infinity;
  for (let i=1;i<rgb.length;i++) {
    if (greenGi && (i<2 || i>=(greenLapel ? 10 : 6))) continue;
    if ((isCloth || violetGi) && i>=6) continue;
    if (brownCloth && (belt ? i<16 || i>=20 : i<6 || i>=10)) continue;
    if (!isCloth && !brownCloth && skin && i>=2 && (i<10 || i>=16)) continue;
    if (i>=10 && i<14 && !warmSkin) continue;
    if (i>=14 && i<16 && !head) continue;
    if (i>=16 && i<20 && !belt) continue;
    if (i>=20 && !wrist) continue;
    const [pr,pg,pb]=rgb[i];
    const d=(r-pr)**2+(g-pg)**2+(b-pb)**2;
    if (d<distance || (d===distance && i>=16)) {distance=d;best=i;}
  }
  return best;
}

// Clean at game resolution, after contact registration. Read from the original
// grid so a correction never propagates down a cuff or around a corner.
function cleanContour(pixels, w, h) {
  const result = pixels.slice();
  const at = (x, y) => x >= 0 && x < w && y >= 0 && y < h ? pixels[y*w+x] : 0;
  for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
    const i = y*w+x;
    if (pixels[i] !== 1) continue;
    const sides = [at(x-1,y), at(x+1,y), at(x,y-1), at(x,y+1)];
    if (sides.includes(0)) {
      // A single ink burr on a straight edge has no fill or diagonal support.
      if (sides.filter(Boolean).length === 1 && sides.includes(1) &&
          !at(x-1,y-1) && !at(x+1,y-1) && !at(x-1,y+1) && !at(x+1,y+1)) {
        result[i] = 0;
      }
      continue;
    }
    // Across a doubled border the run is air, ink, ink, then material.
    // Replace only its inner pixel with the adjacent material's shadow.
    for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1]]) {
      if (at(x-dx,y-dy) !== 1 || at(x-2*dx,y-2*dy)) continue;
      const color = at(x+dx,y+dy);
      if (color < 2) continue;
      const shadow = color < 14 ? color - (color-2)%4 :
        color < 16 ? 14 : color - (color-16)%4;
      result[i] = shadow;
      break;
    }
  }
  return result;
}

function encode(pixels) {
  const bytes=[];
  for (let i=0; i<pixels.length;) {
    const value=pixels[i++];
    let length=1;
    while (length<8 && i<pixels.length && pixels[i]===value) { length++; i++; }
    bytes.push((length-1)*32+value);
  }
  return Buffer.from(bytes).toString('base64');
}

// Fit the attacking extremity to the active joint with a local translation.
// Falloff keeps the elbow/knee and the rest of the drawing stationary.
function registerContact(pixels, d) {
  if (!d.contacts?.length) return pixels;
  const mean = axis => d.contacts.reduce((sum, p) => sum+p[axis], 0) / d.contacts.length;
  const tx = mean(0)-d.x, ty = mean(1)-d.y;
  const clothed = d.contactJoint.startsWith('kn');
  const firstColor = clothed ? 2 : 10, lastColor = clothed ? 5 : 13;
  let source = -1, error = Infinity;
  for (let i=0; i<pixels.length; i++) {
    if (pixels[i]<firstColor || pixels[i]>lastColor) continue;
    const distance = Math.hypot(i%d.w-tx, Math.floor(i/d.w)-ty);
    if (distance<error) { error=distance; source=i; }
  }
  if (source<0 || error<=2) return pixels;
  const dx = tx-source%d.w, dy = ty-Math.floor(source/d.w);
  const radius = Math.max(16, error*2.5);
  const result = pixels.slice();
  for (let y=0; y<d.h; y++) for (let x=0; x<d.w; x++) {
    const weight = 1-Math.hypot(x-tx,y-ty)/radius;
    if (weight<=0) continue;
    const sx = Math.round(x-dx*weight), sy = Math.round(y-dy*weight);
    result[y*d.w+x] = sx>=0 && sx<d.w && sy>=0 && sy<d.h ? pixels[sy*d.w+sx] : 0;
  }
  return result;
}

function pack(raw, d, rgb) {
  const pixels=new Uint8Array(d.w*d.h);
  for (let y=0;y<d.h;y++) for (let x=0;x<d.w;x++) {
    const sx=Math.floor((x+.5)*raw.w/d.w), sy=Math.floor((y+.5)*raw.h/d.h);
    const i=(sy*raw.w+sx)*4;
    if (raw.data[i+3]<128) continue;
    pixels[y*d.w+x]=paletteIndex(raw.data[i],raw.data[i+1],raw.data[i+2],rgb,x+d.x,y+d.y,d.points);
  }
  return {x:d.x,y:d.y,w:d.w,h:d.h,hip:d.points[2].map(Math.round),pixels:encode(cleanContour(registerContact(pixels,d), d.w, d.h))};
}

module.exports = { cutouts, pack, fighterPalette, cleanContour };
if (require.main !== module) return;
const [id, dir, output] = process.argv.slice(2);
const { id: guideId, columns, rows, drawings, clips } = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
if (guideId !== id) throw Error('Guide fighter does not match ' + id);
const capacity = columns * rows;
const palette = fighterPalette(id);
const rgb = palette.map(hex => [0,2,4].map(i => parseInt(hex.slice(i,i+2),16)));
const cels=[];
for (let i=0;i<drawings.length;i+=capacity) {
  const raw=readPNG(path.join(dir,'art-'+i+'.png'));
  const cells=cutouts(raw, columns, rows);
  drawings.slice(i,i+capacity).forEach((d,j)=>{
    if (!cells[j]) throw Error('Missing cutout in sheet '+i+' slot '+j);
    cels.push(pack(cells[j],d,rgb));
  });
}
const portrait = drawings[clips.idle.frames[0]].points[1].map(Math.round);
const data={colorBits:5,palette,portrait,clips,cels};
fs.writeFileSync(output,'// Full-figure cels packed by tools/pack-sprites.js\nFighterSprites.assets.'+id+' = '+JSON.stringify(data)+';\n');
console.log(cels.length,'complete cels packed');
