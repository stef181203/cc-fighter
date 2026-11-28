// Art preview: renders painted heads / body poses with the real game renderer into a PNG.
// Usage: node tools/preview.js heads <out.png> [scale]
//        node tools/preview.js poses <out.png> <charId> <anim:frame,anim:frame,...> [scale]
const fs = require('fs');
const zlib = require('zlib');
const vm = require('vm');
const ctx = require('./load.js');

function writePNG(file, w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
// canvas of cells: each cell = {w, h, data(Uint32 ABGR)}
function compose(cells, cols, scale, bg = [74, 92, 84]) {
  const cw = Math.max(...cells.map(c => c.w)), ch = Math.max(...cells.map(c => c.h));
  const rows = Math.ceil(cells.length / cols);
  const W = cols * (cw + 2) * scale, H = rows * (ch + 2) * scale;
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { out[i * 4] = bg[0]; out[i * 4 + 1] = bg[1]; out[i * 4 + 2] = bg[2]; out[i * 4 + 3] = 255; }
  cells.forEach((c, n) => {
    const gx = (n % cols) * (cw + 2) + 1, gy = Math.floor(n / cols) * (ch + 2) + 1;
    for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) {
      const v = c.data[y * c.w + x];
      if (!(v >>> 24)) continue;
      for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
        const o = (((gy + y) * scale + sy) * W + (gx + x) * scale + sx) * 4;
        out[o] = v & 255; out[o + 1] = (v >> 8) & 255; out[o + 2] = (v >> 16) & 255; out[o + 3] = 255;
      }
    }
  });
  return { W, H, out };
}

const [mode, file] = process.argv.slice(2);
let cells = [], cols = 6, scale = 6;
if (mode === 'heads') {
  scale = +(process.argv[4] || 8);
  const res = vm.runInContext(`(() => {
    const out = [];
    for (const id of CHAR_LIST) {
      const def = CHARS[id];
      if (!def.head) continue;
      for (const pal of [0, 1]) for (const expr of ['neutral', 'angry', 'pain', 'ko', 'happy']) {
        const s = HeadArt.get(def, pal, def.looks[pal], expr, 0);
        out.push({ w: s.w, h: s.h, data: Array.from(s.data) });
      }
      for (const deg of [22.5, 45, 90, -45, 180]) {
        const s = HeadArt.get(def, 0, def.looks[0], 'neutral', deg);
        out.push({ w: s.w, h: s.h, data: Array.from(s.data) });
      }
    }
    return out;
  })()`, ctx);
  cells = res; cols = 5;
} else if (mode === 'poses') {
  const id = process.argv[4], list = process.argv[5].split(',');
  scale = +(process.argv[6] || 3);
  cells = vm.runInContext(`(() => {
    const out = [];
    for (const item of ${JSON.stringify(list)}) {
      const [name, fr] = item.split(':');
      const f = makePreview('${id}', 0, 0);
      f.setAnim(name, 0); f.af = +fr || 0; f.computePose();
      f.updateChains(true); for (let i = 0; i < 40; i++) f.updateChains();
      f.renderSprite();
      out.push({ w: f.buf.w, h: f.buf.h, data: Array.from(f.buf.data) });
    }
    return out;
  })()`, ctx);
  cols = Math.min(6, cells.length);
}
const { W, H, out } = compose(cells, cols, scale);
writePNG(file, W, H, out);
console.log('wrote', file, W + 'x' + H);
