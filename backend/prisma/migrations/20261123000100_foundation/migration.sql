CREATE FUNCTION public.lock_owned_slug() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF NEW.slug IS DISTINCT FROM OLD.slug THEN
    RAISE EXCEPTION 'A resource slug is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION public.lock_resource_slug() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Archive resource slugs instead of deleting them' USING ERRCODE = '23514';
  END IF;
  IF NEW.slug IS DISTINCT FROM OLD.slug OR NEW.kind IS DISTINCT FROM OLD.kind THEN
    RAISE EXCEPTION 'A resource slug and its kind are immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TABLE public.businesses (
    slug text NOT NULL,
    name text NOT NULL,
    resource_kind text DEFAULT 'business'::text NOT NULL,
    CONSTRAINT businesses_resource_kind_check CHECK ((resource_kind = 'business'::text))
);

CREATE TABLE public.command_results (
    scope text NOT NULL,
    operation text NOT NULL,
    command_key text NOT NULL,
    request_hash text NOT NULL,
    response jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.dining_tables (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    name text NOT NULL,
    seats smallint NOT NULL,
    menu_token_hash text,
    resource_kind text DEFAULT 'table'::text NOT NULL,
    CONSTRAINT dining_tables_resource_kind_check CHECK ((resource_kind = 'table'::text)),
    CONSTRAINT dining_tables_seats_check CHECK ((seats > 0))
);

CREATE TABLE public.drawers (
    slug text NOT NULL,
    register_slug text NOT NULL,
    business_date date NOT NULL,
    opened_by text NOT NULL,
    opened_at timestamp with time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    opening_paisa integer NOT NULL,
    counted_paisa integer,
    expected_closed_paisa bigint,
    variance_paisa bigint,
    close_reason text,
    closed_at timestamp with time zone,
    closed_by text,
    resource_kind text DEFAULT 'drawer'::text NOT NULL,
    CONSTRAINT drawers_counted_paisa_check CHECK ((counted_paisa >= 0)),
    CONSTRAINT drawers_opening_paisa_check CHECK ((opening_paisa >= 0)),
    CONSTRAINT drawers_resource_kind_check CHECK ((resource_kind = 'drawer'::text)),
    CONSTRAINT drawers_status_check CHECK ((status = ANY (ARRAY['open'::text, 'review'::text, 'closed'::text])))
);

CREATE TABLE public.invoices (
    slug text NOT NULL,
    order_slug text NOT NULL,
    drawer_slug text NOT NULL,
    number text NOT NULL,
    total_paisa integer NOT NULL,
    tendered_paisa integer NOT NULL,
    issued_at timestamp with time zone DEFAULT now() NOT NULL,
    issued_by text NOT NULL,
    resource_kind text DEFAULT 'invoice'::text NOT NULL,
    CONSTRAINT invoices_check CHECK ((tendered_paisa >= total_paisa)),
    CONSTRAINT invoices_resource_kind_check CHECK ((resource_kind = 'invoice'::text)),
    CONSTRAINT invoices_total_paisa_check CHECK ((total_paisa >= 0))
);

CREATE TABLE public.modifiers (
    slug text NOT NULL,
    product_slug text NOT NULL,
    name text NOT NULL,
    price_paisa integer NOT NULL,
    resource_kind text DEFAULT 'option'::text NOT NULL,
    CONSTRAINT modifiers_price_paisa_check CHECK ((price_paisa >= 0)),
    CONSTRAINT modifiers_resource_kind_check CHECK ((resource_kind = 'option'::text))
);

CREATE TABLE public.order_lines (
    slug text NOT NULL,
    order_slug text NOT NULL,
    product_slug text NOT NULL,
    station_slug text NOT NULL,
    name text NOT NULL,
    variant text,
    extra_names text[] DEFAULT '{}'::text[] NOT NULL,
    quantity integer NOT NULL,
    unit_paisa integer NOT NULL,
    notes text,
    "position" integer NOT NULL,
    resource_kind text DEFAULT 'line'::text NOT NULL,
    CONSTRAINT order_lines_quantity_check CHECK ((quantity > 0)),
    CONSTRAINT order_lines_resource_kind_check CHECK ((resource_kind = 'line'::text)),
    CONSTRAINT order_lines_unit_paisa_check CHECK ((unit_paisa >= 0))
);

CREATE TABLE public.orders (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    table_slug text,
    created_by text,
    number text NOT NULL,
    channel text NOT NULL,
    status text NOT NULL,
    business_date date NOT NULL,
    total_paisa integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    tracking_token_hash text,
    resource_kind text DEFAULT 'order'::text NOT NULL,
    CONSTRAINT orders_channel_check CHECK ((channel = ANY (ARRAY['counter'::text, 'takeaway'::text, 'dine_in'::text]))),
    CONSTRAINT orders_resource_kind_check CHECK ((resource_kind = 'order'::text)),
    CONSTRAINT orders_status_check CHECK ((status = ANY (ARRAY['submitted'::text, 'accepted'::text, 'handed_over'::text, 'rejected'::text]))),
    CONSTRAINT orders_total_paisa_check CHECK ((total_paisa >= 0))
);

CREATE TABLE public.outlet_memberships (
    user_slug text NOT NULL,
    outlet_slug text NOT NULL
);

CREATE TABLE public.outlet_sequences (
    outlet_slug text NOT NULL,
    business_date date NOT NULL,
    kind text NOT NULL,
    next_value integer NOT NULL
);

CREATE TABLE public.outlets (
    slug text NOT NULL,
    business_slug text NOT NULL,
    name text NOT NULL,
    time_zone text DEFAULT 'Asia/Kathmandu'::text NOT NULL,
    resource_kind text DEFAULT 'outlet'::text NOT NULL,
    CONSTRAINT outlets_resource_kind_check CHECK ((resource_kind = 'outlet'::text))
);

CREATE TABLE public.products (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    station_slug text NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    price_paisa integer NOT NULL,
    available boolean DEFAULT true NOT NULL,
    resource_kind text DEFAULT 'product'::text NOT NULL,
    CONSTRAINT products_price_paisa_check CHECK ((price_paisa >= 0)),
    CONSTRAINT products_resource_kind_check CHECK ((resource_kind = 'product'::text))
);

CREATE TABLE public.recipes (
    product_slug text NOT NULL,
    stock_slug text NOT NULL,
    quantity integer NOT NULL,
    CONSTRAINT recipes_quantity_check CHECK ((quantity > 0))
);

CREATE TABLE public.registers (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    name text NOT NULL,
    resource_kind text DEFAULT 'register'::text NOT NULL,
    CONSTRAINT registers_resource_kind_check CHECK ((resource_kind = 'register'::text))
);

CREATE TABLE public.resource_slugs (
    slug text NOT NULL COLLATE pg_catalog."C",
    kind text NOT NULL,
    allocated_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT resource_slugs_slug_check CHECK ((((length(slug) >= 3) AND (length(slug) <= 80)) AND (slug ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)+$'::text) AND (slug !~ '[^a-z0-9-]'::text)))
);

CREATE TABLE public.roles (
    slug text NOT NULL,
    label text NOT NULL,
    resource_kind text DEFAULT 'role'::text NOT NULL,
    CONSTRAINT roles_resource_kind_check CHECK ((resource_kind = 'role'::text))
);

CREATE TABLE public.staff_sessions (
    token_hash text NOT NULL,
    user_slug text NOT NULL,
    csrf_token text NOT NULL,
    expires_at timestamp with time zone NOT NULL
);

CREATE TABLE public.station_memberships (
    user_slug text NOT NULL,
    station_slug text NOT NULL
);

CREATE TABLE public.stations (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    name text NOT NULL,
    kind text NOT NULL,
    resource_kind text DEFAULT 'station'::text NOT NULL,
    CONSTRAINT stations_kind_check CHECK ((kind = ANY (ARRAY['bar'::text, 'kitchen'::text]))),
    CONSTRAINT stations_resource_kind_check CHECK ((resource_kind = 'station'::text))
);

CREATE TABLE public.stock_items (
    slug text NOT NULL,
    outlet_slug text NOT NULL,
    name text NOT NULL,
    unit text NOT NULL,
    quantity integer NOT NULL,
    threshold integer NOT NULL,
    resource_kind text DEFAULT 'stock'::text NOT NULL,
    CONSTRAINT stock_items_quantity_check CHECK ((quantity >= 0)),
    CONSTRAINT stock_items_resource_kind_check CHECK ((resource_kind = 'stock'::text)),
    CONSTRAINT stock_items_threshold_check CHECK ((threshold >= 0))
);

CREATE TABLE public.stock_movements (
    slug text NOT NULL,
    stock_slug text NOT NULL,
    ticket_slug text,
    actor_slug text NOT NULL,
    change integer NOT NULL,
    reason text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    resource_kind text DEFAULT 'movement'::text NOT NULL,
    CONSTRAINT stock_movements_resource_kind_check CHECK ((resource_kind = 'movement'::text))
);

CREATE TABLE public.tickets (
    slug text NOT NULL,
    order_slug text NOT NULL,
    station_slug text NOT NULL,
    state text DEFAULT 'queued'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    resource_kind text DEFAULT 'ticket'::text NOT NULL,
    CONSTRAINT tickets_resource_kind_check CHECK ((resource_kind = 'ticket'::text)),
    CONSTRAINT tickets_state_check CHECK ((state = ANY (ARRAY['queued'::text, 'preparing'::text, 'ready'::text, 'handed_over'::text])))
);

CREATE TABLE public.users (
    slug text NOT NULL,
    business_slug text NOT NULL,
    email text NOT NULL,
    name text NOT NULL,
    role_slug text NOT NULL,
    password_hash text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    resource_kind text DEFAULT 'user'::text NOT NULL,
    CONSTRAINT users_resource_kind_check CHECK ((resource_kind = 'user'::text))
);

CREATE TABLE public.variants (
    slug text NOT NULL,
    product_slug text NOT NULL,
    name text NOT NULL,
    price_paisa integer NOT NULL,
    resource_kind text DEFAULT 'variant'::text NOT NULL,
    CONSTRAINT variants_price_paisa_check CHECK ((price_paisa >= 0)),
    CONSTRAINT variants_resource_kind_check CHECK ((resource_kind = 'variant'::text))
);

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.command_results
    ADD CONSTRAINT command_results_pkey PRIMARY KEY (scope, operation, command_key);

ALTER TABLE ONLY public.dining_tables
    ADD CONSTRAINT dining_tables_menu_token_hash_key UNIQUE (menu_token_hash);

ALTER TABLE ONLY public.dining_tables
    ADD CONSTRAINT dining_tables_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.drawers
    ADD CONSTRAINT drawers_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_order_slug_key UNIQUE (order_slug);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.modifiers
    ADD CONSTRAINT modifiers_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.order_lines
    ADD CONSTRAINT order_lines_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_outlet_slug_business_date_number_key UNIQUE (outlet_slug, business_date, number);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_tracking_token_hash_key UNIQUE (tracking_token_hash);

ALTER TABLE ONLY public.outlet_memberships
    ADD CONSTRAINT outlet_memberships_pkey PRIMARY KEY (user_slug, outlet_slug);

ALTER TABLE ONLY public.outlet_sequences
    ADD CONSTRAINT outlet_sequences_pkey PRIMARY KEY (outlet_slug, business_date, kind);

ALTER TABLE ONLY public.outlets
    ADD CONSTRAINT outlets_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.recipes
    ADD CONSTRAINT recipes_pkey PRIMARY KEY (product_slug, stock_slug);

ALTER TABLE ONLY public.registers
    ADD CONSTRAINT registers_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.resource_slugs
    ADD CONSTRAINT resource_slugs_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.resource_slugs
    ADD CONSTRAINT resource_slugs_slug_kind_key UNIQUE (slug, kind);

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.staff_sessions
    ADD CONSTRAINT staff_sessions_pkey PRIMARY KEY (token_hash);

ALTER TABLE ONLY public.station_memberships
    ADD CONSTRAINT station_memberships_pkey PRIMARY KEY (user_slug, station_slug);

ALTER TABLE ONLY public.stations
    ADD CONSTRAINT stations_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.stock_items
    ADD CONSTRAINT stock_items_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_order_slug_station_slug_key UNIQUE (order_slug, station_slug);

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (slug);

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_pkey PRIMARY KEY (slug);

CREATE INDEX invoice_drawer_cash ON public.invoices USING btree (drawer_slug);

CREATE UNIQUE INDEX one_active_drawer ON public.drawers USING btree (register_slug) WHERE (status <> 'closed'::text);

CREATE INDEX orders_by_outlet ON public.orders USING btree (outlet_slug, created_at DESC);

CREATE INDEX staff_sessions_expires_at_idx ON public.staff_sessions USING btree (expires_at);

CREATE INDEX ticket_station_queue ON public.tickets USING btree (station_slug, state, created_at);

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.businesses FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.dining_tables FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.drawers FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.modifiers FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.order_lines FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.orders FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.outlets FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.products FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.registers FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.roles FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.stations FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.stock_items FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.stock_movements FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.tickets FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.users FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON public.variants FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TRIGGER resource_slug_immutable BEFORE DELETE OR UPDATE OF slug, kind ON public.resource_slugs FOR EACH ROW EXECUTE FUNCTION public.lock_resource_slug();

ALTER TABLE ONLY public.businesses
    ADD CONSTRAINT businesses_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.dining_tables
    ADD CONSTRAINT dining_tables_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.dining_tables
    ADD CONSTRAINT dining_tables_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.drawers
    ADD CONSTRAINT drawers_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES public.users(slug);

ALTER TABLE ONLY public.drawers
    ADD CONSTRAINT drawers_opened_by_fkey FOREIGN KEY (opened_by) REFERENCES public.users(slug);

ALTER TABLE ONLY public.drawers
    ADD CONSTRAINT drawers_register_slug_fkey FOREIGN KEY (register_slug) REFERENCES public.registers(slug);

ALTER TABLE ONLY public.drawers
    ADD CONSTRAINT drawers_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_drawer_slug_fkey FOREIGN KEY (drawer_slug) REFERENCES public.drawers(slug);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES public.users(slug);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_order_slug_fkey FOREIGN KEY (order_slug) REFERENCES public.orders(slug);

ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.modifiers
    ADD CONSTRAINT modifiers_product_slug_fkey FOREIGN KEY (product_slug) REFERENCES public.products(slug);

ALTER TABLE ONLY public.modifiers
    ADD CONSTRAINT modifiers_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.order_lines
    ADD CONSTRAINT order_lines_order_slug_fkey FOREIGN KEY (order_slug) REFERENCES public.orders(slug);

ALTER TABLE ONLY public.order_lines
    ADD CONSTRAINT order_lines_product_slug_fkey FOREIGN KEY (product_slug) REFERENCES public.products(slug);

ALTER TABLE ONLY public.order_lines
    ADD CONSTRAINT order_lines_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.order_lines
    ADD CONSTRAINT order_lines_station_slug_fkey FOREIGN KEY (station_slug) REFERENCES public.stations(slug);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(slug);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.orders
    ADD CONSTRAINT orders_table_slug_fkey FOREIGN KEY (table_slug) REFERENCES public.dining_tables(slug);

ALTER TABLE ONLY public.outlet_memberships
    ADD CONSTRAINT outlet_memberships_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.outlet_memberships
    ADD CONSTRAINT outlet_memberships_user_slug_fkey FOREIGN KEY (user_slug) REFERENCES public.users(slug);

ALTER TABLE ONLY public.outlet_sequences
    ADD CONSTRAINT outlet_sequences_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.outlets
    ADD CONSTRAINT outlets_business_slug_fkey FOREIGN KEY (business_slug) REFERENCES public.businesses(slug);

ALTER TABLE ONLY public.outlets
    ADD CONSTRAINT outlets_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_station_slug_fkey FOREIGN KEY (station_slug) REFERENCES public.stations(slug);

ALTER TABLE ONLY public.recipes
    ADD CONSTRAINT recipes_product_slug_fkey FOREIGN KEY (product_slug) REFERENCES public.products(slug);

ALTER TABLE ONLY public.recipes
    ADD CONSTRAINT recipes_stock_slug_fkey FOREIGN KEY (stock_slug) REFERENCES public.stock_items(slug);

ALTER TABLE ONLY public.registers
    ADD CONSTRAINT registers_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.registers
    ADD CONSTRAINT registers_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.staff_sessions
    ADD CONSTRAINT staff_sessions_user_slug_fkey FOREIGN KEY (user_slug) REFERENCES public.users(slug);

ALTER TABLE ONLY public.station_memberships
    ADD CONSTRAINT station_memberships_station_slug_fkey FOREIGN KEY (station_slug) REFERENCES public.stations(slug);

ALTER TABLE ONLY public.station_memberships
    ADD CONSTRAINT station_memberships_user_slug_fkey FOREIGN KEY (user_slug) REFERENCES public.users(slug);

ALTER TABLE ONLY public.stations
    ADD CONSTRAINT stations_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.stations
    ADD CONSTRAINT stations_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.stock_items
    ADD CONSTRAINT stock_items_outlet_slug_fkey FOREIGN KEY (outlet_slug) REFERENCES public.outlets(slug);

ALTER TABLE ONLY public.stock_items
    ADD CONSTRAINT stock_items_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_actor_slug_fkey FOREIGN KEY (actor_slug) REFERENCES public.users(slug);

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_stock_slug_fkey FOREIGN KEY (stock_slug) REFERENCES public.stock_items(slug);

ALTER TABLE ONLY public.stock_movements
    ADD CONSTRAINT stock_movements_ticket_slug_fkey FOREIGN KEY (ticket_slug) REFERENCES public.tickets(slug);

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_order_slug_fkey FOREIGN KEY (order_slug) REFERENCES public.orders(slug);

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_station_slug_fkey FOREIGN KEY (station_slug) REFERENCES public.stations(slug);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_business_slug_fkey FOREIGN KEY (business_slug) REFERENCES public.businesses(slug);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_role_slug_fkey FOREIGN KEY (role_slug) REFERENCES public.roles(slug);

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_product_slug_fkey FOREIGN KEY (product_slug) REFERENCES public.products(slug);

ALTER TABLE ONLY public.variants
    ADD CONSTRAINT variants_registry_fkey FOREIGN KEY (slug, resource_kind) REFERENCES public.resource_slugs(slug, kind);
