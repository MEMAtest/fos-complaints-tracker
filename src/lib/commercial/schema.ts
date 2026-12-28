import { DatabaseClient } from '@/lib/database';

const COMMERCIAL_SCHEMA_SQL = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS fos_watchlist_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NULL,
  email TEXT NOT NULL,
  target_kind TEXT NOT NULL,
  target_slug TEXT NOT NULL,
  target_label TEXT NOT NULL,
  cadence TEXT NOT NULL DEFAULT 'weekly',
  unsubscribe_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT fos_watchlist_target_kind_check CHECK (target_kind IN ('firm', 'product', 'type', 'year')),
  CONSTRAINT fos_watchlist_cadence_check CHECK (cadence IN ('weekly', 'monthly')),
  CONSTRAINT fos_watchlist_unique_target UNIQUE (email, target_kind, target_slug)
);
CREATE INDEX IF NOT EXISTS idx_fos_watchlist_email ON fos_watchlist_subscriptions (LOWER(email)) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_fos_watchlist_org ON fos_watchlist_subscriptions (organization_id) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS commercial_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inquiry_type TEXT NOT NULL DEFAULT 'enterprise',
  organization_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  plan_interest TEXT,
  monthly_volume TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT commercial_inquiries_type_check CHECK (inquiry_type IN ('api_access', 'enterprise', 'cmc_batch', 'trial'))
);
CREATE INDEX IF NOT EXISTS idx_commercial_inquiries_created_at ON commercial_inquiries (created_at DESC);
`;

let ready = false;
let initPromise: Promise<void> | null = null;

export async function ensureCommercialSchema(): Promise<void> {
  if (ready) return;
  if (!initPromise) {
    initPromise = DatabaseClient.query(COMMERCIAL_SCHEMA_SQL)
      .then(() => {
        ready = true;
      })
      .finally(() => {
        initPromise = null;
      });
  }
  await initPromise;
}
