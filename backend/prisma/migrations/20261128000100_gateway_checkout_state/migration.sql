-- Add the checkout claim and cached redirect columns expected by the existing checkout code.
-- Some local development databases received these nullable columns before migration tracking.
ALTER TABLE public.billing_tenders
  ADD COLUMN IF NOT EXISTS checkout_state text,
  ADD COLUMN IF NOT EXISTS checkout_url text;
