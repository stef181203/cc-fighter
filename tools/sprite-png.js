const fs = require('fs');
const zlib = require('zlib');

function readPNG(file) {
  const bytes = fs.readFileSync(file);
  const w = bytes.readUInt32BE(16), h = bytes.readUInt32BE(20);
  if (bytes[24] !== 8 || ![2,6].includes(bytes[25]) || bytes[28]) throw Error('Expected 8-bit non-interlaced RGBA PNG: ' + file);
  const channels = bytes[25] === 6 ? 4 : 3;
  const chunks = [];
  for (let i = 8; i < bytes.length;) {
    const size = bytes.readUInt32BE(i);
    if (bytes.toString('ascii', i + 4, i + 8) === 'IDAT') chunks.push(bytes.subarray(i + 8, i + 8 + size));
    i += size + 12;
  }
  const packed = zlib.inflateSync(Buffer.concat(chunks));
  const data = Buffer.alloc(w * h * channels);
  let source = 0, dest = 0;
  for (let y = 0; y < h; y++) {
    const filter = packed[source++];
    for (let x = 0; x < w * channels; x++, dest++) {
      const a = x >= channels ? data[dest - channels] : 0;
      const b = y ? data[dest - w * channels] : 0;
      const c = y && x >= channels ? data[dest - w * channels - channels] : 0;
      let predictor = 0;
      if (filter === 1) predictor = a;
      if (filter === 2) predictor = b;
      if (filter === 3) predictor = (a + b) >> 1;
      if (filter === 4) {
        const p = a + b - c, da = Math.abs(p-a), db = Math.abs(p-b), dc = Math.abs(p-c);
        predictor = da <= db && da <= dc ? a : db <= dc ? b : c;
      }
      data[dest] = packed[source++] + predictor;
    }
  }
  if (channels === 4) return { w, h, data };
  const rgba = Buffer.alloc(w * h * 4, 255);
  for (let i = 0; i < w * h; i++) data.copy(rgba, i * 4, i * 3, i * 3 + 3);
  return { w, h, data: rgba };
}

module.exports = readPNG;
