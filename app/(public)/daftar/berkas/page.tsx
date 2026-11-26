import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { prisma } from "@/lib/prisma";
import { UploadBerkasClient } from "@/components/daftar/UploadBerkasClient";

export default async function BerkasPage() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    redirect("/login");
  }

  const flow = await getApplicantFlowState(ctx.pendaftar);
  if (!flow.biodataReady) {
    redirect("/daftar/biodata");
  }
  if (!flow.hasPendaftaran) {
    redirect("/daftar/pilih-jalur");
  }

  const rows = await prisma.pendaftaran.findMany({
    where: { pendaftar_id: ctx.pendaftar.id },
    include: {
      jalur_seleksi: {
        select: { nama_jalur: true },
      },
      program_studi: {
        select: { jenjang: true, nama_prodi: true },
      },
      berkas_pendaftar: {
        orderBy: { uploaded_at: "desc" },
      },
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  const pendaftaranList = rows.map((p) => ({
    id: p.id,
    no_pendaftaran: p.no_pendaftaran,
    status_pendaftaran: p.status_pendaftaran,
    jalur_seleksi: p.jalur_seleksi,
    program_studi: p.program_studi,
    berkas_pendaftar: p.berkas_pendaftar.map((b) => ({
      id: b.id,
      pendaftaran_id: b.pendaftaran_id,
      jenis_berkas: b.jenis_berkas,
      file_path: b.file_path,
      status_validasi: b.status_validasi,
      keterangan_tolak: b.keterangan_tolak,
      uploaded_at: b.uploaded_at.toISOString(),
    })),
  }));

  return <UploadBerkasClient pendaftaranList={pendaftaranList} />;
}
