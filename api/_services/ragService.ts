import pool from '../_config/database.js';
import { embedText, cosineSimilarity, keywordSearch } from './embeddingService.js';
import logger from '../_utils/logger.js';

export interface RetrievedItem {
  sourceType: string;
  sourceId: number;
  text: string;
  metadata: Record<string, any>;
  similarity: number;
}

export interface RetrievedContext {
  items: RetrievedItem[];
  embeddingMs: number;
  searchMs: number;
  method: 'vector' | 'keyword';
}

const DEFAULT_TOP_K = 8;
const SIMILARITY_THRESHOLD = 0.25;

// ── In-memory cache ──

let cachedItems: Array<{
  sourceType: string;
  sourceId: number;
  contentText: string;
  embedding: number[];
  metadata: Record<string, any>;
}> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function loadCachedItems() {
  const now = Date.now();
  if (cachedItems && now - cacheTimestamp < CACHE_TTL_MS) return cachedItems;

  const { rows } = await pool.query(
    'SELECT source_type, source_id, content_text, embedding, metadata FROM content_embeddings'
  );
  cachedItems = rows.map((r: any) => ({
    sourceType: r.source_type,
    sourceId: r.source_id,
    contentText: r.content_text,
    embedding: typeof r.embedding === 'string' ? JSON.parse(r.embedding) : (r.embedding || []),
    metadata: r.metadata || {},
  }));
  cacheTimestamp = now;
  logger.info({ count: cachedItems.length }, 'RAG cache refreshed');
  return cachedItems;
}

export function invalidateEmbeddingCache() {
  cachedItems = null;
  cacheTimestamp = 0;
}

/** Check if cached items have real vector embeddings (not empty arrays). */
function hasVectorEmbeddings(items: typeof cachedItems): boolean {
  if (!items || !items.length) return false;
  return items[0].embedding.length > 0;
}

/**
 * Retrieve relevant context using the best available method:
 * - Vector search if embeddings exist (Gemini/OpenAI provider)
 * - Keyword/BM25 search as fallback (OpenRouter or no embeddings)
 */
export async function retrieveContext(query: string, topK = DEFAULT_TOP_K): Promise<RetrievedContext> {
  const allItems = await loadCachedItems();
  if (!allItems.length) return { items: [], embeddingMs: 0, searchMs: 0, method: 'keyword' };

  // Choose method based on whether we have vector embeddings
  if (hasVectorEmbeddings(allItems)) {
    return retrieveWithVectors(query, allItems, topK);
  }
  return retrieveWithKeywords(query, allItems, topK);
}

/** Vector cosine similarity search. */
async function retrieveWithVectors(
  query: string,
  allItems: NonNullable<typeof cachedItems>,
  topK: number,
): Promise<RetrievedContext> {
  const embStart = Date.now();
  const queryEmbedding = await embedText(query);
  const embeddingMs = Date.now() - embStart;

  const searchStart = Date.now();
  const scored = allItems.map((item) => ({
    sourceType: item.sourceType,
    sourceId: item.sourceId,
    text: item.contentText,
    metadata: item.metadata,
    similarity: cosineSimilarity(queryEmbedding, item.embedding),
  }));

  const items = scored
    .filter((s) => s.similarity >= SIMILARITY_THRESHOLD)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  return { items, embeddingMs, searchMs: Date.now() - searchStart, method: 'vector' };
}

/** Keyword/BM25 search (no API calls needed). */
async function retrieveWithKeywords(
  query: string,
  allItems: NonNullable<typeof cachedItems>,
  topK: number,
): Promise<RetrievedContext> {
  const searchStart = Date.now();

  const textsForSearch = allItems.map((item) => ({ text: item.contentText }));
  const results = keywordSearch(query, textsForSearch, topK);

  const items: RetrievedItem[] = results.map((r) => ({
    sourceType: allItems[r.index].sourceType,
    sourceId: allItems[r.index].sourceId,
    text: allItems[r.index].contentText,
    metadata: allItems[r.index].metadata,
    similarity: Math.min(r.score / 5, 1), // Normalize BM25 score to 0-1 range
  }));

  return { items, embeddingMs: 0, searchMs: Date.now() - searchStart, method: 'keyword' };
}

/**
 * Build a system prompt using only the retrieved context (RAG).
 * Keeps prompt simple and natural — works with any AI model (including free/small ones).
 */
export function buildRagSystemPrompt(basePrompt: string, context: RetrievedContext): string {
  const contextBlock = context.items
    .map((item, i) => {
      const meta = item.metadata;
      let extra = '';
      if (item.sourceType === 'location' && meta.lat && meta.lng) extra = ` (${meta.lat}, ${meta.lng})`;
      if (item.sourceType === 'menu_item' && meta.price) extra = ` - ${meta.price} VND`;
      return `- ${item.text}${extra}`;
    })
    .join('\n');

  return `${basePrompt}

Here is relevant information to help answer the guest's question:
${contextBlock || '(No specific information found for this question)'}

Rules:
- Answer based on the information above when available.
- If the information doesn't cover the question, be helpful and suggest contacting staff for assistance.
- Be polite, warm, and professional. Keep responses concise for mobile.
- Match the language the guest is writing in.`;
}
