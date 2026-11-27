import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/payment";

const QRIS_DURATION_MS = 5 * 60 * 1000;

export async function loadApplicantPaymentsData(pendaftarId: number) {
  const queryPendaftaran = () =>
    prisma.pendaftaran.findMany({
      where: { pendaftar_id: pendaftarId },
      include: {
        jalur_seleksi: {
          select: {
            nama_jalur: true,
            biaya_pendaftaran: true,
          },
        },
        program_studi: {
          select: {
            jenjang: true,
            nama_prodi: true,
          },
        },
        pembayaran: {
          orderBy: { created_at: "desc" },
        },
      },
      orderBy: { tanggal_daftar: "desc" },
    });

  let rows = await queryPendaftaran();
  let mutated = false;

  const latest = rows[0];
  if (latest && latest.pembayaran.length === 0) {
    const provider = getPaymentProvider("manual");
    await provider.createPayment(
      latest.id,
      latest.jalur_seleksi.biaya_pendaftaran
    );
    mutated = true;
  }

  const now = Date.now();
  for (const reg of rows) {
    for (const pay of reg.pembayaran) {
      if (
        pay.status_bayar === "pending" &&
        pay.metode_pembayaran === "qris" &&
        now - pay.created_at.getTime() > QRIS_DURATION_MS
      ) {
        await getPaymentProvider("qris").confirmPayment(pay.id, "gagal");
        mutated = true;
      }
    }
  }

  if (mutated) {
    rows = await queryPendaftaran();
  }

  const pendaftaranList = rows.map((p) => ({
    id: p.id,
    no_pendaftaran: p.no_pendaftaran,
    status_pendaftaran: p.status_pendaftaran,
    jalur_seleksi: p.jalur_seleksi,
    program_studi: p.program_studi,
    pembayaran: p.pembayaran.map((pay) => ({
      id: pay.id,
      pendaftaran_id: pay.pendaftaran_id,
      kode_invoice: pay.kode_invoice,
      jumlah_bayar: pay.jumlah_bayar,
      metode_pembayaran: pay.metode_pembayaran,
      bukti_bayar_path: pay.bukti_bayar_path,
      status_bayar: pay.status_bayar,
      waktu_bayar: pay.waktu_bayar ? pay.waktu_bayar.toISOString() : null,
      created_at: pay.created_at.toISOString(),
    })),
  }));

  return {
    pendaftaranList,
    serverNowMs: Date.now(),
  };
}
