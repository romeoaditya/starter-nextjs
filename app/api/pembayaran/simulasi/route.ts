import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/payment";

export const QRIS_DURATION_MS = 5 * 60 * 1000;

type SimulationAction =
  | "activate_qris"
  | "switch_manual"
  | "confirm_qris"
  | "expire_qris";

const ALLOWED_ACTIONS: readonly SimulationAction[] = [
  "activate_qris",
  "switch_manual",
  "confirm_qris",
  "expire_qris",
];

export async function POST(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const pembayaranId = Number(body?.pembayaran_id);
    const action = body?.action;

    if (!Number.isInteger(pembayaranId)) {
      return NextResponse.json(
        { error: "ID pembayaran tidak valid." },
        { status: 400 }
      );
    }

    if (
      typeof action !== "string" ||
      !(ALLOWED_ACTIONS as readonly string[]).includes(action)
    ) {
      return NextResponse.json(
        { error: "Aksi simulasi pembayaran tidak valid." },
        { status: 400 }
      );
    }

    const payment = await prisma.pembayaran.findFirst({
      where: {
        id: pembayaranId,
        pendaftaran: {
          pendaftar_id: ctx.pendaftar.id,
        },
      },
    });

    if (!payment) {
      return NextResponse.json(
        { error: "Tagihan pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (payment.status_bayar !== "pending") {
      return NextResponse.json(
        { error: "Tagihan ini sudah diproses dan tidak berstatus pending." },
        { status: 409 }
      );
    }

    if (action === "activate_qris") {
      if (payment.bukti_bayar_path) {
        return NextResponse.json(
          {
            error:
              "Bukti transfer manual sudah diunggah untuk tagihan ini. Tunggu konfirmasi admin.",
          },
          { status: 409 }
        );
      }

      // If QRIS was already started for this invoice, keep its original created_at timestamp
      if (payment.metode_pembayaran === "qris") {
        return NextResponse.json({
          message: "Melanjutkan sesi pembayaran QRIS yang sedang berjalan.",
          pembayaran: payment,
        });
      }

      const updated = await prisma.pembayaran.update({
        where: { id: payment.id },
        data: {
          metode_pembayaran: "qris",
          created_at: new Date(),
        },
      });

      return NextResponse.json({
        message: "Mode simulasi QRIS diaktifkan (batas waktu 5 menit).",
        pembayaran: updated,
      });
    }

    if (action === "switch_manual") {
      return NextResponse.json({
        message: "Menampilkan instruksi Transfer Manual.",
        pembayaran: payment,
      });
    }

    const provider = getPaymentProvider("qris");
    const elapsedMs = Date.now() - payment.created_at.getTime();

    if (action === "expire_qris") {
      if (payment.metode_pembayaran !== "qris") {
        return NextResponse.json(
          { error: "Tagihan bukan metode QRIS." },
          { status: 400 }
        );
      }
      if (elapsedMs < QRIS_DURATION_MS - 2000) {
        return NextResponse.json(
          { error: "Batas waktu QRIS belum berakhir." },
          { status: 400 }
        );
      }

      const expired = await provider.confirmPayment(payment.id, "gagal");
      return NextResponse.json({
        message: "Waktu pembayaran QRIS (5 menit) telah berakhir.",
        pembayaran: expired,
      });
    }

    // action === "confirm_qris"
    if (payment.metode_pembayaran !== "qris") {
      return NextResponse.json(
        { error: "Aktifkan metode Simulasi QRIS terlebih dahulu." },
        { status: 400 }
      );
    }

    if (elapsedMs > QRIS_DURATION_MS) {
      const expired = await provider.confirmPayment(payment.id, "gagal");
      return NextResponse.json(
        {
          error:
            "Waktu pembayaran QRIS (5 menit) sudah habis. Silakan buat tagihan baru.",
          pembayaran: expired,
        },
        { status: 400 }
      );
    }

    const confirmed = await provider.confirmPayment(payment.id, "lunas");
    return NextResponse.json({
      message: "Simulasi pembayaran QRIS berhasil dan status menjadi Lunas.",
      pembayaran: confirmed,
    });
  } catch (error) {
    console.error("Pembayaran simulasi error:", error);
    return NextResponse.json(
      { error: "Gagal memproses simulasi pembayaran." },
      { status: 500 }
    );
  }
}
