alter table public.admin
  add column display_name varchar(100),
  add column code_name varchar(10),
  add column must_change_password boolean not null default true;

alter table public.admin
  add constraint admin_code_name_key unique (code_name),
  add constraint admin_code_name_format check (code_name is null or code_name ~ '^[A-Z0-9]+$');

