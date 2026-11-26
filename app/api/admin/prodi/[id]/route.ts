import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/prodi/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID prodi tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const kode_prodi =
      typeof body?.kode_prodi === "string" ? body.kode_prodi.trim().toUpperCase() : "";
    const nama_prodi =
      typeof body?.nama_prodi === "string" ? body.nama_prodi.trim() : "";
    const jenjang =
      typeof body?.jenjang === "string" ? body.jenjang.trim().toUpperCase() : "";
    const fakultas =
      typeof body?.fakultas === "string" ? body.fakultas.trim() : "";
    const kuota = Number(body?.kuota);
    const is_aktif = Boolean(body?.is_aktif);

    if (!kode_prodi || !nama_prodi || !jenjang || !fakultas) {
      return NextResponse.json(
        { error: "Kode prodi, nama prodi, jenjang, dan fakultas wajib diisi." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(kuota) || kuota < 1) {
      return NextResponse.json(
        { error: "Kuota harus berupa angka minimal 1." },
        { status: 400 }
      );
    }

    const updated = await prisma.programStudi.update({
      where: { id },
      data: {
        kode_prodi,
        nama_prodi,
        jenjang,
        fakultas,
        kuota,
        is_aktif,
      },
    });

    return NextResponse.json({ prodi: updated });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json({ error: "Program studi tidak ditemukan." }, { status: 404 });
    }
    if (code === "P2002") {
      return NextResponse.json({ error: "Kode prodi sudah digunakan." }, { status: 409 });
    }
    console.error("Update prodi error:", err);
    return NextResponse.json({ error: "Gagal mengubah program studi." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/prodi/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID prodi tidak valid." }, { status: 400 });
  }

  try {
    await prisma.programStudi.delete({ where: { id } });
    return NextResponse.json({ message: "Program studi berhasil dihapus." });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2003") {
      return NextResponse.json(
        { error: "Program studi tidak dapat dihapus karena masih memiliki data pendaftaran." },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json({ error: "Program studi tidak ditemukan." }, { status: 404 });
    }
    console.error("Delete prodi error:", err);
    return NextResponse.json({ error: "Gagal menghapus program studi." }, { status: 500 });
  }
}
