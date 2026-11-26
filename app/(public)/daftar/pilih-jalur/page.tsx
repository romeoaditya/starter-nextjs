import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isBiodataComplete } from "@/lib/spmb";
import { PilihJalurClient } from "@/components/daftar/PilihJalurClient";

export default async function PilihJalurPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  if (!isBiodataComplete(ctx.pendaftar)) {
    redirect("/daftar/biodata");
  }

  const [jalurRows, prodiRows, pendaftaranRows] = await Promise.all([
    prisma.jalurSeleksi.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
    }),
    prisma.programStudi.findMany({
      where: { is_aktif: true },
      orderBy: { id: "asc" },
    }),
    prisma.pendaftaran.findMany({
      where: { pendaftar_id: ctx.pendaftar.id },
      include: {
        jalur_seleksi: {
          select: {
            kode_jalur: true,
            nama_jalur: true,
            biaya_pendaftaran: true,
          },
        },
        program_studi: {
          select: {
            kode_prodi: true,
            nama_prodi: true,
            jenjang: true,
          },
        },
      },
      orderBy: { tanggal_daftar: "desc" },
    }),
  ]);

  const jalurList = jalurRows.map((j) => ({
    id: j.id,
    kode_jalur: j.kode_jalur,
    nama_jalur: j.nama_jalur,
    tahun_akademik: j.tahun_akademik,
    biaya_pendaftaran: j.biaya_pendaftaran,
    tanggal_buka: j.tanggal_buka.toISOString(),
    tanggal_tutup: j.tanggal_tutup.toISOString(),
  }));

  const existingPendaftaran = pendaftaranRows.map((p) => ({
    id: p.id,
    no_pendaftaran: p.no_pendaftaran,
    status_pendaftaran: p.status_pendaftaran,
    tanggal_daftar: p.tanggal_daftar.toISOString(),
    jalur_seleksi: p.jalur_seleksi,
    program_studi: p.program_studi,
  }));

  return (
    <PilihJalurClient
      jalurList={jalurList}
      prodiList={prodiRows}
      biodataComplete={isBiodataComplete(ctx.pendaftar)}
      existingPendaftaran={existingPendaftaran}
    />
  );
}
