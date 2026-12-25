-- The book has a new name, and buyers choose the price.

-- What the buyer chose to pay, before tax. Filled in from Whop at the next update.
alter table orders add column price_cents integer;

update email_templates set
  subject = replace(replace(replace(subject,
    'Your Electronics Homelab Playbook is here', 'Lab From Scratch is here'),
    'The Electronics Homelab Playbook', 'Lab From Scratch'),
    'Electronics Homelab Playbook', 'Lab From Scratch'),
  body = replace(replace(replace(body,
    'Thank you for buying the playbook!', 'Thank you for buying Lab From Scratch!'),
    'The Electronics Homelab Playbook', 'Lab From Scratch'),
    'Electronics Homelab Playbook', 'Lab From Scratch');
