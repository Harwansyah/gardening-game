// KEBUN CERIA — every sound is synthesised live with WebAudio: short
// oscillator blips and filtered noise, no audio files. The audio context is
// created lazily on the first user gesture (browsers block sound before one),
// and M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, cutoff) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 1200;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(320, 0.12, 'sine', 0.25, 180);
      noise(0.08, 0.08, 900);
    },
    water() {
      noise(0.35, 0.18, 2400);
      tone(520, 0.2, 'sine', 0.08, 760);
    },
    harvest() {
      tone(660, 0.1, 'triangle', 0.22);
      setTimeout(() => tone(880, 0.12, 'triangle', 0.22), 90);
      setTimeout(() => tone(1320, 0.16, 'triangle', 0.2), 180);
    },
    coin() {
      tone(1180, 0.09, 'square', 0.1);
      setTimeout(() => tone(1560, 0.14, 'square', 0.1), 80);
    },
    weed() {
      tone(220, 0.1, 'sawtooth', 0.12, 90);
      noise(0.06, 0.1, 700);
    },
    error() {
      tone(160, 0.15, 'square', 0.12, 110);
    },
    dayEnd() {
      tone(523, 0.12, 'triangle', 0.18);
      setTimeout(() => tone(659, 0.12, 'triangle', 0.18), 110);
      setTimeout(() => tone(784, 0.2, 'triangle', 0.18), 220);
    },
    season() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.2), i * 130));
    },
    click() {
      tone(700, 0.05, 'sine', 0.12);
    },
  };
}
