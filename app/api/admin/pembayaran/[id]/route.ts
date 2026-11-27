import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider, type PaymentConfirmStatus } from "@/lib/payment";

const ALLOWED_STATUS: PaymentConfirmStatus[] = ["lunas", "gagal"];

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/pembayaran/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID pembayaran tidak valid." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const statusBayar = body?.status_bayar;

    if (
      typeof statusBayar !== "string" ||
      !ALLOWED_STATUS.includes(statusBayar as PaymentConfirmStatus)
    ) {
      return NextResponse.json(
        { error: "status_bayar harus bernilai 'lunas' atau 'gagal'." },
        { status: 400 }
      );
    }

    const existing = await prisma.pembayaran.findUnique({
      where: { id },
      select: {
        id: true,
        metode_pembayaran: true,
        status_bayar: true,
        bukti_bayar_path: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.status_bayar !== "pending") {
      return NextResponse.json(
        { error: "Status pembayaran ini sudah final dan tidak dapat diubah." },
        { status: 409 }
      );
    }

    if (!existing.bukti_bayar_path) {
      return NextResponse.json(
        {
          error:
            "Konfirmasi admin hanya tersedia setelah pendaftar mengunggah bukti transfer.",
        },
        { status: 400 }
      );
    }

    const method =
      existing.metode_pembayaran === "qris"
        ? "qris"
        : existing.metode_pembayaran === "midtrans"
          ? "midtrans"
          : "manual";
    const provider = getPaymentProvider(method);
    const updated = await provider.confirmPayment(
      existing.id,
      statusBayar as PaymentConfirmStatus
    );

    return NextResponse.json({
      message:
        statusBayar === "lunas"
          ? "Pembayaran dikonfirmasi lunas."
          : "Pembayaran ditandai gagal.",
      pembayaran: updated,
    });
  } catch (error) {
    console.error("Admin confirm pembayaran error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pembayaran." },
      { status: 500 }
    );
  }
}
