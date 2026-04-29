export interface Message {
  id: string;
  role: 'user' | 'bot';
  text: string;
  latencyMs?: number;
  model?: string | null;
  provider?: string | null;
  timestamp: Date;
}

export interface TestLog {
  id: number;
  config_id: number | null;
  question: string;
  answer: string;
  provider: string | null;
  model: string | null;
  latency_ms: number | null;
  created_at: string;
}
