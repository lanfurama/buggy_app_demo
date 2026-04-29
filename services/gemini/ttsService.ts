import { Modality } from "@google/genai";
import { ai } from "./client.js";
import logger from "../../utils/logger.js";
import { decode } from "./ttsUtils.js";

export const speakText = async (text: string): Promise<AudioBuffer | null> => {
  if (!ai) {
    logger.error("Gemini AI is not initialized. Cannot generate speech.");
    return null;
  }

  try {
    logger.debug("TTS: Calling Gemini API", { textPreview: text.substring(0, 50) + "..." });
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Kore" },
          },
        },
      },
    });

    logger.debug("TTS: Response received", { response });
    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      logger.error("TTS: No audio data in response");
      logger.debug("TTS: Response structure", { responseStructure: JSON.stringify(response, null, 2) });
      return null;
    }

    logger.debug("TTS: Audio data found", { length: base64Audio.length });

    const outputAudioContext = new (
      window.AudioContext || (window as any).webkitAudioContext
    )();

    if (outputAudioContext.state === "suspended") {
      logger.debug("TTS: Resuming suspended AudioContext");
      await outputAudioContext.resume();
    }

    const decodedBytes = decode(base64Audio);
    logger.debug("TTS: Decoded bytes", { length: decodedBytes.length });

    try {
      const audioBuffer = await outputAudioContext.decodeAudioData(decodedBytes.buffer);
      logger.debug("TTS: Audio buffer decoded successfully", { duration: audioBuffer.duration, sampleRate: audioBuffer.sampleRate });
      return audioBuffer;
    } catch (decodeError) {
      logger.error("TTS: Error decoding audio data", { error: decodeError });
      outputAudioContext.close();
      return null;
    }
  } catch (error) {
    logger.error("TTS Error", { error });
    if (error instanceof Error) {
      logger.error("TTS Error details", { message: error.message, stack: error.stack });
    }
    return null;
  }
};
