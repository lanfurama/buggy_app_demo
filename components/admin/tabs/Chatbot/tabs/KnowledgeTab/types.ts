export type SourceType = 'manual' | 'document' | 'text' | 'url';

export interface KnowledgeItem {
  id: number;
  question: string | null;
  answer: string | null;
  content_raw: string | null;
  source_type: SourceType;
  source_file: string | null;
  category: string | null;
  language: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface QAFormState {
  question: string;
  answer: string;
  category: string;
  language: string;
}

export const EMPTY_QA: QAFormState = { question: '', answer: '', category: '', language: 'vi' };

export const CATEGORIES = ['General', 'Dining', 'Spa', 'Rooms', 'Facilities', 'Transport', 'Policies'];

export const LANGUAGES = [
  { value: 'vi', label: 'VI' },
  { value: 'en', label: 'EN' },
];

export const SOURCE_LABELS: Record<SourceType, string> = {
  manual: 'Manual',
  document: 'File',
  text: 'Text',
  url: 'URL',
};
