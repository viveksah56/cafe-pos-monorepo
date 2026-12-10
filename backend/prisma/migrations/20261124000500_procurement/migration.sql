CREATE TABLE suppliers (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  name text NOT NULL,
  contact text,
  resource_kind text NOT NULL DEFAULT 'supplier' CHECK (resource_kind = 'supplier'),
  CONSTRAINT suppliers_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);
CREATE INDEX suppliers_outlet ON suppliers(outlet_slug);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON suppliers FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE purchase_orders (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  supplier_slug text NOT NULL REFERENCES suppliers(slug),
  created_by text NOT NULL REFERENCES users(slug),
  created_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'received', 'cancelled')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  note text,
  resource_kind text NOT NULL DEFAULT 'purchase-order' CHECK (resource_kind = 'purchase-order'),
  CONSTRAINT purchase_orders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);
CREATE INDEX purchase_orders_outlet ON purchase_orders(outlet_slug, created_at DESC);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON purchase_orders FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE purchase_lines (
  purchase_slug text NOT NULL REFERENCES purchase_orders(slug),
  stock_slug text NOT NULL REFERENCES stock_items(slug),
  quantity integer NOT NULL CHECK (quantity > 0),
  cost_paisa integer NOT NULL CHECK (cost_paisa >= 0),
  PRIMARY KEY (purchase_slug, stock_slug)
);

CREATE TABLE stock_transfers (
  slug text PRIMARY KEY,
  source_slug text NOT NULL REFERENCES stock_items(slug),
  destination_slug text NOT NULL REFERENCES stock_items(slug),
  created_by text NOT NULL REFERENCES users(slug),
  quantity integer NOT NULL CHECK (quantity > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_transit', 'received', 'cancelled')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'transfer' CHECK (resource_kind = 'transfer'),
  CONSTRAINT stock_transfers_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  CHECK (source_slug <> destination_slug)
);
CREATE INDEX stock_transfers_source ON stock_transfers(source_slug);
CREATE INDEX stock_transfers_destination ON stock_transfers(destination_slug);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON stock_transfers FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();
