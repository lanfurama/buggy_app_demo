import { GoogleGenAI } from '@google/genai';
import pool from '../_config/database.js';
import logger from '../_utils/logger.js';

// ── Types ──

interface ProviderConfig {
  provider: string;
  api_key: string;
  model?: string;
}

interface EmbedItem {
  sourceType: string;
  sourceId: number;
  text: string;
  metadata: Record<string, any>;
}

export interface EmbedReport {
  total: number;
  succeeded: number;
  failed: number;
  durationMs: number;
  method: 'vector' | 'keyword';
}

// ── Decrypt helper ──

function decryptKey(stored: string): string {
  try {
    const crypto = require('crypto');
    const ALGO = 'aes-256-cbc';
    const ENC_KEY = Buffer.from(
      (process.env.API_KEY_ENCRYPTION_SECRET ?? 'default_secret_32_chars_padxxxxx').padEnd(32).slice(0, 32)
    );
    const [ivHex, encHex] = stored.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGO, ENC_KEY, iv);
    return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
  } catch {
    return stored;
  }
}

// ── Get active provider config from chatbot_config ──

async function getActiveProvider(): Promise<ProviderConfig | null> {
  // 1. Check dedicated embedding_config first
  const { rows: embRows } = await pool.query('SELECT * FROM embedding_config ORDER BY id LIMIT 1');
  if (embRows[0]) {
    return { provider: embRows[0].provider, api_key: decryptKey(embRows[0].api_key), model: embRows[0].model };
  }

  // 2. Use active chatbot_config
  const { rows } = await pool.query('SELECT provider, api_key FROM chatbot_config WHERE is_active = true LIMIT 1');
  if (!rows[0]) return null;
  return { provider: rows[0].provider, api_key: decryptKey(rows[0].api_key) };
}

/** Does the active provider support embedding API? */
function supportsEmbedding(provider: string): boolean {
  return provider === 'gemini' || provider === 'openai';
}

// ── Vector embedding (Gemini / OpenAI) ──

async function embedWithGemini(apiKey: string, texts: string[]): Promise<number[][]> {
  const ai = new GoogleGenAI({ apiKey });
  const results: number[][] = [];
  for (const text of texts) {
    const response = await ai.models.embedContent({ model: 'text-embedding-004', contents: text });
    results.push(response.embeddings?.[0]?.values || []);
  }
  return results;
}

async function embedWithOpenAI(apiKey: string, texts: string[]): Promise<number[][]> {
  const OpenAI = (await import('openai')).default;
  const client = new OpenAI({ apiKey });
  const response = await client.embeddings.create({ model: 'text-embedding-3-small', input: texts });
  return response.data.map((d) => d.embedding);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const config = await getActiveProvider();
  if (!config) throw new Error('No AI provider configured');
  if (!supportsEmbedding(config.provider)) throw new Error(`Provider "${config.provider}" does not support embeddings. Using keyword search instead.`);

  if (config.provider === 'gemini') return embedWithGemini(config.api_key, texts);
  return embedWithOpenAI(config.api_key, texts);
}

export async function embedText(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text]);
  return embedding;
}

// ── Cosine similarity ──

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const mag = Math.sqrt(magA) * Math.sqrt(magB);
  return mag === 0 ? 0 : dot / mag;
}

// ── Keyword/BM25 search (fallback when provider doesn't support embeddings) ──

/** Tokenize text into lowercase keywords, remove stop words. */
function tokenize(text: string): string[] {
  const stops = new Set(['the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'shall',
    'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into', 'about',
    'it', 'its', 'this', 'that', 'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'she',
    'and', 'or', 'but', 'not', 'no', 'if', 'so', 'what', 'how', 'when', 'where', 'which', 'who',
    'là', 'và', 'của', 'có', 'cho', 'này', 'đã', 'được', 'không', 'với', 'các', 'một', 'những',
    'tôi', 'bạn', 'ở', 'tại', 'từ', 'đến', 'về', 'như', 'hay', 'hoặc', 'nhưng', 'nếu', 'thì']);
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && !stops.has(w));
}

