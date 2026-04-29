import { Request, Response } from 'express';
import { getProvider } from '../../_services/aiProviderService.js';
import { configController } from './configController.js';
import logger from '../../_utils/logger.js';

export const translateController = {
  /** Translate text using the active provider. */
  async translate(req: Request, res: Response) {
    try {
      const { text, targetLanguage } = req.body;
      if (!text || !targetLanguage) return res.status(400).json({ error: 'text and targetLanguage are required' });
      if (targetLanguage === 'Original' || targetLanguage === 'English') return res.json({ translated: text });

      const config = await configController.getActiveDecrypted();
      if (!config) return res.json({ translated: text });

      const provider = getProvider(config);
      const result = await provider.chat(
        'You are a translator. Only output the translated text, no explanations. Preserve the original tone (polite, service-oriented).',
        `Translate the following text into ${targetLanguage}:\n\n"${text.replace(/"/g, '\\"')}"`,
      );
      res.json({ translated: result?.trim() || text });
    } catch (error: any) {
      logger.warn({ err: error }, 'Translation fallback to original');
      res.json({ translated: req.body.text });
    }
  },
};
