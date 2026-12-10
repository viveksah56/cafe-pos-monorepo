CREATE TABLE guest_orders (
  slug text PRIMARY KEY,
  table_slug text NOT NULL REFERENCES dining_tables(slug),
  order_slug text UNIQUE REFERENCES orders(slug),
  visit_token_hash text NOT NULL,
  tracking_token_hash text NOT NULL UNIQUE,
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array'),
  total_paisa integer NOT NULL CHECK (total_paisa >= 0),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resource_kind text NOT NULL DEFAULT 'guest-order' CHECK (resource_kind = 'guest-order'),
  CONSTRAINT guest_orders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);
CREATE INDEX guest_orders_visit_queue ON guest_orders(table_slug, visit_token_hash, status, created_at);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON guest_orders FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();
