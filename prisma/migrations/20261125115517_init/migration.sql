-- CreateTable
CREATE TABLE "users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'pendaftar',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "pendaftar" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "nik" TEXT,
    "nisn" TEXT,
    "nama_lengkap" TEXT,
    "jenis_kelamin" TEXT,
    "tempat_lahir" TEXT,
    "tanggal_lahir" DATETIME,
    "agama" TEXT,
    "no_hp" TEXT,
    "alamat" TEXT,
    "asal_sekolah" TEXT,
    "jurusan_sekolah" TEXT,
    "tahun_lulus" INTEGER,
    "nama_ayah" TEXT,
    "nama_ibu" TEXT,
    "pekerjaan_ortu" TEXT,
    CONSTRAINT "pendaftar_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "jalur_seleksi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode_jalur" TEXT NOT NULL,
    "nama_jalur" TEXT NOT NULL,
    "tahun_akademik" TEXT NOT NULL,
    "biaya_pendaftaran" INTEGER NOT NULL,
    "tanggal_buka" DATETIME NOT NULL,
    "tanggal_tutup" DATETIME NOT NULL,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "program_studi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kode_prodi" TEXT NOT NULL,
    "nama_prodi" TEXT NOT NULL,
    "jenjang" TEXT NOT NULL,
    "fakultas" TEXT NOT NULL,
    "kuota" INTEGER NOT NULL,
    "is_aktif" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "pendaftaran" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no_pendaftaran" TEXT NOT NULL,
    "pendaftar_id" INTEGER NOT NULL,
    "jalur_id" INTEGER NOT NULL,
    "program_studi_id" INTEGER NOT NULL,
    "status_pendaftaran" TEXT NOT NULL DEFAULT 'draft',
    "status_kelulusan" TEXT NOT NULL DEFAULT 'belum_diumumkan',
    "catatan_verifikator" TEXT,
    "tanggal_daftar" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pendaftaran_pendaftar_id_fkey" FOREIGN KEY ("pendaftar_id") REFERENCES "pendaftar" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "pendaftaran_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "jalur_seleksi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "pendaftaran_program_studi_id_fkey" FOREIGN KEY ("program_studi_id") REFERENCES "program_studi" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "pembayaran" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pendaftaran_id" INTEGER NOT NULL,
    "kode_invoice" TEXT NOT NULL,
    "jumlah_bayar" INTEGER NOT NULL,
    "metode_pembayaran" TEXT NOT NULL DEFAULT 'manual',
    "bukti_bayar_path" TEXT,
    "status_bayar" TEXT NOT NULL DEFAULT 'pending',
    "waktu_bayar" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "pembayaran_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "berkas_pendaftar" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pendaftaran_id" INTEGER NOT NULL,
    "jenis_berkas" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "status_validasi" TEXT NOT NULL DEFAULT 'menunggu',
    "keterangan_tolak" TEXT,
    "uploaded_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "berkas_pendaftar_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "nilai_seleksi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pendaftaran_id" INTEGER NOT NULL,
    "nilai_rapor" REAL,
    "nilai_ujian_cbt" REAL,
    "nilai_wawancara" REAL,
    "nilai_akhir" REAL,
    "catatan_penguji" TEXT,
    CONSTRAINT "nilai_seleksi_pendaftaran_id_fkey" FOREIGN KEY ("pendaftaran_id") REFERENCES "pendaftaran" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftar_user_id_key" ON "pendaftar"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftar_nik_key" ON "pendaftar"("nik");

-- CreateIndex
CREATE UNIQUE INDEX "jalur_seleksi_kode_jalur_key" ON "jalur_seleksi"("kode_jalur");

-- CreateIndex
CREATE UNIQUE INDEX "program_studi_kode_prodi_key" ON "program_studi"("kode_prodi");

-- CreateIndex
CREATE UNIQUE INDEX "pendaftaran_no_pendaftaran_key" ON "pendaftaran"("no_pendaftaran");

-- CreateIndex
CREATE UNIQUE INDEX "pembayaran_kode_invoice_key" ON "pembayaran"("kode_invoice");

-- CreateIndex
CREATE UNIQUE INDEX "nilai_seleksi_pendaftaran_id_key" ON "nilai_seleksi"("pendaftaran_id");
