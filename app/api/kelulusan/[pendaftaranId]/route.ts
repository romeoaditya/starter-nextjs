import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PASSING_GRADE_NILAI, tentukanStatusKelulusan } from "@/lib/nilai";

const ALLOWED_KELULUSAN = ["lulus", "tidak_lulus"] as const;

export async function PUT(
  request: NextRequest,
  ctx: RouteContext<"/api/kelulusan/[pendaftaranId]">
) {
  const auth = await checkAdminApiAuth();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { pendaftaranId } = await ctx.params;
  const id = Number(pendaftaranId);
  if (!Number.isInteger(id)) {
    return NextResponse.json(
      { error: "ID pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  try {
    const body = await request.json();
    const statusKelulusan = body?.status_kelulusan;

    if (
      typeof statusKelulusan !== "string" ||
      !(ALLOWED_KELULUSAN as readonly string[]).includes(statusKelulusan)
    ) {
      return NextResponse.json(
        {
          error:
            "status_kelulusan harus bernilai 'lulus' atau 'tidak_lulus'.",
        },
        { status: 400 }
      );
    }

    const existing = await prisma.pendaftaran.findUnique({
      where: { id },
      select: {
        id: true,
        status_pendaftaran: true,
        nilai_seleksi: { select: { nilai_akhir: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.status_pendaftaran !== "selesai_seleksi") {
      return NextResponse.json(
        {
          error:
            "Status kelulusan hanya dapat diubah jika status_pendaftaran sudah 'selesai_seleksi'.",
        },
        { status: 400 }
      );
    }

    if (
      existing.nilai_seleksi?.nilai_akhir === null ||
      existing.nilai_seleksi?.nilai_akhir === undefined
    ) {
      return NextResponse.json(
        { error: "Nilai akhir belum tersedia untuk menentukan kelulusan." },
        { status: 400 }
      );
    }

    const expectedKelulusan = tentukanStatusKelulusan(
      existing.nilai_seleksi.nilai_akhir
    );
    if (statusKelulusan !== expectedKelulusan) {
      return NextResponse.json(
        {
          error: `Status kelulusan bersifat otomatis berdasarkan nilai akhir (>= ${PASSING_GRADE_NILAI} = lulus, < ${PASSING_GRADE_NILAI} = tidak_lulus).`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.pendaftaran.update({
      where: { id },
      data: {
        status_kelulusan: expectedKelulusan,
      },
      select: {
        id: true,
        no_pendaftaran: true,
        status_pendaftaran: true,
        status_kelulusan: true,
      },
    });

    return NextResponse.json({
      message: "Status kelulusan berhasil diperbarui.",
      pendaftaran: updated,
    });
  } catch (error) {
    console.error("Update kelulusan error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status kelulusan." },
      { status: 500 }
    );
  }
}
