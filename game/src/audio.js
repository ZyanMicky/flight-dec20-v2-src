// Ember Skies Courier — synthesized sound: engine hum, ring chimes, cargo
// thuds, storm rumble and a little golden-hour marimba loop. No audio files.
export class SoundBank {
  constructor() { this.ctx = null; this.muted = false; this.engine = null; this.step = 0; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      const osc = this.ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 62;
      const sub = this.ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.value = 31;
      const filt = this.ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      osc.connect(filt); sub.connect(filt); filt.connect(this.engineGain); this.engineGain.connect(this.master);
      osc.start(); sub.start();
      this.engine = { osc, sub, filt };
    } catch { this.ctx = null; }
  }
  setEngine(throttle, flying) {
    if (!this.ctx || !this.engine) return;
    const t = this.ctx.currentTime;
    const target = this.muted || !flying ? 0 : 0.05 + throttle * 0.09;
    this.engineGain.gain.setTargetAtTime(target, t, 0.12);
    this.engine.osc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.1);
    this.engine.sub.frequency.setTargetAtTime(26 + throttle * 44, t, 0.1);
    this.engine.filt.frequency.setTargetAtTime(320 + throttle * 900, t, 0.1);
  }
  tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  ring(combo) { this.tone(660 + combo * 60, 0.22, 'sine', 0.18); this.tone(990 + combo * 60, 0.3, 'sine', 0.12); }
  miss() { this.tone(220, 0.25, 'square', 0.07, -90); }
  cargo() { this.tone(180, 0.18, 'triangle', 0.2, -70); setTimeout(() => this.tone(880, 0.2, 'sine', 0.14), 90); }
  drop() { this.tone(900, 0.45, 'sine', 0.08, -650); }
  hit() { this.tone(110, 0.35, 'sawtooth', 0.2, -60); }
  thunder() { this.tone(55, 0.9, 'sawtooth', 0.16, -25); }
  click() { this.tone(740, 0.07, 'triangle', 0.1); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.16), i * 130)); }
  musicTick() {
    if (!this.ctx || this.muted) return;
    const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
    const pattern = [0, 2, 4, 7, 4, 2, 5, 4, 0, 2, 4, 7, 6, 4, 2, 1];
    this.tone(scale[pattern[this.step % pattern.length]], 0.5, 'triangle', 0.045);
    if (this.step % 8 === 0) this.tone(130.8, 1.4, 'sine', 0.06);
    this.step++;
  }
  toggleMute() { this.muted = !this.muted; if (this.muted) this.setEngine(0, false); return this.muted; }
}
