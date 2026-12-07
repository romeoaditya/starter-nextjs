import { prisma } from "@/lib/prisma";
import {
  PendaftaranTableClient,
  type PendaftaranAdminRow,
} from "@/components/admin/PendaftaranTableClient";

export const dynamic = "force-dynamic";

export default async function AdminPendaftaranPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; jurusan?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const status = (sp.status ?? "").trim();
  const jurusanId = sp.jurusan ? Number(sp.jurusan) : NaN;

  const where: Record<string, unknown> = {};
  if (status) {
    where.status_verifikasi = status;
  }
  if (Number.isInteger(jurusanId)) {
    where.detail_pendaftaran = { some: { jurusan_id: jurusanId } };
  }
  if (q) {
    where.OR = [
      { no_pendaftaran: { contains: q } },
      { user: { nama: { contains: q } } },
      { user: { email: { contains: q } } },
    ];
  }

  const [pendaftaranList, jurusanOptions] = await Promise.all([
    prisma.pendaftaran.findMany({
      where,
      include: {
        user: {
          select: { nama: true, email: true, asal_sekolah: true },
        },
        detail_pendaftaran: {
          orderBy: { pilihan_ke: "asc" },
          include: {
            jurusan: { select: { nama_jurusan: true, kode_jurusan: true } },
          },
        },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.jurusan.findMany({
      select: { id: true, nama_jurusan: true },
      orderBy: { id: "asc" },
    }),
  ]);

  const rows: PendaftaranAdminRow[] = pendaftaranList.map((p) => ({
    id: p.id,
    no_pendaftaran: p.no_pendaftaran,
    nama: p.user.nama,
    email: p.user.email,
    asal_sekolah: p.user.asal_sekolah || "-",
    jurusan_summary: p.detail_pendaftaran
      .map((d) => `${d.pilihan_ke}. ${d.jurusan.kode_jurusan}`)
      .join(", "),
    total_bayar: p.total_bayar,
    status_verifikasi: p.status_verifikasi,
    status_pembayaran: p.status_pembayaran,
    tanggal_daftar: p.created_at.toISOString(),
  }));

  return (
    <PendaftaranTableClient
      rows={rows}
      jurusanOptions={jurusanOptions}
      initialFilters={{
        q,
        status,
        jurusan: Number.isInteger(jurusanId) ? String(jurusanId) : "",
      }}
    />
  );
}
