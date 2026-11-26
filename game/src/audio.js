// Small synthesised sounds: an engine hum that follows the throttle, a chime
// for each ring, a soft thump for a landing and a crunch for a crash.
var FLY = FLY || {};

FLY.sound = {
  ctx: null,
  engineOsc: null,
  engineGain: null,
  muted: false,

  wake: function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    var filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter);
    filter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();
  },

  engine: function (throttle, flying) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(48 + throttle * 85, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.12);
  },

  blip: function (freq, seconds, gain) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime;
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + seconds);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds);
  },

  ring: function () { this.blip(880, 0.22, 0.14); this.blip(1320, 0.3, 0.09); },
  warn: function () { this.blip(220, 0.16, 0.12); },
  thump: function () { this.blip(90, 0.25, 0.2); },
  crash: function () { this.blip(60, 0.6, 0.3); this.blip(140, 0.4, 0.16); },

  toggleMute: function () {
    this.muted = !this.muted;
    if (this.muted && this.engineGain) this.engineGain.gain.value = 0;
    return this.muted;
  }
};
