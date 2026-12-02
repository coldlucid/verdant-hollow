// Synthesized sound: no audio files, every effect is a small WebAudio
// gesture. The garden answers at once — a plip for planting, a shimmer
// for water, a chime for harvest, a coin ding for the dusk sale.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (AudioContext === undefined) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const ac = ensure();
    if (ac === null || muted) return;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime + at);
    amp.gain.setValueAtTime(0, ac.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur + 0.05);
  }

  function noise(at, dur, gain) {
    const ac = ensure();
    if (ac === null || muted) return;
    const length = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1200;
    const amp = ac.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    source.start(ac.currentTime + at);
  }

  return {
    plant() { tone(420, 0, 0.12, 'sine', 0.18); tone(630, 0.05, 0.1, 'sine', 0.12); },
    water() { noise(0, 0.35, 0.12); tone(880, 0.1, 0.15, 'sine', 0.06); tone(1174, 0.18, 0.15, 'sine', 0.05); },
    harvest() { tone(523, 0, 0.12, 'triangle', 0.16); tone(659, 0.07, 0.12, 'triangle', 0.16); tone(784, 0.14, 0.2, 'triangle', 0.16); },
    compost() { tone(220, 0, 0.15, 'sine', 0.14); tone(330, 0.08, 0.15, 'sine', 0.1); },
    weed() { noise(0, 0.12, 0.14); },
    denied() { tone(160, 0, 0.12, 'square', 0.06); },
    coin() { tone(988, 0, 0.1, 'sine', 0.12); tone(1319, 0.08, 0.22, 'sine', 0.12); },
    dawn() { tone(392, 0, 0.15, 'sine', 0.1); tone(523, 0.12, 0.15, 'sine', 0.1); tone(659, 0.24, 0.25, 'sine', 0.1); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
