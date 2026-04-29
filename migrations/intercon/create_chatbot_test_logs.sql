-- Migration: create_chatbot_test_logs
-- Records test interactions sent from the admin Knowledge panel.
-- Used to evaluate chatbot quality, compare providers, and track latency.
-- Linked to chatbot_config so old logs are preserved if a config is changed.

CREATE TABLE IF NOT EXISTS public.chatbot_test_logs (
  id          SERIAL PRIMARY KEY,

  -- Foreign key to the config that was active during the test
  config_id   INTEGER       REFERENCES chatbot_config(id) ON DELETE SET NULL,

  question    TEXT          NOT NULL,
  answer      TEXT          NOT NULL,

  -- Snapshot of provider/model at test time (config may change later)
  provider    VARCHAR(20),
  model       VARCHAR(100),

  -- Round-trip latency in milliseconds
  latency_ms  INTEGER,

  created_at  TIMESTAMP     DEFAULT NOW()
);

-- Quickly retrieve logs by config or time range
CREATE INDEX IF NOT EXISTS idx_chatbot_test_logs_config_id  ON public.chatbot_test_logs (config_id);
CREATE INDEX IF NOT EXISTS idx_chatbot_test_logs_created_at ON public.chatbot_test_logs (created_at);
