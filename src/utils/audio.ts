/**
 * Centralized Audio UX & Sound Design Manager for Tiloch.
 *
 * Uses the Web Audio API to synthesize soft, harmonically cohesive micro-sounds
 * with zero external audio assets, respecting per-category user preferences and
 * master volume, and guarding against overlapping call ringtones or autoplay locks.
 */

export type SoundCategory = 'ui' | 'call' | 'notification';

export interface SoundSettings {
  uiSounds: boolean;
  callSounds: boolean;
  notificationSounds: boolean;
  masterVolume: number; // 0..1
}

const SETTINGS_KEY = 'tiloch_sound_settings';
const LEGACY_KEY = 'tiloch_sound_enabled';

const DEFAULT_SETTINGS: SoundSettings = {
  uiSounds: true,
  callSounds: true,
  notificationSounds: true,
  masterVolume: 0.85,
};

let sharedAudioCtx: AudioContext | null = null;
let ringbackTimer: number | null = null;
let ringbackTimeout: number | null = null;
let incomingTimer: number | null = null;
let incomingTimeout: number | null = null;
let gestureHooked = false;

export function getSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        uiSounds: parsed.uiSounds !== false,
        callSounds: parsed.callSounds !== false,
        notificationSounds: parsed.notificationSounds !== false,
        masterVolume:
          typeof parsed.masterVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.masterVolume))
            : DEFAULT_SETTINGS.masterVolume,
      };
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy === 'false') {
      return { uiSounds: false, callSounds: false, notificationSounds: false, masterVolume: 0.85 };
    }
  } catch {}
  return { ...DEFAULT_SETTINGS };
}

export function updateSoundSettings(patch: Partial<SoundSettings>): SoundSettings {
  const next: SoundSettings = {
    ...getSoundSettings(),
    ...patch,
  };
  next.masterVolume = Math.max(0, Math.min(1, Number(next.masterVolume) || 0));
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    const anyOn = (next.uiSounds || next.callSounds || next.notificationSounds) && next.masterVolume > 0;
    localStorage.setItem(LEGACY_KEY, anyOn ? 'true' : 'false');
  } catch {}
  if (!next.callSounds || next.masterVolume <= 0) {
    stopAllCallLoops();
  }
  return next;
}

export function isSoundEnabled(): boolean {
  const s = getSoundSettings();
  return s.masterVolume > 0 && (s.uiSounds || s.callSounds || s.notificationSounds);
}

export function setSoundEnabled(enabled: boolean) {
  updateSoundSettings({
    uiSounds: enabled,
    callSounds: enabled,
    notificationSounds: enabled,
  });
}

function canPlay(category: SoundCategory): number {
  const s = getSoundSettings();
  if (s.masterVolume <= 0) return 0;
  if (category === 'ui' && !s.uiSounds) return 0;
  if (category === 'call' && !s.callSounds) return 0;
  if (category === 'notification' && !s.notificationSounds) return 0;
  return s.masterVolume;
}

function hookGestureUnlock() {
  if (gestureHooked || typeof window === 'undefined') return;
  gestureHooked = true;
  const unlock = () => {
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}

function getAudioContext(): AudioContext | null {
  try {
    hookGestureUnlock();
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** Pre-warms AudioContext on user gesture so sounds play with zero delay. */
export function warmAudio() {
  getAudioContext();
}

function playTone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    type?: OscillatorType;
    startOffset?: number;
    duration: number;
    peakGain: number;
    attack?: number;
  }
) {
  const now = ctx.currentTime + (opts.startOffset ?? 0);
  const attack = opts.attack ?? 0.012;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = opts.type ?? 'sine';
  osc.frequency.setValueAtTime(opts.freq, now);
  if (opts.endFreq && opts.endFreq > 0) {
    osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + opts.duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.001, opts.peakGain), now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + opts.duration + 0.02);
}

/* ─── UI SOUND EFFECTS ──────────────────────────────────────────────────── */

export function playTapSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 540, endFreq: 190, duration: 0.042, peakGain: 0.13 * vol, attack: 0.005 });
  } catch {}
}

export function playConfirmSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 523.25, duration: 0.11, peakGain: 0.16 * vol });
    playTone(ctx, { freq: 783.99, startOffset: 0.06, duration: 0.16, peakGain: 0.18 * vol });
  } catch {}
}

export function playModalOpenSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 420, endFreq: 640, duration: 0.09, peakGain: 0.11 * vol, attack: 0.01 });
  } catch {}
}

export function playModalCloseSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 560, endFreq: 370, duration: 0.085, peakGain: 0.1 * vol, attack: 0.008 });
  } catch {}
}

export function playSuccessSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 523.25, duration: 0.12, peakGain: 0.16 * vol });
    playTone(ctx, { freq: 659.25, startOffset: 0.065, duration: 0.14, peakGain: 0.17 * vol });
    playTone(ctx, { freq: 783.99, startOffset: 0.13, duration: 0.24, peakGain: 0.2 * vol });
  } catch {}
}

export function playErrorSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 240, endFreq: 200, type: 'triangle', duration: 0.11, peakGain: 0.16 * vol });
    playTone(ctx, { freq: 195, endFreq: 160, type: 'triangle', startOffset: 0.1, duration: 0.14, peakGain: 0.15 * vol });
  } catch {}
}

