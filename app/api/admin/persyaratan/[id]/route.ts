import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parsePersyaratanPayload } from "@/lib/validation";

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/persyaratan/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID persyaratan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
    }

    const parsed = parsePersyaratanPayload(body as Record<string, unknown>, true);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const updated = await prisma.persyaratan.update({
      where: { id },
      data: parsed.data,
    });

    return NextResponse.json({ persyaratan: updated });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Persyaratan tidak ditemukan." },
        { status: 404 }
      );
    }
    if (code === "P2002") {
      return NextResponse.json(
        { error: "Kode persyaratan sudah digunakan." },
        { status: 409 }
      );
    }
    console.error("Update persyaratan error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah persyaratan." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/persyaratan/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID persyaratan tidak valid." },
      { status: 400 }
    );
  }

  try {
    await prisma.persyaratan.delete({ where: { id } });
    return NextResponse.json({ message: "Persyaratan berhasil dihapus." });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2003") {
      return NextResponse.json(
        {
          error:
            "Persyaratan tidak dapat dihapus karena sudah memiliki berkas unggahan pendaftar.",
        },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json(
        { error: "Persyaratan tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("Delete persyaratan error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus persyaratan." },
      { status: 500 }
    );
  }
}
