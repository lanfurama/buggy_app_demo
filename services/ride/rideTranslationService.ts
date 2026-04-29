import { apiClient } from '../apiClient';
import logger from '../../utils/logger';

/**
 * Reusable utility to translate a message for a guest.
 * Uses the backend translate endpoint which respects admin AI provider config.
 * @param message The original message text.
 * @param targetLanguage The target language name (e.g., 'Vietnamese', 'Korean', 'Japanese').
 * @returns The translated message, or the original message if translation fails or is not needed.
 */
export const translateForGuest = async (message: string, targetLanguage: string): Promise<string> => {
    // If no target language, or it's English/Original, return original message
    if (!targetLanguage || targetLanguage === 'Original' || targetLanguage === 'English') {
        return message;
    }

    try {
        const result = await apiClient.post<{ translated: string }>('/chatbot/guest/translate', {
            text: message,
            targetLanguage,
        });
        if (result?.translated && result.translated !== message) {
            return result.translated;
        }
        return message;
    } catch (error) {
        logger.error('[rideTranslationService] Translation failed:', { error, message, targetLanguage });
        // Return original message on failure
        return message;
    }
};
