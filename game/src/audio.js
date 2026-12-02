// Sunpatch Garden — tiny synthesised sounds. One job: a few WebAudio
// blips for plant, water, harvest and coins. No audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    plant() { tone(420, 0.12, 'sine', 0.15); tone(640, 0.1, 'sine', 0.1, 0.05); },
    till() { noise(0.08, 0.2); },
    water() { noise(0.35, 0.18); },
    harvest() { tone(660, 0.12, 'triangle', 0.16); tone(880, 0.16, 'triangle', 0.16, 0.07); },
    coin() { tone(990, 0.1, 'sine', 0.14); tone(1320, 0.14, 'sine', 0.12, 0.06); },
    error() { tone(140, 0.18, 'square', 0.08); },
    day() { tone(523, 0.14, 'triangle', 0.12); tone(784, 0.2, 'triangle', 0.12, 0.1); },
    setMuted(value) { muted = value; },
    unlock() { ensure(); },
  };
}
