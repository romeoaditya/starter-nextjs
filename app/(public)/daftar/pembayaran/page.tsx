import { redirect } from "next/navigation";
import { getCurrentPendaftar } from "@/lib/auth";
import { getApplicantFlowState } from "@/lib/daftar-guard";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/payment";
import {
  PembayaranClient,
  type PendaftaranWithPayments,
} from "@/components/daftar/PembayaranClient";

export default async function PembayaranPage() {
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
  if (!flow.allBerkasUploaded) {
    redirect("/daftar/berkas");
  }

  let rows = await prisma.pendaftaran.findMany({
    where: { pendaftar_id: ctx.pendaftar.id },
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

  // Automatically generate initial manual invoice for the latest registration if none exists yet
  const latest = rows[0];
  if (latest && latest.pembayaran.length === 0) {
    const provider = getPaymentProvider("manual");
    await provider.createPayment(
      latest.id,
      latest.jalur_seleksi.biaya_pendaftaran
    );

    rows = await prisma.pendaftaran.findMany({
      where: { pendaftar_id: ctx.pendaftar.id },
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
  }

  const pendaftaranList: PendaftaranWithPayments[] = rows.map((p) => ({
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

  return <PembayaranClient pendaftaranList={pendaftaranList} />;
}
