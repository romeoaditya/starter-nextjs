import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../app/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || "file:./dev.db",
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const counts = await prisma.$transaction(async (tx) => {
    const berkas = await tx.berkasPendaftaran.deleteMany();
    const detail = await tx.detailPendaftaran.deleteMany();
    const pendaftaran = await tx.pendaftaran.deleteMany();
    const users = await tx.user.deleteMany();
    const jurusan = await tx.jurusan.deleteMany();
    const persyaratan = await tx.persyaratan.deleteMany();

    try {
      await tx.$executeRawUnsafe("DELETE FROM sqlite_sequence;");
    } catch {
      // Ignore if sqlite_sequence table does not exist yet
    }

    return {
      berkas_pendaftaran: berkas.count,
      detail_pendaftaran: detail.count,
      pendaftaran: pendaftaran.count,
      users: users.count,
      jurusan: jurusan.count,
      persyaratan: persyaratan.count,
    };
  });

  console.log("Pembersihan database selesai:", counts);
}

main()
  .catch((e) => {
    console.error("Gagal membersihkan database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
