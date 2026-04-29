import { Request, Response } from 'express';
import crypto from 'crypto';
import pool from '../../_config/database.js';
import { embedAllContent, getEmbeddingStatus } from '../../_services/embeddingService.js';
import { invalidateEmbeddingCache } from '../../_services/ragService.js';
import logger from '../../_utils/logger.js';

const ALGO = 'aes-256-cbc';
const ENC_KEY = Buffer.from(
  (process.env.API_KEY_ENCRYPTION_SECRET ?? 'default_secret_32_chars_padxxxxx').padEnd(32).slice(0, 32)
);

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGO, ENC_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function maskKey(stored: string): string {
  try {
    const [ivHex, encHex] = stored.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGO, ENC_KEY, iv);
    const plain = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
    return '****' + plain.slice(-4);
  } catch {
    return '****';
  }
}

export const embeddingController = {
  /** Get embedding status and counts. */
  async status(_req: Request, res: Response) {
    try {
      const status = await getEmbeddingStatus();
      // Mask API key if config exists
      if (status.config && (status.config as any).api_key) {
        (status.config as any).api_key = undefined;
      }
      res.json(status);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /** Trigger full re-embed of all content. */
  async rebuild(_req: Request, res: Response) {
    try {
      logger.info('Starting full embedding rebuild...');
      const report = await embedAllContent();
      invalidateEmbeddingCache();
      logger.info({ report }, 'Embedding rebuild complete');
      res.json(report);
    } catch (error: any) {
      logger.error({ err: error }, 'Embedding rebuild failed');
      res.status(500).json({ error: error.message });
    }
  },

  /** Get or create embedding config. */
  async getConfig(_req: Request, res: Response) {
    try {
      const { rows } = await pool.query('SELECT * FROM embedding_config ORDER BY id LIMIT 1');
      if (!rows[0]) return res.json(null);
      res.json({ ...rows[0], api_key: maskKey(rows[0].api_key) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /** Save embedding config (create or update). */
  async saveConfig(req: Request, res: Response) {
    try {
      const { api_key, model, provider } = req.body;
      if (!api_key) return res.status(400).json({ error: 'api_key is required' });

      const encrypted = encrypt(api_key);
      const { rows: existing } = await pool.query('SELECT id FROM embedding_config ORDER BY id LIMIT 1');

      let result;
      if (existing[0]) {
        result = await pool.query(
          `UPDATE embedding_config SET api_key = $1, model = COALESCE($2, model), provider = COALESCE($3, provider) WHERE id = $4 RETURNING *`,
          [encrypted, model ?? null, provider ?? null, existing[0].id],
        );
      } else {
        result = await pool.query(
          `INSERT INTO embedding_config (api_key, model, provider) VALUES ($1, $2, $3) RETURNING *`,
          [encrypted, model ?? 'text-embedding-3-small', provider ?? 'openai'],
        );
      }
      res.json({ ...result.rows[0], api_key: maskKey(result.rows[0].api_key) });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },

  /** Clear all embeddings (for re-embed with different model). */
  async clear(_req: Request, res: Response) {
    try {
      await pool.query('TRUNCATE content_embeddings');
      res.json({ message: 'All embeddings cleared' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  },
};
