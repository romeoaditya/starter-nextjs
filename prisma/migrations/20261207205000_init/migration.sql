-- CreateTable
CREATE TABLE "users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'pendaftar',
    "asal_sekolah" TEXT,
    "no_hp" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "jurusan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode_jurusan" TEXT NOT NULL,
    "nama_jurusan" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "kata_kunci" TEXT NOT NULL,
    "foto_url" TEXT NOT NULL,
    "video_url" TEXT NOT NULL,
    "kuota" INTEGER NOT NULL DEFAULT 36,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "persyaratan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "wajib" BOOLEAN NOT NULL DEFAULT true,
    "format" TEXT NOT NULL,
    "ukuran_maks_mb" INTEGER NOT NULL DEFAULT 2,
    "keterangan" TEXT,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "pendaftaran" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no_pendaftaran" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "total_bayar" INTEGER NOT NULL DEFAULT 0,
    "metode_bayar" TEXT NOT NULL DEFAULT 'qris',
    "status_pembayaran" TEXT NOT NULL DEFAULT 'Pending',
    "status_verifikasi" TEXT NOT NULL DEFAULT 'Menunggu',
    "catatan_admin" TEXT,
    "payment_started_at" DATETIME,
    "waktu_bayar" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "pendaftaran_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "detail_pendaftaran" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pendaftaran_id" INTEGER NOT NULL,
    "jurusan_id" INTEGER NOT NULL,
    "pilihan_ke" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "detail_pendaftaran_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "detail_pendaftaran_jurusan_id_fkey" FOREIGN KEY ("jurusan_id") REFERENCES "jurusan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "berkas_pendaftaran" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pendaftaran_id" INTEGER NOT NULL,
    "persyaratan_id" INTEGER NOT NULL,
    "file_path" TEXT NOT NULL,
    "status_validasi" TEXT NOT NULL DEFAULT 'Menunggu',
    "catatan" TEXT,
    "uploaded_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "berkas_pendaftaran_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "berkas_pendaftaran_persyaratan_id_fkey" FOREIGN KEY ("persyaratan_id") REFERENCES "persyaratan" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "jurusan_kode_jurusan_key" ON "jurusan"("kode_jurusan");

-- CreateIndex
CREATE UNIQUE INDEX "persyaratan_kode_key" ON "persyaratan"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftaran_no_pendaftaran_key" ON "pendaftaran"("no_pendaftaran");

-- CreateIndex
CREATE UNIQUE INDEX "detail_pendaftaran_pendaftaran_id_jurusan_id_key" ON "detail_pendaftaran"("pendaftaran_id", "jurusan_id");

-- CreateIndex
CREATE UNIQUE INDEX "berkas_pendaftaran_pendaftaran_id_persyaratan_id_key" ON "berkas_pendaftaran"("pendaftaran_id", "persyaratan_id");

