# Next.js Full-Stack Starter Kit

Starter kit full-stack modern menggunakan **Next.js App Router**, **TypeScript**, **Prisma ORM + SQLite**, **NextAuth.js (Credentials + bcrypt)**, dan **Tailwind CSS v4**. Siap digunakan sebagai fondasi awal pembangunan aplikasi web dengan pemisahan area publik, panel admin, serta route handlers API.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack, TypeScript)
- **Styling**: Tailwind CSS v4 + `lucide-react` (`Plus Jakarta Sans` & `Geist Mono`)
- **Database & ORM**: Prisma 7 + SQLite (`@prisma/adapter-better-sqlite3`, `better-sqlite3`)
- **Authentication**: NextAuth.js v4 (`CredentialsProvider`, JWT session dengan validasi user aktif di database) + `bcrypt`
- **Linting & Typecheck**: ESLint 9 (`eslint-config-next`) + TypeScript 5

---

## Struktur Folder

```text
app/
├── (public)/          # Area rute publik & portal pengguna
├── admin/             # Area panel admin (/admin)
├── api/               # Route handlers REST API (/api/auth/[...nextauth], /api/health)
├── globals.css        # Konfigurasi Tailwind CSS v4 & token tema dasar
└── layout.tsx         # Root layout, Google Fonts, & AuthSessionProvider
components/
└── providers/         # React context providers (NextAuth SessionProvider)
lib/
├── auth.ts            # Konfigurasi NextAuthOptions & helper session guard
└── prisma.ts          # Singleton PrismaClient + SQLite adapter
prisma/
├── migrations/        # Riwayat migrasi schema SQLite
├── schema.prisma      # Skema database Prisma (6 tabel relasional)
├── seed.ts            # Seeder data awal database
└── clean.ts           # Skrip untuk membersihkan seluruh data database
types/
└── next-auth.d.ts     # Module augmentation tipe Session & JWT NextAuth
```

---

## Cara Memulai (Getting Started)

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Siapkan file `.env`**

   Salin `.env.example` menjadi `.env`:

   ```bash
   cp .env.example .env
   ```

   Pastikan variabel berikut terisi:
   - `DATABASE_URL` — contoh `file:./dev.db`
   - `NEXTAUTH_URL` — contoh `http://localhost:3000`
   - `NEXTAUTH_SECRET` — secret string acak untuk enkripsi JWT

3. **Generate Prisma Client, Migrasi, & Seed Awal**

   ```bash
   npx prisma generate
   npx prisma migrate dev
   npm run db:seed
   ```

4. **Jalankan Development Server**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000) pada browser.

---

## Skrip NPM

- `npm run dev` — Menjalankan Next.js development server
- `npm run build` — Build aplikasi untuk production
- `npm run start` — Menjalankan server production hasil build
- `npm run lint` — Memeriksa kualitas kode dengan ESLint
- `npm run db:seed` — Mengisi database dengan data awal dari `prisma/seed.ts`
- `npm run db:clean` — Menghapus seluruh data tabel & mereset auto-increment sequence SQLite via `prisma/clean.ts`
