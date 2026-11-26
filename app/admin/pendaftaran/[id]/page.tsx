import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  PendaftaranDetailClient,
  type DetailPendaftaranData,
} from "@/components/admin/PendaftaranDetailClient";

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
      pendaftar: {
        include: {
          user: { select: { email: true } },
        },
      },
      jalur_seleksi: {
        select: {
          nama_jalur: true,
          kode_jalur: true,
          biaya_pendaftaran: true,
        },
      },
      program_studi: {
        select: {
          jenjang: true,
          nama_prodi: true,
          fakultas: true,
        },
      },
      berkas_pendaftar: {
        orderBy: { uploaded_at: "desc" },
      },
      pembayaran: {
        orderBy: { created_at: "desc" },
      },
      nilai_seleksi: true,
    },
  });

  if (!row) {
    notFound();
  }

  const data: DetailPendaftaranData = {
    id: row.id,
    no_pendaftaran: row.no_pendaftaran,
    status_pendaftaran: row.status_pendaftaran,
    status_kelulusan: row.status_kelulusan,
    catatan_verifikator: row.catatan_verifikator,
    tanggal_daftar: row.tanggal_daftar.toISOString(),
    jalur_seleksi: row.jalur_seleksi,
    program_studi: row.program_studi,
    pendaftar: {
      email: row.pendaftar.user.email,
      nik: row.pendaftar.nik,
      nisn: row.pendaftar.nisn,
      nama_lengkap: row.pendaftar.nama_lengkap,
      jenis_kelamin: row.pendaftar.jenis_kelamin,
      tempat_lahir: row.pendaftar.tempat_lahir,
      tanggal_lahir: row.pendaftar.tanggal_lahir
        ? row.pendaftar.tanggal_lahir.toISOString()
        : null,
      agama: row.pendaftar.agama,
      no_hp: row.pendaftar.no_hp,
      alamat: row.pendaftar.alamat,
      asal_sekolah: row.pendaftar.asal_sekolah,
      jurusan_sekolah: row.pendaftar.jurusan_sekolah,
      tahun_lulus: row.pendaftar.tahun_lulus,
      nama_ayah: row.pendaftar.nama_ayah,
      nama_ibu: row.pendaftar.nama_ibu,
      pekerjaan_ortu: row.pendaftar.pekerjaan_ortu,
    },
    berkas_pendaftar: row.berkas_pendaftar.map((b) => ({
      id: b.id,
      jenis_berkas: b.jenis_berkas,
      file_path: b.file_path,
      status_validasi: b.status_validasi,
      keterangan_tolak: b.keterangan_tolak,
      uploaded_at: b.uploaded_at.toISOString(),
    })),
    pembayaran: row.pembayaran.map((pay) => ({
      id: pay.id,
      kode_invoice: pay.kode_invoice,
      jumlah_bayar: pay.jumlah_bayar,
      metode_pembayaran: pay.metode_pembayaran,
      bukti_bayar_path: pay.bukti_bayar_path,
      status_bayar: pay.status_bayar,
      waktu_bayar: pay.waktu_bayar ? pay.waktu_bayar.toISOString() : null,
      created_at: pay.created_at.toISOString(),
    })),
    nilai_seleksi: row.nilai_seleksi
      ? {
          nilai_rapor: row.nilai_seleksi.nilai_rapor,
          nilai_ujian_cbt: row.nilai_seleksi.nilai_ujian_cbt,
          nilai_wawancara: row.nilai_seleksi.nilai_wawancara,
          nilai_akhir: row.nilai_seleksi.nilai_akhir,
          catatan_penguji: row.nilai_seleksi.catatan_penguji,
        }
      : null,
  };

  return <PendaftaranDetailClient data={data} />;
}
