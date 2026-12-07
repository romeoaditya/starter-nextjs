import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { VALIDATION_LIMITS } from "@/lib/validation";

const ALLOWED_VERIFIKASI = ["Menunggu", "Terverifikasi", "Ditolak"] as const;

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/pendaftaran/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  const pendaftaran = await prisma.pendaftaran.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          nama: true,
          email: true,
          asal_sekolah: true,
          no_hp: true,
        },
      },
      detail_pendaftaran: {
        include: { jurusan: true },
        orderBy: { pilihan_ke: "asc" },
      },
      berkas_pendaftaran: {
        include: { persyaratan: true },
        orderBy: { uploaded_at: "desc" },
      },
    },
  });

  if (!pendaftaran) {
    return NextResponse.json(
      { error: "Data pendaftaran tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ pendaftaran });
}

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/pendaftaran/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const data: {
      status_verifikasi?: string;
      catatan_admin?: string | null;
    } = {};

    if (body?.status_verifikasi !== undefined) {
      if (
        typeof body.status_verifikasi !== "string" ||
        !(ALLOWED_VERIFIKASI as readonly string[]).includes(
          body.status_verifikasi
        )
      ) {
        return NextResponse.json(
          { error: "status_verifikasi tidak valid." },
          { status: 400 }
        );
      }
      data.status_verifikasi = body.status_verifikasi;
    }

    if (body?.catatan_admin !== undefined) {
      const cleaned =
        typeof body.catatan_admin === "string"
          ? body.catatan_admin.trim() || null
          : null;
      if (cleaned && cleaned.length > VALIDATION_LIMITS.catatanAdminMax) {
        return NextResponse.json(
          {
            error: `Catatan admin maksimal ${VALIDATION_LIMITS.catatanAdminMax} karakter.`,
          },
          { status: 400 }
        );
      }
      data.catatan_admin = cleaned;
    }

    const updated = await prisma.pendaftaran.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      message: "Data pendaftaran diperbarui.",
      pendaftaran: updated,
    });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("Admin update pendaftaran error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data pendaftaran." },
      { status: 500 }
    );
  }
}
