'use strict';
// ---------------------------------------------------------------------------
// Synthesized audio (no audio files): layered hit sounds, one sound family per
// element, and a small music sequencer with composed tracks (intro / A / B
// sections, drum fills, pads, bass, arpeggios and a lead), all through a shared
// reverb so everything sits in the same space.
// ---------------------------------------------------------------------------
const AudioSys = {
  ctx: null, master: null, sfxGain: null, musGain: null, noise: null, muted: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(this.master);
    this.sfxGain = ctx.createGain(); this.sfxGain.connect(comp);
    this.musGain = ctx.createGain(); this.musGain.connect(comp);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // shared echo for big moments
    this.echo = ctx.createDelay(); this.echo.delayTime.value = 0.16;
    const fb = ctx.createGain(); fb.gain.value = 0.3;
    this.echo.connect(fb); fb.connect(this.echo);
    this.echoOut = ctx.createGain(); this.echoOut.gain.value = 0.45;
    this.echo.connect(this.echoOut); this.echoOut.connect(this.sfxGain);
    // reverb: a generated room impulse (stereo, exponential decay)
    const rl = Math.floor(ctx.sampleRate * 2.2), imp = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const ch = imp.getChannelData(c); for (let i = 0; i < rl; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
    this.verb = ctx.createConvolver(); this.verb.buffer = imp;
    this.verbOut = ctx.createGain(); this.verbOut.gain.value = 0.55;
    this.verb.connect(this.verbOut); this.verbOut.connect(comp);
    this.sfxVerb = ctx.createGain(); this.sfxVerb.gain.value = 0.35; this.sfxVerb.connect(this.verb);
    this.musVerb = ctx.createGain(); this.musVerb.gain.value = 0.3; this.musVerb.connect(this.verb);
    this.musGain.connect(this.musVerb);
    // music echo (dotted eighth feel) for arps / lead
    this.musEcho = ctx.createDelay(); this.musEcho.delayTime.value = 0.3;
    const mfb = ctx.createGain(); mfb.gain.value = 0.28;
    this.musEcho.connect(mfb); mfb.connect(this.musEcho);
    const meo = ctx.createGain(); meo.gain.value = 0.35; this.musEcho.connect(meo); meo.connect(this.musGain);
    this.applyVolumes();
  },
  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.muted ? 0 : 1;
    this.sfxGain.gain.value = Settings.data.sfx;
    this.musGain.gain.value = Settings.data.music * 0.5;
    if (this.musVerb) this.musVerb.gain.value = 0.3 * Settings.data.music;
  },
  toggleMute() { this.muted = !this.muted; this.applyVolumes(); },
  get t() { return this.ctx.currentTime; },
  ok() { return !this.silent && !!this.ctx && this.ctx.state === 'running'; },

  env(g, t, a, peak, dec, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(end, t + a + dec);
  },
  osc(type, f0, f1, t, dur, peak, dest, attack = 0.004) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    this.env(g, t, attack, peak, dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + attack + dur + 0.05);
    return o;
  },
  noiseHit(t, dur, peak, ftype, f0, f1, q = 1, dest, attack = 0.003) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    s.playbackRate.value = rand(0.8, 1.2);
    const f = this.ctx.createBiquadFilter(); f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain();
    this.env(g, t, attack, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    s.start(t, Math.random() * 0.5); s.stop(t + attack + dur + 0.05);
  },
  // a sound that also feeds the reverb (big hits, supers, element bursts)
  wet(fn) { const g = this.ctx.createGain(); g.connect(this.sfxGain); g.connect(this.sfxVerb); fn(g); },
};

// projectile kinds -> element sound family
const KIND_ELEMENT = { bolt: 'lightning', quake: 'flame', flame: 'flame', void: 'void', crescent: 'water', beam: 'water', leaf: 'wind', sun: 'sun', star: 'stars', moon: 'moon' };

