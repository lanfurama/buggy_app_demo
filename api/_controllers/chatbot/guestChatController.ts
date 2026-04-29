import { Request, Response } from 'express';
import { getProvider } from '../../_services/aiProviderService.js';
import { buildSystemPrompt, getActiveResortInfo } from '../../_services/knowledgeService.js';
import { retrieveContext, buildRagSystemPrompt } from '../../_services/ragService.js';
import { configController } from './configController.js';
import { buildConversationContext, parseRichResponse, extractPlainText, classifyError } from './chatHelpers.js';
import pool from '../../_config/database.js';
import logger from '../../_utils/logger.js';

// Re-export split controllers for backward-compatible imports
export { healthController } from './healthController.js';
export { categorizeController } from './categorizeController.js';
export { translateController } from './translateController.js';

/** Try fallback providers when primary fails. Returns answer or null. */
async function tryFallbackProviders(systemPrompt: string, message: string, primaryId: number) {
  const { rows: fallbacks } = await pool.query(
    'SELECT id FROM chatbot_config WHERE id != $1 ORDER BY id',
    [primaryId],
  );
  for (const fb of fallbacks) {
    try {
      const fbConfig = await configController.getByIdDecrypted(fb.id);
      if (!fbConfig) continue;
      const fbProvider = getProvider(fbConfig);
      const answer = await fbProvider.chat(systemPrompt, message);
      logger.info({ provider: fbConfig.provider, model: fbConfig.model }, 'Fallback provider succeeded');
      return { answer, provider: fbConfig.provider };
    } catch (fbError) {
      logger.warn({ err: fbError, configId: fb.id }, 'Fallback provider also failed');
    }
  }
  return null;
}

/** Build system prompt with optional RAG context. */
async function buildPrompt(config: any, message: string) {
  const basePromptRaw = config.system_prompt || 'You are a helpful hotel concierge assistant.';
  const resortInfo = await getActiveResortInfo();
  const basePrompt = resortInfo
    ? `${basePromptRaw}\n\n--- Resort Identity ---\n${resortInfo}\nAlways use this resort name and location. Never mention any other hotel or resort.`
    : basePromptRaw;

  let ragInfo: { embeddingMs: number; searchMs: number; itemCount: number } | null = null;

  if ((config as any).use_rag) {
    try {
      const context = await retrieveContext(message);
      const systemPrompt = buildRagSystemPrompt(basePrompt, context);
      ragInfo = { embeddingMs: context.embeddingMs, searchMs: context.searchMs, itemCount: context.items.length };
      return { systemPrompt, ragInfo };
    } catch (ragError) {
      logger.warn({ err: ragError }, 'RAG retrieval failed, falling back to full knowledge base');
    }
  }

  const systemPrompt = await buildSystemPrompt(basePrompt);
  return { systemPrompt, ragInfo };
}

export const guestChatController = {
  /** Chat: send guest message through the active provider. Uses RAG if enabled. */
  async chat(req: Request, res: Response) {
    try {
      const { message, roomNumber } = req.body;
      if (!message) return res.status(400).json({ error: 'message is required' });

      const config = await configController.getActiveDecrypted();
      if (!config) return res.status(503).json({ error: 'No active AI provider configured', status: 'config_error' });

      let { systemPrompt, ragInfo } = await buildPrompt(config, message);

      // Append conversation history
      if (roomNumber) {
        const history = await buildConversationContext(roomNumber);
        if (history) systemPrompt += history;
      }

      let rawAnswer: string;
      let usedProvider = config.provider;
      const start = Date.now();

      try {
        const provider = getProvider(config);
        rawAnswer = await provider.chat(systemPrompt, message);
      } catch (primaryError: any) {
        logger.warn({ err: primaryError, provider: config.provider }, 'Primary AI provider failed, trying fallback');
        const fallback = await tryFallbackProviders(systemPrompt, message, config.id);
        if (!fallback) throw primaryError;
        rawAnswer = fallback.answer;
        usedProvider = fallback.provider;
      }

      const aiMs = Date.now() - start;
      const parsed = parseRichResponse(rawAnswer);

      res.json({
        answer: extractPlainText(parsed),
        blocks: parsed.blocks,
        category: parsed.category,
        provider: usedProvider,
        ...(ragInfo ? { rag: ragInfo } : {}),
        aiMs,
      });
    } catch (error: any) {
      logger.error({ err: error }, 'Guest chat error');
      const status = classifyError(error);
      const httpCode = status === 'limited' ? 429 : status === 'config_error' ? 401 : 500;
      res.status(httpCode).json({ error: error?.message || 'AI provider error', status });
    }
  },
};