export function playStarSound(starIndex = 3) {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const pitches = [1046.5, 1174.66, 1318.51, 1567.98, 2093.0];
    const freq = pitches[Math.max(0, Math.min(starIndex - 1, pitches.length - 1))];
    playTone(ctx, { freq, duration: 0.34, peakGain: 0.22 * vol });
  } catch {}
}

export function playNewQuestionSound() {
  const vol = canPlay('ui');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 880, endFreq: 1318.5, duration: 0.16, peakGain: 0.15 * vol });
    playTone(ctx, { freq: 1046.5, endFreq: 1567.98, type: 'triangle', startOffset: 0.045, duration: 0.2, peakGain: 0.13 * vol });
  } catch {}
}

/* ─── CALL & SPEAKING SOUNDS ────────────────────────────────────────────── */

export function playMatchChime() {
  const vol = canPlay('call');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 1318.51, duration: 0.68, peakGain: 0.28 * vol });
    playTone(ctx, { freq: 2637.02, type: 'triangle', duration: 0.45, peakGain: 0.13 * vol });
  } catch {}
}

export function playPartnerJoinedSound() {
  const vol = canPlay('call');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 659.25, duration: 0.14, peakGain: 0.18 * vol });
    playTone(ctx, { freq: 880, startOffset: 0.08, duration: 0.24, peakGain: 0.2 * vol });
  } catch {}
}

export function playMicToggleSound(unmuted: boolean) {
  const vol = canPlay('call');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (unmuted) {
      playTone(ctx, { freq: 520, endFreq: 840, duration: 0.08, peakGain: 0.16 * vol });
    } else {
      playTone(ctx, { freq: 780, endFreq: 420, duration: 0.08, peakGain: 0.16 * vol });
    }
  } catch {}
}

export function playCallEndSound() {
  const vol = canPlay('call');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 783.99, duration: 0.15, peakGain: 0.22 * vol });
    playTone(ctx, { freq: 523.25, startOffset: 0.12, duration: 0.28, peakGain: 0.2 * vol });
  } catch {}
}

export function playCallDeclinedSound() {
  const vol = canPlay('call');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 440, duration: 0.14, peakGain: 0.18 * vol });
    playTone(ctx, { freq: 329.63, startOffset: 0.15, duration: 0.22, peakGain: 0.18 * vol });
  } catch {}
}

export function stopOutgoingRingback() {
  if (ringbackTimer !== null) {
    clearInterval(ringbackTimer);
    ringbackTimer = null;
  }
  if (ringbackTimeout !== null) {
    clearTimeout(ringbackTimeout);
    ringbackTimeout = null;
  }
}

export function startOutgoingRingback() {
  stopOutgoingRingback();
  const playPulse = () => {
    const vol = canPlay('call');
    if (!vol) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      playTone(ctx, { freq: 440, duration: 0.9, peakGain: 0.11 * vol, attack: 0.03 });
      playTone(ctx, { freq: 480, duration: 0.9, peakGain: 0.09 * vol, attack: 0.03 });
    } catch {}
  };
  playPulse();
  ringbackTimer = window.setInterval(playPulse, 3200);
  ringbackTimeout = window.setTimeout(stopOutgoingRingback, 35_000);
}

export function stopIncomingRingtone() {
  if (incomingTimer !== null) {
    clearInterval(incomingTimer);
    incomingTimer = null;
  }
  if (incomingTimeout !== null) {
    clearTimeout(incomingTimeout);
    incomingTimeout = null;
  }
}

export function startIncomingRingtone() {
  stopIncomingRingtone();
  const playMotif = () => {
    const vol = canPlay('call');
    if (!vol) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;
      playTone(ctx, { freq: 659.25, duration: 0.18, peakGain: 0.22 * vol });
      playTone(ctx, { freq: 783.99, startOffset: 0.14, duration: 0.18, peakGain: 0.22 * vol });
      playTone(ctx, { freq: 987.77, startOffset: 0.28, duration: 0.34, peakGain: 0.24 * vol });
    } catch {}
  };
  playMotif();
  incomingTimer = window.setInterval(playMotif, 2400);
  incomingTimeout = window.setTimeout(stopIncomingRingtone, 30_000);
}

export function stopAllCallLoops() {
  stopOutgoingRingback();
  stopIncomingRingtone();
}

/* ─── NOTIFICATION SOUNDS ───────────────────────────────────────────────── */

export function playMessageSound() {
  const vol = canPlay('notification');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 698.46, endFreq: 987.77, duration: 0.16, peakGain: 0.2 * vol });
  } catch {}
}

export function playNotificationSound() {
  const vol = canPlay('notification');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    playTone(ctx, { freq: 783.99, duration: 0.14, peakGain: 0.18 * vol });
    playTone(ctx, { freq: 987.77, startOffset: 0.09, duration: 0.22, peakGain: 0.19 * vol });
  } catch {}
}

export function playTimerDoneSound() {
  const vol = canPlay('notification');
  if (!vol) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    [0, 0.18].forEach((offset) => {
      playTone(ctx, { freq: 880, startOffset: offset, duration: 0.24, peakGain: 0.24 * vol });
    });
  } catch {}
}
