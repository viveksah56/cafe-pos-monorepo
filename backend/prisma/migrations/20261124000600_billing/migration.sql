CREATE TABLE bills (
  slug text PRIMARY KEY,
  order_slug text NOT NULL REFERENCES orders(slug),
  created_by text NOT NULL REFERENCES users(slug),
  position integer NOT NULL CHECK (position > 0),
  subtotal_paisa integer NOT NULL CHECK (subtotal_paisa >= 0),
  discount_paisa integer NOT NULL CHECK (discount_paisa BETWEEN 0 AND subtotal_paisa),
  charge_paisa integer NOT NULL CHECK (charge_paisa >= 0),
  adjustment_reason text,
  total_paisa integer NOT NULL CHECK (total_paisa::bigint = subtotal_paisa::bigint - discount_paisa + charge_paisa),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'bill' CHECK (resource_kind = 'bill'),
  UNIQUE (order_slug, position),
  CONSTRAINT bills_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  CHECK ((discount_paisa = 0 AND charge_paisa = 0) OR adjustment_reason IS NOT NULL)
);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON bills FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE bill_items (
  bill_slug text NOT NULL REFERENCES bills(slug),
  line_slug text NOT NULL REFERENCES order_lines(slug),
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (bill_slug, line_slug)
);

ALTER TABLE invoices DROP CONSTRAINT invoices_order_slug_key, ALTER COLUMN drawer_slug DROP NOT NULL,
  ADD COLUMN bill_slug text UNIQUE REFERENCES bills(slug),
  ADD COLUMN outlet_date date,
  ADD CONSTRAINT invoices_source_check CHECK (
    (bill_slug IS NULL AND drawer_slug IS NOT NULL AND outlet_date IS NULL)
    OR (bill_slug IS NOT NULL AND drawer_slug IS NULL AND outlet_date IS NOT NULL)
  );
CREATE UNIQUE INDEX invoice_legacy_order ON invoices(order_slug) WHERE bill_slug IS NULL;
CREATE INDEX invoice_order_history ON invoices(order_slug);

CREATE TABLE billing_tenders (
  slug text PRIMARY KEY,
  bill_slug text NOT NULL REFERENCES bills(slug),
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  drawer_slug text REFERENCES drawers(slug),
  actor_slug text NOT NULL REFERENCES users(slug),
  method text NOT NULL CHECK (method IN ('cash', 'card_terminal', 'bank_transfer', 'esewa')),
  status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'failed')),
  amount_paisa integer NOT NULL CHECK (amount_paisa > 0),
  change_paisa integer NOT NULL DEFAULT 0 CHECK (change_paisa >= 0),
  reference text,
  provider_profile text,
  business_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  resource_kind text NOT NULL DEFAULT 'tender' CHECK (resource_kind = 'tender'),
  CONSTRAINT billing_tenders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  UNIQUE (outlet_slug, method, reference),
  CHECK ((method = 'cash' AND drawer_slug IS NOT NULL AND reference IS NULL AND status = 'confirmed')
    OR (method <> 'cash' AND drawer_slug IS NULL AND change_paisa = 0)),
  CHECK ((method = 'esewa') = (provider_profile IS NOT NULL)),
  CHECK ((status = 'confirmed') = (confirmed_at IS NOT NULL)),
  CHECK (status <> 'confirmed' OR method = 'cash' OR reference IS NOT NULL)
);
CREATE INDEX billing_tenders_drawer ON billing_tenders(drawer_slug);
CREATE INDEX billing_tenders_bill ON billing_tenders(bill_slug);
CREATE INDEX billing_tenders_outlet_date ON billing_tenders(outlet_slug, business_date);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON billing_tenders FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE billing_refunds (
  slug text PRIMARY KEY,
  invoice_slug text NOT NULL REFERENCES invoices(slug),
  tender_slug text REFERENCES billing_tenders(slug),
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  drawer_slug text REFERENCES drawers(slug),
  actor_slug text NOT NULL REFERENCES users(slug),
  method text NOT NULL CHECK (method IN ('cash', 'card_terminal', 'bank_transfer', 'esewa')),
  amount_paisa integer NOT NULL CHECK (amount_paisa > 0),
  reason text NOT NULL,
  reference text,
  business_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'refund' CHECK (resource_kind = 'refund'),
  CONSTRAINT billing_refunds_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  UNIQUE (outlet_slug, method, reference),
  CHECK ((method = 'cash' AND drawer_slug IS NOT NULL AND reference IS NULL)
    OR (method <> 'cash' AND drawer_slug IS NULL AND tender_slug IS NOT NULL AND reference IS NOT NULL))
);
CREATE INDEX billing_refunds_drawer ON billing_refunds(drawer_slug);
CREATE INDEX billing_refunds_invoice ON billing_refunds(invoice_slug);
CREATE INDEX billing_refunds_outlet_date ON billing_refunds(outlet_slug, business_date);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON billing_refunds FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();