const Sfx = {
  whoosh(heavy, elem) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    if (heavy) { AudioSys.noiseHit(t, 0.22, 0.32, 'bandpass', 380, 1900, 1.4); AudioSys.noiseHit(t + 0.03, 0.15, 0.12, 'bandpass', 1400, 600, 2); }
    else AudioSys.noiseHit(t, 0.1, 0.22, 'bandpass', 1100, 3600, 1.6);
    if (elem && heavy) this.element(elem, 0);
  },
  // 0 light, 1 heavy, 2 super: transient click + body thump + crunch (+ sub and tail when big)
  hit(power) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t, p = power, v = rand(0.94, 1.06);
    AudioSys.noiseHit(t, 0.018, 0.65, 'highpass', 3800, 3800, 0.7);
    AudioSys.osc('sine', (190 - p * 40) * v, 46, t, 0.1 + p * 0.09, 0.95);
    AudioSys.noiseHit(t + 0.004, 0.06 + p * 0.06, 0.55 + p * 0.1, 'bandpass', 1500 - p * 300, 380, 1.1);
    AudioSys.osc('square', 110 * v, 45, t, 0.04 + p * 0.03, 0.18 + p * 0.06);
    if (p >= 1) { AudioSys.osc('sine', 70, 28, t, 0.28, 0.8); AudioSys.noiseHit(t + 0.01, 0.25, 0.32, 'lowpass', 1000, 90, 1); }
    if (p >= 2) AudioSys.wet(g => { AudioSys.noiseHit(t, 0.6, 0.5, 'lowpass', 2200, 80, 0.8, g); AudioSys.osc('sawtooth', 130, 32, t, 0.45, 0.22, g); });
  },
  block() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('triangle', 1850, 1500, t, 0.07, 0.3);
    AudioSys.osc('triangle', 2780, 2400, t, 0.05, 0.14);
    AudioSys.osc('square', 420, 320, t, 0.04, 0.1);
    AudioSys.noiseHit(t, 0.05, 0.35, 'highpass', 4000, 2500, 0.8);
  },
  jump() { if (AudioSys.ok()) AudioSys.noiseHit(AudioSys.t, 0.08, 0.12, 'bandpass', 700, 1700, 1.2); },
  land() { if (AudioSys.ok()) { const t = AudioSys.t; AudioSys.noiseHit(t, 0.08, 0.2, 'lowpass', 700, 180, 1); AudioSys.osc('sine', 90, 50, t, 0.06, 0.25); } },
  dash() { if (AudioSys.ok()) AudioSys.noiseHit(AudioSys.t, 0.18, 0.22, 'bandpass', 600, 2800, 1.6); },
  grab() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.noiseHit(t, 0.09, 0.42, 'bandpass', 1000, 450, 1.3);
    AudioSys.osc('square', 220, 120, t, 0.08, 0.18);
  },
  fall() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('sine', 110, 35, t, 0.3, 0.9);
    AudioSys.noiseHit(t, 0.35, 0.5, 'lowpass', 900, 100, 1);
    AudioSys.noiseHit(t + 0.06, 0.2, 0.2, 'bandpass', 1800, 600, 1);
  },
  proj(kind) {
    if (!AudioSys.ok()) return;
    if (kind === 'quake') {
      const t = AudioSys.t;
      AudioSys.osc('sine', 85, 38, t, 0.5, 1.0);
      AudioSys.noiseHit(t, 0.55, 0.6, 'lowpass', 520, 80, 1);
    }
    this.element(KIND_ELEMENT[kind] || 'wind', kind === 'beam' ? 2 : 1);
  },
  // one sound family per element; power 0 (accent) .. 2 (ultimate-sized)
  element(kind, power = 1) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t, P = 0.6 + power * 0.3;
    AudioSys.wet(out => {
      const A = AudioSys;
      switch (kind) {
        case 'lightning':
          for (let i = 0; i < 2 + power; i++) A.noiseHit(t + i * 0.035, 0.04, 0.45 * P, 'highpass', 5200, 2500, 0.6, out);
          A.osc('square', 2400, 140, t, 0.14 + power * 0.05, 0.12 * P, out);
          if (power) A.osc('sawtooth', 90, 40, t + 0.02, 0.35 * power, 0.25, out);
          break;
        case 'flame':
          A.noiseHit(t, 0.35 + power * 0.25, 0.5 * P, 'lowpass', 500, 2200, 0.8, out, 0.05);
          A.noiseHit(t + 0.15, 0.3 + power * 0.2, 0.35 * P, 'bandpass', 1600, 400, 0.9, out);
          for (let i = 0; i < 3 + power * 2; i++) A.noiseHit(t + rand(0.02, 0.4), 0.012, 0.35 * P, 'highpass', 3000, 3000, 1, out);
          break;
        case 'void': {
          A.osc('sine', 55, 42, t, 0.5 + power * 0.4, 0.7 * P, out, 0.12);
          A.osc('sawtooth', 110, 60, t, 0.4 + power * 0.3, 0.12 * P, out, 0.15);
          A.noiseHit(t, 0.5 + power * 0.3, 0.3 * P, 'bandpass', 300, 1400, 4, out, 0.25);
          A.osc('triangle', 220, 980, t + 0.1, 0.25, 0.08 * P, out);
          break;
        }
        case 'water':
          A.noiseHit(t, 0.32 + power * 0.25, 0.55 * P, 'bandpass', 2600, 380, 1.2, out);
          for (let i = 0; i < 3 + power * 2; i++) { const f = rand(500, 1100); A.osc('sine', f, f * 2.1, t + 0.04 + i * 0.05, 0.05, 0.16 * P, out); }
          if (power > 1) A.noiseHit(t, 1.2, 0.35, 'lowpass', 900, 200, 0.7, out, 0.08);
          break;
        case 'wind':
          A.noiseHit(t, 0.4 + power * 0.3, 0.45 * P, 'bandpass', 350, 1700, 7, out, 0.06);
          A.noiseHit(t + 0.12, 0.35 + power * 0.25, 0.3 * P, 'bandpass', 1500, 500, 6, out, 0.05);
          break;
        case 'sun':
          [880, 1108.7, 1318.5, 1760].forEach((f, i) => A.osc('sine', f, f * 1.01, t + i * 0.025, 0.45 + power * 0.25, 0.08 * P, out, 0.02));
          A.noiseHit(t, 0.3 + power * 0.2, 0.18 * P, 'highpass', 6000, 9000, 0.6, out, 0.04);
          if (power > 1) A.osc('sawtooth', 110, 220, t, 0.9, 0.18, out, 0.3);
          break;
        case 'stars':
          [1568, 2093, 2637, 3136, 4186].slice(0, 3 + power).forEach((f, i) => A.osc('triangle', f, f, t + i * 0.055, 0.22, 0.11 * P, out));
          A.osc('sine', 1046, 1046, t, 0.5, 0.06 * P, AudioSys.echo);
          if (power > 1) A.osc('sine', 60, 30, t, 0.7, 0.6, out);
          break;
        case 'moon':
          A.osc('sine', 660, 660, t, 0.7 + power * 0.3, 0.12 * P, out);
          A.osc('sine', 1782, 1782, t, 0.4, 0.05 * P, out);
          A.osc('sine', 990, 990, t + 0.05, 0.5, 0.06 * P, out);
          A.noiseHit(t, 0.16, 0.3 * P, 'bandpass', 3800, 1200, 2.5, out);
          break;
      }
    });
  },
  superStart() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.wet(out => {
      [0, 7, 12, 16, 19].forEach((s, i) => AudioSys.osc('square', 262 * Math.pow(2, s / 12), 262 * Math.pow(2, s / 12), t + i * 0.045, 0.32, 0.1, out));
      AudioSys.noiseHit(t, 0.7, 0.28, 'highpass', 1500, 7000, 0.6, out, 0.25);
      AudioSys.osc('sawtooth', 55, 330, t, 0.6, 0.22, out, 0.2);
      AudioSys.osc('sine', 80, 40, t + 0.55, 0.5, 0.7, out);
    });
  },
  ko() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.wet(out => {
      AudioSys.osc('sine', 130, 24, t, 1.3, 1.0, out);
      AudioSys.noiseHit(t, 1.1, 0.8, 'lowpass', 3500, 50, 0.7, out);
      AudioSys.osc('sawtooth', 440, 55, t + 0.05, 1.2, 0.12, out);
      AudioSys.noiseHit(t, 0.7, 0.4, 'lowpass', 2000, 100, 0.7, AudioSys.echo);
    });
  },
  tech() { this.block(); this.dash(); },
  unlock() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.wet(out => {
      [0, 4, 7, 11, 12, 16, 19, 24].forEach((s, i) => AudioSys.osc('triangle', 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), t + i * 0.06, 0.4, 0.12, out));
      AudioSys.noiseHit(t, 1.0, 0.15, 'highpass', 6000, 9000, 0.5, out, 0.3);
    });
  },
  menuMove() { if (AudioSys.ok()) { const t = AudioSys.t; AudioSys.osc('triangle', 880, 880, t, 0.05, 0.13); AudioSys.osc('square', 1760, 1760, t, 0.02, 0.03); } },
  menuSelect() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.wet(out => {
      AudioSys.osc('triangle', 660, 660, t, 0.06, 0.16, out);
      AudioSys.osc('triangle', 990, 990, t + 0.06, 0.12, 0.16, out);
      AudioSys.osc('square', 1320, 1320, t + 0.06, 0.08, 0.04, out);
    });
  },
  menuBack() { if (AudioSys.ok()) AudioSys.osc('triangle', 520, 330, AudioSys.t, 0.1, 0.14); },
  // announcer-like stingers
  sting(kind) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.wet(out => {
      const tone = (semi, dt, dur, vol = 0.15, type = 'square') => AudioSys.osc(type, 220 * Math.pow(2, semi / 12), 220 * Math.pow(2, semi / 12), t + dt, dur, vol, out);
      if (kind === 'round') { tone(0, 0, 0.12); tone(7, 0.12, 0.3); AudioSys.osc('sine', 110, 55, t, 0.3, 0.5, out); }
      else if (kind === 'fight') {
        tone(12, 0, 0.08, 0.2); tone(19, 0.08, 0.08, 0.2); tone(24, 0.16, 0.45, 0.22); tone(12, 0.16, 0.45, 0.12, 'sawtooth');
        AudioSys.noiseHit(t, 0.35, 0.35, 'highpass', 3000, 1500, 0.5, out);
        AudioSys.osc('sine', 90, 40, t + 0.16, 0.4, 0.8, out);
      } else if (kind === 'win') { [0, 4, 7, 12, 16].forEach((s, i) => tone(s + 12, i * 0.1, i === 4 ? 0.8 : 0.12, 0.15)); }
    });
  },
};

