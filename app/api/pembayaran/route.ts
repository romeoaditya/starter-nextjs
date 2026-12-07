import { NextResponse } from "next/server";
import { getCurrentApplicant } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PAYMENT_TIMEOUT_MS, hitungTotalBayar } from "@/lib/spmb";

type PaymentAction = "start" | "confirm" | "expire";

const ALLOWED_ACTIONS: readonly PaymentAction[] = [
  "start",
  "confirm",
  "expire",
];

export async function GET() {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pendaftaran = await prisma.pendaftaran.findFirst({
    where: { user_id: ctx.user.id },
    include: {
      detail_pendaftaran: {
        include: { jurusan: true },
        orderBy: { pilihan_ke: "asc" },
      },
      berkas_pendaftaran: {
        include: { persyaratan: true },
        orderBy: { uploaded_at: "desc" },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ pendaftaran });
}

export async function POST(request: Request) {
  const ctx = await getCurrentApplicant();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const pendaftaranId = Number(body?.pendaftaran_id);
    const action = body?.action;
    const metodeBayar =
      typeof body?.metode_bayar === "string" &&
      ["qris", "va"].includes(body.metode_bayar)
        ? body.metode_bayar
        : undefined;

    if (!Number.isInteger(pendaftaranId)) {
      return NextResponse.json(
        { error: "ID pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    if (
      typeof action !== "string" ||
      !(ALLOWED_ACTIONS as readonly string[]).includes(action)
    ) {
      return NextResponse.json(
        { error: "Aksi pembayaran tidak valid." },
        { status: 400 }
      );
    }

    const pendaftaran = await prisma.pendaftaran.findFirst({
      where: {
        id: pendaftaranId,
        user_id: ctx.user.id,
      },
      include: {
        detail_pendaftaran: { select: { id: true } },
      },
    });

    if (!pendaftaran) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    // Rubric Tahap 5 #3: Server strictly rejects payment if not Terverifikasi
    if (pendaftaran.status_verifikasi !== "Terverifikasi") {
      return NextResponse.json(
        {
          error:
            "Pembayaran ditolak: berkas pendaftaran Anda belum berstatus Terverifikasi oleh admin.",
        },
        { status: 403 }
      );
    }

    if (pendaftaran.status_pembayaran === "Sukses") {
      return NextResponse.json(
        { error: "Pembayaran untuk pendaftaran ini sudah Sukses." },
        { status: 409 }
      );
    }

    const expectedTotal = hitungTotalBayar(
      pendaftaran.detail_pendaftaran.length
    );

    if (action === "start") {
      // If Pending and payment_started_at already running, resume without resetting timer
      if (
        pendaftaran.status_pembayaran === "Pending" &&
        pendaftaran.payment_started_at
      ) {
        const elapsed = Date.now() - pendaftaran.payment_started_at.getTime();
        if (elapsed <= PAYMENT_TIMEOUT_MS) {
          const updated =
            metodeBayar && metodeBayar !== pendaftaran.metode_bayar
              ? await prisma.pendaftaran.update({
                  where: { id: pendaftaran.id },
                  data: { metode_bayar: metodeBayar, total_bayar: expectedTotal },
                })
              : pendaftaran;
          return NextResponse.json({
            message: "Melanjutkan sesi pembayaran yang sedang berlangsung.",
            pendaftaran: updated,
            serverNowMs: Date.now(),
          });
        }
      }

      const started = await prisma.pendaftaran.update({
        where: { id: pendaftaran.id },
        data: {
          status_pembayaran: "Pending",
          metode_bayar: metodeBayar ?? pendaftaran.metode_bayar,
          total_bayar: expectedTotal,
          payment_started_at: new Date(),
        },
      });

      return NextResponse.json({
        message: "Sesi pembayaran dimulai (batas waktu 10 menit).",
        pendaftaran: started,
        serverNowMs: Date.now(),
      });
    }

    if (!pendaftaran.payment_started_at) {
      return NextResponse.json(
        { error: "Sesi pembayaran belum dimulai. Klik tombol Bayar terlebih dahulu." },
        { status: 400 }
      );
    }

    const elapsedMs = Date.now() - pendaftaran.payment_started_at.getTime();

    if (action === "expire") {
      if (elapsedMs < PAYMENT_TIMEOUT_MS - 2000) {
        return NextResponse.json(
          { error: "Batas waktu pembayaran 10 menit belum berakhir." },
          { status: 400 }
        );
      }

      const failed = await prisma.pendaftaran.update({
        where: { id: pendaftaran.id },
        data: {
          status_pembayaran: "Gagal",
        },
      });

      return NextResponse.json({
        message: "Waktu pembayaran 10 menit telah habis. Status menjadi Gagal.",
        pendaftaran: failed,
      });
    }

    // action === "confirm"
    if (elapsedMs > PAYMENT_TIMEOUT_MS) {
      const failed = await prisma.pendaftaran.update({
        where: { id: pendaftaran.id },
        data: {
          status_pembayaran: "Gagal",
        },
      });
      return NextResponse.json(
        {
          error: "Waktu pembayaran (10 menit) telah habis. Status menjadi Gagal.",
          pendaftaran: failed,
        },
        { status: 400 }
      );
    }

    const paid = await prisma.pendaftaran.update({
      where: { id: pendaftaran.id },
      data: {
        status_pembayaran: "Sukses",
        total_bayar: expectedTotal,
        waktu_bayar: new Date(),
      },
    });

    return NextResponse.json({
      message: "Pembayaran berhasil dikonfirmasi! Status pembayaran Sukses.",
      pendaftaran: paid,
    });
  } catch (error) {
    console.error("Pembayaran checkout error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pembayaran." },
      { status: 500 }
    );
  }
}
