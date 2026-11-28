/**
 * Offline procedural Web Audio API soundtrack and tactile sound effects engine.
 * Synthesizes dynamic stealth/chase upright-bass groove, oven flame roars,
 * feather dash/hop whooshes, farmer alert stings, and victory fanfare with zero audio files.
 */
function playToneSweep(ctx, { startFreq, endFreq = startFreq, duration = 0.12, wave = 'triangle', volume = 0.1, delay = 0 }) {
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

function playFilteredNoise(ctx, { duration = 0.1, cutoff = 900, volume = 0.06, delay = 0 }) {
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

export function playStealthBassGroove(ctx, beatIndex, inChase) {
  const sneakyNotes = [110, 130.8, 146.8, 130.8, 98, 123.5, 130.8, 116.5];
  const chaseNotes = [146.8, 164.8, 174.6, 164.8, 155.6, 174.6, 196.0, 164.8];
  const freq = (inChase ? chaseNotes : sneakyNotes)[beatIndex % 8];
  playToneSweep(ctx, {
    startFreq: freq,
    endFreq: freq * 0.96,
    duration: inChase ? 0.08 : 0.11,
    wave: inChase ? 'sawtooth' : 'triangle',
    volume: inChase ? 0.032 : 0.028,
  });
}

export function playFarmerAlertSting(ctx, spotted) {
  if (spotted) {
    playToneSweep(ctx, { startFreq: 440, endFreq: 620, duration: 0.14, wave: 'square', volume: 0.085 });
    playToneSweep(ctx, { startFreq: 620, endFreq: 580, duration: 0.12, wave: 'sawtooth', volume: 0.07, delay: 0.09 });
  } else {
    playToneSweep(ctx, { startFreq: 350, endFreq: 490, duration: 0.13, wave: 'triangle', volume: 0.08 });
  }
}

export function playOvenFlameRoar(ctx) {
  playFilteredNoise(ctx, { duration: 0.22, cutoff: 420, volume: 0.055 });
  playToneSweep(ctx, { startFreq: 130, endFreq: 85, duration: 0.2, wave: 'sawtooth', volume: 0.03 });
}

export function playFeatherDashAndHop(ctx, isHop) {
  if (isHop) {
    playToneSweep(ctx, { startFreq: 280, endFreq: 590, duration: 0.14, wave: 'triangle', volume: 0.09 });
    playFilteredNoise(ctx, { duration: 0.09, cutoff: 1650, volume: 0.045 });
  } else {
    playToneSweep(ctx, { startFreq: 340, endFreq: 680, duration: 0.15, wave: 'sawtooth', volume: 0.065 });
    playFilteredNoise(ctx, { duration: 0.14, cutoff: 1400, volume: 0.07 });
  }
}

export function playParcelBoxRustle(ctx, entering) {
  if (entering) {
    playToneSweep(ctx, { startFreq: 240, endFreq: 135, duration: 0.09, wave: 'sine', volume: 0.11 });
    playFilteredNoise(ctx, { duration: 0.06, cutoff: 650, volume: 0.05 });
  } else {
    playToneSweep(ctx, { startFreq: 160, endFreq: 290, duration: 0.07, wave: 'sine', volume: 0.08 });
  }
}

export function playVictoryFanfare(ctx) {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx, arr) => {
    playToneSweep(ctx, {
      startFreq: freq,
      duration: idx === arr.length - 1 ? 0.34 : 0.11,
      wave: 'triangle',
      volume: 0.12,
      delay: idx * 0.1,
    });
  });
}

export function createAudioEngine() {
  let audioCtx = null;
  let muted = false;

  function getContext() {
    if (muted) return null;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!audioCtx && Ctor) audioCtx = new Ctor();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    playBoxEnter: () => playParcelBoxRustle(getContext(), true),
    playBoxExit: () => playParcelBoxRustle(getContext(), false),
    playLetterThrow: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 480, endFreq: 760, duration: 0.1, wave: 'sine', volume: 0.09 });
      playFilteredNoise(ctx, { duration: 0.08, cutoff: 1800, volume: 0.04 });
    },
    playLetterLand: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 860, endFreq: 520, duration: 0.14, wave: 'triangle', volume: 0.09 });
      playToneSweep(ctx, { startFreq: 1080, endFreq: 740, duration: 0.11, wave: 'sine', volume: 0.06, delay: 0.04 });
    },
    playFeatherDash: () => playFeatherDashAndHop(getContext(), false),
    playTurkeyHop: () => playFeatherDashAndHop(getContext(), true),
    playPickupCorn: () => playToneSweep(getContext(), { startFreq: 660, endFreq: 990, duration: 0.09, wave: 'triangle', volume: 0.1 }),
    playPickupStamp: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 540, endFreq: 720, duration: 0.08, wave: 'triangle', volume: 0.1 });
      playToneSweep(ctx, { startFreq: 720, endFreq: 1040, duration: 0.1, wave: 'triangle', volume: 0.1, delay: 0.07 });
    },
    playManifestGrab: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 523, duration: 0.09, wave: 'triangle', volume: 0.12 });
      playToneSweep(ctx, { startFreq: 659, duration: 0.09, wave: 'triangle', volume: 0.12, delay: 0.08 });
      playToneSweep(ctx, { startFreq: 784, endFreq: 1046, duration: 0.2, wave: 'triangle', volume: 0.13, delay: 0.16 });
    },
    playRescue: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 587, endFreq: 784, duration: 0.09, wave: 'triangle', volume: 0.11 });
      playToneSweep(ctx, { startFreq: 784, endFreq: 1175, duration: 0.16, wave: 'triangle', volume: 0.12, delay: 0.08 });
    },
    playSabotage: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 320, endFreq: 180, duration: 0.11, wave: 'square', volume: 0.075 });
      playFilteredNoise(ctx, { duration: 0.18, cutoff: 1200, volume: 0.075, delay: 0.04 });
      playToneSweep(ctx, { startFreq: 640, endFreq: 880, duration: 0.1, wave: 'triangle', volume: 0.09, delay: 0.11 });
    },
    playFarmerCurious: () => playFarmerAlertSting(getContext(), false),
    playFarmerSpotted: () => playFarmerAlertSting(getContext(), true),
    playChaseHeartbeat: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 92, endFreq: 58, duration: 0.09, wave: 'sine', volume: 0.075 });
      playToneSweep(ctx, { startFreq: 80, endFreq: 52, duration: 0.1, wave: 'sine', volume: 0.055, delay: 0.12 });
    },
    playStealthStep: (beatIndex, inChase) => playStealthBassGroove(getContext(), beatIndex, inChase),
    playOvenRoar: () => playOvenFlameRoar(getContext()),
    playGravySquelch: () => playToneSweep(getContext(), { startFreq: 190, endFreq: 115, duration: 0.08, wave: 'sine', volume: 0.045 }),
    playDamage: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 210, endFreq: 78, duration: 0.26, wave: 'sawtooth', volume: 0.13 });
      playFilteredNoise(ctx, { duration: 0.16, cutoff: 520, volume: 0.08 });
    },
    playStageClear: () => {
      const ctx = getContext();
      playToneSweep(ctx, { startFreq: 523, duration: 0.1, wave: 'triangle', volume: 0.11 });
      playToneSweep(ctx, { startFreq: 659, duration: 0.1, wave: 'triangle', volume: 0.11, delay: 0.09 });
      playToneSweep(ctx, { startFreq: 784, duration: 0.16, wave: 'triangle', volume: 0.12, delay: 0.18 });
    },
    playEscapeVictory: () => playVictoryFanfare(getContext()),
  };
}
