import { Modality, LiveServerMessage } from "@google/genai";
import { ai } from "./client.js";

export const connectLiveSession = async (
  onOpen: () => void,
  onMessage: (msg: LiveServerMessage) => void,
  onClose: () => void,
  onError: (err: any) => void,
) => {
  if (!ai) {
    throw new Error(
      "Gemini API key is not configured. Please set VITE_GEMINI_API_KEY in your environment variables.",
    );
  }
  return ai.live.connect({
    model: "gemini-2.0-flash-native-audio-preview-09-2025",
    callbacks: {
      onopen: onOpen,
      onmessage: onMessage,
      onclose: onClose,
      onerror: onError,
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
      },
      systemInstruction: {
        parts: [{ text: "You are a helpful resort concierge." }],
      },
    },
  });
};
