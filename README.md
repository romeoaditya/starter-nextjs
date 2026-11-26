# SPMB 2026 — Sistem Penerimaan Mahasiswa / Peserta Didik Baru

Aplikasi web full-stack **SPMB (Sistem Penerimaan Mahasiswa / Peserta Didik Baru)** berbasis **Next.js App Router**, **Prisma ORM + SQLite**, **NextAuth.js**, dan **Tailwind CSS v4** dengan pemisahan **Portal Pendaftar (`/daftar`)** dan **Panel Admin (`/admin`)**.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, TypeScript)
- **Styling**: Tailwind CSS v4 + Lucide React (`Plus Jakarta Sans` & `Geist Mono`)
- **Database & ORM**: Prisma 7 + SQLite (`@prisma/adapter-better-sqlite3`)
- **Authentication**: NextAuth.js v4 (Credentials Provider, JWT session dengan validasi user aktif di database) + `bcrypt`

---

## Fitur Utama

### 1. Portal Pendaftar (`/daftar`)
- **Autentikasi & Registrasi**: Login dan pendaftaran akun pendaftar (`/login`, `/register`).
- **Alur Pendaftaran Berurutan (Step-Gated)**:
  1. **Biodata (`/daftar/biodata`)**: Form multi-step (Identitas Pribadi, Kontak & Alamat, Sekolah Asal, Data Orang Tua). Menu tahap berikutnya terkunci sampai biodata lengkap.
  2. **Pilih Jalur & Program Studi (`/daftar/pilih-jalur`)**: Pemilihan jalur seleksi aktif dan program studi tujuan untuk menerbitkan nomor pendaftaran unik (`SPMB-YYYY-XXXXXX`), terkunci setelah dipilih agar 1 akun memiliki 1 pendaftaran aktif.
  3. **Unggah Berkas (`/daftar/berkas`)**: Upload drag-and-drop & preview untuk 4 dokumen persyaratan (`Pas Foto`, `Kartu Keluarga`, `Ijazah / SKL`, `Akta Kelahiran`) dengan validasi tipe/ukuran maks. 2MB.
  4. **Pembayaran (`/daftar/pembayaran`)**: Abstraksi `PaymentProvider` dengan implementasi `ManualPaymentProvider` (`INV-YYYY-XXXXXX`), salin nomor rekening tujuan, dan upload bukti transfer.
  5. **Status & Kelulusan (`/daftar/status`)**: Timeline progres pendaftaran (`Draft` -> `Menunggu Pembayaran` -> `Menunggu Verifikasi` -> `Terverifikasi` -> `Selesai Seleksi`), catatan verifikator, nilai akhir, dan hasil kelulusan.

### 2. Panel Admin (`/admin`)
- **Dashboard (`/admin/dashboard`)**: Ringkasan 3 jalur seleksi aktif & sisa kuota, statistik pendaftar masuk 7 hari terakhir, antrean verifikasi berkas & pembayaran, kalender jadwal seleksi, dan pendaftaran/pembayaran terbaru.
- **Master Data (`/admin/master`)**: CRUD modal dialog untuk `jalur_seleksi` dan `program_studi`.
- **Verifikasi Berkas (`/admin/verifikasi`)**: Tampilan 1 baris per pendaftar yang dapat di-expand untuk validasi (`Approve` / `Reject` beserta alasan penolakan), bersifat final setelah diputuskan.
- **Pembayaran (`/admin/pembayaran`)**: Verifikasi dan konfirmasi pembayaran manual (`Lunas` / `Gagal`), menyinkronkan status pendaftaran otomatis menjadi `terverifikasi` ketika seluruh berkas valid.
- **Nilai & Kelulusan (`/admin/nilai`, `/admin/pendaftaran/[id]`)**: Input komponen nilai (`Rapor 30%`, `CBT 50%`, `Wawancara 20%`) dengan perhitungan `nilai_akhir` dan penetapan kelulusan otomatis (**Batas Lulus >= 75**).

---

## Struktur Folder Utama

```text
app/
├── (public)/          # Landing page, /login, /register, dan portal /daftar/*
├── admin/             # Panel admin terproteksi (/admin/*)
└── api/               # Route handlers REST API (/api/*)
components/            # Komponen UI reusable, shell layout, modul daftar & admin
lib/                   # Prisma client, auth guard, payment provider, kalkulasi nilai & status
prisma/
├── migrations/        # Migrasi database SQLite
├── schema.prisma      # Skema 8 entitas SPMB
├── seed.ts            # Seeder admin, jalur seleksi, dan program studi
└── clean.ts           # Skrip pembersih seluruh data database
```

---

## Cara Menjalankan Project

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Konfigurasi Environment Variables**

   Salin `.env.example` menjadi `.env`:

   ```bash
   cp .env.example .env
   ```

   Isi `DATABASE_URL`, `NEXTAUTH_URL`, dan `NEXTAUTH_SECRET` pada `.env`.

3. **Generate Prisma Client, Migrasi, & Seed Database**

   ```bash
   npx prisma generate
   npx prisma migrate dev
   npm run db:seed
   ```

4. **Jalankan Server Development**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Akun Default & Skrip NPM

- **Admin Seed**: `admin@spmb.ac.id` / `admin123` (ubah kata sandi setelah setup atau melalui halaman `/admin/pengaturan`).
- **Skrip tersedia**:
  - `npm run dev` — Menjalankan server development Next.js
  - `npm run build` — Build aplikasi untuk production
  - `npm run lint` — Menjalankan ESLint
  - `npm run db:seed` — Mengisi data awal (admin, jalur seleksi, program studi)
  - `npm run db:clean` — Menghapus seluruh isi tabel & mereset sequence SQLite
