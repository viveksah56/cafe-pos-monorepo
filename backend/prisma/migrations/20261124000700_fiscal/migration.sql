CREATE TABLE fiscal_documents (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  invoice_slug text NOT NULL REFERENCES invoices(slug),
  refund_slug text UNIQUE REFERENCES billing_refunds(slug),
  created_by text NOT NULL REFERENCES users(slug),
  seller_pan text NOT NULL,
  buyer_pan text NOT NULL,
  buyer_name text NOT NULL,
  fiscal_year text NOT NULL,
  document_number text NOT NULL,
  document_date text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('invoice', 'credit_note')),
  taxable_paisa integer NOT NULL CHECK (taxable_paisa >= 0),
  vat_paisa integer NOT NULL CHECK (vat_paisa >= 0),
  exempt_paisa integer NOT NULL CHECK (exempt_paisa >= 0),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sending','acknowledged','review')),
  cbms_code integer,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'fiscal' CHECK (resource_kind = 'fiscal'),
  CONSTRAINT fiscal_documents_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  UNIQUE (seller_pan, fiscal_year, kind, document_number),
  CHECK ((kind = 'invoice') = (refund_slug IS NULL))
);
CREATE UNIQUE INDEX fiscal_invoice_once ON fiscal_documents(invoice_slug) WHERE refund_slug IS NULL;
CREATE INDEX fiscal_documents_outlet ON fiscal_documents(outlet_slug, created_at DESC);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON fiscal_documents FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();
