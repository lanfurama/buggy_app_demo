-- Migration: alter_knowledge_items_add_columns
-- Extends knowledge_items with document ingestion and metadata fields.
-- Supports file-sourced entries (PDF, DOCX), per-item language, category tagging,
-- soft-delete via is_active, and a placeholder embedding column for future RAG use.

ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS source_type  VARCHAR(20)  DEFAULT 'manual';
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS source_file  VARCHAR(500);
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS content_raw  TEXT;
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS embedding    TEXT;
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS is_active    BOOLEAN      DEFAULT true;
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS category     VARCHAR(100);
ALTER TABLE knowledge_items ADD COLUMN IF NOT EXISTS language     VARCHAR(10)  DEFAULT 'vi';

-- Index to filter active items quickly (used on every chatbot system-prompt build)
CREATE INDEX IF NOT EXISTS idx_knowledge_items_is_active  ON knowledge_items (is_active);
CREATE INDEX IF NOT EXISTS idx_knowledge_items_category   ON knowledge_items (category);
CREATE INDEX IF NOT EXISTS idx_knowledge_items_source_type ON knowledge_items (source_type);