// ---------------------------------------------------------------------------
// Music sequencer. A track is written in a compact text form:
//   chords: chord names per bar for section A and B ('Am', 'F', 'Bb', 'E'...)
//   lead:   16 tokens per bar, MIDI note numbers, '-' = hold, '.' = rest
//   bass / drums: 16-step strings (bass: R root, O octave, F fifth, '.' rest)
// Playback: intro bars, then A, B, A, B... with a drum fill on each section's last bar.
// ---------------------------------------------------------------------------
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const NOTE_IDX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function parseChord(name) {
  let r = NOTE_IDX[name[0]], i = 1;
  if (name[1] === 'b') { r--; i++; } else if (name[1] === '#') { r++; i++; }
  const minor = name[i] === 'm';
  return { root: ((r % 12) + 12) % 12, tones: minor ? [0, 3, 7] : [0, 4, 7] };
}
const parseBar = str => str.trim().split(/\s+/);

const TRACKS = {
  menu: {
    bpm: 96, intro: 2, soft: true, transpose: 0,
    A: { chords: ['Am', 'F', 'C', 'G'], lead: [
      '76 - - - - - 74 - 72 - - - 71 - - -', '72 - - - - - 74 - 76 - - - 77 - - -',
      '76 - - - - - 79 - 76 - - - 72 - - -', '74 - - - 71 - - - 67 - - - 71 - - -'] },
    B: { chords: ['Am', 'F', 'C', 'G'], lead: [
      '81 - - - 79 - - - 76 - - - 74 - - -', '77 - - - 76 - - - 72 - - - 69 - - -',
      '79 - - - 76 - - - 72 - - - 76 - - -', '74 - - - - - - - 71 - 72 - 74 - - -'] },
    bass: 'R.......R...O...', kick: 'x.......x.......', snare: '........x.......', hat: '..x...x...x...x.',
  },
  battle: {   // A minor, driving
    bpm: 152, intro: 2, transpose: 0,
    A: { chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'], lead: [
      '76 - - 74 76 - 79 - 81 - 79 - 76 - 74 -', '72 - - 74 76 - 77 - 76 - 74 - 72 - - -',
      '72 - 76 - 79 - 76 - 84 - - 83 79 - - -', '79 - 74 - 71 - 74 - 79 - 81 - 83 - - -',
      '81 - - 79 81 - 84 - 83 - 81 - 79 - 76 -', '77 - - 76 77 - 81 - 79 - 77 - 76 - 72 -',
      '74 - 79 - 83 - 86 - 83 - 79 - 74 - 71 -', '80 - - - 83 - - - 88 - 86 - 83 - 80 -'] },
    B: { chords: ['Dm', 'Am', 'F', 'G', 'Dm', 'Am', 'E', 'E'], lead: [
      '74 - - - 77 - - - 81 - - - 79 - 77 -', '76 - - - 72 - - - 69 - 72 - 76 - 79 -',
      '81 - - - 77 - - - 72 - 77 - 81 - 84 -', '83 - - - 79 - - - 86 - - - 83 - 79 -',
      '86 - 84 - 81 - 77 - 81 - 84 - 86 - 89 -', '88 - - - 84 - 81 - 76 - 81 - 84 - - -',
      '83 - 80 - 76 - 80 - 83 - 86 - 88 - - -', '88 - - - - - - - 76 . 80 . 83 . 86 .'] },
    bass: 'R.RO.RRO R.RF.ROR'.replace(/ /g, ''), kick: 'x.....x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xo',
  },
  battle2: {  // D minor, heavy and dark
    bpm: 140, intro: 2, transpose: 0,
    A: { chords: ['Dm', 'Bb', 'C', 'Am', 'Dm', 'Bb', 'C', 'A'], lead: [
      '74 . 74 . 77 . 74 . 81 - 79 - 77 - 74 -', '74 . 74 . 77 . 79 . 82 - 81 - 79 - 77 -',
      '72 . 72 . 76 . 79 . 84 - 81 - 79 - 76 -', '76 - - - 81 - - - 79 - 76 - 72 - 69 -',
      '86 . 86 . 84 . 81 . 86 - 89 - 86 - 84 -', '82 . 82 . 81 . 77 . 82 - 86 - 84 - 82 -',
      '84 - 79 - 76 - 79 - 84 - 88 - 86 - 84 -', '85 - - - 81 - - - 76 - 79 - 81 - 85 -'] },
    B: { chords: ['Gm', 'Dm', 'Bb', 'C', 'Gm', 'Dm', 'A', 'A'], lead: [
      '79 - - - 82 - - - 86 - 84 - 82 - 79 -', '81 - - - 77 - - - 74 - 77 - 81 - 86 -',
      '82 - 86 - 89 - 86 - 82 - 77 - 74 - 77 -', '79 - 84 - 88 - 84 - 79 - 76 - 72 - 76 -',
      '91 - - - 89 - - - 86 - 82 - 79 - 82 -', '86 - - - 81 - - - 77 - 81 - 86 - 89 -',
      '88 - 85 - 81 - 85 - 88 - 91 - 93 - - -', '93 - - - - - - - 81 . 85 . 88 . 91 .'] },
    bass: 'R.R.R.ROR.R.R.FO', kick: 'x..x..x...x..x..', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx',
  },
  battle3: {  // E minor, fast and bright
    bpm: 158, intro: 2, transpose: -12,
    A: { chords: ['Em', 'C', 'D', 'B', 'Em', 'C', 'D', 'B'], lead: [
      '88 - 91 - 95 - 91 - 88 - 86 - 88 - 91 -', '91 - 88 - 84 - 88 - 91 - 93 - 91 - 88 -',
      '90 - 93 - 98 - 93 - 90 - 86 - 90 - 93 -', '95 - - - 90 - - - 87 - 90 - 93 - 95 -',
      '100 - 98 - 95 - 91 - 95 - 98 - 100 - 103 -', '103 - 100 - 96 - 91 - 96 - 100 - 103 - 100 -',
      '102 - 98 - 93 - 90 - 93 - 98 - 102 - 105 -', '107 - - - 103 - - - 99 - - - 95 - - -'] },
    B: { chords: ['Am', 'Em', 'C', 'D', 'Am', 'Em', 'B', 'B'], lead: [
      '93 - - - 96 - - - 100 - - - 98 - 96 -', '95 - - - 91 - - - 88 - 91 - 95 - 98 -',
      '96 - - - 100 - - - 103 - 100 - 96 - 91 -', '98 - - - 93 - - - 90 - 93 - 98 - 102 -',
      '105 - 103 - 100 - 96 - 100 - 103 - 105 - 108 -', '107 - 103 - 100 - 95 - 100 - 103 - 107 - - -',
      '99 - 102 - 105 - 102 - 99 - 95 - 99 - 102 -', '107 - - - - - - - 95 . 99 . 102 . 105 .'] },
    bass: 'ROROROROROROFOFO', kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx',
  },
};
// each stage gets its own battle theme
const STAGE_MUSIC = { bamboo: 'battle', temple: 'battle2', harbor: 'battle3' };

