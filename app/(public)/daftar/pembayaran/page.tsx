import { redirect } from "next/navigation";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAYMENT_TIMEOUT_MS } from "@/lib/spmb";
import { PembayaranClient } from "@/components/daftar/PembayaranClient";

export const dynamic = "force-dynamic";

async function loadCheckoutPayload(userId: number) {
  const nowMs = Date.now();
  const pendaftaran = await prisma.pendaftaran.findFirst({
    where: { user_id: userId },
    include: {
      user: {
        select: { nama: true, email: true, asal_sekolah: true, no_hp: true },
      },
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
        include: {
          persyaratan: {
            select: { id: true, nama: true, wajib: true },
          },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  if (!pendaftaran) {
    return null;
  }

  // Jika sesi pembayaran sedang berjalan namun sudah melewati 10 menit, tandai Gagal
  let updated = pendaftaran;
  if (
    pendaftaran.status_pembayaran === "Pending" &&
    pendaftaran.payment_started_at &&
    nowMs - pendaftaran.payment_started_at.getTime() >= PAYMENT_TIMEOUT_MS
  ) {
    updated = await prisma.pendaftaran.update({
      where: { id: pendaftaran.id },
      data: { status_pembayaran: "Gagal" },
      include: {
        user: {
          select: { nama: true, email: true, asal_sekolah: true, no_hp: true },
        },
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
          include: {
            persyaratan: {
              select: { id: true, nama: true, wajib: true },
            },
          },
        },
      },
    });
  }

  const requiredCount = await prisma.persyaratan.count({
    where: { is_aktif: true, wajib: true },
  });

  return {
    serverNowMs: nowMs,
    requiredCount,
    pendaftaran: {
      id: updated.id,
      no_pendaftaran: updated.no_pendaftaran,
      status_verifikasi: updated.status_verifikasi,
      status_pembayaran: updated.status_pembayaran,
      total_bayar: updated.total_bayar,
      metode_bayar: updated.metode_bayar,
      payment_started_at: updated.payment_started_at
        ? updated.payment_started_at.toISOString()
        : null,
      waktu_bayar: updated.waktu_bayar ? updated.waktu_bayar.toISOString() : null,
      catatan_admin: updated.catatan_admin,
      user: updated.user,
      detail_pendaftaran: updated.detail_pendaftaran.map((d) => ({
        id: d.id,
        pilihan_ke: d.pilihan_ke,
        jurusan: d.jurusan,
      })),
      berkas_pendaftaran: updated.berkas_pendaftaran.map((b) => ({
        id: b.id,
        status_validasi: b.status_validasi,
        catatan: b.catatan,
        persyaratan: b.persyaratan,
      })),
    },
  };
}

export default async function PembayaranPage() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    redirect("/login");
  }

  const payload = await loadCheckoutPayload(ctx.user.id);
  if (!payload) {
    redirect("/daftar/jurusan");
  }

  return (
    <PembayaranClient
      initialPendaftaran={payload.pendaftaran}
      requiredCount={payload.requiredCount}
      initialNowMs={payload.serverNowMs}
    />
  );
}
