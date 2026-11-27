BEGIN;

-- Contact retains its unique submission identifier and stored messages independently.
ALTER TABLE public.contact_requests
  DROP CONSTRAINT contact_requests_workflow_instance_id_fkey;

DROP TABLE public.workflow_steps;
DROP TABLE public.workflow_runs;
DROP TABLE public.workflow_reviews;
DROP TABLE public.workflow_instances;
DROP TABLE public.meetings;
DROP TABLE public.portfolio_search_documents;

-- The additive seed intentionally retains missing keys, so retire the published entry here.
DELETE FROM public.portfolio_projects WHERE slug = 'portfolio-assistant';
UPDATE public.portfolio_projects
  SET featured = featured - 'questions'
  WHERE featured ? 'questions';
ALTER TABLE public.portfolio_projects DROP COLUMN questions;
ALTER TABLE public.portfolio_experiences DROP COLUMN questions;
ALTER TABLE public.portfolio_services DROP COLUMN questions, DROP COLUMN request_draft;

DELETE FROM public.rate_limits WHERE scope = 'chat';

COMMIT;
