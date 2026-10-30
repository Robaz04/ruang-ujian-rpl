alter table public.admin
  add column session_token uuid,
  add column gagal_login integer not null default 0,
  add column blokir_login_sampai timestamptz;

create or replace function public.lock_student_on_duplicate_login(p_npm varchar)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  affected integer;
begin
  update public.mahasiswa
  set status_mhs = 'TERKUNCI', jumlah_pelanggaran = jumlah_pelanggaran + 1
  where npm = p_npm and status_mhs = 'MENGERJAKAN';

  get diagnostics affected = row_count;
  if affected = 1 then
    insert into public.log_pelanggaran (npm, jenis) values (p_npm, 'LOGIN_GANDA');
    return true;
  end if;
  return false;
end;
$$;
revoke all on function public.lock_student_on_duplicate_login(varchar) from public, anon, authenticated;
grant execute on function public.lock_student_on_duplicate_login(varchar) to service_role;
