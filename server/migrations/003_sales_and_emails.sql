-- Playbook sales (copied from Whop every minute), the emails buyers get, and what was downloaded.

create table orders (
  id text primary key,
  name text,
  email text,
  amount_cents integer not null default 0,
  net_cents integer not null default 0,
  refunded_cents integer not null default 0,
  status text not null default 'paid' check (status in ('paid', 'refunded', 'disputed')),
  country text,
  device text,
  paid_at timestamptz not null,
  token uuid not null default gen_random_uuid() unique,
  updated_at timestamptz not null default now()
);
create index orders_paid_at on orders (paid_at desc);

create table downloads (
  id bigint generated always as identity primary key,
  order_id text not null references orders (id) on delete cascade,
  file text not null check (file in ('pdf', 'code')),
  created_at timestamptz not null default now()
);
create index downloads_order_id on downloads (order_id);

create table email_templates (
  key text primary key,
  name text not null,
  about text not null,
  subject text not null,
  body text not null,
  attach_pdf boolean not null default false,
  -- When auto is on, everyone who bought after auto_since gets it, delay_days after paying
  auto boolean not null default false,
  auto_since timestamptz not null default now(),
  delay_days integer not null default 0,
  updated_at timestamptz not null default now()
);

create table emails (
  id bigint generated always as identity primary key,
  template text not null references email_templates (key),
  order_id text references orders (id) on delete set null,
  recipient text not null,
  automatic boolean not null default false,
  subject text,
  body text,
  status text not null default 'queued'
    check (status in ('queued', 'sending', 'sent', 'delivered', 'bounced', 'complained', 'failed')),
  error text,
  attempts integer not null default 0,
  next_try_at timestamptz not null default now(),
  provider_id text,
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  updated_at timestamptz not null default now()
);
create unique index emails_automatic_once on emails (template, order_id) where automatic;
-- Two clicks at the same moment can't queue the same email twice
create unique index emails_one_waiting on emails (template, order_id) where status in ('queued', 'sending');
create index emails_order_id on emails (order_id);
create index emails_created_at on emails (created_at desc);

insert into email_templates (key, name, about, subject, body, attach_pdf, auto, auto_since, delay_days) values
('playbook', 'Playbook delivery', 'Goes out right after someone buys, with the PDF attached.',
 'Thank you! Your Electronics Homelab Playbook is here',
 '# Thank you for buying the playbook!

Hi {first_name},

I''m really glad you picked up The Electronics Homelab Playbook. I wrote it for people starting from zero, and I hope it gets you building this week.

## Your files

The PDF is attached to this email, so you can save it and keep it. If your mail app hides it, use the button.

[Download the playbook]({pdf_link})

The code for all six projects comes as a separate zip: [download the code]({code_link}).

## Where to start

1. Choose the size of your lab on page 6. One of them fits in a box.
2. Check the shopping list on page 12 before you spend anything.
3. Build the blinking light on page 37. It''s small, and it teaches you most of what comes later.

## I''m one reply away

If a circuit doesn''t work, reply with a photo of your wiring and I''ll help.

If you have any questions or quick feedback, I''d be glad to hear from you. You can also [leave a review]({review_link}) once you''ve had a look.

Have fun building,
Peter',
 true, true, '2026-12-22T01:50:00Z', 0),
('review', 'Review request', 'One follow-up, a week after someone buys.',
 'How is your lab coming along?',
 'Hi {first_name},

You picked up The Electronics Homelab Playbook a week ago. Did you get to build anything yet?

If something is confusing or doesn''t work, reply and tell me. A photo of your wiring helps a lot.

If you like the book so far, a short review helps other beginners decide.

[Leave a review]({review_link})

This is the only follow-up you''ll get from me about it.

Thanks,
Peter',
 false, false, now(), 7);
