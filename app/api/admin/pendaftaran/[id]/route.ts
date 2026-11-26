import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ALLOWED_STATUS_PENDAFTARAN = [
  "draft",
  "menunggu_pembayaran",
  "menunggu_verifikasi",
  "terverifikasi",
  "ditolak",
  "selesai_seleksi",
] as const;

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
      pendaftar: {
        include: {
          user: { select: { email: true } },
        },
      },
      jalur_seleksi: true,
      program_studi: true,
      berkas_pendaftar: { orderBy: { uploaded_at: "desc" } },
      pembayaran: { orderBy: { created_at: "desc" } },
      nilai_seleksi: true,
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
      status_pendaftaran?: string;
      catatan_verifikator?: string | null;
    } = {};

    if (body?.status_pendaftaran !== undefined) {
      if (
        typeof body.status_pendaftaran !== "string" ||
        !(ALLOWED_STATUS_PENDAFTARAN as readonly string[]).includes(
          body.status_pendaftaran
        )
      ) {
        return NextResponse.json(
          { error: "status_pendaftaran tidak valid." },
          { status: 400 }
        );
      }
      data.status_pendaftaran = body.status_pendaftaran;
    }

    if (body?.catatan_verifikator !== undefined) {
      data.catatan_verifikator =
        typeof body.catatan_verifikator === "string"
          ? body.catatan_verifikator.trim() || null
          : null;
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
