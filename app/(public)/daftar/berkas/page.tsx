import { redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UploadBerkasClient } from "@/components/daftar/UploadBerkasClient";

export const dynamic = "force-dynamic";

export default async function BerkasPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const [persyaratanRows, pendaftaran] = await Promise.all([
    prisma.persyaratan.findMany({
      where: { is_aktif: true },
      orderBy: [{ wajib: "desc" }, { id: "asc" }],
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: ctx.user.id },
      include: {
        detail_pendaftaran: {
          orderBy: { pilihan_ke: "asc" },
          include: {
            jurusan: {
              select: { id: true, kode_jurusan: true, nama_jurusan: true },
            },
          },
        },
        berkas_pendaftaran: {
          orderBy: { uploaded_at: "desc" },
        },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  if (!pendaftaran) {
    redirect("/daftar/jurusan");
  }

  return (
    <UploadBerkasClient
      initialPersyaratan={persyaratanRows}
      initialPendaftaran={{
        id: pendaftaran.id,
        no_pendaftaran: pendaftaran.no_pendaftaran,
        status_verifikasi: pendaftaran.status_verifikasi,
        status_pembayaran: pendaftaran.status_pembayaran,
        total_bayar: pendaftaran.total_bayar,
        catatan_admin: pendaftaran.catatan_admin,
        detail_pendaftaran: pendaftaran.detail_pendaftaran.map((d) => ({
          id: d.id,
          pilihan_ke: d.pilihan_ke,
          jurusan: d.jurusan,
        })),
        berkas_pendaftaran: pendaftaran.berkas_pendaftaran.map((b) => ({
          id: b.id,
          persyaratan_id: b.persyaratan_id,
          file_path: b.file_path,
          status_validasi: b.status_validasi,
          catatan: b.catatan,
          uploaded_at: b.uploaded_at.toISOString(),
        })),
      }}
    />
  );
}
