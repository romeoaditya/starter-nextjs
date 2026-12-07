import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recomputeStatusVerifikasi } from "@/lib/pendaftaran-status";
import { VALIDATION_LIMITS } from "@/lib/validation";

const ALLOWED_VALIDASI = ["Valid", "Ditolak"] as const;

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
    return NextResponse.json(
      { error: "ID berkas tidak valid." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const rawStatus = body?.status_validasi;
    const catatan =
      typeof body?.catatan === "string"
        ? body.catatan.trim()
        : typeof body?.keterangan_tolak === "string"
          ? body.keterangan_tolak.trim()
          : "";

    const normalizedStatus =
      rawStatus === "valid" || rawStatus === "Valid"
        ? "Valid"
        : rawStatus === "ditolak" || rawStatus === "Ditolak"
          ? "Ditolak"
          : null;

    if (
      !normalizedStatus ||
      !(ALLOWED_VALIDASI as readonly string[]).includes(normalizedStatus)
    ) {
      return NextResponse.json(
        { error: "status_validasi harus bernilai 'Valid' atau 'Ditolak'." },
        { status: 400 }
      );
    }

    if (normalizedStatus === "Ditolak") {
      if (catatan.length < VALIDATION_LIMITS.catatanTolakMin) {
        return NextResponse.json(
          {
            error: `Catatan penolakan wajib diisi minimal ${VALIDATION_LIMITS.catatanTolakMin} karakter.`,
          },
          { status: 400 }
        );
      }
      if (catatan.length > VALIDATION_LIMITS.catatanTolakMax) {
        return NextResponse.json(
          {
            error: `Catatan penolakan maksimal ${VALIDATION_LIMITS.catatanTolakMax} karakter.`,
          },
          { status: 400 }
        );
      }
    }

    const existing = await prisma.berkasPendaftaran.findUnique({
      where: { id },
      select: { id: true, status_validasi: true, pendaftaran_id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Berkas tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.status_validasi !== "Menunggu") {
      return NextResponse.json(
        { error: "Berkas ini sudah divalidasi sebelumnya." },
        { status: 409 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const berkas = await tx.berkasPendaftaran.update({
        where: { id },
        data: {
          status_validasi: normalizedStatus,
          catatan: normalizedStatus === "Ditolak" ? catatan : catatan || null,
        },
      });

      const statusVerifikasi = await recomputeStatusVerifikasi(
        tx,
        berkas.pendaftaran_id
      );

      return { berkas, statusVerifikasi };
    });

    return NextResponse.json({
      message: "Status validasi berkas diperbarui.",
      berkas: result.berkas,
      status_verifikasi: result.statusVerifikasi,
    });
  } catch (err) {
    console.error("Verify berkas error:", err);
    return NextResponse.json(
      { error: "Gagal memvalidasi berkas." },
      { status: 500 }
    );
  }
}
