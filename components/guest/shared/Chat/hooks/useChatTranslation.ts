// TODO: new hook — extracted from components/ServiceChat.tsx (8-language translation)
// Responsibility: translates outgoing messages for staff and incoming messages for guests.
// Delegates to services/geminiService.translateText.
// Target: ≤70 lines
export const useChatTranslation = (_targetLanguage: string) => {
  // TODO: extract language detection + translateText calls from components/ServiceChat.tsx
  return {
    translate: async (text: string): Promise<string> => text,
    detectedLanguage: null as string | null,
  };
};
