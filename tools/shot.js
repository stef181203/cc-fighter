// Drive headless Chrome via CDP: run a script of steps and capture screenshots.
// Usage: node tools/shot.js <steps.json> <outdir> [url]
// steps: [{eval: "js"}, {wait: ms}, {key: "KeyF", down?: true|false, hold?: ms}, {shot: "name"}]
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const steps = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const outdir = process.argv[3] || '.';
const port = 9333;
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const udd = path.join(outdir, 'chrome-profile');
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, '--window-size=1440,810',
  '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ws;
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find(t => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch (e) { /* not ready */ }
    await sleep(200);
  }
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pending = new Map();
  const logs = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ': ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + JSON.stringify(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  });
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 810, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: process.argv[4] || 'http://localhost:8765/index.html' });
  await sleep(1500);
  const keyInfo = code => {
    const map = { Enter: ['Enter', 13], Escape: ['Escape', 27], Space: [' ', 32], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], Semicolon: [';', 186] };
    if (map[code]) return map[code];
    if (code.startsWith('Key')) return [code.slice(3).toLowerCase(), code.charCodeAt(3)];
    return [code, 0];
  };
  for (const s of steps) {
    if (s.eval) {
      const r = await send('Runtime.evaluate', { expression: s.eval, returnByValue: true, awaitPromise: true });
      if (r.error || r.result.exceptionDetails) throw Error(JSON.stringify(r.error || r.result.exceptionDetails));
      if (s.log) logs.push('EVAL: ' + JSON.stringify(r.result.result.value));
    }
    if (s.wait) await sleep(s.wait);
    if (s.key) {
      const [key, kc] = keyInfo(s.key);
      if (s.down !== false) await send('Input.dispatchKeyEvent', { type: 'keyDown', code: s.key, key, windowsVirtualKeyCode: kc });
      if (s.hold) await sleep(s.hold);
      if (s.down !== true) await send('Input.dispatchKeyEvent', { type: 'keyUp', code: s.key, key, windowsVirtualKeyCode: kc });
    }
    if (s.shot) {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(outdir, s.shot + '.png'), Buffer.from(r.result.data, 'base64'));
    }
  }
  console.log(logs.join('\n'));
  ws.close(); proc.kill();
  process.exit(0);
})().catch(e => { console.error(e); proc.kill(); process.exit(1); });
