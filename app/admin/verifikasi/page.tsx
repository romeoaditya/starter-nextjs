import { prisma } from "@/lib/prisma";
import {
  VerifikasiBerkasClient,
  type VerifikasiPendaftarRow,
} from "@/components/admin/VerifikasiBerkasClient";

export default async function AdminVerifikasiPage() {
  const pendaftaranList = await prisma.pendaftaran.findMany({
    where: {
      berkas_pendaftar: {
        some: {},
      },
    },
    include: {
      pendaftar: {
        select: {
          nama_lengkap: true,
          user: { select: { email: true } },
        },
      },
      jalur_seleksi: { select: { nama_jalur: true } },
      program_studi: { select: { jenjang: true, nama_prodi: true } },
      berkas_pendaftar: {
        orderBy: { uploaded_at: "desc" },
      },
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  const rows: VerifikasiPendaftarRow[] = pendaftaranList
    .map((p) => {
      const latestUpload = p.berkas_pendaftar.reduce(
        (latest, b) =>
          b.uploaded_at.getTime() > latest.getTime() ? b.uploaded_at : latest,
        p.berkas_pendaftar[0]?.uploaded_at ?? p.tanggal_daftar
      );

      return {
        pendaftaranId: p.id,
        no_pendaftaran: p.no_pendaftaran,
        nama_lengkap: p.pendaftar.nama_lengkap || p.pendaftar.user.email,
        email: p.pendaftar.user.email,
        jalur_nama: p.jalur_seleksi.nama_jalur,
        prodi_nama: `${p.program_studi.jenjang} ${p.program_studi.nama_prodi}`,
        status_pendaftaran: p.status_pendaftaran,
        latestUploadAt: latestUpload.toISOString(),
        berkas: p.berkas_pendaftar.map((b) => ({
          id: b.id,
          jenis_berkas: b.jenis_berkas,
          file_path: b.file_path,
          status_validasi: b.status_validasi,
          keterangan_tolak: b.keterangan_tolak,
          uploaded_at: b.uploaded_at.toISOString(),
        })),
      };
    })
    .sort((a, b) => {
      const priority = (row: VerifikasiPendaftarRow) => {
        if (row.berkas.some((x) => x.status_validasi === "menunggu")) return 0;
        if (row.berkas.some((x) => x.status_validasi === "ditolak")) return 1;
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
