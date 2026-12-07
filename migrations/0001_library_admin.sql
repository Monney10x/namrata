create table if not exists library_admin (
  id integer primary key,
  payload text not null,
  updated_at timestamptz not null default now()
);
