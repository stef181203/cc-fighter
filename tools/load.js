// Loads the game scripts into a Node VM context with stubbed DOM/canvas
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const noop = () => {};
function fakeCtx(w, h) {
  return new Proxy({
    createImageData: (W, H) => ({ data: new Uint8ClampedArray(W * H * 4), width: W, height: H }),
    measureText: () => ({ width: 0 }),
  }, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
}
const document = { createElement: () => { const c = { width: 1, height: 1, style: {} }; c.getContext = () => fakeCtx(c.width, c.height); return c; }, getElementById: () => null };
const ctx = vm.createContext({
  atob, console, Math, JSON, Object, Array, Set, Map, Proxy, Uint32Array, Uint8ClampedArray, Number, String, parseInt, isNaN,
  document, window: { __NO_BOOT__: true, addEventListener: noop }, navigator: {}, localStorage: { getItem: () => null, setItem: noop },
  performance: { now: () => Date.now() }, setInterval: () => 0, clearInterval: noop,
});
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const files = [...html.matchAll(/src="([^"]+\.js)"/g)].map(m => m[1]);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx, { filename: f });

module.exports = ctx;
