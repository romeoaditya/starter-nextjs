import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const counts = await prisma.$transaction(async (tx) => {
    const nilai = await tx.nilaiSeleksi.deleteMany();
    const berkas = await tx.berkasPendaftar.deleteMany();
    const pembayaran = await tx.pembayaran.deleteMany();
    const pendaftaran = await tx.pendaftaran.deleteMany();
    const pendaftar = await tx.pendaftar.deleteMany();
    const users = await tx.user.deleteMany();
    const jalur = await tx.jalurSeleksi.deleteMany();
    const prodi = await tx.programStudi.deleteMany();

    try {
      await tx.$executeRawUnsafe("DELETE FROM sqlite_sequence;");
    } catch {
      // Ignore if sqlite_sequence table does not exist yet
    }

    return {
      nilai_seleksi: nilai.count,
      berkas_pendaftar: berkas.count,
      pembayaran: pembayaran.count,
      pendaftaran: pendaftaran.count,
      pendaftar: pendaftar.count,
      users: users.count,
      jalur_seleksi: jalur.count,
      program_studi: prodi.count,
    };
  });

  console.log("Pembersihan data database selesai:", counts);
}

main()
  .catch((e) => {
    console.error("Gagal membersihkan database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
