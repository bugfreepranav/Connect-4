import {
  MUTE_STORAGE_KEY,
  loadMuted,
  playSound,
  resetAudioContextForTests,
  saveMuted,
} from './soundEffects';

function createMockAudioContext(state = 'running') {
  const osc = {
    type: 'sine',
    frequency: {
      setValueAtTime: jest.fn(),
      exponentialRampToValueAtTime: jest.fn(),
    },
    connect: jest.fn(),
    start: jest.fn(),
    stop: jest.fn(),
  };
  const gain = {
    gain: {
      setValueAtTime: jest.fn(),
      linearRampToValueAtTime: jest.fn(),
      exponentialRampToValueAtTime: jest.fn(),
    },
    connect: jest.fn(),
  };
  return {
    state,
    currentTime: 0,
    destination: {},
    resume: jest.fn().mockResolvedValue(undefined),
    createOscillator: jest.fn(() => osc),
    createGain: jest.fn(() => gain),
  };
}

describe('soundEffects', () => {
  const originalAudioContext = window.AudioContext;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    resetAudioContextForTests();
    delete window.AudioContext;
    delete window.webkitAudioContext;
    window.matchMedia = jest.fn(() => ({ matches: false }));
  });

  afterEach(() => {
    window.AudioContext = originalAudioContext;
    window.matchMedia = originalMatchMedia;
    resetAudioContextForTests();
  });

  test('persists mute preference safely and ignores corrupted values', () => {
    expect(loadMuted()).toBe(false);
    saveMuted(true);
    expect(window.localStorage.getItem(MUTE_STORAGE_KEY)).toBe('true');
    expect(loadMuted()).toBe(true);
    saveMuted(false);
    expect(loadMuted()).toBe(false);
    window.localStorage.setItem(MUTE_STORAGE_KEY, 'corrupted');
    expect(loadMuted()).toBe(false);
  });

  test('skips playback when muted, reduced-motion, unknown type, or AudioContext unavailable', () => {
    const mockCtx = createMockAudioContext();
    window.AudioContext = jest.fn(() => mockCtx);

    expect(playSound('drop', { muted: true })).toBe(false);
    expect(playSound('unknown')).toBe(false);

    window.matchMedia = jest.fn(() => ({ matches: true }));
    expect(playSound('win')).toBe(false);
    expect(mockCtx.createOscillator).not.toHaveBeenCalled();

    delete window.AudioContext;
    window.matchMedia = jest.fn(() => ({ matches: false }));
    resetAudioContextForTests();
    expect(playSound('drop')).toBe(false);
  });

  test('schedules synthesized tones and resumes suspended AudioContext', () => {
    const mockCtx = createMockAudioContext('suspended');
    window.AudioContext = jest.fn(() => mockCtx);

    expect(playSound('drop')).toBe(true);
    expect(mockCtx.resume).toHaveBeenCalledTimes(1);
    expect(mockCtx.createOscillator).toHaveBeenCalledTimes(1);

    expect(playSound('win')).toBe(true);
    expect(mockCtx.createOscillator).toHaveBeenCalledTimes(4);

    expect(playSound('draw')).toBe(true);
    expect(mockCtx.createOscillator).toHaveBeenCalledTimes(6);

    expect(playSound('undo')).toBe(true);
    expect(mockCtx.createOscillator).toHaveBeenCalledTimes(7);
  });
});
