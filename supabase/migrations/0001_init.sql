create table public.config_ujian (
  id integer primary key default 1 check (id = 1),
  status varchar(20) not null default 'BELUM_MULAI',
  durasi_menit integer not null default 60,
  waktu_mulai timestamptz,
  waktu_berakhir timestamptz,
  updated_at timestamptz not null default now()
);
insert into public.config_ujian (id, status) values (1, 'BELUM_MULAI');
create table public.mahasiswa (
  npm varchar(50) primary key,
  password_hash varchar(255) not null,
  nama varchar(100) not null,
  status_mhs varchar(20) not null default 'BELUM_MULAI',
  skor integer,
  jumlah_benar integer,
  seed integer,
  session_token uuid,
  jumlah_pelanggaran integer not null default 0,
  gagal_login integer not null default 0,
  blokir_login_sampai timestamptz,
  gagal_kunci integer not null default 0,
  blokir_kunci_sampai timestamptz,
  mulai_at timestamptz,
  selesai_at timestamptz,
  created_at timestamptz not null default now()
);
create index mahasiswa_status_mhs_idx on public.mahasiswa (status_mhs);
create table public.jawaban_mhs (
  npm varchar(50) primary key references public.mahasiswa(npm) on delete cascade,
  list_jawaban jsonb not null default '{}'::jsonb,
  ditandai jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
create table public.admin (
  username varchar(50) primary key,
  password_hash varchar(255) not null
);
create table public.log_pelanggaran (
  id bigint generated always as identity primary key,
  npm varchar(50) not null references public.mahasiswa(npm) on delete cascade,
  jenis varchar(30) not null,
  created_at timestamptz not null default now()
);
create index log_pelanggaran_npm_idx on public.log_pelanggaran (npm);
alter table public.config_ujian enable row level security;
alter table public.mahasiswa enable row level security;
alter table public.jawaban_mhs enable row level security;
alter table public.admin enable row level security;
alter table public.log_pelanggaran enable row level security;
create policy config_publik_select on public.config_ujian for select to anon using (true);
grant select, insert, update, delete on public.config_ujian, public.mahasiswa, public.jawaban_mhs, public.admin, public.log_pelanggaran to service_role;
grant select on public.config_ujian to anon;
grant usage, select on all sequences in schema public to service_role;
alter publication supabase_realtime add table public.config_ujian;
