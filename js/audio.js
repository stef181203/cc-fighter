'use strict';
// ---------------------------------------------------------------------------
// Synthesized audio: punchy SFX + chiptune music (no audio files needed)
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
    comp.threshold.value = -14; comp.ratio.value = 4;
    comp.connect(this.master);
    this.sfxGain = ctx.createGain(); this.sfxGain.connect(comp);
    this.musGain = ctx.createGain(); this.musGain.connect(comp);
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // shared echo for big moments
    this.echo = ctx.createDelay(); this.echo.delayTime.value = 0.16;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    this.echo.connect(fb); fb.connect(this.echo);
    this.echoOut = ctx.createGain(); this.echoOut.gain.value = 0.5;
    this.echo.connect(this.echoOut); this.echoOut.connect(this.sfxGain);
    this.applyVolumes();
  },
  applyVolumes() {
    if (!this.ctx) return;
    this.master.gain.value = this.muted ? 0 : 1;
    this.sfxGain.gain.value = Settings.data.sfx;
    this.musGain.gain.value = Settings.data.music * 0.5;
  },
  toggleMute() { this.muted = !this.muted; this.applyVolumes(); },
  get t() { return this.ctx.currentTime; },
  ok() { return !this.silent && !!this.ctx && this.ctx.state === 'running'; },

  env(g, t, a, peak, dec, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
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
  noiseHit(t, dur, peak, ftype, f0, f1, q = 1, dest) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    s.playbackRate.value = rand(0.8, 1.2);
    const f = this.ctx.createBiquadFilter(); f.type = ftype; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain();
    this.env(g, t, 0.003, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
};

const Sfx = {
  whoosh(heavy) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    if (heavy) AudioSys.noiseHit(t, 0.2, 0.35, 'bandpass', 500, 2200, 1.2);
    else AudioSys.noiseHit(t, 0.11, 0.25, 'bandpass', 1200, 3400, 1.5);
  },
  hit(power) {  // 0 light, 1 heavy, 2 super
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.noiseHit(t, 0.06 + power * 0.05, 0.7, 'lowpass', 5000, 700, 0.8);
    AudioSys.osc('sine', 170 - power * 30, 45, t, 0.12 + power * 0.08, 0.9);
    AudioSys.osc('square', 95, 40, t, 0.05 + power * 0.04, 0.25 + power * 0.1);
    if (power >= 1) AudioSys.noiseHit(t + 0.01, 0.22, 0.4, 'lowpass', 1200, 120, 1);
    if (power >= 2) { AudioSys.osc('sawtooth', 120, 30, t, 0.4, 0.3, AudioSys.echo); }
  },
  block() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('triangle', 1400, 900, t, 0.06, 0.35);
    AudioSys.osc('square', 520, 380, t, 0.04, 0.12);
    AudioSys.noiseHit(t, 0.05, 0.4, 'highpass', 3000, 2000, 0.7);
  },
  jump() { if (AudioSys.ok()) AudioSys.noiseHit(AudioSys.t, 0.08, 0.12, 'bandpass', 800, 1600, 1); },
  land() { if (AudioSys.ok()) { AudioSys.noiseHit(AudioSys.t, 0.07, 0.18, 'lowpass', 600, 200, 1); } },
  dash() { if (AudioSys.ok()) AudioSys.noiseHit(AudioSys.t, 0.16, 0.22, 'bandpass', 700, 2600, 1.4); },
  grab() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.noiseHit(t, 0.08, 0.4, 'bandpass', 900, 500, 1.2);
    AudioSys.osc('square', 200, 120, t, 0.08, 0.2);
  },
  fall() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('sine', 110, 35, t, 0.25, 0.9);
    AudioSys.noiseHit(t, 0.3, 0.5, 'lowpass', 900, 100, 1);
  },
  proj(kind) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    if (kind === 'quake') {
      AudioSys.osc('sine', 90, 40, t, 0.45, 1.0);
      AudioSys.noiseHit(t, 0.5, 0.6, 'lowpass', 500, 80, 1);
    } else {
      AudioSys.osc('sawtooth', 300, 1300, t, 0.18, 0.18);
      AudioSys.noiseHit(t, 0.35, 0.35, 'bandpass', 2400, 700, 2);
    }
  },
  superStart() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    [0, 4, 7, 12, 16].forEach((s, i) => AudioSys.osc('square', 330 * Math.pow(2, s / 12), 330 * Math.pow(2, s / 12), t + i * 0.05, 0.3, 0.12, AudioSys.echo));
    AudioSys.noiseHit(t, 0.8, 0.3, 'highpass', 2000, 6000, 0.5);
    AudioSys.osc('sawtooth', 60, 220, t, 0.7, 0.25);
  },
  ko() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('sine', 120, 25, t, 1.1, 1.0);
    AudioSys.noiseHit(t, 1.0, 0.8, 'lowpass', 3000, 60, 0.7);
    AudioSys.noiseHit(t, 0.6, 0.4, 'lowpass', 2000, 100, 0.7, AudioSys.echo);
  },
  tech() { this.block(); },
  menuMove() { if (AudioSys.ok()) AudioSys.osc('square', 660, 660, AudioSys.t, 0.04, 0.12); },
  menuSelect() {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    AudioSys.osc('square', 660, 660, t, 0.05, 0.14);
    AudioSys.osc('square', 990, 990, t + 0.06, 0.09, 0.14);
  },
  menuBack() { if (AudioSys.ok()) AudioSys.osc('square', 440, 300, AudioSys.t, 0.08, 0.12); },
  // announcer-like stingers
  sting(kind) {
    if (!AudioSys.ok()) return;
    const t = AudioSys.t;
    const tone = (semi, dt, dur, vol = 0.16, type = 'square') => AudioSys.osc(type, 220 * Math.pow(2, semi / 12), 220 * Math.pow(2, semi / 12), t + dt, dur, vol, AudioSys.echo);
    if (kind === 'round') { tone(0, 0, 0.12); tone(7, 0.12, 0.25); }
    else if (kind === 'fight') { tone(12, 0, 0.08, 0.2); tone(19, 0.08, 0.08, 0.2); tone(24, 0.16, 0.35, 0.22); AudioSys.noiseHit(t, 0.3, 0.3, 'highpass', 3000, 1500, 0.5); }
    else if (kind === 'win') { [0, 4, 7, 12].forEach((s, i) => tone(s + 12, i * 0.1, i === 3 ? 0.6 : 0.12, 0.16)); }
  },
};

