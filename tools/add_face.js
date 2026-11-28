// Add a photo face to the game.
// Usage: node tools/add_face.js <photo.jpg|png> <id>
// The photo is resized (macOS `sips`, if available) and embedded as a data URL in
// faces/faces.js so the game still works by double-clicking index.html.
// Then reference it from a character:  look: { face: { id: '<id>', crop: [x, y, w, h], hideHair: true } }
// (crop is optional, in pixels of the resized image; by default a centered square is used)
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const [src, id] = process.argv.slice(2);
if (!src || !id || !/^[a-z0-9_]+$/i.test(id)) {
  console.error('usage: node tools/add_face.js <photo> <id>   (id: letters, digits, underscore)');
  process.exit(1);
}
let file = src, mime = src.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
try {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'face-')), 'face.jpg');
  execFileSync('sips', ['-Z', '256', '-s', 'format', 'jpeg', src, '--out', out], { stdio: 'ignore' });
  file = out; mime = 'image/jpeg';
} catch (e) {
  console.warn('sips not available; embedding the original file (keep it small).');
}
const data = fs.readFileSync(file).toString('base64');
const facesFile = path.join(__dirname, '..', 'faces', 'faces.js');
let js = fs.readFileSync(facesFile, 'utf8');
const line = `window.FACE_IMAGES['${id}'] = 'data:${mime};base64,${data}';`;
const re = new RegExp(`^window\\.FACE_IMAGES\\['${id}'\\].*$`, 'm');
js = re.test(js) ? js.replace(re, line) : js.trimEnd() + '\n' + line + '\n';
fs.writeFileSync(facesFile, js);
console.log(`Added face '${id}' (${Math.round(data.length / 1024)} KB) to faces/faces.js`);
