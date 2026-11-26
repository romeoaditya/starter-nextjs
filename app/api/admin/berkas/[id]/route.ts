import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncPendaftaranAfterApprovalOrPayment } from "@/lib/pendaftaran-status";

const ALLOWED_VALIDASI = ["valid", "ditolak", "menunggu"] as const;

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/berkas/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID berkas tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const statusValidasi = body?.status_validasi;
    const keteranganTolak =
      typeof body?.keterangan_tolak === "string"
        ? body.keterangan_tolak.trim()
        : "";

    if (
      typeof statusValidasi !== "string" ||
      !(ALLOWED_VALIDASI as readonly string[]).includes(statusValidasi)
    ) {
      return NextResponse.json(
        { error: "status_validasi tidak valid." },
        { status: 400 }
      );
    }

    if (statusValidasi === "ditolak" && !keteranganTolak) {
      return NextResponse.json(
        { error: "Keterangan penolakan wajib diisi jika berkas ditolak." },
        { status: 400 }
      );
    }

    const existing = await prisma.berkasPendaftar.findUnique({
      where: { id },
      select: { id: true, status_validasi: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
    }

    if (existing.status_validasi !== "menunggu") {
      return NextResponse.json(
        { error: "Berkas ini sudah divalidasi dan tidak dapat diubah lagi." },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const berkas = await tx.berkasPendaftar.update({
        where: { id },
        data: {
          status_validasi: statusValidasi,
          keterangan_tolak:
            statusValidasi === "ditolak" ? keteranganTolak : null,
        },
      });

      if (statusValidasi === "valid") {
        await syncPendaftaranAfterApprovalOrPayment(tx, berkas.pendaftaran_id);
      }

      return berkas;
    });

    return NextResponse.json({
      message: "Status validasi berkas diperbarui.",
      berkas: updated,
    });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json({ error: "Berkas tidak ditemukan." }, { status: 404 });
    }
    console.error("Verify berkas error:", err);
    return NextResponse.json({ error: "Gagal memvalidasi berkas." }, { status: 500 });
  }
}
