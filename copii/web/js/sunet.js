// Sunete făcute pe loc (fără fișiere): bubuituri, pleosc, stele, claxon, motor.
let ac = null, iesire = null, motor = null;

function porneste() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
  try { ac = new AudioContext(); } catch { return null; }
  iesire = ac.createGain(); iesire.gain.value = 0.55; iesire.connect(ac.destination);
  return ac;
}
['keydown', 'pointerdown'].forEach((e) => addEventListener(e, porneste, { capture: true }));

function zgomot(sec) {
  const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * sec), ac.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = b; return s;
}
function anvelopa(g, t, a, dec, v = 1) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function ton(tip, f0, f1, dur, v = 0.4, dupa = 0) {
  const t = ac.currentTime + dupa, o = ac.createOscillator(), g = ac.createGain();
  o.type = tip; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  anvelopa(g, t, 0.01, dur, v); o.connect(g); g.connect(iesire); o.start(t); o.stop(t + dur + 0.05);
}
function suflu(dur, f0, f1, v = 0.5, tip = 'lowpass', dupa = 0) {
  const t = ac.currentTime + dupa, s = zgomot(dur + 0.1), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = tip; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  anvelopa(g, t, 0.01, dur, v); s.connect(f); f.connect(g); g.connect(iesire); s.start(t); s.stop(t + dur + 0.1);
}

const SUNETE = {
  bum() { suflu(1.4, 1800, 60, 0.9); ton('sine', 120, 30, 1.0, 0.8); ton('square', 70, 25, 0.5, 0.25); },
  poc() { suflu(0.15, 3000, 500, 0.6, 'bandpass'); ton('sine', 900, 200, 0.12, 0.3); },
  pleosc() { suflu(0.35, 1400, 180, 0.7, 'lowpass'); ton('sine', 260, 70, 0.3, 0.5); },
  arunca() { ton('sine', 300, 700, 0.25, 0.15); },
  stea() { ton('triangle', 880, 880, 0.12, 0.35); ton('triangle', 1320, 1320, 0.2, 0.35, 0.09); },
  nou() { [523, 659, 784, 1047].forEach((f, i) => ton('square', f, f, 0.18, 0.18, i * 0.12)); ton('triangle', 1047, 1047, 0.6, 0.3, 0.48); },
  etapa() { [392, 523, 659, 784, 1047].forEach((f, i) => ton('triangle', f, f, 0.25, 0.3, i * 0.09)); suflu(0.8, 400, 4000, 0.25, 'bandpass'); },
  turbo() { suflu(0.6, 300, 3000, 0.35, 'bandpass'); },
  lansare() { suflu(1.5, 200, 2500, 0.5, 'bandpass'); ton('sawtooth', 60, 140, 1.2, 0.18); },
  apare() { ton('sine', 400, 1200, 0.25, 0.3); },
  banda() { ton('sine', 500, 650, 0.06, 0.12); },
  lovit() { ton('square', 120, 60, 0.15, 0.35); suflu(0.12, 900, 200, 0.4); },
  buf() { ton('sine', 220, 90, 0.18, 0.5); suflu(0.1, 1200, 300, 0.3); },
  mac() { ton('square', 700, 500, 0.08, 0.2); ton('square', 700, 450, 0.1, 0.2, 0.12); },
  claxon() { ton('square', 392, 392, 0.22, 0.16); ton('square', 494, 494, 0.22, 0.16); ton('square', 392, 392, 0.3, 0.16, 0.28); ton('square', 494, 494, 0.3, 0.16, 0.28); },
  saritura() { ton('sine', 300, 900, 0.35, 0.3); },
  bufnitura() { ton('sine', 140, 50, 0.25, 0.6); suflu(0.2, 600, 100, 0.4); },
  schimb() { ton('triangle', 660, 990, 0.12, 0.3); },
  alege() { ton('triangle', 600, 760, 0.08, 0.25); },
  deschide() { ton('triangle', 523, 523, 0.1, 0.3); ton('triangle', 784, 784, 0.18, 0.3, 0.08); },
};

export function sunet(nume) {
  if (!porneste() || !SUNETE[nume]) return;
  try { SUNETE[nume](); } catch { /* fără sunet */ }
}

// motorul: un huruit care crește cu viteza (0 = oprit, 1 = maxim)
export function motorLa(f) {
  if (!porneste()) return;
  if (!motor) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), filtru = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; filtru.type = 'lowpass'; filtru.frequency.value = 600; g.gain.value = 0;
    o.connect(filtru); o2.connect(filtru); filtru.connect(g); g.connect(iesire); o.start(); o2.start();
    motor = { o, o2, g, filtru };
  }
  const t = ac.currentTime;
  const v = Math.max(0, Math.min(1, f));
  motor.o.frequency.setTargetAtTime(45 + v * 110, t, 0.08);
  motor.o2.frequency.setTargetAtTime(22 + v * 55, t, 0.08);
  motor.filtru.frequency.setTargetAtTime(300 + v * 1400, t, 0.1);
  motor.g.gain.setTargetAtTime(f > 0 ? 0.05 + v * 0.07 : 0, t, 0.1);
}
