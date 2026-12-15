export class GameAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.engine = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.muted = false;
    this.started = false;
    this.noiseBuffer = null;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume().catch(() => {});
      return this.context;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    try {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.context.destination);

      this.engineFilter = this.context.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 380;
      this.engineFilter.Q.value = 2.2;

      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0;

      const osc = this.context.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 58;
      const sub = this.context.createOscillator();
      sub.type = 'square';
      sub.frequency.value = 29;
      const subGain = this.context.createGain();
      subGain.gain.value = 0.28;

      osc.connect(this.engineFilter);
      sub.connect(subGain);
      subGain.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      osc.start();
      sub.start();
      this.engine = { osc, sub };
      this.noiseBuffer = this.createNoiseBuffer();
      return this.context;
    } catch {
      return null;
    }
  }

  createNoiseBuffer() {
    const length = this.context.sampleRate * 0.5;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.7, this.context.currentTime, 0.03);
  }

  startEngine() {
    const ctx = this.ensure();
    if (!ctx) return;
    this.started = true;
    this.engineGain.gain.setTargetAtTime(0.055, ctx.currentTime, 0.12);
  }

  stopEngine() {
    if (!this.context || !this.engineGain) return;
    this.started = false;
    this.engineGain.gain.setTargetAtTime(0, this.context.currentTime, 0.07);
  }

  update(speed, throttle, onGround) {
    if (!this.started || !this.context || !this.engine) return;
    const now = this.context.currentTime;
    const normalized = Math.min(1, speed / 230);
    const rpm = 52 + normalized * 105 + throttle * 24;
    this.engine.osc.frequency.setTargetAtTime(rpm, now, 0.05);
    this.engine.sub.frequency.setTargetAtTime(rpm * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(240 + normalized * 760 + throttle * 220, now, 0.06);
    const target = 0.032 + throttle * 0.032 + (onGround ? 0 : 0.005);
    this.engineGain.gain.setTargetAtTime(target, now, 0.06);
  }

  crash() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.32);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.55, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.002, ctx.currentTime + 0.46);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    source.stop(ctx.currentTime + 0.48);
  }

  finish() {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      const start = ctx.currentTime + index * 0.08;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  countdown(go = false) {
    const ctx = this.ensure();
    if (!ctx || this.muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = go ? 'square' : 'sine';
    osc.frequency.value = go ? 880 : 440;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(go ? 0.08 : 0.045, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (go ? 0.3 : 0.11));
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + (go ? 0.32 : 0.13));
  }
}
