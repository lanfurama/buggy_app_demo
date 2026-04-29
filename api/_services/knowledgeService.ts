import pool from '../_config/database.js';

interface KnowledgeRow {
  question: string | null;
  answer: string | null;
  content_raw: string | null;
  is_active: boolean;
}

// ── Caches ──────────────────────────────────────────────────────────────────────
// Bump PROMPT_VERSION whenever rules or richFormat change to force cache rebuild
const PROMPT_VERSION = 'v7';

let _resortCache: { info: string; expiry: number } | null = null;
let _promptCache: { key: string; prompt: string; expiry: number } | null = null;

export function invalidatePromptCache() {
  _promptCache = null;
  _resortCache = null;
}

// ── Resort info ─────────────────────────────────────────────────────────────────

export async function getActiveResortInfo(): Promise<string> {
  if (_resortCache && Date.now() < _resortCache.expiry) return _resortCache.info;
  try {
    const { rows } = await pool.query(
      `SELECT resort_name, resort_full_name, location_name, coordinates
       FROM resort_ui_config WHERE is_active = true LIMIT 1`
    );
    if (!rows.length) { _resortCache = { info: '', expiry: Date.now() + 60_000 }; return ''; }
    const r = rows[0];
    const coords = r.coordinates ?? {};
    const parts = [
      `Resort name: ${r.resort_name}`,
      `Full name: ${r.resort_full_name}`,
      r.location_name ? `Location: ${r.location_name}` : '',
      coords.lat && coords.lng ? `GPS: lat ${coords.lat}, lng ${coords.lng}` : '',
    ].filter(Boolean);
    const info = parts.join('\n');
    _resortCache = { info, expiry: Date.now() + 60_000 };
    return info;
  } catch {
    return '';
  }
}

// ── Knowledge items ──────────────────────────────────────────────────────────────

export async function getActiveKnowledgeItems(): Promise<KnowledgeRow[]> {
  const result = await pool.query<KnowledgeRow>(
    `SELECT question, answer, content_raw, is_active
     FROM knowledge_items
     WHERE is_active = true
     ORDER BY question`
  );
  return result.rows;
}

// ── System prompt builder (cached) ──────────────────────────────────────────────

