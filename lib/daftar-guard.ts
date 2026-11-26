import { prisma } from "@/lib/prisma";
import {
  REQUIRED_BERKAS,
  isBiodataComplete,
  normalizeJenisBerkas,
  type BiodataFields,
} from "@/lib/spmb";

export interface ApplicantFlowState {
  biodataReady: boolean;
  hasPendaftaran: boolean;
  uploadedBerkasCount: number;
  allBerkasUploaded: boolean;
  hasLunasPayment: boolean;
  nextStepHref: string;
  nextStepLabel: string;
}

export async function getApplicantFlowState(
  pendaftar: BiodataFields & { id: number }
): Promise<ApplicantFlowState> {
  const biodataReady = isBiodataComplete(pendaftar);

  const latestPendaftaran = await prisma.pendaftaran.findFirst({
    where: { pendaftar_id: pendaftar.id },
    include: {
      berkas_pendaftar: {
        select: { jenis_berkas: true },
      },
      pembayaran: {
        select: { status_bayar: true },
      },
    },
    orderBy: { tanggal_daftar: "desc" },
  });

  const hasPendaftaran = Boolean(latestPendaftaran);

  const uploadedKeys = new Set(
    (latestPendaftaran?.berkas_pendaftar ?? []).map((b) =>
      normalizeJenisBerkas(b.jenis_berkas)
    )
  );
  const uploadedBerkasCount = REQUIRED_BERKAS.filter((req) =>
    uploadedKeys.has(req.key)
  ).length;
  const allBerkasUploaded =
    hasPendaftaran && uploadedBerkasCount >= REQUIRED_BERKAS.length;

  const hasLunasPayment =
    latestPendaftaran?.pembayaran.some((pay) => pay.status_bayar === "lunas") ??
    false;

  let nextStepHref = "/daftar/biodata";
  let nextStepLabel = "Lengkapi Biodata";
  if (biodataReady && !hasPendaftaran) {
    nextStepHref = "/daftar/pilih-jalur";
    nextStepLabel = "Pilih Jalur & Prodi";
  } else if (biodataReady && hasPendaftaran && !allBerkasUploaded) {
    nextStepHref = "/daftar/berkas";
    nextStepLabel = "Unggah Berkas";
  } else if (
    biodataReady &&
    hasPendaftaran &&
    allBerkasUploaded &&
    !hasLunasPayment &&
    (latestPendaftaran?.pembayaran.length ?? 0) === 0
  ) {
    nextStepHref = "/daftar/pembayaran";
    nextStepLabel = "Lakukan Pembayaran";
  } else if (biodataReady && hasPendaftaran && allBerkasUploaded) {
    nextStepHref = "/daftar/status";
    nextStepLabel = "Lihat Status";
  }

  return {
    biodataReady,
    hasPendaftaran,
    uploadedBerkasCount,
    allBerkasUploaded,
    hasLunasPayment,
    nextStepHref,
    nextStepLabel,
  };
}
