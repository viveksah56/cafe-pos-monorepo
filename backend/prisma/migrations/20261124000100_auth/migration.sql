ALTER TABLE roles
  ADD COLUMN business_slug text REFERENCES businesses(slug),
  ADD COLUMN permissions text[] NOT NULL DEFAULT '{}',
  ADD CONSTRAINT roles_business_slug_label_key UNIQUE (business_slug, label);

ALTER TABLE users
  ADD COLUMN removed_at timestamptz,
  ADD CONSTRAINT users_removed_inactive CHECK (removed_at IS NULL OR NOT active);

CREATE INDEX staff_sessions_user_slug_idx ON staff_sessions (user_slug);

CREATE TABLE staff_invitations (
  slug text PRIMARY KEY,
  resource_kind text NOT NULL DEFAULT 'invitation' CHECK (resource_kind = 'invitation'),
  business_slug text NOT NULL REFERENCES businesses(slug),
  email text NOT NULL CHECK (email = lower(email)),
  role_slug text NOT NULL REFERENCES roles(slug),
  outlet_slugs text[] NOT NULL CHECK (cardinality(outlet_slugs) BETWEEN 1 AND 200),
  station_slugs text[] NOT NULL DEFAULT '{}',
  token_hash text NOT NULL UNIQUE,
  issued_by_slug text NOT NULL REFERENCES users(slug),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  revoked_at timestamptz,
  CONSTRAINT staff_invitations_terminal_state CHECK (accepted_at IS NULL OR revoked_at IS NULL),
  CONSTRAINT staff_invitations_registry_fkey
    FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);

CREATE INDEX staff_invitations_business_slug_email_idx ON staff_invitations (business_slug, email);
CREATE INDEX staff_invitations_issued_by_slug_idx ON staff_invitations (issued_by_slug);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON staff_invitations
  FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();

CREATE TABLE staff_password_resets (
  token_hash text PRIMARY KEY,
  user_slug text NOT NULL REFERENCES users(slug),
  expires_at timestamptz NOT NULL
);

CREATE INDEX staff_password_resets_user_slug_idx ON staff_password_resets (user_slug);

CREATE TABLE devices (
  slug text PRIMARY KEY,
  resource_kind text NOT NULL DEFAULT 'device' CHECK (resource_kind = 'device'),
  outlet_slug text NOT NULL REFERENCES outlets(slug),
  station_slug text REFERENCES stations(slug),
  label text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('register', 'printer', 'kds')),
  enrollment_hash text NOT NULL UNIQUE,
  enrollment_expires_at timestamptz NOT NULL,
  access_hash text UNIQUE,
  access_expires_at timestamptz,
  revoked_at timestamptz,
  CONSTRAINT devices_access_pair CHECK ((access_hash IS NULL) = (access_expires_at IS NULL)),
  CONSTRAINT devices_station_scope CHECK ((kind <> 'kds' OR station_slug IS NOT NULL) AND (kind <> 'register' OR station_slug IS NULL)),
  CONSTRAINT devices_registry_fkey
    FOREIGN KEY (slug, resource_kind) REFERENCES resource_slugs(slug, kind)
);

CREATE INDEX devices_outlet_slug_idx ON devices (outlet_slug);
CREATE TRIGGER owned_slug_immutable BEFORE UPDATE OF slug ON devices
  FOR EACH ROW EXECUTE FUNCTION public.lock_owned_slug();
