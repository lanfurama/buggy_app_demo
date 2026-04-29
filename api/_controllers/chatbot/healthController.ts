import { Request, Response } from 'express';
import { getProvider } from '../../_services/aiProviderService.js';
import { configController } from './configController.js';
import { classifyError } from './chatHelpers.js';
import pool from '../../_config/database.js';
import logger from '../../_utils/logger.js';

export const healthController = {
  /** Lightweight probe: is the active provider reachable? */
  async health(_req: Request, res: Response) {
    try {
      const config = await configController.getActiveDecrypted();
      if (!config) {
        return res.json({ status: 'config_error', message: 'No active AI provider configured' });
      }

      // Try active provider first
      try {
        const provider = getProvider(config);
        await provider.chat('Reply with OK', 'Hi');
        return res.json({ status: 'online', provider: config.provider, model: config.model });
      } catch (primaryError: any) {
        logger.warn({ err: primaryError, provider: config.provider }, 'Primary provider health check failed, trying fallbacks');
      }

      // Try fallback providers
      const { rows: fallbacks } = await pool.query(
        'SELECT id FROM chatbot_config WHERE id != $1 ORDER BY id',
        [config.id],
      );
      for (const fb of fallbacks) {
        try {
          const fbConfig = await configController.getByIdDecrypted(fb.id);
          if (!fbConfig) continue;
          const fbProvider = getProvider(fbConfig);
          await fbProvider.chat('Reply with OK', 'Hi');
          return res.json({ status: 'online', provider: fbConfig.provider, model: fbConfig.model, fallback: true });
        } catch { /* try next */ }
      }

      res.json({ status: 'limited', message: 'All AI providers are unavailable' });
    } catch (error: any) {
      logger.error({ err: error }, 'Guest AI health check failed');
      const status = classifyError(error);
      res.json({
        status,
        message: status === 'limited' ? 'AI quota exceeded' : status === 'config_error' ? 'Invalid API key' : 'AI provider error',
      });
    }
  },
};
