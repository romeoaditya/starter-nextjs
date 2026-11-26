import { prisma } from "@/lib/prisma";
import {
  AdminPembayaranClient,
  type AdminPembayaranRow,
} from "@/components/admin/AdminPembayaranClient";

export default async function AdminPembayaranPage() {
  const rows = await prisma.pembayaran.findMany({
    include: {
      pendaftaran: {
        select: {
          id: true,
          no_pendaftaran: true,
          pendaftar: {
            select: {
              nama_lengkap: true,
              user: { select: { email: true } },
            },
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  const sorted = [...rows].sort((a, b) => {
    const rank = (s: string) =>
      s === "pending" ? 0 : s === "gagal" ? 1 : 2;
    return rank(a.status_bayar) - rank(b.status_bayar);
  });

  const mapped: AdminPembayaranRow[] = sorted.map((pay) => ({
    id: pay.id,
    pendaftaran_id: pay.pendaftaran.id,
    no_pendaftaran: pay.pendaftaran.no_pendaftaran,
    nama_pendaftar:
      pay.pendaftaran.pendaftar.nama_lengkap ||
      pay.pendaftaran.pendaftar.user.email,
    kode_invoice: pay.kode_invoice,
    jumlah_bayar: pay.jumlah_bayar,
    metode_pembayaran: pay.metode_pembayaran,
    bukti_bayar_path: pay.bukti_bayar_path,
    status_bayar: pay.status_bayar,
    waktu_bayar: pay.waktu_bayar ? pay.waktu_bayar.toISOString() : null,
    created_at: pay.created_at.toISOString(),
  }));

  return <AdminPembayaranClient rows={mapped} />;
}
