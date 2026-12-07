import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseJurusanPayload } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/jurusan/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID jurusan tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const parsed = parseJurusanPayload(body as Record<string, unknown>, true);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await prisma.jurusan.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ jurusan: updated });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json({ error: "Jurusan tidak ditemukan." }, { status: 404 });
    }
    if (code === "P2002") {
      return NextResponse.json({ error: "Kode jurusan sudah digunakan." }, { status: 409 });
    }
    console.error("Update jurusan error:", err);
    return NextResponse.json({ error: "Gagal mengubah jurusan." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/jurusan/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID jurusan tidak valid." }, { status: 400 });
  }

  try {
    await prisma.jurusan.delete({ where: { id } });
    return NextResponse.json({ message: "Jurusan berhasil dihapus." });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2003") {
      return NextResponse.json(
        {
          error:
            "Jurusan tidak dapat dihapus karena masih memiliki data pendaftaran.",
        },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json({ error: "Jurusan tidak ditemukan." }, { status: 404 });
    }
    console.error("Delete jurusan error:", err);
    return NextResponse.json({ error: "Gagal menghapus jurusan." }, { status: 500 });
  }
}
