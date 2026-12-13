// audio.js — every sound is synthesised with WebAudio: no audio files.
// Cast whoosh, splashes, the bite bell, reel clicks, catch chimes, coins,
// and a soft wave wash underneath. Starts on the first user gesture.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, { type = "sine", gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.2, freq = 800, q = 0.8, delay = 0, sweepTo = null } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  startWaves() {
    // Looping filtered noise, slowly breathing — the bay itself.
    const len = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }

  cast() { this.noise(0.45, { gain: 0.16, freq: 500, sweepTo: 2400, q: 1.4 }); }
  splash(big = false) {
    this.noise(big ? 0.5 : 0.28, { gain: big ? 0.3 : 0.18, freq: 900, sweepTo: 300 });
    this.tone(big ? 220 : 330, 0.18, { gain: 0.08, slideTo: 90 });
  }
  plip() { this.tone(740, 0.12, { gain: 0.12, slideTo: 380 }); }
  nibble() { this.tone(520, 0.09, { type: "triangle", gain: 0.1, slideTo: 700 }); }
  bite() {
    this.tone(1180, 0.16, { type: "triangle", gain: 0.22 });
    this.tone(1560, 0.22, { type: "triangle", gain: 0.2, delay: 0.09 });
    this.splash(false);
  }
  hook() { this.noise(0.18, { gain: 0.2, freq: 1600, sweepTo: 500 }); }
  reelClick() { this.noise(0.03, { gain: 0.05, freq: 2600, q: 3 }); }
  surge() { this.tone(180, 0.4, { type: "sawtooth", gain: 0.07, slideTo: 320 }); }
  snap() {
    this.noise(0.12, { gain: 0.3, freq: 3200, q: 2 });
    this.tone(900, 0.3, { gain: 0.12, slideTo: 140 });
  }
  escape() { this.tone(420, 0.35, { type: "triangle", gain: 0.12, slideTo: 180 }); }
  caught(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => this.tone(f, 0.32, { type: "triangle", gain: 0.16, delay: i * 0.09 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) =>
      this.tone(f, 0.4, { type: "triangle", gain: 0.14, delay: 0.38 + i * 0.1 }));
    this.splash(true);
  }
  coins() {
    for (let i = 0; i < 5; i++) {
      this.tone(1400 + Math.random() * 700, 0.14, {
        type: "square", gain: 0.045, delay: i * 0.055,
      });
    }
  }
  buy() { this.coins(); this.tone(880, 0.2, { type: "triangle", gain: 0.14, delay: 0.05 }); }
  denied() { this.tone(196, 0.22, { type: "square", gain: 0.07 }); }
  uiClick() { this.tone(660, 0.07, { type: "triangle", gain: 0.08 }); }
  dayEnd() {
    [392, 494, 587, 784].forEach((f, i) =>
      this.tone(f, 0.55, { type: "triangle", gain: 0.13, delay: i * 0.16 }));
  }
}
