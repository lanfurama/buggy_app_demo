import pool from '../../_config/database.js';

const MAX_HISTORY_MESSAGES = 10;

/** Build conversation history string from recent messages for a room. */
export async function buildConversationContext(roomNumber: string): Promise<string> {
  try {
    const { rows } = await pool.query<{ role: string; text: string }>(
      `SELECT role, text FROM (
         SELECT role, text, created_at FROM chat_messages
         WHERE (room_number = $1 OR room_number LIKE $1 || '+%' OR room_number LIKE '%+' || $1)
         ORDER BY created_at DESC LIMIT $2
       ) sub ORDER BY created_at ASC`,
      [roomNumber, MAX_HISTORY_MESSAGES],
    );
    if (!rows.length) return '';
    const lines = rows.map((m) => `${m.role === 'user' ? 'Guest' : 'Concierge'}: ${m.text}`);
    return `\n\n--- Recent Conversation ---\n${lines.join('\n')}`;
  } catch {
    return '';
  }
}

export interface RichResponse {
  blocks: Array<{ type: string; content?: string; [key: string]: any }>;
  category?: string;
}

/** Parse AI response as structured JSON blocks. Falls back to plain text block. */
export function parseRichResponse(raw: string): RichResponse {
  // Strip thinking tags from reasoning models (Qwen3, DeepSeek-R1, etc.)
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

  // Strip markdown code fences
  text = text.replace(/^```json?\n?/m, '').replace(/\n?```$/m, '').trim();

  // Try direct JSON parse
  try {
    const parsed = JSON.parse(text);
    if (parsed.blocks && Array.isArray(parsed.blocks)) return parsed;
    if (Array.isArray(parsed)) return { blocks: parsed };
  } catch { /* not JSON */ }

  // Try extracting first JSON object from mixed text (model wrote prose then JSON)
  const jsonMatch = text.match(/\{[\s\S]*"blocks"[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.blocks && Array.isArray(parsed.blocks)) return parsed;
    } catch { /* malformed */ }
  }

  return { blocks: [{ type: 'text', content: text || raw }] };
}

/** Extract plain text from blocks for backward compatibility and storage. */
export function extractPlainText(response: RichResponse): string {
  const textOnly = response.blocks
    .filter((b) => b.type === 'text' && b.content)
    .map((b) => b.content)
    .join('\n');
  if (textOnly) return textOnly;
  const fallback = response.blocks.map((b) => b.content || b.title || '').filter(Boolean).join('\n');
  if (fallback) return fallback;
  const visualTypes = response.blocks.map((b) => b.type).filter((t) => t !== 'text');
  return visualTypes.length ? `[${visualTypes.join(', ')}]` : '';
}

export function classifyError(error: any): 'limited' | 'config_error' | 'error' {
  const msg = (error?.message ?? '').toLowerCase();
  if (msg.includes('quota') || msg.includes('429') || msg.includes('exceeded') || msg.includes('rate')) return 'limited';
  if (msg.includes('api key') || msg.includes('401') || msg.includes('403') || msg.includes('unauthorized')) return 'config_error';
  return 'error';
}
