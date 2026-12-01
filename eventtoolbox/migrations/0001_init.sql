-- EventToolbox licence database (Cloudflare D1 / SQLite).
-- Stores ONLY what is needed for payment verification, entitlement,
-- purchase recovery and administration. No event project data.

CREATE TABLE IF NOT EXISTS licences (
  id                  TEXT PRIMARY KEY,
  plan                TEXT NOT NULL CHECK (plan IN ('event_pass','professional','founding','lifetime')),
  status              TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked','refunded')),
  email               TEXT,                 -- from Stripe, used for manual recovery
  key_hash            TEXT UNIQUE,          -- SHA-256 of the licence key; the key itself is never stored
  key_hint            TEXT,                 -- last 4 characters, to help support identify a key
  session_epoch       INTEGER NOT NULL DEFAULT 1, -- bump to sign out all devices
  checkout_session_id TEXT NOT NULL UNIQUE, -- prevents duplicate licences per purchase
  payment_intent_id   TEXT,
  amount_total        INTEGER,
  currency            TEXT,
  livemode            INTEGER NOT NULL DEFAULT 0,
  created_at          INTEGER NOT NULL,
  expires_at          INTEGER,              -- NULL = lifetime of the core product
  claimed_at          INTEGER,
  revoked_at          INTEGER,
  revoke_reason       TEXT
);
CREATE INDEX IF NOT EXISTS idx_licences_payment_intent ON licences(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_licences_email ON licences(email);
CREATE INDEX IF NOT EXISTS idx_licences_plan_status ON licences(plan, status);

-- Processed Stripe webhook event ids, for idempotency.
CREATE TABLE IF NOT EXISTS webhook_events (
  id          TEXT PRIMARY KEY,
  type        TEXT NOT NULL,
  received_at INTEGER NOT NULL
);

-- Fixed-window rate limiting for sensitive endpoints.
CREATE TABLE IF NOT EXISTS rate_limits (
  key          TEXT PRIMARY KEY,
  count        INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);

-- Minimal audit trail of administrative/licence actions (no personal data beyond ids).
CREATE TABLE IF NOT EXISTS licence_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  licence_id TEXT NOT NULL,
  action     TEXT NOT NULL,
  at         INTEGER NOT NULL,
  detail     TEXT
);
CREATE INDEX IF NOT EXISTS idx_licence_events_licence ON licence_events(licence_id);