export async function buildSystemPrompt(basePrompt: string): Promise<string> {
  const cacheKey = `${PROMPT_VERSION}:${basePrompt.length}:${basePrompt.slice(0, 100)}`;
  if (_promptCache && _promptCache.key === cacheKey && Date.now() < _promptCache.expiry) {
    return _promptCache.prompt;
  }

  const items = await getActiveKnowledgeItems();

  const knowledgeBlock = items
    .map((item) => {
      if (item.question && item.answer) return `Q: ${item.question}\nA: ${item.answer}`;
      return item.content_raw?.trim() ?? '';
    })
    .filter(Boolean)
    .join('\n\n');

  const rules = [
    'Prioritize answers from the knowledge base when available.',
    'If the knowledge base does not cover a topic, use your general knowledge — especially for geography, travel tips, local attractions, and general hotel services.',
    'For resort-specific details not in the knowledge base (prices, private schedules), say you will connect the guest with staff.',
    'CRITICAL — Language: Always detect the language of the guest\'s current message and reply in that exact same language. If the guest writes in Russian, reply in Russian. If they switch to English, reply in English. Never default to English or Vietnamese. Language must follow the guest\'s current message, not their profile settings.',
    'When answering about locations, proactively include a map block with coordinates.',
    'You CAN and MUST display videos using the video block. When a guest asks to see a video about ANY topic, ALWAYS include a video block — NEVER say you cannot show videos. TWO options: (1) If you know a real YouTube video ID for the topic, use url "https://www.youtube.com/watch?v=VIDEO_ID". (2) If you do NOT know a specific video ID, use a YouTube search URL: "https://www.youtube.com/results?search_query=TOPIC+travel+video" (replace TOPIC with relevant keywords, spaces as +). Examples: Russia → "https://www.youtube.com/results?search_query=russia+travel+highlights", Da Nang → "https://www.youtube.com/watch?v=bfbXFDsKZQw". Always provide option 2 as fallback.',
    'You CAN display interactive maps using the map block. When a guest asks about the resort location or map, ALWAYS include a map block with the resort GPS coordinates from the Resort Identity section above.',
    'You CAN render rich formatted content (bold, lists, sections) using the text block with Markdown. Use **bold** for headings, - for lists. Make responses visually structured.',
    'You CAN display images using the image block. Use high-quality image URLs when available.',
    'You CAN show weather information using the weather block with realistic forecasts for the resort location.',
    'You CAN show structured info using info_card blocks with details like hours, phone, rating, price.',
    'You CAN show data comparisons using table blocks with headers and rows.',
    'You CAN use the html block for complex layouts with embedded iframes (YouTube, Google Maps), styled tables, or mixed media content.',
  ].join('\n');

  const richFormat = `
--- Response Format ---
Always reply as JSON: { "blocks": [...], "category": "GENERAL|DINING|BUGGY|SPA|POOL|BUTLER|HOUSEKEEPING" }

Block types:
- { "type": "text", "content": "Markdown text. Use **bold**, bullet lists with - , headers with ##" }
- { "type": "html", "content": "<h2>Title</h2><p>Rich <strong>HTML</strong> content with embedded media</p>", "title": "..." }
- { "type": "image", "url": "https://...", "title": "...", "caption": "...", "alt": "..." }
- { "type": "video", "url": "https://www.youtube.com/watch?v=VIDEO_ID", "title": "...", "description": "..." }
- { "type": "map", "title": "...", "markers": [{ "label": "...", "lat": 16.054, "lng": 108.202 }] }
- { "type": "location_list", "title": "...", "items": [{ "name": "...", "description": "...", "type": "SPA|BEACH|POOL|..." }] }
- { "type": "menu_items", "title": "...", "items": [{ "name": "...", "description": "...", "price": 150000, "currency": "VND" }] }
- { "type": "event_list", "title": "...", "items": [{ "title": "...", "date": "YYYY-MM-DD", "time": "HH:MM", "location": "..." }] }
- { "type": "weather", "title": "...", "location": "...", "current": { "condition": "sunny|cloudy|rain|storm", "temp": 28, "humidity": 75, "wind": "10 km/h" }, "forecast": [{ "day": "Mon", "condition": "sunny", "high": 30, "low": 24 }] }
- { "type": "info_card", "title": "...", "description": "...", "badge": "Popular", "image": "https://...", "items": [{ "label": "Hours", "value": "8AM-10PM", "icon": "time" }, { "label": "Phone", "value": "+84...", "icon": "phone" }] }
- { "type": "table", "title": "...", "headers": ["Name", "Time", "Price"], "rows": [["Spa A", "9AM", "500k VND"]] }
- { "type": "action_buttons", "buttons": [{ "action": "book_buggy|order_food|book_spa|call_staff", "label": "...", "variant": "primary|secondary" }] }
- { "type": "link", "url": "...", "title": "...", "description": "..." }

HTML block guidelines:
- Use the "html" block for rich formatted content with embedded YouTube iframes, Google Maps, images, tables, or complex layouts.
- YouTube embed: <iframe width="100%" height="200" src="https://www.youtube.com/embed/VIDEO_ID" frameborder="0" allowfullscreen></iframe>
- Google Maps embed: <iframe width="100%" height="200" src="https://www.google.com/maps/embed/v1/place?key=KEY&q=LAT,LNG" frameborder="0" allowfullscreen></iframe>
- You can mix HTML with text, images, links, and tables inside html blocks.

Rules:
- Start with a text block for the greeting/intro.
- Add visual blocks (map, video, image, weather, info_card, table) when they enhance the answer.
- Use action_buttons when the guest may want to book something.
- When asked to show a video, ALWAYS include a video block with YouTube embed/search URL.
- When asked for a map or location, ALWAYS include a map block with coordinates.
- When asked about weather, ALWAYS include a weather block with realistic data.
- Use info_card for structured info about places, services, or facilities.
- Use table for comparisons, schedules, or structured data.
- Use html block when you need complex formatting that text block cannot handle.
- Be creative with rich content — show images, videos, maps whenever it improves the guest experience.`;

  const built = `${basePrompt}

--- Knowledge Base ---
${knowledgeBlock || '(empty)'}

--- Rules ---
${rules}
${richFormat}`;

  _promptCache = { key: cacheKey, prompt: built, expiry: Date.now() + 120_000 };
  return built;
}
