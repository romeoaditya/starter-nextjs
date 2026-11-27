import { NextResponse } from "next/server";
import { getCurrentPendaftar } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { validateAndSaveUpload } from "@/lib/upload";

export async function POST(request: Request) {
  const ctx = await getCurrentPendaftar();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const pembayaranIdRaw = formData.get("pembayaran_id");
    const fileEntry = formData.get("file");

    const pembayaranId = Number(pembayaranIdRaw);
    if (!Number.isInteger(pembayaranId)) {
      return NextResponse.json(
        { error: "ID pembayaran tidak valid." },
        { status: 400 }
      );
    }

    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "File bukti transfer wajib dipilih." },
        { status: 400 }
      );
    }

    const pembayaran = await prisma.pembayaran.findFirst({
      where: {
        id: pembayaranId,
        pendaftaran: {
          pendaftar_id: ctx.pendaftar.id,
        },
      },
    });

    if (!pembayaran) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (pembayaran.status_bayar === "lunas") {
      return NextResponse.json(
        { error: "Pembayaran ini sudah berstatus lunas." },
        { status: 409 }
      );
    }

    const saved = await validateAndSaveUpload(
      fileEntry,
      "pembayaran",
      pembayaran.kode_invoice
    );
    if (!saved.ok) {
      return NextResponse.json(
        { error: saved.error },
        { status: saved.status }
      );
    }

    const updated = await prisma.pembayaran.update({
      where: { id: pembayaran.id },
      data: {
        metode_pembayaran: "manual",
        bukti_bayar_path: saved.filePath,
        status_bayar: "pending",
      },
    });

    return NextResponse.json({
      message:
        "Bukti transfer berhasil diunggah dan menunggu konfirmasi admin.",
      pembayaran: updated,
    });
  } catch (error) {
    console.error("Upload bukti bayar error:", error);
    return NextResponse.json(
      { error: "Gagal mengunggah bukti pembayaran." },
      { status: 500 }
    );
  }
}
