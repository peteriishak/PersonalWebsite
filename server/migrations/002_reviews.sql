-- Reviews of the playbook. Nothing is public until it is approved in /admin/.

create table reviews (
  id bigint generated always as identity primary key,
  name text not null check (length(name) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (length(body) between 1 and 1500),
  status text not null default 'new' check (status in ('new', 'public', 'hidden')),
  created_at timestamptz not null default now()
);
create index reviews_status_created_at on reviews (status, created_at desc);
