CREATE FUNCTION public.prevent_audit_log_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  RAISE EXCEPTION 'Audit logs are append-only and cannot be modified or deleted' USING ERRCODE = '23514';
END;
$$;

CREATE TABLE public.audit_logs (
    slug text NOT NULL,
    business_slug text NOT NULL,
    outlet_slug text,
    actor_type text NOT NULL,
    actor_user_slug text,
    actor_email text,
    actor_role_slug text,
    device_slug text,
    action text NOT NULL,
    required_permission text,
    outcome text NOT NULL,
    target_kind text,
    target_slug text,
    request_ref text,
    ip_address text,
    user_agent text,
    device_type text,
    device_os text,
    device_browser text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT audit_logs_pkey PRIMARY KEY (slug),
    CONSTRAINT audit_logs_actor_type_check CHECK ((actor_type = ANY (ARRAY['staff'::text, 'device'::text, 'guest'::text, 'system'::text]))),
    CONSTRAINT audit_logs_outcome_check CHECK ((outcome = ANY (ARRAY['success'::text, 'denied'::text, 'failed'::text])))
);

CREATE INDEX audit_logs_business_created_idx ON public.audit_logs USING btree (business_slug, created_at DESC);
CREATE INDEX audit_logs_outlet_created_idx ON public.audit_logs USING btree (business_slug, outlet_slug, created_at DESC);
CREATE INDEX audit_logs_action_created_idx ON public.audit_logs USING btree (business_slug, action, created_at DESC);

CREATE TRIGGER audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();
