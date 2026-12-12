// Tiny WebAudio synth: pearl chimes, sonar rings, gate thuds, win arpeggio.
let ctx = null;
function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}
export const sfx = {
  step() { tone(220, 0.05, "triangle", 0.015); },
  pearl(combo) { tone(660 + combo * 90, 0.22, "sine", 0.09, 990 + combo * 90); },
  sonar() { tone(1180, 0.5, "sine", 0.06, 590); },
  gate() { tone(140, 0.25, "square", 0.04, 90); },
  shove() { tone(320, 0.3, "sawtooth", 0.05, 110); },
  open() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.3, "sine", 0.08), i * 110)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.45, "triangle", 0.09), i * 130)); },
};
