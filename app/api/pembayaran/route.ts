import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPaymentProvider } from "@/lib/payment";
import {
  REQUIRED_BERKAS,
  isBiodataComplete,
  normalizeJenisBerkas,
} from "@/lib/spmb";

export async function GET() {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pembayaran = await prisma.pembayaran.findMany({
    where: {
      pendaftaran: {
        pendaftar_id: ctx.pendaftar.id,
      },
    },
    include: {
      pendaftaran: {
        select: {
          id: true,
          no_pendaftaran: true,
          status_pendaftaran: true,
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ pembayaran });
}

export async function POST(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    if (!isBiodataComplete(ctx.pendaftar)) {
      return NextResponse.json(
        { error: "Lengkapi biodata terlebih dahulu." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const pendaftaranId = Number(body?.pendaftaran_id);

    if (!Number.isInteger(pendaftaranId)) {
      return NextResponse.json(
        { error: "ID pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    const pendaftaran = await prisma.pendaftaran.findFirst({
      where: {
        id: pendaftaranId,
        pendaftar_id: ctx.pendaftar.id,
      },
      include: {
        jalur_seleksi: {
          select: { biaya_pendaftaran: true },
        },
        berkas_pendaftar: {
          select: { jenis_berkas: true },
        },
        pembayaran: {
          orderBy: { created_at: "desc" },
        },
      },
    });

    if (!pendaftaran) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    const uploadedKeys = new Set(
      pendaftaran.berkas_pendaftar.map((b) =>
        normalizeJenisBerkas(b.jenis_berkas)
      )
    );
    const hasAllBerkas = REQUIRED_BERKAS.every((req) =>
      uploadedKeys.has(req.key)
    );
    if (!hasAllBerkas) {
      return NextResponse.json(
        {
          error:
            "Unggah seluruh 4 berkas persyaratan terlebih dahulu sebelum melanjutkan pembayaran.",
        },
        { status: 400 }
      );
    }

    const lunasPayment = pendaftaran.pembayaran.find(
      (p) => p.status_bayar === "lunas"
    );
    if (lunasPayment) {
      return NextResponse.json(
        { error: "Pembayaran untuk pendaftaran ini sudah lunas." },
        { status: 409 }
      );
    }

    const pendingPayment = pendaftaran.pembayaran.find(
      (p) => p.status_bayar === "pending"
    );
    if (pendingPayment) {
      return NextResponse.json({
        message: "Tagihan pembayaran aktif sudah tersedia.",
        pembayaran: pendingPayment,
      });
    }

    const provider = getPaymentProvider("manual");
    const pembayaran = await provider.createPayment(
      pendaftaran.id,
      pendaftaran.jalur_seleksi.biaya_pendaftaran
    );

    return NextResponse.json(
      {
        message: "Tagihan pembayaran berhasil dibuat.",
        pembayaran,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create pembayaran error:", error);
    return NextResponse.json(
      { error: "Gagal membuat tagihan pembayaran." },
      { status: 500 }
    );
  }
}
