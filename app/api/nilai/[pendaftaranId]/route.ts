import { NextResponse, type NextRequest } from "next/server";
import { checkAdminApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  PASSING_GRADE_NILAI,
  hitungNilaiAkhir,
  parseScoreInput,
  tentukanStatusKelulusan,
} from "@/lib/nilai";

export async function GET(
  _req: NextRequest,
  ctx: RouteContext<"/api/nilai/[pendaftaranId]">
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

  const pendaftaran = await prisma.pendaftaran.findUnique({
    where: { id },
    select: {
      id: true,
      no_pendaftaran: true,
      status_pendaftaran: true,
      status_kelulusan: true,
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
  ctx: RouteContext<"/api/nilai/[pendaftaranId]">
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
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Payload tidak valid." },
        { status: 400 }
      );
    }

    const existing = await prisma.pendaftaran.findUnique({
      where: { id },
      include: { nilai_seleksi: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pendaftaran tidak ditemukan." },
        { status: 404 }
      );
    }

    const rapor = parseScoreInput(
      body.nilai_rapor,
      existing.nilai_seleksi?.nilai_rapor ?? null
    );
    if (!rapor.ok) {
      return NextResponse.json({ error: rapor.error }, { status: 400 });
    }

    const cbt = parseScoreInput(
      body.nilai_ujian_cbt,
      existing.nilai_seleksi?.nilai_ujian_cbt ?? null
    );
    if (!cbt.ok) {
      return NextResponse.json({ error: cbt.error }, { status: 400 });
    }

    const wawancara = parseScoreInput(
      body.nilai_wawancara,
      existing.nilai_seleksi?.nilai_wawancara ?? null
    );
    if (!wawancara.ok) {
      return NextResponse.json({ error: wawancara.error }, { status: 400 });
    }

    const catatanPenguji =
      body.catatan_penguji === undefined
        ? existing.nilai_seleksi?.catatan_penguji ?? null
        : typeof body.catatan_penguji === "string"
        ? body.catatan_penguji.trim() || null
        : null;

    const allScoresComplete =
      rapor.value !== null && cbt.value !== null && wawancara.value !== null;

    const nilaiAkhir = allScoresComplete
      ? hitungNilaiAkhir(rapor.value!, cbt.value!, wawancara.value!)
      : null;

    const autoKelulusan =
      allScoresComplete && nilaiAkhir !== null
        ? tentukanStatusKelulusan(nilaiAkhir)
        : null;

    const result = await prisma.$transaction(async (tx) => {
      const nilaiSeleksi = await tx.nilaiSeleksi.upsert({
        where: { pendaftaran_id: existing.id },
        update: {
          nilai_rapor: rapor.value,
          nilai_ujian_cbt: cbt.value,
          nilai_wawancara: wawancara.value,
          nilai_akhir: nilaiAkhir,
          catatan_penguji: catatanPenguji,
        },
        create: {
          pendaftaran_id: existing.id,
          nilai_rapor: rapor.value,
          nilai_ujian_cbt: cbt.value,
          nilai_wawancara: wawancara.value,
          nilai_akhir: nilaiAkhir,
          catatan_penguji: catatanPenguji,
        },
      });

      const updatedPendaftaran =
        allScoresComplete && autoKelulusan
          ? await tx.pendaftaran.update({
              where: { id: existing.id },
              data: {
                status_pendaftaran: "selesai_seleksi",
                status_kelulusan: autoKelulusan,
              },
              select: {
                status_pendaftaran: true,
                status_kelulusan: true,
              },
            })
          : {
              status_pendaftaran: existing.status_pendaftaran,
              status_kelulusan: existing.status_kelulusan,
            };

      return {
        nilaiSeleksi,
        status_pendaftaran: updatedPendaftaran.status_pendaftaran,
        status_kelulusan: updatedPendaftaran.status_kelulusan,
      };
    });

    return NextResponse.json({
      message:
        allScoresComplete && autoKelulusan
          ? `Nilai seleksi disimpan. Hasil kelulusan otomatis: ${
              autoKelulusan === "lulus" ? "Lulus" : "Tidak Lulus"
            } (batas lulus >= ${PASSING_GRADE_NILAI}).`
          : "Nilai seleksi parsial berhasil disimpan.",
      nilai_seleksi: result.nilaiSeleksi,
      status_pendaftaran: result.status_pendaftaran,
      status_kelulusan: result.status_kelulusan,
    });
  } catch (error) {
    console.error("Update nilai error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan nilai seleksi." },
      { status: 500 }
    );
  }
}
