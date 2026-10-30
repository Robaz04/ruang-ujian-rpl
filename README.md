# Ruang Ujian RPL

Aplikasi ujian online sesuai spesifikasi [`docs/PRD.md`](docs/PRD.md) dan urutan kerja [`docs/TASKS.md`](docs/TASKS.md).

## Pengembangan lokal

```bash
npm install
npm run dev
```

## Rahasia server

Salin `.env.example` ke `.env.local`, lalu isi nilai dari project Supabase dev. Buat `JWT_SECRET` dan `KEY_SECRET` yang berbeda dengan `openssl rand -base64 32`. Jangan commit file environment.

## Pemeriksaan

```bash
npm run typecheck
npm run lint
npm run test
```
