import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const adminPasswordHash = await bcrypt.hash("admin123", 10);

  await prisma.user.upsert({
    where: { email: "admin@spmb.ac.id" },
    update: {
      password: adminPasswordHash,
      role: "admin",
      is_active: true,
    },
    create: {
      email: "admin@spmb.ac.id",
      password: adminPasswordHash,
      role: "admin",
      is_active: true,
    },
  });

  const jalurData = [
    {
      kode_jalur: "SNBP-2026",
      nama_jalur: "Jalur Prestasi (Rapor)",
      tahun_akademik: "2026/2027",
      biaya_pendaftaran: 200000,
      tanggal_buka: new Date("2026-01-10T00:00:00.000Z"),
      tanggal_tutup: new Date("2026-03-31T23:59:59.000Z"),
      is_aktif: true,
    },
    {
      kode_jalur: "SNBT-2026",
      nama_jalur: "Jalur Seleksi Tes CBT",
      tahun_akademik: "2026/2027",
      biaya_pendaftaran: 250000,
      tanggal_buka: new Date("2026-03-01T00:00:00.000Z"),
      tanggal_tutup: new Date("2026-05-31T23:59:59.000Z"),
      is_aktif: true,
    },
    {
      kode_jalur: "MANDIRI-2026",
      nama_jalur: "Jalur Seleksi Mandiri",
      tahun_akademik: "2026/2027",
      biaya_pendaftaran: 350000,
      tanggal_buka: new Date("2026-06-01T00:00:00.000Z"),
      tanggal_tutup: new Date("2026-08-15T23:59:59.000Z"),
      is_aktif: true,
    },
  ];

  for (const jalur of jalurData) {
    await prisma.jalurSeleksi.upsert({
      where: { kode_jalur: jalur.kode_jalur },
      update: jalur,
      create: jalur,
    });
  }

  const prodiData = [
    {
      kode_prodi: "TI-S1",
      nama_prodi: "Teknik Informatika",
      jenjang: "S1",
      fakultas: "Fakultas Ilmu Komputer",
      kuota: 120,
      is_aktif: true,
    },
    {
      kode_prodi: "SI-S1",
      nama_prodi: "Sistem Informasi",
      jenjang: "S1",
      fakultas: "Fakultas Ilmu Komputer",
      kuota: 100,
      is_aktif: true,
    },
    {
      kode_prodi: "DKV-S1",
      nama_prodi: "Desain Komunikasi Visual",
      jenjang: "S1",
      fakultas: "Fakultas Desain & Seni",
      kuota: 80,
      is_aktif: true,
    },
    {
      kode_prodi: "MNJ-S1",
      nama_prodi: "Manajemen",
      jenjang: "S1",
      fakultas: "Fakultas Ekonomi & Bisnis",
      kuota: 150,
      is_aktif: true,
    },
    {
      kode_prodi: "MI-D3",
      nama_prodi: "Manajemen Informatika",
      jenjang: "D3",
      fakultas: "Fakultas Vokasi",
      kuota: 60,
      is_aktif: true,
    },
  ];

  for (const prodi of prodiData) {
    await prisma.programStudi.upsert({
      where: { kode_prodi: prodi.kode_prodi },
      update: prodi,
      create: prodi,
    });
  }

  console.log("Seed SPMB selesai: 1 admin, 3 jalur_seleksi, 5 program_studi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
