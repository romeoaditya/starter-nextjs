import type { PrismaClient } from "@/app/generated/prisma/client";

type DbClient = Pick<
  PrismaClient,
  "pendaftaran" | "persyaratan" | "berkasPendaftaran"
>;

/**
 * Menghitung ulang `status_verifikasi` pendaftaran berdasarkan rubrik:
 * - "Ditolak" jika ada berkas yang ditolak
 * - "Terverifikasi" jika semua persyaratan aktif yang bersifat wajib sudah berstatus "Valid"
 * - "Menunggu" jika masih ada berkas wajib yang belum diunggah atau masih menunggu validasi
 */
export async function recomputeStatusVerifikasi(
  db: DbClient,
  pendaftaranId: number
): Promise<"Menunggu" | "Terverifikasi" | "Ditolak"> {
  const [requiredList, uploadedList] = await Promise.all([
    db.persyaratan.findMany({
      where: { is_aktif: true, wajib: true },
      select: { id: true },
    }),
    db.berkasPendaftaran.findMany({
      where: { pendaftaran_id: pendaftaranId },
      select: { persyaratan_id: true, status_validasi: true },
    }),
  ]);

  let nextStatus: "Menunggu" | "Terverifikasi" | "Ditolak" = "Menunggu";

  if (uploadedList.some((b) => b.status_validasi === "Ditolak")) {
    nextStatus = "Ditolak";
  } else if (requiredList.length > 0) {
    const validIds = new Set(
      uploadedList
        .filter((b) => b.status_validasi === "Valid")
        .map((b) => b.persyaratan_id)
    );
    if (requiredList.every((req) => validIds.has(req.id))) {
      nextStatus = "Terverifikasi";
    }
  }

  await db.pendaftaran.update({
    where: { id: pendaftaranId },
    data: { status_verifikasi: nextStatus },
  });

  return nextStatus;
}
