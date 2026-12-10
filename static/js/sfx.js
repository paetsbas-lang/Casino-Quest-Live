/* Effets sonores générés par Web Audio API, sans aucun fichier audio.
   Version 2 : enveloppes douces, bruit filtré, accords, nouveaux effets
   (explosion, pièces, aiguille de roue…). Même API qu'avant + Sfx.boom,
   Sfx.coin, Sfx.tick, Sfx.fanfare, Sfx.tada. */
const Sfx = (() => {
  let ctx = null;
  let muted = false;

  function audioContext() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      try {
        ctx = new Ctx();
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  /* Métronome interne : tempo léger, graves adoucis */
  function tone(freq, duration, type, gain, delay, opts) {
    const ac = audioContext();
    if (!ac || muted) return;
    opts = opts || {};
    const osc = ac.createOscillator();
    const vol = ac.createGain();
    const start = ac.currentTime + (delay || 0);
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.glideTo), start + duration);
    vol.gain.setValueAtTime(0.0001, start);
    vol.gain.exponentialRampToValueAtTime(gain || 0.07, start + (opts.attack || 0.008));
    vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    let node = osc;
    if (opts.filter) {
      const filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = opts.filter;
      osc.connect(filter);
      node = filter;
    }
    node.connect(vol).connect(ac.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  /* Bruit blanc filtré : swish de cartes, explosions, roues… */
  function noise(duration, gain, delay, opts) {
    const ac = audioContext();
    if (!ac || muted) return;
    opts = opts || {};
    const size = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, size, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = opts.type || "bandpass";
    filter.frequency.setValueAtTime(opts.from || 1200, ac.currentTime + (delay || 0));
    if (opts.to) filter.frequency.exponentialRampToValueAtTime(opts.to, ac.currentTime + (delay || 0) + duration);
    filter.Q.value = opts.q || 0.8;
    const vol = ac.createGain();
    const start = ac.currentTime + (delay || 0);
    vol.gain.setValueAtTime(0.0001, start);
    vol.gain.exponentialRampToValueAtTime(gain || 0.05, start + (opts.attack || 0.01));
    vol.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter).connect(vol).connect(ac.destination);
    src.start(start);
    src.stop(start + duration + 0.05);
  }

  return {
    /* Jetons empilés : double clic boisé */
    chip() {
      tone(1900, 0.03, "square", 0.05, 0, { filter: 4000 });
      noise(0.03, 0.03, 0.005, { from: 3000, to: 1500 });
      tone(2400, 0.025, "square", 0.04, 0.045, { filter: 5000 });
    },

    /* Carte distribuée : swish + petit claquement */
    card() {
      noise(0.09, 0.045, 0, { from: 2600, to: 900, q: 0.6 });
      tone(210, 0.045, "triangle", 0.045, 0.06);
    },

    /* Victoire : arpège majeur brillant */
    win() {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        tone(f, 0.16, "triangle", 0.07, i * 0.085);
        tone(f * 2, 0.1, "sine", 0.025, i * 0.085);
      });
      noise(0.18, 0.012, 0.02, { from: 5000, to: 2000, q: 0.5 });
    },

    /* Gros gain : fanfare de 5 notes + étincelles */
    bigWin() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => {
        tone(f, 0.22, "triangle", 0.08, i * 0.09);
        tone(f * 1.5, 0.14, "sine", 0.03, i * 0.09 + 0.02);
      });
      tone(1568, 0.5, "sine", 0.05, 0.5);
      tone(2093, 0.5, "sine", 0.035, 0.5);
      for (let i = 0; i < 5; i++) {
        noise(0.12, 0.02, 0.45 + i * 0.1, { from: 6000 - i * 600, to: 9000, q: 2 });
      }
    },

    /* Défaite : descente douce, pas punitif */
    lose() {
      tone(392, 0.22, "triangle", 0.05, 0, { glideTo: 330 });
      tone(311, 0.26, "triangle", 0.045, 0.16, { glideTo: 233 });
      tone(233, 0.3, "sine", 0.04, 0.34, { glideTo: 196 });
    },

    /* Roue / rouleaux : crécelle qui accélère puis ralentit */
    spin() {
      for (let i = 0; i < 14; i++) {
        const t = i * 0.065;
        tone(500 + i * 55, 0.028, "square", 0.022, t, { filter: 2200 });
      }
      noise(0.5, 0.02, 0, { from: 900, to: 2400, q: 0.7 });
    },

    /* Explosion (crash, mines) : boum grave + souffle */
    boom() {
      noise(0.55, 0.14, 0, { type: "lowpass", from: 900, to: 90, q: 0.4 });
      tone(70, 0.5, "sine", 0.14, 0, { glideTo: 32 });
      tone(46, 0.6, "triangle", 0.1, 0.02, { glideTo: 24 });
    },

    /* Pièces qui retombent (prix surprise, jackpots) */
    coin() {
      const base = [2093, 2349, 2637, 2794];
      base.forEach((f, i) => {
        tone(f, 0.12, "square", 0.035, i * 0.07, { filter: 8000 });
        tone(f * 1.01, 0.12, "square", 0.02, i * 0.07 + 0.005, { filter: 8000 });
      });
    },

    /* Clic d'aiguille (roue de la fortune, sélecteurs) */
    tick() {
      noise(0.025, 0.05, 0, { from: 4200, to: 2600, q: 3 });
      tone(1200, 0.02, "square", 0.02, 0, { filter: 5000 });
    },

    /* Petite fanfare courte (trophées, cash-out) */
    tada() {
      [392, 523.25, 659.25].forEach((f, i) => tone(f, 0.14, "triangle", 0.065, i * 0.07));
      tone(783.99, 0.3, "triangle", 0.06, 0.22);
    },

    /* Fanfare complète (duel gagné, gros événements) */
    fanfare() {
      const seq = [[392, 0], [523.25, 0.12], [659.25, 0.24], [783.99, 0.36]];
      seq.forEach(([f, t]) => {
        tone(f, 0.18, "sawtooth", 0.035, t, { filter: 2400 });
        tone(f / 2, 0.18, "triangle", 0.05, t);
      });
      tone(1046.5, 0.55, "triangle", 0.065, 0.52);
      tone(783.99, 0.55, "triangle", 0.045, 0.52);
      noise(0.5, 0.015, 0.52, { from: 4000, to: 7000, q: 1.5 });
    },

    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
})();
