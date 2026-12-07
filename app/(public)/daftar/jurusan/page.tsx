import { redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { JurusanCatalogClient } from "@/components/daftar/JurusanCatalogClient";

export default async function DaftarJurusanPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const [jurusanList, existing] = await Promise.all([
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      include: {
        detail_pendaftaran: {
          include: { jurusan: true },
          orderBy: { pilihan_ke: "asc" },
        },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  const existingSummary = existing
    ? {
        id: existing.id,
        no_pendaftaran: existing.no_pendaftaran,
        status_verifikasi: existing.status_verifikasi,
        status_pembayaran: existing.status_pembayaran,
        total_bayar: existing.total_bayar,
        created_at: existing.created_at.toISOString(),
        detail_pendaftaran: existing.detail_pendaftaran.map((d) => ({
          id: d.id,
          pilihan_ke: d.pilihan_ke,
          jurusan: {
            id: d.jurusan.id,
            kode_jurusan: d.jurusan.kode_jurusan,
            nama_jurusan: d.jurusan.nama_jurusan,
            deskripsi: d.jurusan.deskripsi,
            kata_kunci: d.jurusan.kata_kunci,
            foto_url: d.jurusan.foto_url,
            video_url: d.jurusan.video_url,
            kuota: d.jurusan.kuota,
          },
        })),
      }
    : null;

  return (
    <JurusanCatalogClient
      initialJurusan={jurusanList}
      existingPendaftaran={existingSummary}
    />
  );
}
