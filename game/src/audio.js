// audio.js — original WebAudio sound, no files: a twin-engine hum that follows
// the throttle, wind that rises with speed, ring chimes, a stall horn and the
// soft thump of a landing. Silent until the pilot first touches a control.

export function createAudio() {
  let ctx = null, engine = null, engineGain = null, windGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    // Engine: two detuned saws through a lowpass, gain by throttle.
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engine = [55, 55.7, 110.4].map((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    filter.connect(engineGain).connect(ctx.destination);
    // Wind: filtered noise, gain by airspeed.
    const noise = ctx.createBufferSource();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
    return true;
  }

  function tone(freq, seconds, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    update(state) {
      if (!ctx || muted) return;
      const flying = state.mode === 'fly';
      const p = state.plane;
      const target = flying ? 0.02 + p.throttle * 0.075 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      const rpm = 48 + p.throttle * 74;
      engine[0].frequency.setTargetAtTime(rpm, ctx.currentTime, 0.1);
      engine[1].frequency.setTargetAtTime(rpm * 1.012, ctx.currentTime, 0.1);
      engine[2].frequency.setTargetAtTime(rpm * 2.01, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.05, p.speed / 9000) : 0, ctx.currentTime, 0.2);
    },
    event(name) {
      if (!ctx || muted) return;
      if (name === 'ring') { tone(880, 0.35, 'sine', 0.18); tone(1318, 0.45, 'sine', 0.14, 0.07); }
      else if (name === 'perfect') { [880, 1174, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, i * 0.08)); }
      else if (name === 'miss') tone(220, 0.3, 'triangle', 0.12, 0, 164);
      else if (name === 'clip') tone(140, 0.25, 'square', 0.10, 0, 70);
      else if (name === 'stall') tone(740, 0.22, 'square', 0.05);
      else if (name === 'warn') { tone(587, 0.18, 'triangle', 0.14); tone(587, 0.18, 'triangle', 0.14, 0.24); }
      else if (name === 'final') { tone(659, 0.3, 'sine', 0.15); tone(988, 0.45, 'sine', 0.15, 0.12); }
      else if (name === 'landed') { tone(392, 0.5, 'sine', 0.16); tone(523, 0.6, 'sine', 0.16, 0.14); tone(784, 0.9, 'sine', 0.16, 0.28); }
      else if (name === 'crashed') tone(90, 0.8, 'sawtooth', 0.2, 0, 38);
      else if (name === 'start') tone(523, 0.25, 'triangle', 0.12);
    },
  };
}
