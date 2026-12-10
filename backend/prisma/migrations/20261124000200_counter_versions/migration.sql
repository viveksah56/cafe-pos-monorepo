ALTER TABLE drawers ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version > 0);
ALTER TABLE tickets ADD COLUMN version integer NOT NULL DEFAULT 1 CHECK (version > 0);
