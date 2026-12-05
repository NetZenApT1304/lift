// All sound is synthesised with WebAudio, so the game needs no audio files.
let ac = null, noiseBuf = null, master = null;

export function audio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { return null; }
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}

export function tone(freq, dur, vol = 0.1, type = 'sine', slideTo = null) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}

export function noise(freq, dur, vol = 0.1, q = 1, type = 'bandpass') {
  const a = audio(); if (!a) return;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}

export const sfx = {
  click: () => { noise(3200, 0.03, 0.25, 4); tone(1800, 0.02, 0.05, 'square'); },
  clunk: () => { noise(400, 0.12, 0.35, 2); tone(90, 0.12, 0.2, 'triangle'); },
  slide: () => noise(900, 0.35, 0.12, 0.8),
  creak: () => tone(140, 0.5, 0.05, 'sawtooth', 90),
  plug: () => { noise(2000, 0.05, 0.3, 3); tone(220, 0.06, 0.12, 'square'); },
  spark: () => { noise(5000, 0.15, 0.3, 1, 'highpass'); },
  buzz: () => tone(110, 0.3, 0.08, 'sawtooth'),
  good: () => { tone(660, 0.12, 0.08); setTimeout(() => tone(990, 0.2, 0.08), 110); },
  latch: () => { noise(2500, 0.06, 0.3, 3); tone(500, 0.05, 0.1, 'square'); setTimeout(() => noise(1200, 0.1, 0.25, 2), 70); },
  pick: () => tone(700, 0.04, 0.06),
  thud: () => noise(250, 0.15, 0.3, 1.5),
};

// The telegraph sounder: a steady tone while the key is held down (only on a live line).
let sounder = null;
export function sounderOn() {
  const a = audio(); if (!a || sounder) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'square'; o.frequency.value = 620;
  g.gain.value = 0.035;
  o.connect(g); g.connect(master); o.start();
  sounder = { o, g };
}
export function sounderOff() {
  if (!sounder) return;
  const { o, g } = sounder; sounder = null;
  g.gain.setTargetAtTime(0, ac.currentTime, 0.01);
  o.stop(ac.currentTime + 0.05);
}

// Printer chatter: a run of short clicks.
export function chatter(seconds) {
  const n = Math.floor(seconds * 14);
  for (let i = 0; i < n; i++) setTimeout(() => noise(2400 + Math.random() * 1500, 0.025, 0.12, 5), i * 70 + Math.random() * 20);
}

// Background: wind against the glass and the low roar of the city burning.
let ambient = null;
export function startAmbient() {
  const a = audio(); if (!a || ambient) return;
  const mk = (freq, q, vol, type) => {
    const s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = a.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start();
    return { s, f, g };
  };
  const wind = mk(500, 0.7, 0.05, 'bandpass');
  const roar = mk(120, 0.5, 0.12, 'lowpass');
  // slow gusts
  const lfo = a.createOscillator(), lg = a.createGain();
  lfo.frequency.value = 0.08; lg.gain.value = 0.035;
  lfo.connect(lg); lg.connect(wind.g.gain); lfo.start();
  ambient = { wind, roar };
}

// Mains hum while the cell is powering something.
let hum = null;
export function setHum(on) {
  const a = audio(); if (!a) return;
  if (on && !hum) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sawtooth'; o.frequency.value = 50; g.gain.value = 0.012;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300;
    o.connect(f); f.connect(g); g.connect(master); o.start();
    hum = { o, g };
  } else if (!on && hum) {
    hum.o.stop(); hum = null;
  }
}
