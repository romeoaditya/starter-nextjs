import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  PendaftaranDetailClient,
  type DetailPendaftaranData,
} from "@/components/admin/PendaftaranDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminPendaftaranDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    notFound();
  }

  const row = await prisma.pendaftaran.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          nama: true,
          email: true,
          asal_sekolah: true,
          no_hp: true,
        },
      },
      detail_pendaftaran: {
        orderBy: { pilihan_ke: "asc" },
        include: {
          jurusan: {
            select: {
              kode_jurusan: true,
              nama_jurusan: true,
              kuota: true,
            },
          },
        },
      },
      berkas_pendaftaran: {
        orderBy: { uploaded_at: "desc" },
        include: {
          persyaratan: {
            select: { nama: true, wajib: true, format: true },
          },
        },
      },
    },
  });

  if (!row) {
    notFound();
  }

  const data: DetailPendaftaranData = {
    id: row.id,
    no_pendaftaran: row.no_pendaftaran,
    status_verifikasi: row.status_verifikasi,
    status_pembayaran: row.status_pembayaran,
    total_bayar: row.total_bayar,
    metode_bayar: row.metode_bayar,
    waktu_bayar: row.waktu_bayar ? row.waktu_bayar.toISOString() : null,
    catatan_admin: row.catatan_admin,
    tanggal_daftar: row.created_at.toISOString(),
    user: row.user,
    detail_pendaftaran: row.detail_pendaftaran.map((d) => ({
      id: d.id,
      pilihan_ke: d.pilihan_ke,
      jurusan: d.jurusan,
    })),
    berkas_pendaftaran: row.berkas_pendaftaran.map((b) => ({
      id: b.id,
      persyaratan_nama: b.persyaratan.nama,
      wajib: b.persyaratan.wajib,
      file_path: b.file_path,
      status_validasi: b.status_validasi,
      catatan: b.catatan,
      uploaded_at: b.uploaded_at.toISOString(),
    })),
  };

  return <PendaftaranDetailClient data={data} />;
}
