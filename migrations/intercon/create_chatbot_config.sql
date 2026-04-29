-- Migration: create_chatbot_config
-- Stores AI provider configurations for the chatbot (Gemini, OpenAI, etc.).
-- Admin portal reads/writes this table to switch providers and tune parameters.
-- Only one row should have is_active = true at a time (enforced by application logic).

CREATE TABLE IF NOT EXISTS public.chatbot_config (
  id              SERIAL PRIMARY KEY,

  -- AI provider identifier, e.g. 'gemini', 'openai', 'anthropic'
  provider        VARCHAR(20)   NOT NULL,

  -- Encrypted or plain API key for the selected provider
  api_key         TEXT          NOT NULL,

  -- Model name, e.g. 'gemini-2.0-flash', 'gpt-4o'
  model           VARCHAR(100),

  -- Full system prompt / persona instruction sent to the model
  system_prompt   TEXT,

  -- Sampling temperature (0.0 – 2.0); lower = more deterministic
  temperature     FLOAT         DEFAULT 0.7,

  -- Whether this configuration is currently active
  is_active       BOOLEAN       DEFAULT false,

  -- Human-readable label for admin UI display
  label           VARCHAR(100),

  created_at      TIMESTAMP     DEFAULT NOW(),
  updated_at      TIMESTAMP     DEFAULT NOW()
);

-- Auto-update updated_at on row change
CREATE OR REPLACE FUNCTION public.set_chatbot_config_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chatbot_config_updated_at ON public.chatbot_config;
CREATE TRIGGER trg_chatbot_config_updated_at
  BEFORE UPDATE ON public.chatbot_config
  FOR EACH ROW EXECUTE FUNCTION public.set_chatbot_config_updated_at();

-- Quickly find the active config
CREATE INDEX IF NOT EXISTS idx_chatbot_config_is_active ON public.chatbot_config (is_active);
CREATE INDEX IF NOT EXISTS idx_chatbot_config_provider  ON public.chatbot_config (provider);
