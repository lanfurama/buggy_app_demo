import { Request, Response } from 'express';
import crypto from 'crypto';
import pool from '../../_config/database.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';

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

function decrypt(stored: string): string {
  const [ivHex, encHex] = stored.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv(ALGO, ENC_KEY, iv);
  const decrypted = Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]);
  return decrypted.toString('utf8');
}

function maskKey(stored: string): string {
  try {
    const plain = decrypt(stored);
    return '****' + plain.slice(-4);
  } catch {
    return '****';
  }
}

// ── Active-config cache (avoids DB round-trip + decrypt on every chat request) ──
let _activeCache: { config: any; expiry: number } | null = null;
const ACTIVE_CACHE_TTL = 30_000; // 30 seconds

export function invalidateConfigCache() {
  _activeCache = null;
}

export const configController = {
  async getAll(_req: Request, res: Response) {
    try {
      const { rows } = await pool.query('SELECT * FROM chatbot_config ORDER BY id');
      const masked = rows.map((r) => ({ ...r, api_key: maskKey(r.api_key) }));
      res.json(masked);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { provider, api_key, model, system_prompt, temperature, label } = req.body;
      if (!provider || !api_key) {
        return res.status(400).json({ error: 'provider and api_key are required' });
      }
      const encrypted = encrypt(api_key);
      const { rows } = await pool.query(
        `INSERT INTO chatbot_config (provider, api_key, model, system_prompt, temperature, label)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [provider, encrypted, model ?? null, system_prompt ?? null, temperature ?? 0.7, label ?? null]
      );
      res.status(201).json({ ...rows[0], api_key: maskKey(rows[0].api_key) });
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error) });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { provider, api_key, model, system_prompt, temperature, label } = req.body;

      const existing = await pool.query('SELECT * FROM chatbot_config WHERE id = $1', [id]);
      if (!existing.rows[0]) return res.status(404).json({ error: 'Config not found' });

      const newKey = api_key ? encrypt(api_key) : existing.rows[0].api_key;
      const { rows } = await pool.query(
        `UPDATE chatbot_config SET
           provider = COALESCE($1, provider),
           api_key = $2,
           model = COALESCE($3, model),
           system_prompt = COALESCE($4, system_prompt),
           temperature = COALESCE($5, temperature),
           label = COALESCE($6, label)
         WHERE id = $7 RETURNING *`,
        [provider ?? null, newKey, model ?? null, system_prompt ?? null, temperature ?? null, label ?? null, id]
      );
      res.json({ ...rows[0], api_key: maskKey(rows[0].api_key) });
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error) });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { rowCount } = await pool.query('DELETE FROM chatbot_config WHERE id = $1', [id]);
      if (!rowCount) return res.status(404).json({ error: 'Config not found' });
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async activate(req: Request, res: Response) {
    const client = await pool.connect();
    try {
      const id = parseInt(req.params.id);
      await client.query('BEGIN');
      await client.query('UPDATE chatbot_config SET is_active = false');
      const { rows } = await client.query(
        'UPDATE chatbot_config SET is_active = true WHERE id = $1 RETURNING *',
        [id]
      );
      if (!rows[0]) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Config not found' });
      }
      await client.query('COMMIT');
      _activeCache = null; // invalidate cache so next request gets fresh config
      res.json({ ...rows[0], api_key: maskKey(rows[0].api_key) });
    } catch (error: any) {
      await client.query('ROLLBACK');
      res.status(500).json({ error: getUserFriendlyError(error) });
    } finally {
      client.release();
    }
  },

  /** POST /chatbot/config/deactivate-all — no active provider (chat/embeddings skip until one is activated) */
  async deactivateAll(_req: Request, res: Response) {
    try {
      await pool.query('UPDATE chatbot_config SET is_active = false');
      _activeCache = null;
      res.json({ ok: true });
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  // Internal helpers used by testController
  async getActiveDecrypted() {
    if (_activeCache && Date.now() < _activeCache.expiry) return _activeCache.config;
    const { rows } = await pool.query('SELECT * FROM chatbot_config WHERE is_active = true LIMIT 1');
    if (!rows[0]) { _activeCache = null; return null; }
    const config = { ...rows[0], api_key: decrypt(rows[0].api_key) };
    _activeCache = { config, expiry: Date.now() + ACTIVE_CACHE_TTL };
    return config;
  },

  async getByIdDecrypted(id: number) {
    const { rows } = await pool.query('SELECT * FROM chatbot_config WHERE id = $1', [id]);
    if (!rows[0]) return null;
    return { ...rows[0], api_key: decrypt(rows[0].api_key) };
  },
};
