// TIDEBORN ANGLER — synthesized sound: waves, cast whoosh, bite plip,
// reel clicks, catch chime. WebAudio only, created on first user gesture.

let ac = null, master = null, waveTimer = null;
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    startWaves();
  } catch { ac = null; }
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, vol, freq, delay = 0) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ac.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t0);
}
function startWaves() {
  if (!ac || waveTimer) return;
  const swell = () => { noise(2.6, 0.05, 420); waveTimer = setTimeout(swell, 2600 + Math.random() * 1800); };
  swell();
}
export const sfx = {
  cast() { noise(0.45, 0.16, 1400); tone(700, 0.4, 'sine', 0.05, 240); },
  plip() { tone(520, 0.16, 'sine', 0.22, 180); noise(0.12, 0.10, 900); },
  bite() { tone(1180, 0.12, 'triangle', 0.26); tone(1560, 0.16, 'triangle', 0.26, null, 0.09); },
  hook() { noise(0.2, 0.2, 2000); tone(300, 0.25, 'square', 0.10, 620); },
  reel() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.045); },
  surge() { noise(0.5, 0.14, 620); tone(180, 0.45, 'sawtooth', 0.07, 90); },
  snap() { noise(0.18, 0.3, 2600); tone(900, 0.3, 'sawtooth', 0.14, 120); },
  catchFish(rarity) {
    const base = [523, 587, 659, 784, 1046][rarity] || 523;
    [0, 4, 7, 12].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.5, 'triangle', 0.20, null, i * 0.11));
    if (rarity >= 3) [16, 19, 24].forEach((s, i) => tone(base * Math.pow(2, s / 12), 0.7, 'sine', 0.16, null, 0.45 + i * 0.13));
  },
  coin() { tone(1320, 0.1, 'square', 0.10); tone(1760, 0.22, 'square', 0.10, null, 0.07); },
  release() { tone(660, 0.5, 'sine', 0.16, 990); noise(0.4, 0.08, 700, 0.1); },
  quest() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.45, 'triangle', 0.18, null, i * 0.1)); },
  ui() { tone(840, 0.07, 'triangle', 0.10); },
  fail() { tone(320, 0.35, 'triangle', 0.16, 170); },
};
