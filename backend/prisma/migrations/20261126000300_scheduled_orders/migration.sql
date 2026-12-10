ALTER TABLE orders DROP CONSTRAINT orders_channel_check,
  ADD CONSTRAINT orders_channel_check CHECK (channel IN ('counter', 'takeaway', 'dine_in', 'delivery'));

CREATE TABLE scheduled_orders (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  order_slug text UNIQUE REFERENCES orders(slug),
  created_by text NOT NULL REFERENCES users(slug),
  channel text NOT NULL CHECK (channel IN ('takeaway', 'delivery')),
  customer_name text NOT NULL,
  contact text NOT NULL,
  address text,
  scheduled_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array'),
  expected_total_paisa integer NOT NULL CHECK (expected_total_paisa >= 0),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','dispatched','completed','cancelled')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  resource_kind text NOT NULL DEFAULT 'scheduled-order' CHECK (resource_kind = 'scheduled-order'),
  CONSTRAINT scheduled_orders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  CHECK ((channel = 'delivery') = (address IS NOT NULL)),
  CHECK ((status IN ('dispatched','completed')) = (order_slug IS NOT NULL))
);
CREATE INDEX scheduled_orders_due ON scheduled_orders(outlet_slug, scheduled_at);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON scheduled_orders FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();
