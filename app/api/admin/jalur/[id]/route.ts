import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/admin/jalur/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID jalur tidak valid." }, { status: 400 });
  }

  try {
    const body = await request.json();
    const kode_jalur =
      typeof body?.kode_jalur === "string" ? body.kode_jalur.trim().toUpperCase() : "";
    const nama_jalur =
      typeof body?.nama_jalur === "string" ? body.nama_jalur.trim() : "";
    const tahun_akademik =
      typeof body?.tahun_akademik === "string" ? body.tahun_akademik.trim() : "";
    const biaya_pendaftaran = Number(body?.biaya_pendaftaran);
    const tanggal_buka = new Date(String(body?.tanggal_buka ?? ""));
    const tanggal_tutup = new Date(String(body?.tanggal_tutup ?? ""));
    const is_aktif = Boolean(body?.is_aktif);

    if (!kode_jalur || !nama_jalur || !tahun_akademik) {
      return NextResponse.json(
        { error: "Kode, nama jalur, dan tahun akademik wajib diisi." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(biaya_pendaftaran) || biaya_pendaftaran < 0) {
      return NextResponse.json(
        { error: "Biaya pendaftaran harus berupa angka >= 0." },
        { status: 400 }
      );
    }
    if (Number.isNaN(tanggal_buka.getTime()) || Number.isNaN(tanggal_tutup.getTime())) {
      return NextResponse.json(
        { error: "Tanggal buka dan tutup harus valid." },
        { status: 400 }
      );
    }
    if (tanggal_tutup < tanggal_buka) {
      return NextResponse.json(
        { error: "Tanggal tutup harus setelah tanggal buka." },
        { status: 400 }
      );
    }

    const updated = await prisma.jalurSeleksi.update({
      where: { id },
      data: {
        kode_jalur,
        nama_jalur,
        tahun_akademik,
        biaya_pendaftaran,
        tanggal_buka,
        tanggal_tutup,
        is_aktif,
      },
    });

    return NextResponse.json({ jalur: updated });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2025") {
      return NextResponse.json({ error: "Jalur tidak ditemukan." }, { status: 404 });
    }
    if (code === "P2002") {
      return NextResponse.json({ error: "Kode jalur sudah digunakan." }, { status: 409 });
    }
    console.error("Update jalur error:", err);
    return NextResponse.json({ error: "Gagal mengubah jalur seleksi." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  ctx: RouteContext<"/api/admin/jalur/[id]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json({ error: "ID jalur tidak valid." }, { status: 400 });
  }

  try {
    await prisma.jalurSeleksi.delete({ where: { id } });
    return NextResponse.json({ message: "Jalur seleksi berhasil dihapus." });
  } catch (err: unknown) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? (err as { code?: string }).code
        : undefined;
    if (code === "P2003") {
      return NextResponse.json(
        { error: "Jalur tidak dapat dihapus karena masih memiliki data pendaftaran." },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return NextResponse.json({ error: "Jalur tidak ditemukan." }, { status: 404 });
    }
    console.error("Delete jalur error:", err);
    return NextResponse.json({ error: "Gagal menghapus jalur seleksi." }, { status: 500 });
  }
}
