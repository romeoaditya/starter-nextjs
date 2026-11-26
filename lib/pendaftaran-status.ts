import type { PrismaClient } from "@/app/generated/prisma/client";
import { REQUIRED_BERKAS, normalizeJenisBerkas } from "@/lib/spmb";

type DbClient = Pick<
  PrismaClient,
  "pendaftaran" | "berkasPendaftar" | "pembayaran"
>;

/**
 * Advances pendaftaran status once payment is `lunas`:
 * - `terverifikasi` if all required berkas have a `valid` latest upload
 * - `menunggu_verifikasi` otherwise
 * Does not override terminal/post-verification states such as `selesai_seleksi` or `ditolak`.
 */
export async function syncPendaftaranAfterApprovalOrPayment(
  db: DbClient,
  pendaftaranId: number
): Promise<string | null> {
  const pendaftaran = await db.pendaftaran.findUnique({
    where: { id: pendaftaranId },
    select: {
      id: true,
      status_pendaftaran: true,
      berkas_pendaftar: {
        select: {
          jenis_berkas: true,
          status_validasi: true,
          uploaded_at: true,
        },
        orderBy: { uploaded_at: "desc" },
      },
      pembayaran: {
        select: { status_bayar: true },
      },
    },
  });

  if (!pendaftaran) return null;

  const hasLunasPayment = pendaftaran.pembayaran.some(
    (pay) => pay.status_bayar === "lunas"
  );
  if (!hasLunasPayment) {
    return pendaftaran.status_pendaftaran;
  }

  const canAdvance = [
    "draft",
    "menunggu_pembayaran",
    "menunggu_verifikasi",
  ].includes(pendaftaran.status_pendaftaran);
  if (!canAdvance) {
    return pendaftaran.status_pendaftaran;
  }

  const latestByKey = new Map<string, string>();
  for (const b of pendaftaran.berkas_pendaftar) {
    const key = normalizeJenisBerkas(b.jenis_berkas) ?? b.jenis_berkas;
    if (!latestByKey.has(key)) {
      latestByKey.set(key, b.status_validasi);
    }
  }

  const allBerkasValid = REQUIRED_BERKAS.every(
    (req) => latestByKey.get(req.key) === "valid"
  );

  const nextStatus = allBerkasValid ? "terverifikasi" : "menunggu_verifikasi";
  if (pendaftaran.status_pendaftaran !== nextStatus) {
    await db.pendaftaran.update({
      where: { id: pendaftaranId },
      data: { status_pendaftaran: nextStatus },
    });
  }

  return nextStatus;
}