/** BM25-style scoring between query tokens and document tokens. */
function bm25Score(queryTokens: string[], docTokens: string[], avgDocLen: number): number {
  const k1 = 1.5, b = 0.75;
  const docLen = docTokens.length;
  const tf: Record<string, number> = {};
  for (const t of docTokens) tf[t] = (tf[t] || 0) + 1;

  let score = 0;
  for (const qt of queryTokens) {
    const freq = tf[qt] || 0;
    if (freq === 0) continue;
    const numerator = freq * (k1 + 1);
    const denominator = freq + k1 * (1 - b + b * (docLen / avgDocLen));
    score += numerator / denominator;
  }
  return score;
}

export function keywordSearch(query: string, items: Array<{ text: string; [k: string]: any }>, topK = 8): Array<{ index: number; score: number }> {
  const queryTokens = tokenize(query);
  if (!queryTokens.length) return [];

  const docTokensList = items.map(item => tokenize(item.text));
  const avgDocLen = docTokensList.reduce((sum, d) => sum + d.length, 0) / Math.max(docTokensList.length, 1);

  const scored = docTokensList.map((docTokens, index) => ({
    index,
    score: bm25Score(queryTokens, docTokens, avgDocLen),
  }));

  return scored.filter(s => s.score > 0).sort((a, b) => b.score - a.score).slice(0, topK);
}

// ── Store / manage embeddings ──

export async function embedAndStoreItem(item: EmbedItem): Promise<void> {
  const config = await getActiveProvider();
  if (!config || !supportsEmbedding(config.provider)) {
    // Store text only (for keyword search fallback)
    await pool.query(
      `INSERT INTO content_embeddings (source_type, source_id, content_text, embedding, metadata)
       VALUES ($1, $2, $3, '[]'::jsonb, $4)
       ON CONFLICT (source_type, source_id) DO UPDATE SET
         content_text = EXCLUDED.content_text, metadata = EXCLUDED.metadata, created_at = NOW()`,
      [item.sourceType, item.sourceId, item.text, JSON.stringify(item.metadata)],
    );
    return;
  }

  const embedding = await embedText(item.text);
  await pool.query(
    `INSERT INTO content_embeddings (source_type, source_id, content_text, embedding, metadata)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (source_type, source_id) DO UPDATE SET
       content_text = EXCLUDED.content_text, embedding = EXCLUDED.embedding,
       metadata = EXCLUDED.metadata, created_at = NOW()`,
    [item.sourceType, item.sourceId, item.text, JSON.stringify(embedding), JSON.stringify(item.metadata)],
  );
}

// ── Build embeddable text per source type ──

function buildKnowledgeText(row: any): string {
  if (row.question && row.answer) return `Q: ${row.question}\nA: ${row.answer}`;
  return row.content_raw?.trim() || '';
}
function buildLocationText(row: any): string {
  return `Location: ${row.name} (type: ${row.type || 'FACILITY'})${row.lat && row.lng ? `, coordinates: ${row.lat},${row.lng}` : ''}`;
}
function buildMenuItemText(row: any): string {
  return `Menu item: ${row.name}${row.description ? ` - ${row.description}` : ''}, Category: ${row.category || 'General'}, Price: ${row.price || 0} VND`;
}
function buildEventText(row: any): string {
  return `Event: ${row.title} on ${row.date} at ${row.time}, Location: ${row.location || 'Resort'}${row.description ? `, Description: ${row.description}` : ''}`;
}
function buildPromotionText(row: any): string {
  return `Promotion: ${row.title}${row.description ? ` - ${row.description}` : ''}${row.discount ? `, Discount: ${row.discount}` : ''}${row.valid_until ? `, Valid until: ${row.valid_until}` : ''}`;
}

// ── Content sources config ──

const SOURCES = [
  { type: 'knowledge_item', query: 'SELECT * FROM knowledge_items WHERE is_active = true', buildText: buildKnowledgeText, buildMeta: (r: any) => ({ question: r.question, answer: r.answer, category: r.category }) },
  { type: 'location', query: 'SELECT * FROM locations', buildText: buildLocationText, buildMeta: (r: any) => ({ name: r.name, lat: r.lat, lng: r.lng, type: r.type }) },
  { type: 'menu_item', query: 'SELECT * FROM menu_items', buildText: buildMenuItemText, buildMeta: (r: any) => ({ name: r.name, price: r.price, category: r.category, description: r.description }) },
  { type: 'event', query: 'SELECT * FROM resort_events', buildText: buildEventText, buildMeta: (r: any) => ({ title: r.title, date: r.date, time: r.time, location: r.location, description: r.description }) },
  { type: 'promotion', query: 'SELECT * FROM promotions', buildText: buildPromotionText, buildMeta: (r: any) => ({ title: r.title, description: r.description, discount: r.discount, valid_until: r.valid_until, image_url: r.image_url }) },
];

