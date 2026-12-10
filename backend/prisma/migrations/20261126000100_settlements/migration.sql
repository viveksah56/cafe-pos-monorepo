CREATE TABLE billing_settlements (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  actor_slug text NOT NULL REFERENCES users(slug),
  method text NOT NULL CHECK (method IN ('card_terminal','bank_transfer','esewa')),
  deposit_reference text NOT NULL,
  settlement_date date NOT NULL,
  gross_paisa integer NOT NULL CHECK (gross_paisa > 0),
  refund_paisa integer NOT NULL CHECK (refund_paisa >= 0),
  fee_paisa integer NOT NULL CHECK (fee_paisa >= 0),
  net_paisa integer NOT NULL CHECK (net_paisa >= 0 AND net_paisa::bigint = gross_paisa::bigint - refund_paisa - fee_paisa),
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'settlement' CHECK (resource_kind = 'settlement'),
  CONSTRAINT billing_settlements_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  UNIQUE (outlet_slug, method, deposit_reference)
);
CREATE INDEX billing_settlements_outlet_date ON billing_settlements(outlet_slug, settlement_date DESC);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON billing_settlements FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

ALTER TABLE billing_tenders ADD COLUMN settlement_slug text REFERENCES billing_settlements(slug);
ALTER TABLE billing_refunds ADD COLUMN settlement_slug text REFERENCES billing_settlements(slug);
CREATE INDEX billing_tenders_settlement ON billing_tenders(settlement_slug);
CREATE INDEX billing_refunds_settlement ON billing_refunds(settlement_slug);
