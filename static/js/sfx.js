/* Effets sonores générés par Web Audio API, sans aucun fichier audio. */
const Sfx = (() => {
  let ctx = null;

  function audioContext() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, duration, type, gain, delay) {
    const ac = audioContext();
    if (!ac) return;
    const osc = ac.createOscillator();
    const vol = ac.createGain();
    const start = ac.currentTime + (delay || 0);
    osc.type = type || "sine";
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(gain || 0.07, start);
    vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(vol).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    chip() {
      tone(880, 0.06, "triangle", 0.06);
      tone(1240, 0.06, "triangle", 0.05, 0.06);
    },
    card() {
      tone(240, 0.05, "square", 0.025);
      tone(320, 0.04, "square", 0.02, 0.05);
    },
    win() {
      [523, 659, 784].forEach((f, i) => tone(f, 0.14, "triangle", 0.07, i * 0.09));
    },
    bigWin() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, "triangle", 0.08, i * 0.1));
    },
    lose() {
      [330, 262, 196].forEach((f, i) => tone(f, 0.16, "sawtooth", 0.035, i * 0.11));
    },
    spin() {
      for (let i = 0; i < 8; i++) tone(600 + i * 80, 0.03, "square", 0.02, i * 0.07);
    },
  };
})();
