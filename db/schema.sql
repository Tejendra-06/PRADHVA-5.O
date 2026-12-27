-- Safe to run more than once. Applied by `npm run db:setup`.

create table if not exists forms (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  confirmation text not null default '',
  questions jsonb not null default '[]',
  accepting boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists form_responses (
  id uuid primary key default gen_random_uuid(),
  form_id uuid not null references forms (id) on delete cascade,
  answers jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists form_responses_form_idx on form_responses (form_id, created_at desc);

-- event_key comes from eventKey() in app/data/events.ts, e.g. "group-games/Volleyball/Girls".
create table if not exists event_forms (
  event_key text primary key,
  form_id uuid not null references forms (id) on delete cascade
);

create index if not exists event_forms_form_idx on event_forms (form_id);

-- Supabase exposes the public schema through its REST API. RLS with no policies
-- blocks that; the app connects as the table owner, which RLS does not restrict.
alter table forms enable row level security;
alter table form_responses enable row level security;
alter table event_forms enable row level security;

-- The verified college email that submitted the response. Empty on responses from before sign-in was added.
alter table form_responses add column if not exists email text;

-- The form's Google spreadsheet. It is up to date when sheet_synced equals sheet_version.
alter table forms add column if not exists spreadsheet_id text;
alter table forms add column if not exists sheet_version integer not null default 0;
alter table forms add column if not exists sheet_synced integer not null default 0;
alter table forms add column if not exists sheet_locked_until timestamptz;

-- Used only in editor links, so a responder link, which has forms.id, gives no clue to it.
alter table forms add column if not exists edit_key uuid not null unique default gen_random_uuid();

-- How often one person may respond: multiple, single, or editable (single, but they can change it).
alter table forms add column if not exists response_limit text not null default 'multiple';

-- once_email is the email when the form allowed one response each, otherwise empty.
-- The index then stops two submissions at the same moment from both being saved.
alter table form_responses add column if not exists edited_at timestamptz;
alter table form_responses add column if not exists once_email text;
create unique index if not exists form_responses_once_idx on form_responses (form_id, once_email);

-- Hashes of the answers that may not repeat within a form. Null until worked out, and again after the form's unique settings change.
alter table form_responses add column if not exists unique_keys text[];
create index if not exists form_responses_unique_idx on form_responses using gin (unique_keys);
create index if not exists form_responses_no_keys_idx on form_responses (form_id) where unique_keys is null;
create index if not exists form_responses_email_idx on form_responses (form_id, email, created_at desc);

-- When the form stops accepting responses by itself. Empty means never.
alter table forms add column if not exists closes_at timestamptz;

-- Counts recent attempts, so nobody can guess the admin password or flood a form. Used by app/lib/rateLimit.ts.
create table if not exists rate_limits (
  key text primary key,
  hits integer not null,
  resets_at timestamptz not null
);
alter table rate_limits enable row level security;
