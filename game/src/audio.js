/**
 * Offline procedural Web Audio API sound effects engine.
 * Synthesizes tactile stealth, rescue, sabotage, and hazard cues with zero audio files.
 */
export function createSoundEngine() {
  let audioCtx = null;
  let muted = false;

  function getContext() {
    if (muted) return null;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && Ctor) {
      audioCtx = new Ctor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playSweep({
    startFreq,
    endFreq = startFreq,
    duration = 0.12,
    wave = 'triangle',
    volume = 0.1,
    delay = 0,
  }) {
    const ctx = getContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }

    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.015, duration * 0.25));
    amp.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.01);
  }

  function playNoiseBurst({ duration = 0.1, cutoff = 900, volume = 0.06, delay = 0 }) {
    const ctx = getContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, t0);

    const amp = ctx.createGain();
    amp.gain.setValueAtTime(volume, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + duration);

    src.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    src.start(t0);
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playBoxEnter() {
      playSweep({ startFreq: 240, endFreq: 135, duration: 0.09, wave: 'sine', volume: 0.11 });
      playNoiseBurst({ duration: 0.06, cutoff: 650, volume: 0.05 });
    },
    playBoxExit() {
      playSweep({ startFreq: 160, endFreq: 290, duration: 0.07, wave: 'sine', volume: 0.08 });
    },
    playLetterThrow() {
      playSweep({ startFreq: 480, endFreq: 760, duration: 0.1, wave: 'sine', volume: 0.09 });
      playNoiseBurst({ duration: 0.08, cutoff: 1800, volume: 0.04 });
    },
    playLetterLand() {
      playSweep({ startFreq: 860, endFreq: 520, duration: 0.14, wave: 'triangle', volume: 0.09 });
      playSweep({ startFreq: 1080, endFreq: 740, duration: 0.11, wave: 'sine', volume: 0.06, delay: 0.04 });
    },
    playFeatherDash() {
      playSweep({ startFreq: 340, endFreq: 680, duration: 0.15, wave: 'sawtooth', volume: 0.065 });
      playNoiseBurst({ duration: 0.14, cutoff: 1400, volume: 0.07 });
    },
    playPickupCorn() {
      playSweep({ startFreq: 660, endFreq: 990, duration: 0.09, wave: 'triangle', volume: 0.1 });
    },
    playPickupStamp() {
      playSweep({ startFreq: 540, endFreq: 720, duration: 0.08, wave: 'triangle', volume: 0.1 });
      playSweep({ startFreq: 720, endFreq: 1040, duration: 0.1, wave: 'triangle', volume: 0.1, delay: 0.07 });
    },
    playManifestGrab() {
      playSweep({ startFreq: 523, endFreq: 523, duration: 0.09, wave: 'triangle', volume: 0.12 });
      playSweep({ startFreq: 659, endFreq: 659, duration: 0.09, wave: 'triangle', volume: 0.12, delay: 0.08 });
      playSweep({ startFreq: 784, endFreq: 1046, duration: 0.2, wave: 'triangle', volume: 0.13, delay: 0.16 });
    },
    playRescue() {
      playSweep({ startFreq: 587, endFreq: 784, duration: 0.09, wave: 'triangle', volume: 0.11 });
      playSweep({ startFreq: 784, endFreq: 1175, duration: 0.16, wave: 'triangle', volume: 0.12, delay: 0.08 });
    },
    playSabotage() {
      playSweep({ startFreq: 320, endFreq: 180, duration: 0.11, wave: 'square', volume: 0.075 });
      playNoiseBurst({ duration: 0.18, cutoff: 1200, volume: 0.075, delay: 0.04 });
      playSweep({ startFreq: 640, endFreq: 880, duration: 0.1, wave: 'triangle', volume: 0.09, delay: 0.11 });
    },
    playFarmerCurious() {
      playSweep({ startFreq: 350, endFreq: 490, duration: 0.13, wave: 'triangle', volume: 0.08 });
    },
    playFarmerSpotted() {
      playSweep({ startFreq: 440, endFreq: 620, duration: 0.14, wave: 'square', volume: 0.085 });
      playSweep({ startFreq: 620, endFreq: 580, duration: 0.12, wave: 'sawtooth', volume: 0.07, delay: 0.09 });
    },
    playChaseHeartbeat() {
      playSweep({ startFreq: 92, endFreq: 58, duration: 0.09, wave: 'sine', volume: 0.075 });
      playSweep({ startFreq: 80, endFreq: 52, duration: 0.1, wave: 'sine', volume: 0.055, delay: 0.12 });
    },
    playStealthStep(beatIndex, inChase) {
      // Subtle sneaky pizzicato upright-bass groove that shifts tense during chase
      const sneakyNotes = [110, 130.8, 146.8, 130.8, 98, 123.5, 130.8, 116.5];
      const chaseNotes = [146.8, 164.8, 174.6, 164.8, 155.6, 174.6, 196.0, 164.8];
      const freq = (inChase ? chaseNotes : sneakyNotes)[beatIndex % 8];
      playSweep({
        startFreq: freq,
        endFreq: freq * 0.96,
        duration: inChase ? 0.08 : 0.11,
        wave: inChase ? 'sawtooth' : 'triangle',
        volume: inChase ? 0.032 : 0.028,
      });
    },
    playOvenRoar() {
      playNoiseBurst({ duration: 0.22, cutoff: 420, volume: 0.055 });
      playSweep({ startFreq: 130, endFreq: 85, duration: 0.2, wave: 'sawtooth', volume: 0.03 });
    },
    playGravySquelch() {
      playSweep({ startFreq: 190, endFreq: 115, duration: 0.08, wave: 'sine', volume: 0.045 });
    },
    playDamage() {
      playSweep({ startFreq: 210, endFreq: 78, duration: 0.26, wave: 'sawtooth', volume: 0.13 });
      playNoiseBurst({ duration: 0.16, cutoff: 520, volume: 0.08 });
    },
    playStageClear() {
      playSweep({ startFreq: 523, duration: 0.1, wave: 'triangle', volume: 0.11 });
      playSweep({ startFreq: 659, duration: 0.1, wave: 'triangle', volume: 0.11, delay: 0.09 });
      playSweep({ startFreq: 784, duration: 0.16, wave: 'triangle', volume: 0.12, delay: 0.18 });
    },
    playEscapeVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playSweep({
          startFreq: freq,
          duration: idx === notes.length - 1 ? 0.34 : 0.11,
          wave: 'triangle',
          volume: 0.12,
          delay: idx * 0.1,
        });
      });
    },
  };
}
