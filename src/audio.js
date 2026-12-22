/**
 * Procedural Web Audio sound effects for G1393: Cuckoo Pyrometer.
 */
export function createAudioController() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!ctx) {
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq, endFreq = null, duration = 0.14, type = 'sine', gain = 0.08 }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    },
    isMuted() {
      return muted;
    },
    playFilamentClick(matched) {
      playTone({
        freq: matched ? 520 : 310,
        endFreq: matched ? 660 : 280,
        duration: 0.07,
        type: 'triangle',
        gain: 0.055,
      });
    },
    playChime(quality) {
      if (quality === 'resonant') {
        playTone({ freq: 587.33, duration: 0.24, type: 'sine', gain: 0.08 });
        setTimeout(() => playTone({ freq: 880, duration: 0.28, type: 'sine', gain: 0.075 }), 55);
      } else if (quality === 'matched') {
        playTone({ freq: 440, duration: 0.18, type: 'triangle', gain: 0.065 });
      } else if (quality === 'dissonant') {
        playTone({ freq: 185, endFreq: 115, duration: 0.24, type: 'sawtooth', gain: 0.08 });
      }
    },
    playPhaseFlip() {
      playTone({ freq: 392, endFreq: 294, duration: 0.22, type: 'triangle', gain: 0.05 });
    },
    playWeightClank() {
      playTone({ freq: 165, endFreq: 72, duration: 0.22, type: 'square', gain: 0.08 });
    },
    playVictoryChime() {
      playTone({ freq: 523.25, duration: 0.18, type: 'sine', gain: 0.075 });
      setTimeout(() => playTone({ freq: 659.25, duration: 0.2, type: 'sine', gain: 0.075 }), 90);
      setTimeout(() => playTone({ freq: 783.99, duration: 0.3, type: 'sine', gain: 0.085 }), 180);
    },
    playMeltdownTone() {
      playTone({ freq: 210, endFreq: 68, duration: 0.42, type: 'sawtooth', gain: 0.09 });
    },
  };
}
