import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';

export interface ChatbotConfig {
  provider: string;
  api_key: string;
  model?: string | null;
  temperature?: number | null;
}

export interface AIProvider {
  chat(systemPrompt: string, userMessage: string): Promise<string>;
}

class GeminiProvider implements AIProvider {
  private ai: GoogleGenAI;
  private model: string;
  private temperature: number;

  constructor(config: ChatbotConfig) {
    this.ai = new GoogleGenAI({ apiKey: config.api_key });
    this.model = config.model ?? 'gemini-2.0-flash';
    this.temperature = config.temperature ?? 0.7;
  }

  async chat(systemPrompt: string, userMessage: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: this.model,
      config: { systemInstruction: systemPrompt, temperature: this.temperature },
      contents: [{ role: 'user', parts: [{ text: userMessage }] }],
    });
    const content = response.text ?? '';
    if (!content.trim()) {
      throw new Error('AI model returned an empty response. Please try again or check provider configuration.');
    }
    return content;
  }
}

class OpenAIProvider implements AIProvider {
  private client: OpenAI;
  private model: string;
  private temperature: number;

  constructor(config: ChatbotConfig) {
    this.client = new OpenAI({ apiKey: config.api_key });
    this.model = config.model ?? 'gpt-4o-mini';
    this.temperature = config.temperature ?? 0.7;
  }

  async chat(systemPrompt: string, userMessage: string): Promise<string> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      temperature: this.temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    });
    const content = completion.choices[0]?.message?.content ?? '';
    if (!content.trim()) {
      throw new Error('AI model returned an empty response. Please try again or check provider configuration.');
    }
    return content;
  }
}

class OpenRouterProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private temperature: number;

  constructor(config: ChatbotConfig) {
    this.apiKey = config.api_key;
    this.model = config.model ?? 'openai/gpt-4o-mini';
    this.temperature = config.temperature ?? 0.7;
  }

  async chat(systemPrompt: string, userMessage: string): Promise<string> {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: this.model,
        temperature: this.temperature,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
      }),
    });
    const data = await res.json() as any;
    if (data.error) {
      const msg = data.error.message || 'OpenRouter API error';
      const code = data.error.code || res.status;
      const err = new Error(msg);
      (err as any).status = code;
      throw err;
    }
    const content = data.choices?.[0]?.message?.content ?? '';
    if (!content.trim()) {
      throw new Error(`AI model returned an empty response. The model "${this.model}" may be unavailable or overloaded.`);
    }
    return content;
  }
}

export function getProvider(config: ChatbotConfig): AIProvider {
  switch (config.provider) {
    case 'openai':     return new OpenAIProvider(config);
    case 'openrouter': return new OpenRouterProvider(config);
    case 'gemini':
    default:           return new GeminiProvider(config);
  }
}

/**
 * Translate text using the active AI provider from chatbot_config.
 * Falls back to returning the original text if no provider is configured or translation fails.
 */
export async function translateWithActiveProvider(
  text: string,
  targetLanguage: string,
): Promise<string> {
  if (!text || !targetLanguage || targetLanguage === 'Original' || targetLanguage === 'English') return text;

  // Lazy import to avoid circular dependency
  const { configController } = await import('../_controllers/chatbot/configController.js');
  const config = await configController.getActiveDecrypted();
  if (!config) return text;

  const provider = getProvider(config);
  const result = await provider.chat(
    'You are a translator. Only output the translated text, no explanations. Preserve the original tone (polite, service-oriented).',
    `Translate the following text into ${targetLanguage}:\n\n"${text.replace(/"/g, '\\"')}"`,
  );
  return result?.trim() || text;
}
