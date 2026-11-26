import { prisma } from "@/lib/prisma";
import {
  PendaftaranTableClient,
  type PendaftaranAdminRow,
} from "@/components/admin/PendaftaranTableClient";

export default async function AdminPendaftaranPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; jalur?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = (sp.status ?? "").trim();
  const jalurId = sp.jalur ? Number(sp.jalur) : NaN;

  const where: Record<string, unknown> = {};
  if (status) {
    where.status_pendaftaran = status;
  }
  if (Number.isInteger(jalurId)) {
    where.jalur_id = jalurId;
  }
  if (q) {
    where.OR = [
      { no_pendaftaran: { contains: q } },
      { pendaftar: { nama_lengkap: { contains: q } } },
      { pendaftar: { user: { email: { contains: q } } } },
    ];
  }

  const [pendaftaranList, jalurOptions] = await Promise.all([
    prisma.pendaftaran.findMany({
      where,
      include: {
        pendaftar: {
          select: {
            nama_lengkap: true,
            user: { select: { email: true } },
          },
        },
        jalur_seleksi: { select: { nama_jalur: true } },
        program_studi: { select: { jenjang: true, nama_prodi: true } },
      },
      orderBy: { tanggal_daftar: "desc" },
    }),
    prisma.jalurSeleksi.findMany({
      select: { id: true, nama_jalur: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const rows: PendaftaranAdminRow[] = pendaftaranList.map((p) => ({
    id: p.id,
    no_pendaftaran: p.no_pendaftaran,
    nama_lengkap: p.pendaftar.nama_lengkap || "(Belum isi nama)",
    email: p.pendaftar.user.email,
    jalur_nama: p.jalur_seleksi.nama_jalur,
    prodi_nama: `${p.program_studi.jenjang} ${p.program_studi.nama_prodi}`,
    status_pendaftaran: p.status_pendaftaran,
    status_kelulusan: p.status_kelulusan,
    tanggal_daftar: p.tanggal_daftar.toISOString(),
  }));

  return (
    <PendaftaranTableClient
      rows={rows}
      jalurOptions={jalurOptions}
      initialQuery={q}
      initialStatus={status}
      initialJalur={Number.isInteger(jalurId) ? String(jalurId) : ""}
    />
  );
}
