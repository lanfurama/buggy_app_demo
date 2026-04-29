export type ProviderType = 'gemini' | 'openai' | 'openrouter';

export interface ModelOption {
  value: string;
  label: string;
}

export interface ChatbotConfig {
  id: number;
  provider: ProviderType;
  api_key: string;
  model: string | null;
  system_prompt: string | null;
  temperature: number;
  is_active: boolean;
  label: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConfigFormState {
  label: string;
  provider: ProviderType;
  api_key: string;
  model: string;
  temperature: number;
  system_prompt: string;
}

export const EMPTY_FORM: ConfigFormState = {
  label: '',
  provider: 'gemini',
  api_key: '',
  model: 'gemini-2.0-flash',
  temperature: 0.7,
  system_prompt: '',
};
