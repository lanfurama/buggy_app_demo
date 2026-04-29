import { useEffect, useRef } from 'react';

// ─── Shared AudioContext singleton ──────────────────────────────────
// Reuse a single AudioContext across all hook instances and unlock it
// once on the first user gesture so it works in Android WebView.
let sharedAudioCtx: AudioContext | null = null;
let audioUnlocked = false;

function getAudioContext(): AudioContext | null {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    return sharedAudioCtx;
}

function unlockAudioOnGesture() {
    if (audioUnlocked) return;

    const unlock = () => {
        const ctx = getAudioContext();
        if (!ctx) return;

        if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }

        // Play a silent buffer to fully unlock on iOS/Android WebView
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);

        audioUnlocked = true;
        document.removeEventListener('touchstart', unlock, true);
        document.removeEventListener('click', unlock, true);
    };

    document.addEventListener('touchstart', unlock, { capture: true, once: true });
    document.addEventListener('click', unlock, { capture: true, once: true });
}

/** Two-note "ding-dong" chime via the Web Audio API. */
function playNotificationChime(ctx: AudioContext) {
    const now = ctx.currentTime;
    const playTone = (freq: number, start: number, duration: number, volume: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(gain);
        gain.connect(ctx.destination);
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(volume, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        osc.start(start);
        osc.stop(start + duration);
    };
    playTone(523.25, now, 0.14, 0.11);       // C5
    playTone(659.25, now + 0.16, 0.16, 0.1); // E5
}

/** Vibration sequence: 150ms on, 80ms off, 150ms on — mirrors the "ding-dong" chime. */
const VIBRATE_PATTERN = [150, 80, 150];

export interface UseDriverAlertFeedbackOptions {
    soundEnabled?: boolean;
    vibrateEnabled?: boolean;
    intervalMs?: number;
}

/**
 * Plays a recurring chime + vibration while `hasAlert` is true. Headless —
 * no UI. Used when there's a new ride request, a guest waiting for pickup,
 * a trip pending completion, or a merge suggestion to action.
 */
export function useDriverAlertFeedback(
    hasAlert: boolean,
    options: UseDriverAlertFeedbackOptions = {}
) {
    const { soundEnabled = true, vibrateEnabled = true, intervalMs = 2500 } = options;
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Use refs to avoid recreating interval when options change
    const soundEnabledRef = useRef(soundEnabled);
    const vibrateEnabledRef = useRef(vibrateEnabled);
    soundEnabledRef.current = soundEnabled;
    vibrateEnabledRef.current = vibrateEnabled;

    // Register audio unlock listener once on mount
    useEffect(() => {
        unlockAudioOnGesture();
    }, []);

    useEffect(() => {
        if (!hasAlert) return;

        const tick = () => {
            if (soundEnabledRef.current) {
                try {
                    const ctx = getAudioContext();
                    if (ctx) {
                        if (ctx.state === 'suspended') {
                            ctx.resume().then(() => playNotificationChime(ctx)).catch(() => {});
                        } else {
                            playNotificationChime(ctx);
                        }
                    }
                } catch {
                    // Ignore autoplay / audio errors
                }
            }
            if (vibrateEnabledRef.current && typeof navigator !== 'undefined' && navigator.vibrate) {
                try {
                    navigator.vibrate(VIBRATE_PATTERN);
                } catch {
                    // Ignore
                }
            }
        };

        intervalRef.current = setInterval(tick, intervalMs);
        tick();

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [hasAlert, intervalMs]);

    // Cleanup AudioContext on unmount only
    useEffect(() => {
        return () => {
            if (sharedAudioCtx) {
                sharedAudioCtx.close().catch(() => {});
                sharedAudioCtx = null;
                audioUnlocked = false;
            }
        };
    }, []);
}
