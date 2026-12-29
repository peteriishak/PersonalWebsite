-- The price starts at $1. Someone who pays less than $5 leaves a note first, and Whop sends its id back with the payment.

create table checkout_notes (
  id uuid primary key default gen_random_uuid(),
  price_cents integer not null,
  note text not null check (length(note) between 1 and 1000),
  order_id text references orders (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index checkout_notes_order_id on checkout_notes (order_id);

-- Nobody gets a new free copy. The email stays, so an old one can be sent again.
update email_templates set about = 'Went out when the book could be taken for $0. Now only for sending an old copy again.' where key = 'playbook-free';