// ---------------------------------------------------------------------------
// Music sequencer
// ---------------------------------------------------------------------------
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const TRACKS = {
  battle: {
    bpm: 148,
    chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]],
    bass: [45, 41, 43, 40, 45, 41, 43, 40],
    lead: [
      { 0: 76, 3: 81, 5: 79, 6: 76, 8: 74, 10: 76, 12: 72 },
      { 0: 72, 3: 77, 5: 76, 6: 72, 8: 69, 10: 72, 12: 77 },
      { 0: 74, 3: 79, 5: 77, 6: 74, 8: 71, 10: 74, 12: 79, 14: 76 },
      { 0: 76, 4: 71, 6: 76, 8: 79, 10: 77, 12: 76, 14: 74 },
      { 0: 81, 2: 81, 3: 79, 4: 81, 6: 84, 8: 83, 10: 81, 12: 79, 14: 76 },
      { 0: 77, 2: 77, 3: 76, 4: 77, 6: 81, 8: 79, 10: 77, 12: 76, 14: 72 },
      { 0: 79, 2: 79, 3: 77, 4: 79, 6: 83, 8: 86, 10: 83, 12: 79, 14: 74 },
      { 0: 80, 2: 83, 4: 88, 6: 86, 8: 83, 10: 80, 12: 76 },
    ],
    kick: [0, 6, 8, 11], snare: [4, 12], hat: 2, intro: 2,
  },
  menu: {
    bpm: 112,
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    bass: [45, 41, 36, 43],
    lead: [
      { 0: 76, 6: 74, 8: 72, 12: 71 }, { 0: 72, 6: 74, 8: 76, 12: 77 },
      { 0: 76, 6: 79, 8: 76, 12: 72 }, { 0: 74, 4: 71, 8: 67, 12: 71 },
    ],
    kick: [0, 8], snare: [12], hat: 4, intro: 1, soft: true,
  },
};