// ── Full rebuild ──

export async function embedAllContent(): Promise<EmbedReport> {
  const start = Date.now();
  let total = 0, succeeded = 0, failed = 0;

  const config = await getActiveProvider();
  const useVector = config && supportsEmbedding(config.provider);
  const method: 'vector' | 'keyword' = useVector ? 'vector' : 'keyword';

  logger.info({ method, provider: config?.provider }, 'Embedding rebuild starting');

  for (const src of SOURCES) {
    try {
      const { rows } = await pool.query(src.query);
      if (!useVector) {
        // Keyword mode: store text + metadata only (no embedding API call)
        for (const row of rows) {
          const text = src.buildText(row);
          if (!text) continue;
          total++;
          try {
            await pool.query(
              `INSERT INTO content_embeddings (source_type, source_id, content_text, embedding, metadata)
               VALUES ($1, $2, $3, '[]'::jsonb, $4)
               ON CONFLICT (source_type, source_id) DO UPDATE SET
                 content_text = EXCLUDED.content_text, metadata = EXCLUDED.metadata, created_at = NOW()`,
              [src.type, row.id, text, JSON.stringify(src.buildMeta(row))],
            );
            succeeded++;
          } catch (err) { failed++; logger.warn({ err, sourceType: src.type, sourceId: row.id }, 'Failed to store item'); }
        }
      } else {
        // Vector mode: batch embed + store
        const BATCH = 50;
        for (let i = 0; i < rows.length; i += BATCH) {
          const batch = rows.slice(i, i + BATCH);
          const texts = batch.map(r => src.buildText(r)).filter(Boolean);
          if (!texts.length) continue;
          try {
            const embeddings = await embedTexts(texts);
            let idx = 0;
            for (const row of batch) {
              const text = src.buildText(row);
              if (!text) continue;
              total++;
              try {
                await pool.query(
                  `INSERT INTO content_embeddings (source_type, source_id, content_text, embedding, metadata)
                   VALUES ($1, $2, $3, $4, $5)
                   ON CONFLICT (source_type, source_id) DO UPDATE SET
                     content_text = EXCLUDED.content_text, embedding = EXCLUDED.embedding,
                     metadata = EXCLUDED.metadata, created_at = NOW()`,
                  [src.type, row.id, text, JSON.stringify(embeddings[idx]), JSON.stringify(src.buildMeta(row))],
                );
                succeeded++;
              } catch (err) { failed++; }
              idx++;
            }
          } catch (err) {
            failed += batch.length; total += batch.length;
            logger.error({ err, sourceType: src.type }, 'Batch embedding failed');
          }
        }
      }
    } catch (err) {
      logger.error({ err, sourceType: src.type }, 'Failed to query source table');
    }
  }

  await pool.query('UPDATE embedding_config SET last_full_embed = NOW()').catch(() => {});
  return { total, succeeded, failed, durationMs: Date.now() - start, method };
}

export async function deleteEmbedding(sourceType: string, sourceId: number): Promise<void> {
  await pool.query('DELETE FROM content_embeddings WHERE source_type = $1 AND source_id = $2', [sourceType, sourceId]);
}

export async function getEmbeddingStatus() {
  const config = await getActiveProvider();
  const [counts, embConfig] = await Promise.all([
    pool.query('SELECT source_type, COUNT(*) as count FROM content_embeddings GROUP BY source_type ORDER BY source_type'),
    pool.query('SELECT provider, model, dimensions, last_full_embed FROM embedding_config ORDER BY id LIMIT 1'),
  ]);
  return {
    embeddings: counts.rows,
    totalEmbeddings: counts.rows.reduce((sum: number, r: any) => sum + parseInt(r.count), 0),
    config: embConfig.rows[0] || null,
    activeProvider: config?.provider || null,
    method: config && supportsEmbedding(config.provider) ? 'vector' : 'keyword',
  };
}
