create or replace function public.server_now()
returns timestamptz
language sql
stable
security invoker
set search_path = public
as $$
  select now();
$$;
revoke all on function public.server_now() from public, anon, authenticated;
grant execute on function public.server_now() to service_role;
