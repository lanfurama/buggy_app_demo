// AudioContext management, guest/driver chimes, vibration feedback for buggy notifications

const VIBRATE_PATTERN = [150, 80, 150];
let guestAudioContext: AudioContext | null = null;

const getAudioContextCtor = (): typeof AudioContext | null =>
  window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext || null;

function getOrCreateGuestAudioContext(): AudioContext | null {
  const Ctx = getAudioContextCtor();
  if (!Ctx) return null;
  if (guestAudioContext && guestAudioContext.state !== 'closed') return guestAudioContext;
  guestAudioContext = new Ctx();
  return guestAudioContext;
}

export function unlockGuestAudioContext(): void {
  const ctx = getOrCreateGuestAudioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function playTone(ctx: AudioContext, type: OscillatorType, freq: number, start: number, duration: number, volume: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.start(start);
  osc.stop(start + duration);
}

/** Ding-dong (C5→E5) — used for driver notifications */
export function playNotificationChime(ctx: AudioContext): void {
  const now = ctx.currentTime;
  playTone(ctx, 'sine', 523.25, now, 0.14, 0.11);
  playTone(ctx, 'sine', 659.25, now + 0.16, 0.16, 0.1);
}

/** 3-note rising arpeggio (A4→C5→E5) — used for guest notifications */
function playGuestChime(ctx: AudioContext): void {
  const now = ctx.currentTime;
  playTone(ctx, 'triangle', 440, now, 0.1, 0.1);
  playTone(ctx, 'triangle', 523.25, now + 0.12, 0.1, 0.1);
  playTone(ctx, 'triangle', 659.25, now + 0.24, 0.14, 0.12);
}

/** Chime only (no vibration) — for SEARCHING polling loop */
export const playGuestChimeOnly = (soundEnabled: boolean): void => {
  if (!soundEnabled) return;
  try {
    const ctx = getOrCreateGuestAudioContext();
    if (!ctx) return;
    const play = () => playGuestChime(ctx);
    ctx.state === 'suspended' ? ctx.resume().then(play).catch(() => {}) : play();
  } catch { /* ignore */ }
};

/** Chime + vibration — for status change events */
export const playGuestNotificationFeedback = (soundEnabled: boolean, vibrateEnabled: boolean): void => {
  if (vibrateEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
    try { navigator.vibrate(VIBRATE_PATTERN); } catch { /* ignore */ }
  }
  if (!soundEnabled) return;
  try {
    const ctx = getOrCreateGuestAudioContext();
    if (!ctx) return;
    const play = () => playGuestChime(ctx);
    ctx.state === 'suspended' ? ctx.resume().then(play).catch(() => {}) : play();
  } catch { /* ignore */ }
};

/** Legacy single-oscillator sound — kept for BuggyNotificationBell compatibility */
export const playNotificationSound = (soundEnabled: boolean): void => {
  if (!soundEnabled) return;
  try {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return;
    const audioContext = new AudioCtx();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    const duration = 0.6;
    gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.3, audioContext.currentTime + 0.2);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
  } catch { /* ignore */ }
};
