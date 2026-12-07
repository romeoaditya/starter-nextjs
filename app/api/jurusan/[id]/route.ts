import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { rekomendasiJurusanByKeywords } from "@/lib/spmb";

export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/jurusan/[id]">
) {
  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID jurusan tidak valid." },
      { status: 400 }
    );
  }

  const [jurusan, allActive] = await Promise.all([
    prisma.jurusan.findUnique({ where: { id } }),
    prisma.jurusan.findMany({
      where: { is_aktif: true },
      select: {
        id: true,
        kode_jurusan: true,
        nama_jurusan: true,
        deskripsi: true,
        kata_kunci: true,
        foto_url: true,
        kuota: true,
      },
      orderBy: { id: "asc" },
    }),
  ]);

  if (!jurusan) {
    return NextResponse.json(
      { error: "Jurusan tidak ditemukan." },
      { status: 404 }
    );
  }

  const recommendations = rekomendasiJurusanByKeywords(jurusan, allActive, 2);

  return NextResponse.json({
    jurusan,
    rekomendasi: recommendations,
  });
}
