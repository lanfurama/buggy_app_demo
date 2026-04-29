import { Request, Response } from 'express';
import multer from 'multer';
import pool from '../../_config/database.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import { extractTextFromFile } from '../../_services/fileExtractService.js';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    cb(null, ALLOWED_MIME_TYPES.has(file.mimetype));
  },
});

const PRIVATE_IP = /^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)$/i;

function isBlockedUrl(raw: string): boolean {
  try {
    const { hostname } = new URL(raw);
    return PRIVATE_IP.test(hostname);
  } catch {
    return true;
  }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export const knowledgeController = {
  async getAll(req: Request, res: Response) {
    try {
      const { category, source_type, is_active, page = '1', limit = '50' } = req.query as Record<string, string>;
      const conditions: string[] = [];
      const values: any[] = [];
      let p = 1;

      if (category)     { conditions.push(`category = $${p++}`);     values.push(category); }
      if (source_type)  { conditions.push(`source_type = $${p++}`);  values.push(source_type); }
      if (is_active !== undefined) {
        conditions.push(`is_active = $${p++}`);
        values.push(is_active === 'true');
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const offset = (parseInt(page) - 1) * parseInt(limit);
      values.push(parseInt(limit), offset);

      const { rows } = await pool.query(
        `SELECT * FROM knowledge_items ${where} ORDER BY created_at DESC LIMIT $${p++} OFFSET $${p}`,
        values
      );
      res.json(rows);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async create(req: Request, res: Response) {
    try {
      const { question, answer, category, language } = req.body;
      if (!question || !answer) return res.status(400).json({ error: 'question and answer are required' });
      const { rows } = await pool.query(
        `INSERT INTO knowledge_items (question, answer, category, language, source_type, is_active)
         VALUES ($1, $2, $3, $4, 'manual', true) RETURNING *`,
        [question, answer, category ?? null, language ?? 'vi']
      );
      res.status(201).json(rows[0]);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error) });
    }
  },

  async update(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const fields = ['question', 'answer', 'category', 'language', 'is_active', 'content_raw'];
      const sets: string[] = [];
      const values: any[] = [];
      let p = 1;
      for (const f of fields) {
        if (req.body[f] !== undefined) { sets.push(`${f} = $${p++}`); values.push(req.body[f]); }
      }
      if (!sets.length) return res.status(400).json({ error: 'No fields to update' });
      values.push(id);
      const { rows } = await pool.query(
        `UPDATE knowledge_items SET ${sets.join(', ')} WHERE id = $${p} RETURNING *`,
        values
      );
      if (!rows[0]) return res.status(404).json({ error: 'Item not found' });
      res.json(rows[0]);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error) });
    }
  },

  async delete(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { rowCount } = await pool.query('DELETE FROM knowledge_items WHERE id = $1', [id]);
      if (!rowCount) return res.status(404).json({ error: 'Item not found' });
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async toggle(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { rows } = await pool.query(
        'UPDATE knowledge_items SET is_active = NOT is_active WHERE id = $1 RETURNING *',
        [id]
      );
      if (!rows[0]) return res.status(404).json({ error: 'Item not found' });
      res.json(rows[0]);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async uploadFile(req: Request, res: Response) {
    try {
      if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
      if (!ALLOWED_MIME_TYPES.has(req.file.mimetype)) {
        return res.status(415).json({ error: 'Unsupported file type' });
      }
      const text = await extractTextFromFile(req.file.buffer, req.file.mimetype);
      const { category, language } = req.body;
      const { rows } = await pool.query(
        `INSERT INTO knowledge_items (content_raw, source_type, source_file, category, language, is_active)
         VALUES ($1, 'document', $2, $3, $4, true) RETURNING *`,
        [text, req.file.originalname, category ?? null, language ?? 'vi']
      );
      res.status(201).json(rows[0]);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },

  async fromText(req: Request, res: Response) {
    try {
      const { title, content, category, language } = req.body;
      if (!content) return res.status(400).json({ error: 'content is required' });
      const { rows } = await pool.query(
        `INSERT INTO knowledge_items (question, content_raw, source_type, category, language, is_active)
         VALUES ($1, $2, 'text', $3, $4, true) RETURNING *`,
        [title ?? null, content, category ?? null, language ?? 'vi']
      );
      res.status(201).json(rows[0]);
    } catch (error: any) {
      res.status(400).json({ error: getUserFriendlyError(error) });
    }
  },

  async fromUrl(req: Request, res: Response) {
    try {
      const { url, category, language } = req.body;
      if (!url) return res.status(400).json({ error: 'url is required' });
      if (isBlockedUrl(url)) return res.status(400).json({ error: 'URL not allowed' });

      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) return res.status(400).json({ error: 'Failed to fetch URL' });
      const html = await response.text();
      const text = stripHtml(html).slice(0, 50_000);

      const { rows } = await pool.query(
        `INSERT INTO knowledge_items (question, content_raw, source_type, source_file, category, language, is_active)
         VALUES ($1, $2, 'url', $3, $4, $5, true) RETURNING *`,
        [url, text, url, category ?? null, language ?? 'vi']
      );
      res.status(201).json(rows[0]);
    } catch (error: any) {
      res.status(500).json({ error: getUserFriendlyError(error) });
    }
  },
};
