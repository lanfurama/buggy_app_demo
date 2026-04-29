-- ============================================================
-- Phase 1: RAG (Vector Search) - Embedding tables
-- ============================================================
-- No pgvector needed — embeddings stored as JSONB arrays,
-- cosine similarity computed in Node.js at query time.
-- Works on any PostgreSQL (including Windows).
-- ============================================================

-- 1. Unified content embeddings table
CREATE TABLE IF NOT EXISTS content_embeddings (
  id            SERIAL PRIMARY KEY,
  source_type   VARCHAR(30) NOT NULL,   -- 'knowledge_item', 'location', 'menu_item', 'event', 'promotion'
  source_id     INTEGER NOT NULL,       -- FK to the source table's id
  content_text  TEXT NOT NULL,           -- The original text that was embedded
  embedding     JSONB NOT NULL,          -- Float array stored as JSON: [0.012, -0.034, ...]
  metadata      JSONB,                   -- Structured data for rich responses (name, price, lat/lng, etc.)
  created_at    TIMESTAMP DEFAULT NOW(),

  UNIQUE(source_type, source_id)
);

-- Lookup index for source management
CREATE INDEX IF NOT EXISTS idx_embeddings_source
  ON content_embeddings (source_type, source_id);

-- 2. Embedding configuration table
CREATE TABLE IF NOT EXISTS embedding_config (
  id              SERIAL PRIMARY KEY,
  provider        VARCHAR(20) NOT NULL DEFAULT 'openai',
  model           VARCHAR(100) NOT NULL DEFAULT 'text-embedding-3-small',
  dimensions      INTEGER NOT NULL DEFAULT 1536,
  api_key         TEXT NOT NULL,           -- encrypted (same format as chatbot_config)
  last_full_embed TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- 3. Add response_blocks column to chat_messages for rich responses
ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS response_blocks JSONB;

-- 4. Add use_rag flag to chatbot_config for gradual rollout
ALTER TABLE chatbot_config ADD COLUMN IF NOT EXISTS use_rag BOOLEAN DEFAULT false;
