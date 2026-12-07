import { prisma } from "@/lib/prisma";
import {
  VerifikasiBerkasClient,
  type VerifikasiPendaftarRow,
} from "@/components/admin/VerifikasiBerkasClient";

export const dynamic = "force-dynamic";

export default async function AdminVerifikasiPage() {
  const pendaftaranList = await prisma.pendaftaran.findMany({
    where: {
      berkas_pendaftaran: {
        some: {},
      },
    },
    include: {
      user: {
        select: {
          nama: true,
          email: true,
          asal_sekolah: true,
        },
      },
      detail_pendaftaran: {
        orderBy: { pilihan_ke: "asc" },
        include: {
          jurusan: { select: { nama_jurusan: true } },
        },
      },
      berkas_pendaftaran: {
        orderBy: { uploaded_at: "desc" },
        include: {
          persyaratan: {
            select: { id: true, nama: true, wajib: true, format: true },
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  const rows: VerifikasiPendaftarRow[] = pendaftaranList
    .map((p) => {
      const latestUpload = p.berkas_pendaftaran.reduce(
        (latest, b) =>
          b.uploaded_at.getTime() > latest.getTime() ? b.uploaded_at : latest,
        p.berkas_pendaftaran[0]?.uploaded_at ?? p.created_at
      );

      return {
        pendaftaranId: p.id,
        no_pendaftaran: p.no_pendaftaran,
        nama: p.user.nama,
        email: p.user.email,
        asal_sekolah: p.user.asal_sekolah,
        jurusan_list: p.detail_pendaftaran.map(
          (d) => `${d.pilihan_ke}. ${d.jurusan.nama_jurusan}`
        ),
        status_verifikasi: p.status_verifikasi,
        latestUploadAt: latestUpload.toISOString(),
        berkas: p.berkas_pendaftaran.map((b) => ({
          id: b.id,
          persyaratan_nama: b.persyaratan.nama,
          wajib: b.persyaratan.wajib,
          file_path: b.file_path,
          status_validasi: b.status_validasi,
          catatan: b.catatan,
          uploaded_at: b.uploaded_at.toISOString(),
        })),
      };
    })
    .sort((a, b) => {
      const priority = (row: VerifikasiPendaftarRow) => {
        if (row.berkas.some((x) => x.status_validasi === "Menunggu")) return 0;
        if (row.berkas.some((x) => x.status_validasi === "Ditolak")) return 1;
        return 2;
      };
      const diff = priority(a) - priority(b);
      if (diff !== 0) return diff;
      return (
        new Date(b.latestUploadAt).getTime() -
        new Date(a.latestUploadAt).getTime()
      );
    });

  return <VerifikasiBerkasClient rows={rows} />;
}
