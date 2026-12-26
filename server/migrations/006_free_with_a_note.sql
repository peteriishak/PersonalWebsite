-- The price starts at $0. Someone who pays nothing leaves a note instead, and gets the same files.

-- Only free copies have a note, so it also tells them apart from sales.
alter table orders add column note text check (length(note) between 1 and 1000);
-- One free copy per address
create unique index orders_free_email on orders (lower(email)) where note is not null;

alter table email_templates add column audience text not null default 'buyers' check (audience in ('buyers', 'free'));

-- Starts as a copy of the delivery email as it is today, edits included
insert into email_templates (key, name, about, subject, body, attach_pdf, auto, audience)
select 'playbook-free', 'Free copy delivery', 'Goes out right after someone takes it for $0, with the PDF attached.', subject,
  replace(replace(body, 'Thank you for buying Lab From Scratch!', 'Thank you for your note!'), 'Thank you for buying', 'Thank you for picking up'), true, true, 'free'
from email_templates where key = 'playbook';
