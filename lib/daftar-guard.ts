import { prisma } from "@/lib/prisma";

export interface ApplicantFlowState {
  hasPendaftaran: boolean;
  pendaftaranId: number | null;
  noPendaftaran: string | null;
  jurusanCount: number;
  requiredCount: number;
  uploadedRequiredCount: number;
  allRequiredUploaded: boolean;
  statusVerifikasi: string;
  statusPembayaran: string;
  totalBayar: number;
  nextStepHref: string;
  nextStepLabel: string;
}

export async function getApplicantFlowState(
  userId: number
): Promise<ApplicantFlowState> {
  const [requiredPersyaratan, pendaftaran] = await Promise.all([
    prisma.persyaratan.findMany({
      where: { is_aktif: true, wajib: true },
      select: { id: true },
    }),
    prisma.pendaftaran.findFirst({
      where: { user_id: userId },
      include: {
        detail_pendaftaran: { select: { id: true } },
        berkas_pendaftaran: { select: { persyaratan_id: true } },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  const hasPendaftaran = Boolean(pendaftaran);
  const requiredIds = new Set(requiredPersyaratan.map((p) => p.id));
  const uploadedIds = new Set(
    (pendaftaran?.berkas_pendaftaran ?? []).map((b) => b.persyaratan_id)
  );
  const uploadedRequiredCount = Array.from(requiredIds).filter((id) =>
    uploadedIds.has(id)
  ).length;
  const allRequiredUploaded =
    hasPendaftaran &&
    requiredIds.size > 0 &&
    uploadedRequiredCount >= requiredIds.size;

  const statusVerifikasi = pendaftaran?.status_verifikasi ?? "Menunggu";
  const statusPembayaran = pendaftaran?.status_pembayaran ?? "Pending";

  let nextStepHref = "/daftar/jurusan";
  let nextStepLabel = "Pilih Jurusan (Maks. 2)";

  if (hasPendaftaran && !allRequiredUploaded) {
    nextStepHref = "/daftar/berkas";
    nextStepLabel = "Unggah Berkas";
  } else if (
    hasPendaftaran &&
    allRequiredUploaded &&
    statusVerifikasi !== "Terverifikasi"
  ) {
    nextStepHref = "/daftar/berkas";
    nextStepLabel =
      statusVerifikasi === "Ditolak"
        ? "Perbaiki Berkas Ditolak"
        : "Menunggu Verifikasi Admin";
  } else if (
    hasPendaftaran &&
    statusVerifikasi === "Terverifikasi" &&
    statusPembayaran !== "Sukses"
  ) {
    nextStepHref = "/daftar/pembayaran";
    nextStepLabel = "Lanjut Pembayaran";
  } else if (hasPendaftaran && statusPembayaran === "Sukses") {
    nextStepHref = "/daftar/status";
    nextStepLabel = "Lihat Kartu Peserta";
  }

  return {
    hasPendaftaran,
    pendaftaranId: pendaftaran?.id ?? null,
    noPendaftaran: pendaftaran?.no_pendaftaran ?? null,
    jurusanCount: pendaftaran?.detail_pendaftaran.length ?? 0,
    requiredCount: requiredIds.size,
    uploadedRequiredCount,
    allRequiredUploaded,
    statusVerifikasi,
    statusPembayaran,
    totalBayar: pendaftaran?.total_bayar ?? 0,
    nextStepHref,
    nextStepLabel,
  };
}
