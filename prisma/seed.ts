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
    where: { email: "admin@spmb.sch.id" },
    update: {
      nama: "Admin SPMB SMK",
      password: adminPasswordHash,
      role: "admin",
      is_active: true,
    },
    create: {
      nama: "Admin SPMB SMK",
      email: "admin@spmb.sch.id",
      password: adminPasswordHash,
      role: "admin",
      is_active: true,
    },
  });

  const jurusanData = [
    {
      kode_jurusan: "RPL",
      nama_jurusan: "Rekayasa Perangkat Lunak",
      deskripsi:
        "Kompetensi keahlian Rekayasa Perangkat Lunak (RPL) membekali peserta didik dengan keterampilan merancang, membangun, menguji, dan memelihara aplikasi web, mobile, serta sistem basis data modern. Siswa belajar pemrograman full-stack, UI/UX, manajemen proyek perangkat lunak, hingga praktik kerja industri di perusahaan teknologi.",
      kata_kunci: "coding,pemrograman,aplikasi,web,software,teknologi,komputer",
      foto_url: "/images/jurusan/rpl.png",
      video_url: "https://www.youtube.com/embed/M7lc1UVf-VE",
      kuota: 72,
      is_aktif: true,
    },
    {
      kode_jurusan: "DKV",
      nama_jurusan: "Desain Komunikasi Visual",
      deskripsi:
        "Kompetensi keahlian Desain Komunikasi Visual (DKV) melatih kreativitas peserta didik dalam desain grafis, ilustrasi digital, branding produk, fotografi, videografi, serta produksi konten multimedia. Siswa dibimbing menggunakan perangkat lunak desain standar industri kreatif untuk menghasilkan karya portofolio profesional.",
      kata_kunci: "desain,grafis,kreatif,multimedia,fotografi,video,aplikasi",
      foto_url: "/images/jurusan/dkv.png",
      video_url: "https://www.youtube.com/embed/M7lc1UVf-VE",
      kuota: 72,
      is_aktif: true,
    },
    {
      kode_jurusan: "MP",
      nama_jurusan: "Manajemen Perkantoran dan Layanan Bisnis",
      deskripsi:
        "Kompetensi keahlian Manajemen Perkantoran dan Layanan Bisnis (MPLB) mempelajari tata kelola administrasi perkantoran digital, korespondensi bisnis, pengarsipan elektronik, pelayanan prima, serta manajemen acara. Lulusan siap mengisi posisi staf administrasi, sekretaris, dan layanan pelanggan profesional.",
      kata_kunci: "administrasi,manajemen,bisnis,kantor,komunikasi,layanan",
      foto_url: "/images/jurusan/mp.png",
      video_url: "https://www.youtube.com/embed/M7lc1UVf-VE",
      kuota: 72,
      is_aktif: true,
    },
    {
      kode_jurusan: "KEP",
      nama_jurusan: "Keperawatan",
      deskripsi:
        "Kompetensi keahlian Asisten Keperawatan membekali peserta didik keterampilan pelayanan kesehatan dasar, anatomi fisiologi, pemeriksaan tanda vital, tindakan pertolongan pertama, etika profesi medis, serta komunikasi terapeutik kepada pasien di klinik, puskesmas, maupun rumah sakit.",
      kata_kunci: "kesehatan,keperawatan,medis,pelayanan,komunikasi,empati,klinik",
      foto_url: "/images/jurusan/keperawatan.jpg",
      video_url: "https://www.youtube.com/embed/M7lc1UVf-VE",
      kuota: 72,
      is_aktif: true,
    },
  ];

  await prisma.jurusan.deleteMany({
    where: {
      kode_jurusan: {
        notIn: jurusanData.map((j) => j.kode_jurusan),
      },
      detail_pendaftaran: { none: {} },
    },
  });

  for (const jurusan of jurusanData) {
    await prisma.jurusan.upsert({
      where: { kode_jurusan: jurusan.kode_jurusan },
      update: jurusan,
      create: jurusan,
    });
  }

  const persyaratanData = [
    {
      kode: "PAS_FOTO",
      nama: "Pas Foto Berwarna 3x4",
      wajib: true,
      format: "jpg,png",
      ukuran_maks_mb: 2,
      keterangan: "Foto formal terbaru berlatar belakang polos (JPG/PNG, maks. 2MB).",
      is_aktif: true,
    },
    {
      kode: "KARTU_KELUARGA",
      nama: "Kartu Keluarga (KK)",
      wajib: true,
      format: "jpg,png,pdf",
      ukuran_maks_mb: 2,
      keterangan: "Scan atau foto Kartu Keluarga asli yang terbaca jelas.",
      is_aktif: true,
    },
    {
      kode: "IJAZAH_SKL",
      nama: "Ijazah / SKL SMP/MTs",
      wajib: true,
      format: "jpg,png,pdf",
      ukuran_maks_mb: 2,
      keterangan: "Scan Ijazah atau Surat Keterangan Lulus SMP/MTs sederajat.",
      is_aktif: true,
    },
    {
      kode: "AKTA_LAHIR",
      nama: "Akta Kelahiran",
      wajib: true,
      format: "jpg,png,pdf",
      ukuran_maks_mb: 2,
      keterangan: "Scan atau foto Akta Kelahiran resmi calon peserta didik.",
      is_aktif: true,
    },
    {
      kode: "SERTIFIKAT_PRESTASI",
      nama: "Sertifikat / Piagam Prestasi",
      wajib: false,
      format: "jpg,png,pdf",
      ukuran_maks_mb: 5,
      keterangan: "Opsional: sertifikat lomba akademik/non-akademik jika ada.",
      is_aktif: true,
    },
  ];

  for (const item of persyaratanData) {
    await prisma.persyaratan.upsert({
      where: { kode: item.kode },
      update: item,
      create: item,
    });
  }

  console.log("Seed SPMB SMK selesai: 1 admin, 4 jurusan, 5 persyaratan.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
