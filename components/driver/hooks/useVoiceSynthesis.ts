import { useEffect, useCallback } from 'react';

const LOOP_GAP_MS = 2000;

// ─── Module-level singleton state ───────────────────────────────────
let voiceRef: SpeechSynthesisVoice | null = null;
let loopTimer: ReturnType<typeof setTimeout> | null = null;
let currentUtteranceId = 0;
let voicesLoaded = false;

// Detect Web Speech API support (Android WebView doesn't have it)
const HAS_SPEECH_SYNTHESIS =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof window.SpeechSynthesisUtterance !== 'undefined';

// ─── Audio file fallback state ──────────────────────────────────────
let currentAudio: HTMLAudioElement | null = null;

// ─── Web Speech API helpers (browser only) ──────────────────────────
function selectVietnameseVoice() {
  if (!HAS_SPEECH_SYNTHESIS) return;
  const voices = window.speechSynthesis.getVoices();
  const viVoice = voices.find((v) => v.lang.startsWith('vi'));
  if (viVoice) voiceRef = viVoice;
}

// ─── Shared helpers ─────────────────────────────────────────────────
function clearLoop() {
  if (loopTimer) {
    clearTimeout(loopTimer);
    loopTimer = null;
  }
}

// ─── Audio file fallback (for Android WebView) ──────────────────────
// Maps voice template text → pre-generated audio file in /audio/
// Files are generated once by scripts/generate-voice-audio.py
const TEXT_TO_FILE: Record<string, string> = {
  'Đang đến đón khách, vui lòng đến điểm đón': 'HEADING_TO_PICKUP',
  'Đã đón khách, vui lòng đưa khách đến điểm cuối': 'ON_TRIP',
  'Đã trả khách, cảm ơn bạn': 'GUEST_DROPPED_OFF',
  'Chuyến đã bị hủy': 'RIDE_CANCELLED',
  'Có gợi ý ghép chuyến': 'MERGE_SUGGESTION',
  'Đã ghép chuyến, vui lòng đến đón khách': 'MERGE_ACCEPTED',
  'Đã đón khách, vui lòng đưa khách đến điểm cuối': 'MERGED_GUEST_PICKED_UP',
  'Đã trả khách': 'MERGED_GUEST_DROPPED_OFF',
  'Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn': 'MERGED_ALL_COMPLETED',
  'Đã đón khách, vui lòng đến đón khách tiếp theo': 'MERGED_NEXT_PICKUP',
  'Đã đón tất cả khách, vui lòng đưa khách đến điểm cuối': 'MERGED_ALL_ONTRIP',
  'Đã trả khách, vui lòng đưa khách còn lại đến điểm cuối': 'MERGED_REMAINING_ONTRIP',
  'Đã trả khách, vui lòng đến đón khách còn lại': 'MERGED_REMAINING_PICKUP',
  'Có tin nhắn mới từ khách': 'NEW_CHAT_MESSAGE',
  'Chào bạn ngày mới, vui lòng chọn xe để bắt đầu hành trình': 'WELCOME_SELECT_VEHICLE',
};

// Dynamic NEW_RIDE_REQUEST text → best matching file
function findAudioFile(text: string): string | null {
  // Exact match for fixed templates
  const exact = TEXT_TO_FILE[text];
  if (exact) return `/audio/${exact}.mp3`;

  // Dynamic match for NEW_RIDE_REQUEST variants
  if (text.startsWith('Có khách mới')) {
    // Try guest count variants: "Có khách mới, số lượng N"
    const countMatch = text.match(/số lượng (\d+)/);
    if (countMatch) {
      const count = parseInt(countMatch[1], 10);
      if (count >= 2 && count <= 7) return `/audio/NEW_RIDE_${count}.mp3`;
    }

    // Try special note variants
    if (text.includes('hành lý')) return '/audio/NEW_RIDE_LUGGAGE.mp3';
    if (text.includes('em bé')) return '/audio/NEW_RIDE_BABY.mp3';
    if (text.includes('xe lăn')) return '/audio/NEW_RIDE_WHEELCHAIR.mp3';

    // Fallback: base "Có khách mới"
    return '/audio/NEW_RIDE_BASE.mp3';
  }

  return null;
}

function audioSayOnce(text: string, onEnd?: () => void) {
  const myId = ++currentUtteranceId;

  // Stop any currently playing audio
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }

  const filePath = findAudioFile(text);
  if (!filePath) {
    onEnd?.();
    return;
  }

  const audio = new Audio(filePath);
  currentAudio = audio;

  audio.onended = () => {
    currentAudio = null;
    if (myId === currentUtteranceId) onEnd?.();
  };
  audio.onerror = () => {
    currentAudio = null;
    if (myId === currentUtteranceId) onEnd?.();
  };

  audio.play().catch(() => {
    currentAudio = null;
    if (myId === currentUtteranceId) onEnd?.();
  });
}

// ─── Web Speech API ────────────────────────────────────────────────
function webSayOnce(text: string, onEnd?: () => void) {
  if (!HAS_SPEECH_SYNTHESIS) return;

  window.speechSynthesis.cancel();

  const myId = ++currentUtteranceId;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'vi-VN';
  utterance.rate = 1.0;
  if (voiceRef) utterance.voice = voiceRef;

  utterance.onend = () => {
    if (myId === currentUtteranceId) onEnd?.();
  };
  utterance.onerror = (e) => {
    if (e.error !== 'canceled' && myId === currentUtteranceId) onEnd?.();
  };

  window.speechSynthesis.speak(utterance);
}

// ─── Unified sayOnce ───────────────────────────────────────────────
function sayOnce(text: string, onEnd?: () => void) {
  clearLoop();

  if (HAS_SPEECH_SYNTHESIS) {
    webSayOnce(text, onEnd);
  } else {
    // Fallback: play pre-generated audio file
    audioSayOnce(text, onEnd);
  }
}

/**
 * Singleton wrapper around TTS.
 * - Browsers with speechSynthesis: uses Web Speech API (original behavior)
 * - Android WebView (no speechSynthesis): plays pre-generated MP3 files
 *   from /audio/ directory (generated by scripts/generate-voice-audio.py)
 *
 * All hook instances share the same loop timer and voice,
 * so speak/speakLoop/stop from any consumer affects the global state.
 */
export function useVoiceSynthesis() {
  // One-time voice loading (web only — audio file fallback needs no setup)
  useEffect(() => {
    if (HAS_SPEECH_SYNTHESIS && !voicesLoaded) {
      voicesLoaded = true;
      selectVietnameseVoice();
      window.speechSynthesis.addEventListener('voiceschanged', selectVietnameseVoice);
    }
  }, []);

  const speak = useCallback((text: string) => {
    sayOnce(text);
  }, []);

  const speakLoop = useCallback((text: string) => {
    const scheduleNext = () => {
      loopTimer = setTimeout(() => {
        sayOnce(text, scheduleNext);
      }, LOOP_GAP_MS);
    };

    sayOnce(text, scheduleNext);
  }, []);

  const stop = useCallback(() => {
    clearLoop();
    currentUtteranceId++;
    if (HAS_SPEECH_SYNTHESIS) {
      window.speechSynthesis.cancel();
    }
    // Stop audio file playback
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
      currentAudio = null;
    }
  }, []);

  return { speak, speakLoop, stop };
}
