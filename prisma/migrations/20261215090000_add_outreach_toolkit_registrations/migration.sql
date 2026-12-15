BEGIN;

CREATE TABLE public.outreach_toolkit_registrations (
  email VARCHAR(254) NOT NULL,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT outreach_toolkit_registrations_pkey PRIMARY KEY (email)
);

ALTER TABLE public.outreach_toolkit_registrations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.outreach_toolkit_registrations FROM PUBLIC, anon, authenticated, service_role;

COMMIT;