const Music = {
  track: null, name: null, step: 0, nextTime: 0, timer: null, bar: 0,
  play(name) {
    if (!AudioSys.ctx) return;
    if (!TRACKS[name]) name = 'battle';
    if (this.name === name && this.timer) return;
    this.stop();
    this.track = TRACKS[name]; this.name = name;
    this.step = 0; this.bar = 0;
    this.nextTime = AudioSys.t + 0.1;
    this.timer = setInterval(() => this.schedule(), 25);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.track = null; this.name = null;
  },
  schedule() {
    const tr = this.track;
    if (!tr || !AudioSys.ctx) return;
    const stepDur = 60 / tr.bpm / 4;
    while (this.nextTime < AudioSys.t + 0.15) {
      this.playStep(tr, this.step % 16, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step++;
      if (this.step % 16 === 0) this.bar++;
    }
  },
  // which section/bar we are in: intro bars reuse section A's chords with drums + pad only
  where(tr) {
    const intro = this.bar < tr.intro;
    const b = intro ? this.bar : this.bar - tr.intro;
    const la = tr.A.chords.length, lb = tr.B.chords.length;
    const cyc = b % (la + lb);
    const sec = intro || cyc < la ? tr.A : tr.B;
    const bi = intro ? b % la : cyc < la ? cyc : cyc - la;
    const last = !intro && bi === sec.chords.length - 1;
    return { intro, sec, bi, last };
  },
  playStep(tr, s, t, sd) {
    const A = AudioSys, out = A.musGain, ctx = A.ctx;
    const { intro, sec, bi, last } = this.where(tr);
    const ch = parseChord(sec.chords[bi]);
    const tp = tr.transpose || 0;
    // ---- drums
    if (tr.kick[s] === 'x') { A.osc('sine', 160, 42, t, 0.16, 0.95, out); A.noiseHit(t, 0.012, 0.25, 'highpass', 3000, 3000, 0.7, out); }
    const fill = last && s >= 12 && !tr.soft;
    if (!intro && (tr.snare[s] === 'x' || fill)) {
      const v = fill ? 0.22 + (s - 12) * 0.05 : (tr.soft ? 0.16 : 0.38);
      A.noiseHit(t, 0.13, v, 'bandpass', 1900, 1100, 0.7, out);
      A.osc('triangle', 230, 170, t, 0.07, v * 0.7, out);
    }
    const h = tr.hat[s];
    if (h === 'x' || h === 'o') A.noiseHit(t, h === 'o' ? 0.12 : 0.03, tr.soft ? 0.07 : 0.11, 'highpass', 7500, 7500, 0.7, out);
    // ---- pad: detuned saw chord at the start of every bar
    if (s === 0) {
      const dur = sd * 16;
      for (const iv of ch.tones) {
        const f = mtof(48 + ch.root + iv);
        for (const det of [-6, 6]) {
          const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
          lp.type = 'lowpass'; lp.frequency.value = tr.soft ? 900 : 1300; lp.Q.value = 0.6;
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(tr.soft ? 0.03 : 0.022, t + 0.25);
          g.gain.setValueAtTime(tr.soft ? 0.03 : 0.022, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur);
          o.connect(lp); lp.connect(g); g.connect(out);
          o.start(t); o.stop(t + dur + 0.05);
        }
      }
    }
    // ---- bass: saw + sub with a plucky filter
    const bt = tr.bass[s];
    if (bt && bt !== '.') {
      const n = 36 + ch.root + (bt === 'O' ? 12 : bt === 'F' ? 7 : 0);
      const o = ctx.createOscillator(), sub = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = mtof(n); sub.type = 'sine'; sub.frequency.value = mtof(n - 12);
      f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(tr.soft ? 600 : 1400, t); f.frequency.exponentialRampToValueAtTime(180, t + sd * 1.6);
      A.env(g, t, 0.005, tr.soft ? 0.25 : 0.3, sd * 1.7);
      o.connect(f); sub.connect(f); f.connect(g); g.connect(out);
      o.start(t); sub.start(t); o.stop(t + sd * 2 + 0.05); sub.stop(t + sd * 2 + 0.05);
    }
    // ---- arpeggio (into the echo)
    if (!tr.soft || s % 2 === 0) {
      const an = 60 + ch.root + ch.tones[s % 3] + (s % 8 >= 4 ? 12 : 0);
      A.osc('square', mtof(an), mtof(an), t, sd * 0.7, tr.soft ? 0.035 : 0.03, out);
      A.osc('square', mtof(an), mtof(an), t, sd * 0.5, 0.012, A.musEcho);
    }
    // ---- lead
    if (!intro) {
      const bar = parseBar(sec.lead[bi]);
      const tok = bar[s];
      if (tok && tok !== '-' && tok !== '.') {
        let len = 1; while (bar[s + len] === '-') len++;
        const note = +tok + tp, dur = sd * len * 0.95;
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
        o.type = tr.soft ? 'triangle' : 'square'; o2.type = 'sawtooth';
        o.frequency.setValueAtTime(mtof(note), t); o2.frequency.setValueAtTime(mtof(note), t); o2.detune.value = 8;
        const lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(len > 3 ? 6 : 2, t + Math.min(dur, 0.35));
        lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
        lp.type = 'lowpass'; lp.frequency.value = tr.soft ? 2200 : 3200;
        const pk = tr.soft ? 0.11 : 0.06;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.012);
        g.gain.setValueAtTime(pk, t + Math.max(0.02, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
        o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); g.connect(A.musEcho);
        for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.1); }
      }
    }
  },
};
