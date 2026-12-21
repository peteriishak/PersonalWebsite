-- Newsletter: who gets it, what was written, and who each issue went to.

create table subscribers (
  id bigint generated always as identity primary key,
  email text not null check (length(email) between 3 and 254),
  status text not null default 'active' check (status in ('active', 'unsubscribed')),
  source text not null default 'unknown',
  token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);
create unique index subscribers_email_key on subscribers (lower(email));
create index subscribers_created_at on subscribers (created_at desc);

create table issues (
  id bigint generated always as identity primary key,
  subject text not null default '',
  body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);

create table deliveries (
  issue_id bigint not null references issues (id) on delete cascade,
  subscriber_id bigint not null references subscribers (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed')),
  error text,
  updated_at timestamptz not null default now(),
  primary key (issue_id, subscriber_id)
);
