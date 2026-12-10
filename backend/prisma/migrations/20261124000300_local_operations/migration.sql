ALTER TABLE dining_tables ADD COLUMN party_size smallint NOT NULL DEFAULT 0,
  ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT dining_tables_party_check CHECK (party_size BETWEEN 0 AND seats),
  ADD CONSTRAINT dining_tables_version_check CHECK (version > 0);

ALTER TABLE stock_items ADD COLUMN version integer NOT NULL DEFAULT 1,
  ADD CONSTRAINT stock_items_version_check CHECK (version > 0);

CREATE TABLE reservations (
  slug text PRIMARY KEY,
  table_slug text NOT NULL REFERENCES dining_tables(slug),
  guest_name text NOT NULL,
  party_size smallint NOT NULL CHECK (party_size > 0),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL CHECK (ends_at > starts_at),
  status text NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'seated', 'cancelled')),
  resource_kind text NOT NULL DEFAULT 'reservation' CHECK (resource_kind = 'reservation'),
  CONSTRAINT reservations_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);
CREATE INDEX reservations_table_time ON reservations(table_slug, starts_at);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON reservations FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE drawer_movements (
  slug text PRIMARY KEY,
  drawer_slug text NOT NULL REFERENCES drawers(slug),
  actor_slug text NOT NULL REFERENCES users(slug),
  invoice_slug text UNIQUE REFERENCES invoices(slug),
  amount_paisa integer NOT NULL CHECK (amount_paisa <> 0),
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  resource_kind text NOT NULL DEFAULT 'cash-movement' CHECK (resource_kind = 'cash-movement'),
  CONSTRAINT drawer_movements_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind),
  CHECK (invoice_slug IS NULL OR amount_paisa < 0)
);
CREATE INDEX drawer_movements_drawer_time ON drawer_movements(drawer_slug, created_at);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON drawer_movements FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

CREATE TABLE held_orders (
  slug text PRIMARY KEY,
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  owner_slug text NOT NULL REFERENCES users(slug),
  name text NOT NULL,
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resource_kind text NOT NULL DEFAULT 'held-order' CHECK (resource_kind = 'held-order'),
  CONSTRAINT held_orders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);
CREATE INDEX held_orders_scope ON held_orders(outlet_slug, owner_slug, created_at);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON held_orders FOR EACH ROW EXECUTE FUNCTION lock_owned_slug();

ALTER TABLE tickets DROP CONSTRAINT tickets_state_check,
  ADD CONSTRAINT tickets_state_check CHECK (state IN ('queued', 'preparing', 'ready', 'handed_over', 'cancelled'));

ALTER TABLE orders ADD COLUMN cancellation_reason text;
