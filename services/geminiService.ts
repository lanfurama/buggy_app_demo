// Backward-compatible re-export — all logic in services/gemini/
export * from './gemini/index.js';

// Hybrid layer — mock fallback when VITE_GEMINI_API_KEY is not set
import { isGeminiConfigured, mockChatReply } from './geminiServiceMock';
export { isGeminiConfigured, mockChatReply };

/**
 * sendChatMessage — single-turn chat entry point for ConciergeChat and similar consumers.
 *
 * Behaviour:
 *  - No VITE_GEMINI_API_KEY  →  returns a canned mock reply (demo mode, no network call)
 *  - Key present             →  creates a real Gemini chat session and sends the message
 *
 * NOTE: createChatSession() is stateful (maintains multi-turn history on the returned
 * chat object). For a simple single-turn wrapper we create a fresh session per call.
 * Consumers that need persistent conversation history should call createChatSession()
 * directly and keep the session alive themselves.
 */
export async function sendChatMessage(message: string, language: string = 'en'): Promise<string> {
  if (!isGeminiConfigured()) {
    return mockChatReply(message, language);
  }

  try {
    const { createChatSession } = await import('./gemini/chatSession.js');
    const session = await createChatSession();
    if (session && typeof (session as any).sendMessage === 'function') {
      const response = await (session as any).sendMessage({ message });
      // Gemini SDK returns { text: string } or similar; extract text safely
      return response?.text ?? response?.candidates?.[0]?.content?.parts?.[0]?.text ?? String(response ?? '');
    }
    console.warn('[geminiService] createChatSession returned unexpected shape — falling back to mock');
    return mockChatReply(message, language);
  } catch (err) {
    console.error('[geminiService] Error calling real Gemini, falling back to mock:', err);
    return mockChatReply(message, language);
  }
}
