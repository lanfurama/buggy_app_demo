import { Request, Response } from 'express';
import pool from '../../_config/database.js';
import { getUserFriendlyError, getErrorStatusCode, createErrorResponse } from '../../_utils/errorUtils.js';
import { getProvider } from '../../_services/aiProviderService.js';
import { buildSystemPrompt } from '../../_services/knowledgeService.js';
import { configController } from './configController.js';
import logger from '../../_utils/logger.js';

export const testController = {
  async runTest(req: Request, res: Response) {
    try {
      const { question, configId } = req.body;
      if (!question) return res.status(400).json({ error: 'question is required' });

      const config = configId
        ? await configController.getByIdDecrypted(parseInt(configId))
        : await configController.getActiveDecrypted();

      if (!config) return res.status(400).json({ error: 'No chatbot config found' });

      const basePrompt = config.system_prompt || 'You are a helpful hotel concierge assistant.';
      const systemPrompt = await buildSystemPrompt(basePrompt);

      const provider = getProvider(config);
      const start = Date.now();
      const answer = await provider.chat(systemPrompt, question);
      const latencyMs = Date.now() - start;

      await pool.query(
        `INSERT INTO chatbot_test_logs (config_id, question, answer, provider, model, latency_ms)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [config.id, question, answer, config.provider, config.model ?? null, latencyMs]
      );

      res.json({ answer, provider: config.provider, model: config.model ?? null, latencyMs });
    } catch (error: any) {
      const status = getErrorStatusCode(error);
      res.status(status).json(createErrorResponse(error));
    }
  },

  async getLogs(req: Request, res: Response) {
    try {
      const { page = '1', limit = '20' } = req.query as Record<string, string>;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const { rows } = await pool.query(
        `SELECT * FROM chatbot_test_logs ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
        [parseInt(limit), offset]
      );
      res.json(rows);
    } catch (error: any) {
      const status = getErrorStatusCode(error);
      res.status(status).json(createErrorResponse(error));
    }
  },
};