const Music = {
  track: null, step: 0, nextTime: 0, timer: null, bar: 0,
  play(name) {
    if (!AudioSys.ctx) return;
    if (this.track === TRACKS[name]) return;
    this.stop();
    this.track = TRACKS[name];
    this.step = 0; this.bar = 0;
    this.nextTime = AudioSys.t + 0.1;
    this.timer = setInterval(() => this.schedule(), 25);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null; this.track = null;
  },
  schedule() {
    const tr = this.track;
    if (!tr || !AudioSys.ctx) return;
    const stepDur = 60 / tr.bpm / 4;
    while (this.nextTime < AudioSys.t + 0.15) {
      this.playStep(tr, this.step, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step++;
      if (this.step % 16 === 0) this.bar++;
    }
  },
  playStep(tr, step, t, sd) {
    const out = AudioSys.musGain;
    const s = step % 16;
    const nb = tr.chords.length;
    const bi = this.bar % nb;
    const chord = tr.chords[bi];
    const intro = this.bar < tr.intro;
    // drums
    if (tr.kick.includes(s)) {
      AudioSys.osc('sine', 150, 40, t, 0.14, 0.9, out);
    }
    if (!intro && tr.snare.includes(s)) {
      AudioSys.noiseHit(t, 0.12, tr.soft ? 0.2 : 0.42, 'bandpass', 1800, 1200, 0.8, out);
      AudioSys.osc('triangle', 220, 160, t, 0.06, 0.25, out);
    }
    if (s % tr.hat === 0) AudioSys.noiseHit(t, s % 8 === 6 ? 0.08 : 0.03, tr.soft ? 0.08 : 0.14, 'highpass', 7000, 7000, 0.7, out);
    // bass (8ths, root / octave)
    if (s % 2 === 0) {
      const root = tr.bass[bi];
      const n = (s % 4 === 2 && !tr.soft) ? root + 12 : root;
      const o = AudioSys.ctx.createOscillator(), g = AudioSys.ctx.createGain(), f = AudioSys.ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = mtof(n);
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + sd * 1.8);
      AudioSys.env(g, t, 0.005, 0.32, sd * 1.8);
      o.connect(f); f.connect(g); g.connect(out);
      o.start(t); o.stop(t + sd * 2 + 0.05);
    }
    // arpeggio
    const an = chord[s % 3] + (s % 6 < 3 ? 12 : 0);
    AudioSys.osc('triangle', mtof(an), mtof(an), t, sd * 0.9, tr.soft ? 0.09 : 0.07, out);
    // lead
    if (!intro) {
      const ln = tr.lead[bi][s];
      if (ln) {
        const dur = sd * 2.6;
        const o = AudioSys.ctx.createOscillator(), g = AudioSys.ctx.createGain();
        o.type = tr.soft ? 'triangle' : 'square';
        o.frequency.setValueAtTime(mtof(ln), t);
        const lfo = AudioSys.ctx.createOscillator(), lg = AudioSys.ctx.createGain();
        lfo.frequency.value = 6; lg.gain.value = 4;
        lfo.connect(lg); lg.connect(o.frequency);
        AudioSys.env(g, t, 0.01, tr.soft ? 0.14 : 0.075, dur);
        o.connect(g); g.connect(out);
        o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
      }
    }
  },
};
