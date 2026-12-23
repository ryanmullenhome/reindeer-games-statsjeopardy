/**
 * Lightweight Festive Web Audio Synthesizer (zero external audio files needed)
 * Plays crisp sleigh chimes, Daily Double fanfare, point ding, and buzzer tones.
 */
window.ReindeerSound = (function () {
  let enabled = true;
  let ctx = null;

  function getCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, startOffset, duration, type, volume) {
    const audio = getCtx();
    if (!audio) return;
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      return enabled;
    },
    playTileOpen: () => {
      tone(523.25, 0, 0.14, "sine", 0.09);
      tone(659.25, 0.07, 0.18, "sine", 0.09);
    },
    playChallengeFanfare: () => {
      // Festive sleigh-bell arpeggio!
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.09, 0.18, 0.27, 0.42, 0.54];
      notes.forEach((n, i) => tone(n, times[i], i === 5 ? 0.45 : 0.2, "triangle", 0.13));
    },
    playPointsUp: () => {
      tone(587.33, 0, 0.12, "triangle", 0.11);
      tone(880.0, 0.09, 0.26, "triangle", 0.12);
    },
    playPointsDown: () => {
      tone(293.66, 0, 0.16, "sawtooth", 0.06);
      tone(220.0, 0.12, 0.22, "sawtooth", 0.06);
    },
    playReveal: () => {
      tone(440, 0, 0.12, "sine", 0.08);
      tone(554.37, 0.08, 0.14, "sine", 0.08);
      tone(659.25, 0.16, 0.26, "sine", 0.1);
    },
    playStopTimer: () => {
      tone(783.99, 0, 0.14, "sine", 0.12);
      tone(1046.5, 0.08, 0.22, "sine", 0.12);
    }
  };
})();
