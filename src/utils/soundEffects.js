export const MUTE_STORAGE_KEY = 'connect4_muted_v1';

let sharedAudioContext = null;

export function loadMuted() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMuted(isMuted) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(MUTE_STORAGE_KEY, isMuted ? 'true' : 'false');
  } catch {
    // Ignore storage quota or disabled-storage errors.
  }
}

export function prefersReducedMotion() {
  try {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return Boolean(
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (typeof AudioCtx !== 'function') {
    return null;
  }
  if (!sharedAudioContext) {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioContext.state === 'suspended' && typeof sharedAudioContext.resume === 'function') {
    try {
      const maybePromise = sharedAudioContext.resume();
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    } catch {
      // Ignore autoplay rejection; browser requires a user gesture.
    }
  }
  return sharedAudioContext;
}

export function resetAudioContextForTests() {
  sharedAudioContext = null;
}

function scheduleTone(ctx, { freq, endFreq, startOffset = 0, duration, type = 'sine', peakGain = 0.1 }) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (typeof endFreq === 'number') {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/**
 * Play a generated Web Audio sound effect.
 * Returns true if scheduled, false if muted, reduced-motion, unsupported, or unknown type.
 */
export function playSound(soundType, { muted = false, respectReducedMotion = true } = {}) {
  if (muted) {
    return false;
  }
  if (respectReducedMotion && prefersReducedMotion()) {
    return false;
  }

  const known = ['drop', 'win', 'draw', 'undo', 'ui'];
  if (!known.includes(soundType)) {
    return false;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return false;
  }

  try {
    switch (soundType) {
      case 'drop':
        scheduleTone(ctx, { freq: 240, endFreq: 110, duration: 0.09, type: 'sine', peakGain: 0.12 });
        return true;
      case 'win':
        scheduleTone(ctx, { freq: 523.25, startOffset: 0, duration: 0.22, type: 'triangle', peakGain: 0.1 });
        scheduleTone(ctx, { freq: 659.25, startOffset: 0.09, duration: 0.22, type: 'triangle', peakGain: 0.1 });
        scheduleTone(ctx, { freq: 783.99, startOffset: 0.18, duration: 0.3, type: 'triangle', peakGain: 0.12 });
        return true;
      case 'draw':
        scheduleTone(ctx, { freq: 392, startOffset: 0, duration: 0.18, type: 'sine', peakGain: 0.08 });
        scheduleTone(ctx, { freq: 293.66, startOffset: 0.12, duration: 0.24, type: 'sine', peakGain: 0.08 });
        return true;
      case 'undo':
        scheduleTone(ctx, { freq: 320, endFreq: 200, duration: 0.07, type: 'sine', peakGain: 0.08 });
        return true;
      case 'ui':
        scheduleTone(ctx, { freq: 580, duration: 0.04, type: 'sine', peakGain: 0.05 });
        return true;
      default:
        return false;
    }
  } catch {
    return false;
  }
}
